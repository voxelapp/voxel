import { sharedDb } from './repo'

const TABLES = ['wings', 'cals', 'items', 'events', 'time', 'files', 'decks', 'cards', 'reviews'] as const
const upd = (r: any): number => r.updatedAt ?? r.createdAt ?? 0
const toB64 = (b: Blob) => new Promise<string>((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1] ?? ''); f.onerror = () => rej(f.error); f.readAsDataURL(b) })
const fromB64 = (s: string, type: string) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type }) }
const lsKeys = () => Object.keys(localStorage).filter(k => /^(slate|voxel)/i.test(k) && !/^slate\.sync\./.test(k))

/** Everything in the app as one JSON file: all tables, file attachments and local settings. */
export async function exportBackup(): Promise<{ count: number }> {
  const data: Record<string, any[]> = {}; let count = 0
  for (const t of TABLES) {
    const rows: any[] = await (sharedDb as any)[t].toArray()
    data[t] = t === 'files' ? await Promise.all(rows.map(async ({ blob, ...m }) => ({ ...m, blob: blob ? await toB64(blob) : null, mime: blob?.type ?? '' }))) : rows
    count += rows.length
  }
  try { localStorage.setItem('voxel-lastbackup', String(Date.now())) } catch { /* ignore */ }
  const settings: Record<string, string> = {}; for (const k of lsKeys()) settings[k] = localStorage.getItem(k) ?? ''
  const out = new Blob([JSON.stringify({ app: 'voxel-backup', v: 1, at: Date.now(), data, settings })], { type: 'application/json' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(out)
  a.download = `voxel-backup-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  return { count }
}

/** Merge a backup into this device. The newer edit of each record wins, nothing is deleted. */
export async function importBackup(file: File): Promise<{ added: number; updated: number }> {
  let j: any; try { j = JSON.parse(await file.text()) } catch { throw new Error('That file is not a Voxel backup.') }
  if (j?.app !== 'voxel-backup' || !j.data) throw new Error('That file is not a Voxel backup.')
  let added = 0, updated = 0
  for (const t of TABLES) {
    const tbl = (sharedDb as any)[t]
    for (const row of (j.data[t] ?? []) as any[]) {
      const cur = await tbl.get(row.id)
      if (cur && upd(cur) >= upd(row)) continue
      let r = row
      if (t === 'files') { const { blob, mime, ...m } = row; r = { ...m, blob: blob ? fromB64(blob, mime || 'application/octet-stream') : undefined } }
      await tbl.put(r); cur ? updated++ : added++
    }
  }
  for (const [k, v] of Object.entries(j.settings ?? {})) if (/^(slate|voxel)/i.test(k) && localStorage.getItem(k) == null) localStorage.setItem(k, String(v))
  if (typeof window !== 'undefined') ['palace-files', 'palace-time', 'palace-events', 'palace-tracks', 'palace-synced'].forEach(n => window.dispatchEvent(new Event(n)))
  return { added, updated }
}
