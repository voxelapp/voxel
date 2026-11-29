import { useEffect, useState } from 'react'
import { FileRec, uid } from '../shared/types'
import { sharedDb } from './repo'

const bump = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('palace-files')) }
export const MAX_BYTES = 200 * 1024 * 1024
export const DIR = 'inode/directory'
export const isDir = (f: FileRec) => f.mime === DIR
export const join = (a: string, b: string) => (a ? a + '/' + b : b)
const rel = (f: File) => ((f as any).webkitRelativePath as string | undefined) || ((f as any)._rel as string | undefined) || ''
export async function addFiles(list: File[], itemId: string | null, dir = ''): Promise<FileRec[]> {
  const out: FileRec[] = []
  for (const f of list) {
    if (f.size > MAX_BYTES) continue
    const now = Date.now()
    const r = rel(f); const parts = r ? r.split('/').slice(0, -1) : []
    const path = [dir, ...parts].filter(Boolean).join('/')
    if (parts.length) await ensureDir(path)
    const rec: FileRec = { id: uid(), itemId, name: f.name, mime: f.type || guessMime(f.name), size: f.size, blob: f, createdAt: now, updatedAt: now, deletedAt: null, path }
    await sharedDb.transaction('rw', sharedDb.files, sharedDb.outbox, async () => { await sharedDb.files.add(rec) })
    out.push(rec)
  }
  bump(); return out
}
export const guessMime = (n: string) => { const e = n.split('.').pop()?.toLowerCase(); return ({ pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', md: 'text/markdown', txt: 'text/plain', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac' } as Record<string, string>)[e || ''] || 'application/octet-stream' }
export const removeFile = async (id: string) => { await sharedDb.files.update(id, { deletedAt: Date.now(), updatedAt: Date.now() }); bump() }
export const linkFile = async (id: string, itemId: string | null) => { await sharedDb.files.update(id, { itemId, updatedAt: Date.now() }); bump() }
export function useFiles(): FileRec[] {
  const [f, setF] = useState<FileRec[]>([])
  useEffect(() => { const run = () => sharedDb.files.toArray().then(a => setF(a.filter(x => !x.deletedAt && x.mime !== DIR).sort((a, b) => b.createdAt - a.createdAt))); run(); window.addEventListener('palace-files', run); return () => window.removeEventListener('palace-files', run) }, [])
  return f
}
export const kind = (m: string) => m === 'application/pdf' ? 'pdf' : m.startsWith('image/') ? 'image' : m.startsWith('audio/') ? 'audio' : m.startsWith('text/') ? 'text' : 'other'
export const size = (n: number) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'

export async function ensureDir(path: string) {
  const all = await sharedDb.files.toArray(); const have = new Set(all.filter(x => !x.deletedAt && x.mime === DIR).map(x => join(x.path ?? '', x.name)))
  const segs = path.split('/').filter(Boolean); let cur = ''
  for (const s of segs) { const next = join(cur, s); if (!have.has(next)) { const now = Date.now(); await sharedDb.files.add({ id: uid(), itemId: null, name: s, mime: DIR, size: 0, blob: new Blob([]), createdAt: now, updatedAt: now, deletedAt: null, path: cur }); have.add(next) } cur = next }
  bump()
}
export const makeDir = async (parent: string, name: string) => { const n = name.replace(/[\\/]/g, ' ').trim(); if (!n) return; await ensureDir(join(parent, n)) }
export async function renameDir(d: FileRec, name: string) {
  const n = name.replace(/[\\/]/g, ' ').trim(); if (!n || n === d.name) return
  const from = join(d.path ?? '', d.name), to = join(d.path ?? '', n); const now = Date.now()
  const all = await sharedDb.files.toArray()
  for (const x of all) if (!x.deletedAt && x.id !== d.id) { const p = x.path ?? ''; if (p === from || p.startsWith(from + '/')) await sharedDb.files.update(x.id, { path: to + p.slice(from.length), updatedAt: now }) }
  await sharedDb.files.update(d.id, { name: n, updatedAt: now }); bump()
}
export async function removeDir(d: FileRec) {
  const from = join(d.path ?? '', d.name); const now = Date.now(); const all = await sharedDb.files.toArray()
  for (const x of all) if (!x.deletedAt) { const p = x.path ?? ''; if (x.id === d.id || p === from || p.startsWith(from + '/')) await sharedDb.files.update(x.id, { deletedAt: now, updatedAt: now }) }
  bump()
}
export async function moveTo(id: string, dir: string) {
  const x = await sharedDb.files.get(id); if (!x) return
  if (x.mime === DIR) { const from = join(x.path ?? '', x.name); if (dir === from || dir.startsWith(from + '/') || (x.path ?? '') === dir) return
    const to = join(dir, x.name); const now = Date.now(); const all = await sharedDb.files.toArray()
    for (const y of all) if (!y.deletedAt && y.id !== id) { const p = y.path ?? ''; if (p === from || p.startsWith(from + '/')) await sharedDb.files.update(y.id, { path: to + p.slice(from.length), updatedAt: now }) }
    await sharedDb.files.update(id, { path: dir, updatedAt: now })
  } else await sharedDb.files.update(id, { path: dir, updatedAt: Date.now() })
  bump()
}
export function useFolders(): FileRec[] {
  const [f, setF] = useState<FileRec[]>([])
  useEffect(() => { const run = () => sharedDb.files.toArray().then(a => setF(a.filter(x => !x.deletedAt && x.mime === DIR).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })))); run(); window.addEventListener('palace-files', run); return () => window.removeEventListener('palace-files', run) }, [])
  return f
}
