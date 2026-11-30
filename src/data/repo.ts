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
      const item: Item = { id: uid(), body: '', data: {}, tags: [], status: 'open', pinned: false, dueAt: null, parentId: null, ...input, wingId: input.wingId || null, createdAt: now, updatedAt: now, deletedAt: null }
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
    async create(name, color, id) {
      const now = Date.now(); const n = await db.wings.count()
      const wid = id ?? (name === 'General' ? DEFAULT_WING_ID : uid())
      const had = await db.wings.get(wid)
      if (had && !had.deletedAt) return had
      const w: Wing = { id: wid, name, color, seed: Math.floor(Math.random() * 1e6), sort: n, createdAt: now, updatedAt: now, deletedAt: null }
      await db.transaction('rw', db.wings, db.outbox, async () => { await db.wings.put(w); await db.outbox.add({ table: 'wings', rowId: w.id, op: 'upsert', at: now }) })
      return w
    },
    async update(id, patch) {
      const now = Date.now()
      await db.transaction('rw', db.wings, db.outbox, async () => { await db.wings.update(id, { ...patch, updatedAt: now }); await db.outbox.add({ table: 'wings', rowId: id, op: 'upsert', at: now }) })
      notify()
    },
    async remove(id) {
      const now = Date.now()
      await db.transaction('rw', db.wings, db.outbox, async () => { await db.wings.update(id, { deletedAt: now, updatedAt: now }); await db.outbox.add({ table: 'wings', rowId: id, op: 'upsert', at: now }) })
      notify()
    },
  }
  return { db, items, wings, notify }
}
export type Repos = ReturnType<typeof createRepos>
/** Every device creates its default space with this id, so a fresh device that syncs gets one General, not one per device. */
export const DEFAULT_WING_ID = 'wing-general-default'
/** Merges duplicate live spaces that share a name (case-insensitive): items move to the keeper, the extras are soft deleted. Only names in `names` are merged. */
export async function mergeDuplicateSpaces(r: Repos, names = ['general']): Promise<number> {
  const all = await r.wings.list(); let merged = 0
  for (const nm of names) {
    const dups = all.filter(w => w.name.trim().toLowerCase() === nm)
    if (dups.length < 2) continue
    const items = await r.db.items.toArray()
    const count = (id: string) => items.filter(i => i.wingId === id && !i.deletedAt).length
    const keeper = [...dups].sort((a, b) => (a.id === DEFAULT_WING_ID ? -1 : 0) - (b.id === DEFAULT_WING_ID ? -1 : 0) || count(b.id) - count(a.id) || a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1))[0]
    const now = Date.now()
    for (const w of dups) if (w.id !== keeper.id) {
      const mine = items.filter(i => i.wingId === w.id)
      await r.db.transaction('rw', r.db.items, r.db.wings, r.db.outbox, async () => {
        for (const i of mine) { await r.db.items.update(i.id, { wingId: keeper.id, updatedAt: now }); await r.db.outbox.add({ table: 'items', rowId: i.id, op: 'upsert', at: now }) }
        await r.db.wings.update(w.id, { deletedAt: now, updatedAt: now }); await r.db.outbox.add({ table: 'wings', rowId: w.id, op: 'upsert', at: now })
      })
      merged++
    }
  }
  if (merged) r.notify()
  return merged
}
const DAY = 86400000
/** A fresh install starts empty: one plain space, no demo content. Sample content is opt-in from onboarding. */
export async function seedIfEmpty(r: Repos) {
  if ((await r.wings.list()).length) return
  await r.wings.create('General', '#5b5bd6')
  r.notify()
}
/** Adds the optional sample content (explicit opt-in only). */
export async function addSample(r: Repos) {
  const { buildDemo } = await import('./demo')
  await buildDemo(r)
  try { localStorage.setItem(SAMPLE_OPTIN_KEY, '1') } catch { /* ignore */ }
  r.notify(); window.dispatchEvent(new Event('palace-events')); window.dispatchEvent(new Event('palace-time'))
}
export const SAMPLE_OPTIN_KEY = 'voxel.sampleOptIn'
/** One-time cleanup: profiles that never opted in to sample content get it removed. */
export async function purgeUnrequestedSample(r: Repos) {
  try {
    if (localStorage.getItem('voxel.sampleChecked') === '1') return
    localStorage.setItem('voxel.sampleChecked', '1')
    if (localStorage.getItem(SAMPLE_OPTIN_KEY) === '1') return
  } catch { return }
  await clearSample(r)
}
export const KEEP_SPACES_KEY = 'voxel.spaces'
/** Removes sample items, events and focus history, and the sample-only spaces they lived in. Spaces picked in onboarding stay. */
export async function clearSample(r: Repos) {
  const now = Date.now(), all = (await r.db.items.toArray()).filter(i => i.data?.sample && !i.deletedAt)
  const sampleWings = new Set(all.map(i => i.wingId))
  await r.db.transaction('rw', r.db.items, r.db.outbox, async () => {
    await r.db.items.bulkPut(all.map(i => ({ ...i, deletedAt: now, updatedAt: now })))
    await r.db.outbox.bulkAdd(all.map(i => ({ table: 'items' as const, rowId: i.id, op: 'upsert' as const, at: now })))
  })
  let keep: string[] = []
  try { keep = JSON.parse(localStorage.getItem(KEEP_SPACES_KEY) || '[]').map((x: string) => String(x).toLowerCase()) } catch { /* none */ }
  const live = new Set((await r.db.items.toArray()).filter(i => !i.deletedAt).map(i => i.wingId))
  const gone = (await r.wings.list()).filter(w => sampleWings.has(w.id) && !live.has(w.id) && !keep.includes(w.name.toLowerCase()))
  if (gone.length) await r.db.transaction('rw', r.db.wings, r.db.outbox, async () => {
    for (const w of gone) { await r.db.wings.update(w.id, { deletedAt: now, updatedAt: now }); await r.db.outbox.add({ table: 'wings', rowId: w.id, op: 'upsert', at: now }) }
  })
  if (!(await r.wings.list()).length) await r.wings.create('General', '#5b5bd6')
  r.notify(); window.dispatchEvent(new Event('palace-synced'))
  await r.db.events.where('id').startsWith('sample-').delete()
  const usedCals = new Set((await r.db.events.toArray()).map(e => e.calId))
  for (const c of await r.db.cals.toArray()) if (['School', 'Tuition', 'Exams', 'Personal'].includes(c.name) && !usedCals.has(c.id)) await r.db.cals.delete(c.id)
  window.dispatchEvent(new Event('palace-events'))
  await r.db.time.where('id').startsWith('sample-').delete(); window.dispatchEvent(new Event('palace-time'))
}

export type ClearKind = 'events' | 'tasks' | 'notes' | 'goals' | 'tests'
const isTestItem = (i: Item) => i.data?.kind === 'testcat' || i.data?.kind === 'paper'
/** Live counts per kind, for the Clear data screen. */
export async function clearCounts(r: Repos): Promise<Record<ClearKind, number>> {
  const items = (await r.db.items.toArray()).filter(i => !i.deletedAt)
  const events = (await r.db.events.toArray()).filter(e => !e.deletedAt)
  return { events: events.length, tasks: items.filter(i => i.type === 'task').length, notes: items.filter(i => i.type === 'note').length, goals: items.filter(i => i.type === 'goal' && !isTestItem(i)).length, tests: items.filter(i => i.type === 'goal' && isTestItem(i)).length }
}
/** Soft delete the chosen kinds. Everything lands in Recently deleted and syncs. Files, PDFs, settings and Drive originals are never touched. */
export async function clearData(r: Repos, kinds: ClearKind[]) {
  const now = Date.now(), want = new Set(kinds)
  const items = (await r.db.items.toArray()).filter(i => !i.deletedAt && ((i.type === 'task' && want.has('tasks')) || (i.type === 'note' && want.has('notes')) || (i.type === 'goal' && !isTestItem(i) && want.has('goals')) || (i.type === 'goal' && isTestItem(i) && want.has('tests'))))
  await r.db.transaction('rw', r.db.items, r.db.outbox, async () => {
    await r.db.items.bulkPut(items.map(i => ({ ...i, deletedAt: now, updatedAt: now })))
    await r.db.outbox.bulkAdd(items.map(i => ({ table: 'items' as const, rowId: i.id, op: 'upsert' as const, at: now })))
  })
  if (want.has('events')) {
    const ev = (await r.db.events.toArray()).filter(e => !e.deletedAt)
    await r.db.events.bulkPut(ev.map(e => ({ ...e, deletedAt: now, updatedAt: now })))
    window.dispatchEvent(new Event('palace-events'))
  }
  r.notify(); window.dispatchEvent(new Event('palace-synced'))
  return items.length
}
