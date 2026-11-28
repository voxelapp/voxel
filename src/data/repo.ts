import { BRAND } from '../brand'
import Dexie, { Table } from 'dexie'
import { Cal, CalEvent, FileRec, TrackRec, TimeEntry, Item, ItemQuery, ItemRepo, NewItem, OutboxEntry, Wing, WingRepo, uid } from '../shared/types'

// Local-first store. Every write appends to `outbox`; a future sync worker
// (Supabase) drains it. Soft deletes + updatedAt keep that straightforward.
export class AppDB extends Dexie {
  items!: Table<Item, string>
  wings!: Table<Wing, string>
  outbox!: Table<OutboxEntry, number>
  time!: Table<TimeEntry, string>
  files!: Table<FileRec, string>
  tracks!: Table<TrackRec, string>
  events!: Table<CalEvent, string>
  cals!: Table<Cal, string>
  decks!: Table<any, string>
  cards!: Table<any, string>
  reviews!: Table<any, string>
  constructor(name = 'palace') {
    super(name)
    this.version(1).stores({ items: 'id, type, wingId, updatedAt, deletedAt', wings: 'id, sort', outbox: '++seq' })
    this.version(2).stores({ time: 'id, itemId, start' })
    this.version(4).stores({ events: 'id, start, calId, updatedAt', cals: 'id' })
    this.version(5).stores({ decks: 'id, wingId, updatedAt', cards: 'id, deckId, noteId, due, updatedAt', reviews: 'id, t, cardId, deckId' })
    this.version(3).stores({ files: 'id, itemId, createdAt, deletedAt', tracks: 'id, createdAt' })
  }
}
const matches = (i: Item, q: ItemQuery) =>
  (q.includeDeleted || i.deletedAt == null) && (!q.type || i.type === q.type) && (!q.wingId || i.wingId === q.wingId) &&
  (!q.parentId || i.parentId === q.parentId) && (!q.tag || i.tags.includes(q.tag)) &&
  (!q.text || (i.title + ' ' + i.body).toLowerCase().includes(q.text.toLowerCase()))

export const sharedDb = new AppDB()
export function createRepos(db: AppDB = sharedDb) {
  const subs = new Set<() => void>()
  const notify = () => subs.forEach(f => f())
  const items: ItemRepo = {
    async list(q = {}) { return (await db.items.toArray()).filter(i => matches(i, q)).sort((a, b) => b.updatedAt - a.updatedAt) },
    async get(id) { return (await db.items.get(id)) ?? null },
    async create(input: NewItem) {
      const now = Date.now()
      const item: Item = { id: uid(), wingId: null, body: '', data: {}, tags: [], status: 'open', pinned: false, dueAt: null, parentId: null, ...input, createdAt: now, updatedAt: now, deletedAt: null }
      await db.transaction('rw', db.items, db.outbox, async () => { await db.items.add(item); await db.outbox.add({ table: 'items', rowId: item.id, op: 'upsert', at: now }) })
      notify(); return item
    },
    async update(id, patch) {
      const cur = await db.items.get(id); if (!cur) throw new Error('not found: ' + id)
      const next = { ...cur, ...patch, id, updatedAt: Date.now() }
      await db.transaction('rw', db.items, db.outbox, async () => { await db.items.put(next); await db.outbox.add({ table: 'items', rowId: id, op: 'upsert', at: next.updatedAt }) })
      notify(); return next
    },
    async remove(id) { await items.update(id, { deletedAt: Date.now() }) },
    subscribe(q, cb) {
      const run = () => items.list(q).then(cb)
      subs.add(run); run(); return () => { subs.delete(run) }
    },
  }
  const wings: WingRepo = {
    async list() { return (await db.wings.toArray()).filter(w => !w.deletedAt).sort((a, b) => a.sort - b.sort) },
    async create(name, color) {
      const now = Date.now(); const n = await db.wings.count()
      const w: Wing = { id: uid(), name, color, seed: Math.floor(Math.random() * 1e6), sort: n, createdAt: now, updatedAt: now, deletedAt: null }
      await db.transaction('rw', db.wings, db.outbox, async () => { await db.wings.add(w); await db.outbox.add({ table: 'wings', rowId: w.id, op: 'upsert', at: now }) })
      return w
    },
  }
  return { db, items, wings, notify }
}
export type Repos = ReturnType<typeof createRepos>
const DAY = 86400000
export async function seedIfEmpty(r: Repos) {
  if ((await r.wings.list()).length) return
  const now = Date.now(), at = (d: number, h = 9) => { const t = new Date(now + d * DAY); t.setHours(h, 0, 0, 0); return t.getTime() }
  const bio = await r.wings.create('Biology 201', '#6f8ccf'), la = await r.wings.create('Linear Algebra', '#5fa3a0'), ph = await r.wings.create('Physics', '#9a88c4'), ch = await r.wings.create('Chemistry', '#c9795f'), me = await r.wings.create('Personal', '#b59a5e')
  const mkCal = (name: string, color: string): Cal => ({ id: uid(), name, color, updatedAt: now, deletedAt: null })
  const cS = mkCal('School', '#7892cc'), cT = mkCal('Tuition', '#9a88c4'), cE = mkCal('Exams', '#c9695a'), cP = mkCal('Personal', '#6fa593')
  await r.db.cals.bulkAdd([cS, cT, cE, cP])
  const wk0 = (() => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime() - d.getDay() * DAY })()
  const ev = (title: string, dow: number, h: number, mins: number, c: Cal, allDay = false): CalEvent => ({ id: uid(), title, start: wk0 + dow * DAY + h * 3600000, end: wk0 + dow * DAY + h * 3600000 + mins * 60000, allDay, calId: c.id, updatedAt: now, deletedAt: null })
  await r.db.events.bulkAdd([
    ...[1, 2, 3, 4, 5].flatMap(d => [ev('Physics lecture', d, d % 2 ? 9 : 10, 60, cS), ev(d % 2 ? 'Chemistry lab' : 'Maths class', d, 13, 90, cS)]),
    ev('Maths tuition', 2, 18, 90, cT), ev('Physics tuition', 4, 18, 90, cT), ev('Sunday mock test', 0, 10, 180, cE), ev('Chapter test: Mechanics', 3, 15.5, 60, cE),
    ev('Gym', 1, 7, 60, cP), ev('Gym', 3, 7, 60, cP), ev('Family dinner', 6, 19.5, 120, cP), ev('Results day', 5, 0, 1440, cE, true),
  ])
  const mk = async (type: 'note' | 'task', title: string, wingId: string, extra: Partial<Item> = {}, ageH = 0) => {
    const it = await r.items.create({ type, title, wingId, data: { sample: true }, ...extra })
    if (ageH) await r.db.items.update(it.id, { updatedAt: now - ageH * 3600000, createdAt: now - ageH * 3600000 - DAY })
    return it
  }
  await mk('note', 'Welcome to ' + BRAND.name, bio.id, { tags: ['guide'], pinned: true, body: BRAND.name + ' keeps your notes, tasks, files and focus time in one calm place.\n\n## The basics\n\n- Write in **Markdown**. Link notes with double brackets, like [[Cell respiration]].\n- `Ctrl K` searches everything. `Ctrl N` captures a thought from anywhere.\n- Drop a PDF onto a note to attach it. It opens in the built-in viewer.\n- Start a timer from any note or task to see where your study time goes.\n\n> This is sample content so the app does not look empty. Clear it from Home whenever you like.' }, 30)
  await mk('note', 'Cell respiration', bio.id, { tags: ['lecture', 'metabolism'], body: '> [!warn] Exam favourite\n> Count net ATP per glucose, not gross. Most lost marks come from this.\n\nGlucose is oxidised in three linked stages. Each one feeds the next.\n\n## Stages\n\n1. **Glycolysis** in the cytoplasm: glucose to 2 pyruvate, net 2 ATP, 2 NADH.\n2. **Krebs cycle** in the matrix: acetyl-CoA is oxidised, giving NADH, FADH2 and CO2.\n3. **Electron transport chain** on the inner membrane: about 26 to 28 ATP per glucose.\n\n## Remember\n\n- Oxygen is the final electron acceptor.\n- Without it, cells fall back to fermentation. See [[Exam revision plan]].\n\n| Stage | Location | ATP |\n| --- | --- | --- |\n| Glycolysis | Cytoplasm | 2 |\n| Krebs | Matrix | 2 |\n| ETC | Inner membrane | ~26 |' }, 5)
  await mk('note', 'Exam revision plan', bio.id, { tags: ['exam', 'planning'], body: 'Midterm in two weeks. Three focus blocks a day, 50 minutes each.\n\n- [ ] Week 1: metabolism and enzymes ([[Cell respiration]])\n- [ ] Week 2: genetics problem sets\n- [ ] Past papers, timed\n\nTrack each block with the timer so the weekly totals are honest.' }, 52)
  await mk('note', 'Mitosis vs meiosis', bio.id, { tags: ['lecture', 'genetics'], body: 'Mitosis makes two identical diploid cells. Meiosis makes four haploid gametes, with crossing over in prophase I.\n\nQuestions for office hours: why does independent assortment matter for variation?' }, 98)
  await mk('note', 'Eigenvalues, intuition', la.id, { tags: ['lecture', 'proofs'], body: 'An eigenvector is a direction a matrix only **stretches**. The eigenvalue is the stretch factor.\n\n- Solve det(A - λI) = 0\n- Trace is the sum of eigenvalues, determinant is the product\n\nRelated: [[Diagonalisation checklist]]' }, 20)
  await mk('note', 'Diagonalisation checklist', la.id, { tags: ['exam'], body: '1. Find eigenvalues\n2. Find a basis for each eigenspace\n3. n independent eigenvectors? Then A = PDP⁻¹' }, 75)
  await mk('note', 'Reading list', me.id, { tags: ['personal'], body: '- Thinking, Fast and Slow\n- A Mind for Numbers\n- The Pragmatic Programmer' }, 200)
  for (const [d, body] of [[0, '## Plan\n- Finish lab report\n- 3 blocks: rotation, SN1/SN2\n\n## Notes\nMorning focus was good.'], [1, '## Plan\n- Mitosis recap\n\n## Notes\nReading list started.'], [2, '## Plan\n- Mock test review\n\n## Notes\nStruggled with torque signs.'], [4, '## Notes\nLight day, organised notes.']] as [number, string][]) {
    const dt = new Date(now - d * DAY), key = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    await mk('note', dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), bio.id, { tags: ['daily'], body, data: { sample: true, daily: key } }, d * 24 + 1)
  }
  await mk('note', 'Rotational motion', ph.id, { tags: ['lecture', 'mechanics'], body: 'Torque is the rotational cousin of force: **τ = r × F**.\n\n## Key results\n\n- Moment of inertia of a solid disc: I = ½MR²\n- Rolling without slipping: v = ωR\n- Angular momentum is conserved when net torque is zero\n\n| Shape | I about centre |\n| --- | --- |\n| Ring | MR² |\n| Disc | ½MR² |\n| Sphere | ⅖MR² |\n\nPractice set: [[Mechanics problem log]]' }, 6)
  await mk('note', 'Mechanics problem log', ph.id, { tags: ['practice', 'exam'], body: 'Mistakes worth remembering.\n\n| Topic | Mistake | Fix |\n|---|---|---|\n| Friction | Wrong sign of f | Draw motion direction first |\n| Energy | Forgot rotational KE | Add ½Iω² |\n| Torque | Wrong lever arm | Use perpendicular distance |\n\n> [!accent] Rule of thumb\n> Choose forces or energy before writing any equation. ==Never mix them mid-solution.==\n\n- [ ] Redo the inclined plane with friction (sign of f)\n- [ ] Energy method for the pulley problem\n- [ ] Lagrangian intro, see [[Rotational motion]]' }, 30)
  await mk('note', 'SN1 vs SN2', ch.id, { tags: ['lecture', 'organic'], body: '**SN2**: one step, backside attack, inversion, rate depends on both. Favoured by primary carbons and polar aprotic solvents.\n\n**SN1**: two steps, carbocation intermediate, racemisation. Favoured by tertiary carbons and polar protic solvents.\n\nNext: [[Exam revision plan]]' }, 20)
  await mk('note', 'Periodic trends', ch.id, { tags: ['summary'], body: 'Across a period: atomic radius falls, ionisation energy rises, electronegativity rises.\n\nDown a group: the reverse.\n\nExceptions to remember: N to O and Be to B ionisation energy.' }, 100)
  await mk('task', 'Solve 20 rotation problems', ph.id, { dueAt: at(0, 21), tags: ['practice'] }, 2)
  await mk('task', 'Revise SN1/SN2 reagents', ch.id, { dueAt: at(1, 17), tags: ['organic'] }, 5)
  await mk('task', 'Physics mock test', ph.id, { dueAt: at(3), tags: ['exam'] }, 18)
  await mk('task', 'Flashcards: periodic trends', ch.id, { dueAt: at(0, 20) }, 7)
  await mk('task', 'Print formula sheet', me.id, { dueAt: at(2, 11) }, 30)
  await mk('task', 'Finish lab report draft', bio.id, { dueAt: at(0, 18), tags: ['lab'] }, 3)
  await mk('task', 'Review lecture 12 slides', bio.id, { dueAt: at(1), tags: ['lecture'] }, 8)
  await mk('task', 'Submit problem set 4', la.id, { dueAt: at(-1), tags: ['homework'] }, 40)
  await mk('task', 'Email professor about office hours', bio.id, { dueAt: at(2) }, 12)
  await mk('task', 'Past paper, timed (Genetics)', bio.id, { dueAt: at(4), tags: ['exam'] }, 60)
  await mk('task', 'Book library study room', me.id, { dueAt: at(1, 12) }, 15)
  await mk('task', 'Organise notes folder', me.id, { status: 'done' }, 90)
  const all = await r.db.items.toArray(); const byT = (t: string) => all.find(i => i.title === t)!
  const plan: [string, number][] = [['Cell respiration', 0], ['Exam revision plan', 0], ['Mitosis vs meiosis', 0], ['Eigenvalues, intuition', 1], ['Diagonalisation checklist', 1], ['Reading list', 2], ['Rotational motion', 0], ['SN1 vs SN2', 0], ['Mechanics problem log', 0]]
  const mins = [[50, 35], [70, 45, 25], [90, 40], [60], [], [85, 50], [45, 30, 40], [100], [55, 40], [75], [], [65, 60], [40, 50], [80]]
  for (let d = 0; d < 14; d++) mins[d].forEach((m, k) => {
    const [title] = plan[(d * 2 + k * 3 + (d % 3)) % plan.length], it = byT(title), start = at(-d, d === 0 ? 5 + k : 9 + k * 4)
    r.db.time.add({ id: 'sample-' + d + '-' + k, itemId: it.id, wingId: it.wingId, label: title, start, end: start + m * 60000, updatedAt: start })
  })
}
export async function clearSample(r: Repos) {
  const all = await r.db.items.toArray()
  for (const i of all) if (i.data?.sample && !i.deletedAt) await r.items.remove(i.id)
  await r.db.events.toCollection().modify({ deletedAt: Date.now(), updatedAt: Date.now() }); window.dispatchEvent(new Event('palace-events'))
  await r.db.time.where('id').startsWith('sample-').delete(); window.dispatchEvent(new Event('palace-time'))
}
