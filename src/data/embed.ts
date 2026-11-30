import { useEffect } from 'react'
import { passageDb, searchPassages, type Hit, type Passage } from './passages'
import { sharedDb } from './repo'

/** Semantic recall over the local PDF passage index. Opt-in: the first enable downloads a 23 MB
 *  embedding model (Xenova/all-MiniLM-L6-v2, Apache-2.0) that runs fully on this device.
 *  Vectors live beside the passage index in IndexedDB. Nothing is uploaded. */

const PREF = 'voxel-embed'
export const embedPref = () => typeof localStorage !== 'undefined' && localStorage.getItem(PREF) === '1'

export interface EmbedState { status: 'off' | 'downloading' | 'loading' | 'ready' | 'error'; progress: number; vectors: number; error?: string }
export const embedState: EmbedState = { status: embedPref() ? 'loading' : 'off', progress: 0, vectors: 0 }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(f => f())
const setState = (p: Partial<EmbedState>) => { Object.assign(embedState, p); emit() }
export const onEmbedState = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

/* ---------- worker client ---------- */
let worker: Worker | null = null
let seq = 0
const pending = new Map<number, { res: (v: number[][]) => void; rej: (e: Error) => void }>()

function ensureWorker(): Worker {
  if (worker) return worker
  worker = new Worker(new URL('../workers/embed.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e: MessageEvent) => {
    const m = e.data
    if (m.type === 'progress') setState({ status: 'downloading', progress: m.total ? m.loaded / m.total : 0 })
    else if (m.type === 'ready') setState({ status: 'ready', progress: 1 })
    else if (m.type === 'error') setState({ status: 'error', error: m.message })
    else if (m.type === 'vectors') {
      const p = pending.get(m.id); pending.delete(m.id)
      if (!p) return
      if (m.error) p.rej(new Error(m.error)); else p.res(m.vectors)
    }
  }
  worker.onerror = () => setState({ status: 'error', error: 'worker failed' })
  return worker
}

function embedTexts(texts: string[]): Promise<number[][]> {
  return new Promise((res, rej) => {
    const id = ++seq; pending.set(id, { res, rej })
    ensureWorker().postMessage({ type: 'embed', id, texts })
  })
}

/* ---------- chunking ---------- */
/** Split a page into paragraph-ish chunks of at most ~900 chars so one vector covers one idea. */
export function chunkText(text: string, max = 900): string[] {
  const paras = text.split(/\n+/).map(p => p.trim()).filter(Boolean)
  const out: string[] = []; let cur = ''
  for (const p of paras) {
    if (cur && cur.length + p.length > max) { out.push(cur); cur = '' }
    if (p.length > max) { if (cur) { out.push(cur); cur = '' } for (let i = 0; i < p.length; i += max) out.push(p.slice(i, i + max)); continue }
    cur = cur ? cur + '\n' + p : p
  }
  if (cur) out.push(cur)
  return out.length ? out : [text.slice(0, max)]
}

/* ---------- vector index ---------- */
export interface Vec { id: string; fileId: string; page: number; v: Float32Array }
let indexing = false

/** Embed every passage that has no vectors yet. Safe to call repeatedly. */
export async function indexVectors(): Promise<void> {
  if (indexing || !embedPref() || typeof indexedDB === 'undefined') return
  if (embedState.status !== 'ready') return
  indexing = true
  try {
    const db = passageDb()
    const have = new Set((await db.vecs.toArray()).map(v => v.id.split('#')[0]))
    const missing = (await db.passages.toArray()).filter(p => !have.has(p.id))
    for (const p of missing) {
      try {
        const chunks = chunkText(p.text)
        const vecs = await embedTexts(chunks)
        const rows: Vec[] = chunks.map((c, i) => ({ id: p.id + '#' + i, fileId: p.fileId, page: p.page, v: new Float32Array(vecs[i]) }))
        await db.vecs.bulkPut(rows)
        setState({ vectors: embedState.vectors + rows.length })
      } catch { /* leave this passage for the next run */ }
      await new Promise(r => setTimeout(r, 0))
    }
    if (!missing.length) setState({ vectors: await db.vecs.count() })
  } finally { indexing = false }
}

/** Drop vectors for passages that were re-indexed or removed. */
export async function pruneVectors(fileId: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  await passageDb().vecs.where('fileId').equals(fileId).delete()
}

/* ---------- hybrid search ---------- */
const dot = (a: Float32Array, b: number[]) => { let s = 0; for (let i = 0; i < b.length; i++) s += a[i] * b[i]; return s }

/** Keyword + meaning search. Falls back to plain keyword search when semantic search is off or not ready. */
export async function searchAll(query: string, limit = 5): Promise<Hit[]> {
  const kw = await searchPassages(query, limit * 2)
  if (!embedPref() || embedState.status !== 'ready') return kw.slice(0, limit)
  try {
    const [qv] = await embedTexts([query])
    const names = new Map((await sharedDb.files.toArray()).filter(f => !f.deletedAt).map(f => [f.id, f.name]))
    const best = new Map<string, { fileId: string; page: number; c: number; idx: number }>()
    await passageDb().vecs.each(v => {
      if (!names.has(v.fileId)) return
      const c = dot(v.v, qv); const k = v.fileId + ':' + v.page
      const b = best.get(k); if (!b || c > b.c) best.set(k, { fileId: v.fileId, page: v.page, c, idx: +(v.id.split('#')[1] || 0) })
    })
    const top = [...best.values()].filter(x => x.c >= 0.15).sort((a, b) => b.c - a.c).slice(0, 3)
    const byKey = new Map<string, Hit>()
    for (const h of kw) byKey.set(h.fileId + ':' + h.page, h)
    for (const s of top) {
      const k = s.fileId + ':' + s.page
      const ex = byKey.get(k)
      const score = (s.c - 0.15) * 30
      if (ex) ex.score += score
      else {
        const pg = await passageDb().passages.get(s.fileId + ':' + s.page)
        const anchor = pg ? (chunkText(pg.text)[s.idx] ?? pg.text).replace(/\s+/g, ' ').split(' ').slice(0, 7).join(' ') : undefined
        byKey.set(k, { fileId: s.fileId, page: s.page, score, text: pg?.text ?? '', name: names.get(s.fileId)!, anchor })
      }
    }
    return [...byKey.values()].sort((a, b) => b.score - a.score).slice(0, limit)
  } catch { return kw.slice(0, limit) }
}

/* ---------- wiring ---------- */
if (typeof window !== 'undefined') (window as any).vxSem = { searchAll, embedState }
export function setEmbedPref(on: boolean) {
  localStorage.setItem(PREF, on ? '1' : '0')
  if (on) { setState({ status: 'loading', progress: 0 }); ensureWorker().postMessage({ type: 'load' }) }
  else setState({ status: 'off', progress: 0 })
}

/** Mount once, next to usePassageIndex. Loads the model when enabled and indexes vectors after each passage pass. */
export function useEmbedIndex() {
  useEffect(() => {
    if (!embedPref()) return
    ensureWorker().postMessage({ type: 'load' })
    const t = setInterval(() => { if (embedState.status === 'ready') void indexVectors().catch(() => {}) }, 15000)
    const on = () => { if (embedState.status === 'ready') setTimeout(() => void indexVectors().catch(() => {}), 2000) }
    window.addEventListener('voxel-passages', on)
    return () => { clearInterval(t); window.removeEventListener('voxel-passages', on) }
  }, [])
}
