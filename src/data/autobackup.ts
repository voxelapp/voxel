import Dexie from 'dexie'
import { sharedDb } from './repo'

// Rolling local snapshots, kept in their own database so a bad sync or a bulk delete in the main one cannot touch them.
// File attachments are not copied (they are large and deletes of them are soft); everything else is.
const TABLES = ['wings', 'cals', 'items', 'events', 'time', 'decks', 'cards', 'reviews'] as const
export type Snap = { id: number; at: number; reason: string; rows: number; json: string }
class SnapDB extends Dexie { snaps!: Dexie.Table<Snap, number>; constructor() { super('voxel-snapshots'); this.version(1).stores({ snaps: '++id, at' }) } }
const sdb = new SnapDB()
const KEEP = 14, EVERY = 20 * 3600 * 1000

export async function takeSnapshot(reason = 'auto'): Promise<Snap> {
  const data: Record<string, any[]> = {}; let rows = 0
  for (const t of TABLES) { const r = await (sharedDb as any)[t].toArray(); data[t] = r; rows += r.length }
  const files = (await sharedDb.files.toArray()).map(({ blob, ...m }: any) => m)
  data.files = files; rows += files.length
  const s: Snap = { id: 0 as any, at: Date.now(), reason, rows, json: JSON.stringify(data) }
  s.id = await sdb.snaps.add(s as any) as number
  const all = await sdb.snaps.orderBy('at').toArray()
  const auto = all.filter(x => x.reason === 'auto'), extra = auto.length - KEEP
  if (extra > 0) await sdb.snaps.bulkDelete(auto.slice(0, extra).map(x => x.id))
  const man = all.filter(x => x.reason !== 'auto'); if (man.length > 10) await sdb.snaps.bulkDelete(man.slice(0, man.length - 10).map(x => x.id))
  return s
}
export async function listSnapshots(): Promise<Omit<Snap, 'json'>[]> { return (await sdb.snaps.orderBy('at').reverse().toArray()).map(({ json, ...m }) => m) }

/** Put every row from a snapshot back. Stamped as new edits so sync carries them to other devices. Nothing is deleted. */
export async function restoreSnapshot(id: number): Promise<{ restored: number }> {
  const s = await sdb.snaps.get(id); if (!s) throw new Error('That snapshot is gone.')
  await takeSnapshot('before restore')
  const data = JSON.parse(s.json) as Record<string, any[]>; const now = Date.now(); let restored = 0
  for (const t of Object.keys(data)) {
    const tbl = (sharedDb as any)[t]; if (!tbl) continue
    for (const row of data[t]) {
      if (t === 'files') { const cur = await tbl.get(row.id); if (!cur) continue; await tbl.update(row.id, { ...row, blob: cur.blob, updatedAt: now }) }
      else await tbl.put({ ...row, ...('updatedAt' in row ? { updatedAt: now } : {}) })
      restored++
    }
  }
  if (typeof window !== 'undefined') ['palace-files', 'palace-time', 'palace-events', 'palace-tracks', 'palace-synced'].forEach(n => window.dispatchEvent(new Event(n)))
  return { restored }
}

export function startAutoBackup() {
  const run = async () => { try { const l = await sdb.snaps.orderBy('at').reverse().first(); if (!l || Date.now() - l.at > EVERY) await takeSnapshot('auto') } catch { /* ignore */ } }
  setTimeout(run, 20000); setInterval(run, 3 * 3600 * 1000)
}
