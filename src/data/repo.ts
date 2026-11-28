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
  const { buildDemo } = await import('./demo')
  await buildDemo(r)
  r.notify(); window.dispatchEvent(new Event('palace-events')); window.dispatchEvent(new Event('palace-time'))
}
export async function clearSample(r: Repos) {
  const now = Date.now(), all = (await r.db.items.toArray()).filter(i => i.data?.sample && !i.deletedAt)
  await r.db.transaction('rw', r.db.items, r.db.outbox, async () => {
    await r.db.items.bulkPut(all.map(i => ({ ...i, deletedAt: now, updatedAt: now })))
    await r.db.outbox.bulkAdd(all.map(i => ({ table: 'items' as const, rowId: i.id, op: 'upsert' as const, at: now })))
  })
  r.notify()
  await r.db.events.where('id').startsWith('sample-').delete(); window.dispatchEvent(new Event('palace-events'))
  await r.db.time.where('id').startsWith('sample-').delete(); window.dispatchEvent(new Event('palace-time'))
}
