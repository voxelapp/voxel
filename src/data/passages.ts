import { useEffect } from 'react'
import Dexie from 'dexie'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { sharedDb } from './repo'

/** Passage search over imported PDFs. Text is read per page on this device and kept in a small local index. Nothing is uploaded. */
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
export interface Passage { id: string; fileId: string; page: number; text: string }
interface Done { fileId: string; stamp: number; pages: number }
class PDb extends Dexie { passages!: Dexie.Table<Passage, string>; done!: Dexie.Table<Done, string>; vecs!: Dexie.Table<{ id: string; fileId: string; page: number; v: Float32Array }, string>; constructor() { super('voxel-passages'); this.version(1).stores({ passages: 'id, fileId', done: 'fileId' }); this.version(2).stores({ passages: 'id, fileId', done: 'fileId', vecs: 'id, fileId' }) } }
let db: PDb | null = null
const get = () => db ??= new PDb()
export const passageDb = get

export const normalize = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const osa = (a: string, b: string) => {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1) }
  return d[a.length][b.length]
}
/** How well one query word matches a word in a passage: 1 exact, .8 starts with, .6 one slip (two for long words), else 0. */
export function wordScore(q: string, w: string): number {
  if (q === w) return 1
  if (q.length >= 3 && w.startsWith(q)) return .8
  if (q.length >= 4 && w.length >= 4) { const allow = q.length >= 8 ? 2 : 1; if (Math.abs(q.length - w.length) <= allow && osa(q, w) <= allow) return .6; if (w.length > q.length && osa(q, w.slice(0, q.length)) <= 1 && q.length >= 5) return .5 }
  return 0
}
/** Score a passage for a query. Every query word has to match something. Words close together and in order score higher. */
export function scorePassage(query: string, text: string): number {
  const qw = normalize(query).split(' ').filter(w => w.length > 1 || /\d/.test(w)); if (!qw.length) return 0
  const words = normalize(text).split(' '); const set = [...new Set(words)]; let total = 0
  for (const q of qw) { let best = 0; for (const w of set) { const s = wordScore(q, w); if (s > best) best = s; if (best === 1) break } if (!best) return 0; total += best }
  const nq = normalize(query); const phrase = qw.length > 1 && normalize(text).includes(nq) ? qw.length * .7 : 0
  return total / qw.length * 10 + phrase
}
export function snippet(text: string, query: string, len = 130): string {
  const flat = text.replace(/\s+/g, ' ').trim(); const qw = normalize(query).split(' ').filter(Boolean)
  let at = -1; const low = flat.toLowerCase(); for (const q of qw) { const i = low.indexOf(q); if (i >= 0 && (at < 0 || i < at)) at = i }
  if (at < 0) { const ws = flat.split(' '); for (const q of qw) { const k = ws.findIndex(w => wordScore(q, normalize(w)) > 0); if (k >= 0) { at = ws.slice(0, k).join(' ').length; break } } }
  const s = Math.max(0, at - 40); const out = flat.slice(s, s + len); return (s > 0 ? '…' : '') + out + (s + len < flat.length ? '…' : '')
}

let running = false
export const indexState = { files: 0, done: 0, pages: 0 }
/** Reads any PDF that has no passages yet, one file at a time, a page at a time, yielding between pages. */
export async function indexNew(): Promise<void> {
  if (running || typeof indexedDB === 'undefined') return; running = true
  try {
    const files = (await sharedDb.files.toArray()).filter(f => !f.deletedAt && f.mime === 'application/pdf' && f.blob)
    const have = new Map((await get().done.toArray()).map(d => [d.fileId, d])); const live = new Set(files.map(f => f.id))
    for (const [id] of have) if (!live.has(id)) { await get().passages.where('fileId').equals(id).delete(); await get().vecs.where('fileId').equals(id).delete(); await get().done.delete(id) }
    const todo = files.filter(f => have.get(f.id)?.stamp !== f.updatedAt)
    indexState.files = files.length; indexState.done = files.length - todo.length
    for (const f of todo) {
      try {
        const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.blob.arrayBuffer()) }).promise; const rows: Passage[] = []
        for (let n = 1; n <= Math.min(doc.numPages, 1500); n++) { const pg = await doc.getPage(n); const tc = await pg.getTextContent(); const text = tc.items.map((i: any) => i.str + (i.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim(); if (text.length > 20) rows.push({ id: f.id + ':' + n, fileId: f.id, page: n, text: text.slice(0, 6000) }); pg.cleanup(); if (n % 8 === 0) await new Promise(r => setTimeout(r, 0)) }
        await get().passages.where('fileId').equals(f.id).delete(); await get().vecs.where('fileId').equals(f.id).delete(); await get().passages.bulkPut(rows); await get().done.put({ fileId: f.id, stamp: f.updatedAt, pages: doc.numPages }); await (doc as any).destroy?.(); indexState.pages += rows.length
      } catch { await get().done.put({ fileId: f.id, stamp: f.updatedAt, pages: -1 }) }
      indexState.done++; await new Promise(r => setTimeout(r, 50))
    }
    window.dispatchEvent(new Event('voxel-passages'))
  } finally { running = false }
}

export interface Hit { fileId: string; page: number; score: number; text: string; name: string; anchor?: string }
export async function searchPassages(query: string, limit = 5): Promise<Hit[]> {
  const q = query.trim(); if (q.length < 3 || typeof indexedDB === 'undefined') return []
  const names = new Map((await sharedDb.files.toArray()).filter(f => !f.deletedAt).map(f => [f.id, f.name])); const out: Hit[] = []
  await get().passages.each(p => { if (!names.has(p.fileId)) return; const s = scorePassage(q, p.text); if (s > 0) out.push({ fileId: p.fileId, page: p.page, score: s, text: p.text, name: names.get(p.fileId)! }) })
  return out.sort((a, b) => b.score - a.score).slice(0, limit)
}

/** Mount once. Starts a few seconds after launch, and again a few seconds after the files change. */
export function usePassageIndex() {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined; const kick = (ms: number) => { clearTimeout(t); t = setTimeout(() => { void indexNew().catch(() => {}) }, ms) }
    const on = () => kick(3000); kick(6000); window.addEventListener('palace-files', on); return () => { clearTimeout(t); window.removeEventListener('palace-files', on) }
  }, [])
}
