import { AppDB } from '../data/repo'

// Local-first sync. The local DB is the source of truth and always works offline.
// A Remote is any dumb blob store (Google Drive today). Conflict rule: the record
// with the newer updatedAt wins; deletes are soft (deletedAt) so they sync like edits.
export interface RemoteEntry { name: string; u: number }
export interface Remote { list(): Promise<RemoteEntry[]>; read(name: string): Promise<Blob>; write(name: string, data: Blob, u: number): Promise<void> }
export interface SyncResult { pushed: number; pulled: number }
type Tbl = 'items' | 'wings' | 'time' | 'files' | 'events' | 'cals' | 'decks' | 'cards' | 'reviews'
const TABLES: Tbl[] = ['wings', 'cals', 'items', 'events', 'time', 'files', 'decks', 'cards', 'reviews']
const jname = (t: Tbl, id: string) => `${t}-${id}.json`
const bname = (id: string) => `blob-${id}.bin`
const upd = (r: any): number => r.updatedAt ?? r.createdAt ?? 0

export async function syncOnce(db: AppDB, remote: Remote, onChange?: () => void): Promise<SyncResult> {
  const rem = new Map((await remote.list()).map(e => [e.name, e.u]))
  let pushed = 0, pulled = 0
  const seen = new Set<string>()
  for (const t of TABLES) {
    const rows: any[] = await (db as any)[t].toArray()
    for (const row of rows) {
      const n = jname(t, row.id); seen.add(n); const ru = rem.get(n); const lu = upd(row)
      if (ru === undefined || lu > ru) {
        if (t === 'files') { const { blob, ...meta } = row; if (!rem.has(bname(row.id))) await remote.write(bname(row.id), blob, lu); await remote.write(n, new Blob([JSON.stringify(meta)]), lu) }
        else await remote.write(n, new Blob([JSON.stringify(row)]), lu)
        pushed++
      } else if (ru > lu) { await pull(db, remote, t, n); pulled++ }
    }
  }
  for (const [n, ] of rem) {
    if (seen.has(n)) continue
    const m = /^(items|wings|time|files|events|cals|decks|cards|reviews)-.+\.json$/.exec(n); if (!m) continue
    await pull(db, remote, m[1] as Tbl, n); pulled++
  }
  if (pulled) onChange?.()
  return { pushed, pulled }
}

async function pull(db: AppDB, remote: Remote, t: Tbl, name: string) {
  const row = JSON.parse(await (await remote.read(name)).text())
  if (t === 'files') { const cur = await (db as any).files.get(row.id); row.blob = cur?.blob ?? await remote.read(bname(row.id)) }
  await (db as any)[t].put(row)
}
