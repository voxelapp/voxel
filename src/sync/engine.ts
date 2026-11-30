import { AppDB } from '../data/repo'
import { snapshotSettings, applySettings, readSettingsDoc } from './settings'
import { SETTINGS_NAME, settingsTs } from './settingkeys'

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

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
const same = (a: any, b: any) => (a.title ?? '') === (b.title ?? '') && (a.body ?? '') === (b.body ?? '')
/** Keeps the losing side of a real conflict as its own note, so an overwrite never costs text. */
async function keepCopy(db: AppDB, row: any, out: { copies: number }) {
  const now = Date.now()
  const copy = { ...row, id: uid(), title: ((row.title || 'Untitled') + ' (conflict copy)').slice(0, 200), pinned: false, createdAt: now, updatedAt: now, deletedAt: null }
  await db.transaction('rw', db.items, db.outbox, async () => { await db.items.add(copy); await db.outbox.add({ table: 'items', rowId: copy.id, op: 'upsert', at: now }) })
  out.copies++
}
const mem = new Map<string, string>()
const ls = { get: (k: string) => (typeof localStorage !== 'undefined' ? localStorage.getItem(k) : mem.get(k) ?? null), set: (k: string, v: string) => { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); else mem.set(k, v) } }
const loadBase = (k: string): Record<string, number> => { try { return JSON.parse(ls.get('voxel.syncbase.' + k) || '{}') } catch { return {} } }

export async function syncOnce(db: AppDB, remote: Remote, onChange?: () => void, key = ''): Promise<SyncResult> {
  const base = key ? loadBase(key) : {}; const track = !!key; const cc = { copies: 0 }
  const rem = new Map((await remote.list()).map(e => [e.name, e.u]))
  let pushed = 0, pulled = 0
  const seen = new Set<string>()
  for (const t of TABLES) {
    const rows: any[] = await (db as any)[t].toArray()
    for (const row of rows) {
      const n = jname(t, row.id); seen.add(n); const ru = rem.get(n); const lu = upd(row)
      const b = base[n]
      const textual = t === 'items' && (row.type === 'note' || row.type === 'task') && !row.data?.guide
      if (ru === undefined || lu > ru) {
        if (textual && ru !== undefined && b !== undefined && ru > b && lu > b) { try { const r = JSON.parse(await (await remote.read(n)).text()); if (!same(r, row)) await keepCopy(db, r, cc) } catch { /* ignore */ } }
        if (t === 'files') { const { blob, ...meta } = row; if (!rem.has(bname(row.id))) await remote.write(bname(row.id), blob, lu); await remote.write(n, new Blob([JSON.stringify(meta)]), lu) }
        else await remote.write(n, new Blob([JSON.stringify(row)]), lu)
        pushed++; base[n] = lu
      } else if (ru > lu) {
        if (textual && b !== undefined && lu > b) { try { const r = JSON.parse(await (await remote.read(n)).text()); if (!same(r, row)) await keepCopy(db, row, cc) } catch { /* ignore */ } }
        await pull(db, remote, t, n); pulled++; base[n] = ru
      } else base[n] = lu
    }
  }
  // Account settings ride along as one small doc, newest edit wins. Older
  // clients ignore the name, so this rolls out safely alongside them.
  try {
    const snap = snapshotSettings()
    const ru = rem.get(SETTINGS_NAME)
    if (snap && (ru === undefined || snap.ts > ru)) { await remote.write(SETTINGS_NAME, new Blob([JSON.stringify(snap)]), snap.ts); pushed++ }
    else if (ru !== undefined && ru > settingsTs()) { const d = readSettingsDoc(await (await remote.read(SETTINGS_NAME)).text()); if (d) { applySettings(d); pulled++ } }
  } catch { /* settings never block data sync */ }
  // Small records first, files last, so a slow or failing file never holds back notes, tasks and events.
  const order = [...rem.keys()].sort((a, b) => Number(a.startsWith('files-')) - Number(b.startsWith('files-')))
  let failed = 0, shown = false
  for (const n of order) {
    if (seen.has(n)) continue
    const m = /^(items|wings|time|files|events|cals|decks|cards|reviews)-.+\.json$/.exec(n); if (!m) continue
    if (m[1] === 'files' && !shown) { shown = true; if (pulled) onChange?.() }
    try { await pull(db, remote, m[1] as Tbl, n); pulled++; base[n] = rem.get(n)! } catch { failed++ }
  }
  if (failed) { if (track) { try { ls.set('voxel.syncbase.' + key, JSON.stringify(base)) } catch { /* ignore */ } } if (pulled || cc.copies) onChange?.(); throw new Error(failed + ' file' + (failed === 1 ? '' : 's') + ' could not download yet, retrying') }
  if (track) { try { ls.set('voxel.syncbase.' + key, JSON.stringify(base)) } catch { /* ignore */ } }
  if (pulled || cc.copies) onChange?.()
  return { pushed, pulled }
}

async function pull(db: AppDB, remote: Remote, t: Tbl, name: string) {
  const row = JSON.parse(await (await remote.read(name)).text())
  if (t === 'files') { const cur = await (db as any).files.get(row.id); row.blob = cur?.blob ?? await remote.read(bname(row.id)) }
  await (db as any)[t].put(row)
}
