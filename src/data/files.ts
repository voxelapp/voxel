import { useEffect, useState } from 'react'
import { FileRec, uid } from '../shared/types'
import { sharedDb } from './repo'

const bump = () => window.dispatchEvent(new Event('palace-files'))
export const MAX_BYTES = 200 * 1024 * 1024
export async function addFiles(list: File[], itemId: string | null): Promise<FileRec[]> {
  const out: FileRec[] = []
  for (const f of list) {
    if (f.size > MAX_BYTES) continue
    const now = Date.now()
    const rec: FileRec = { id: uid(), itemId, name: f.name, mime: f.type || guessMime(f.name), size: f.size, blob: f, createdAt: now, updatedAt: now, deletedAt: null }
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
  useEffect(() => { const run = () => sharedDb.files.toArray().then(a => setF(a.filter(x => !x.deletedAt).sort((a, b) => b.createdAt - a.createdAt))); run(); window.addEventListener('palace-files', run); return () => window.removeEventListener('palace-files', run) }, [])
  return f
}
export const kind = (m: string) => m === 'application/pdf' ? 'pdf' : m.startsWith('image/') ? 'image' : m.startsWith('audio/') ? 'audio' : m.startsWith('text/') ? 'text' : 'other'
export const size = (n: number) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'
