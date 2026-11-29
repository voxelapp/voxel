import { addFiles, MAX_BYTES, DIR, join } from '../data/files'
import { sharedDb } from '../data/repo'

// Read-only import of an existing Google Drive folder into Files. Nothing in Drive is changed.
const API = 'https://www.googleapis.com/drive/v3'
export interface DFolder { id: string; name: string }
type DFile = { id: string; name: string; mimeType: string; size?: string }
const GAPP = 'application/vnd.google-apps.'
const call = async (tok: string, url: string) => { const r = await fetch(url, { headers: { Authorization: 'Bearer ' + tok } }); if (!r.ok) throw new Error('Drive ' + r.status); return r }
const q = (s: string) => encodeURIComponent(s)

async function children(tok: string, parent: string, where: string): Promise<DFile[]> {
  const out: DFile[] = []; let page = ''
  do {
    const j = await (await call(tok, `${API}/files?q=${q(`'${parent}' in parents and trashed=false and ${where}`)}&pageSize=200&orderBy=name&fields=nextPageToken,files(id,name,mimeType,size)${page ? '&pageToken=' + page : ''}`)).json()
    out.push(...j.files); page = j.nextPageToken ?? ''
  } while (page)
  return out
}
export const listFolders = async (tok: string, parent = 'root'): Promise<DFolder[]> => (await children(tok, parent, `mimeType='${GAPP}folder'`)).map(f => ({ id: f.id, name: f.name }))

export const safeName = (n: string) => n.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled'
/** Google documents have no file bytes, so they come in as PDF. Other Google types are skipped. */
export function plan(f: DFile): { name: string; url: string } | null {
  if (f.mimeType === GAPP + 'folder' || f.mimeType === GAPP + 'shortcut') return null
  if (f.mimeType.startsWith(GAPP)) {
    if (['document', 'spreadsheet', 'presentation', 'drawing'].some(k => f.mimeType === GAPP + k)) return { name: safeName(f.name) + '.pdf', url: `${API}/files/${f.id}/export?mimeType=application%2Fpdf` }
    return null
  }
  return { name: safeName(f.name), url: `${API}/files/${f.id}?alt=media` }
}

export interface Progress { done: number; total: number; skipped: number; current: string }
export async function importFolder(getTok: () => Promise<string>, folder: DFolder, onProgress: (p: Progress) => void, signal?: { cancelled: boolean }) {
  const have = new Set((await sharedDb.files.toArray()).filter(x => !x.deletedAt && x.mime !== DIR).map(x => join(x.path ?? '', x.name)))
  const todo: { f: DFile; rel: string }[] = []
  const walk = async (id: string, rel: string) => {
    for (const c of await children(await getTok(), id, 'true')) {
      if (c.mimeType === GAPP + 'folder') await walk(c.id, join(rel, safeName(c.name)))
      else todo.push({ f: c, rel })
    }
  }
  await walk(folder.id, safeName(folder.name))
  const p: Progress = { done: 0, total: todo.length, skipped: 0, current: '' }
  onProgress({ ...p })
  for (const { f, rel } of todo) {
    if (signal?.cancelled) break
    const pl = plan(f); p.current = f.name
    if (!pl || (f.size && Number(f.size) > MAX_BYTES) || have.has(join(rel, pl.name))) { p.skipped++; p.done++; onProgress({ ...p }); continue }
    try {
      const blob = await (await call(await getTok(), pl.url)).blob()
      const file = new File([blob], pl.name, { type: blob.type || f.mimeType }); (file as any)._rel = join(rel, pl.name)
      await addFiles([file], null)
    } catch { p.skipped++ }
    p.done++; onProgress({ ...p })
  }
  return p
}
