import { useEffect } from 'react'
import { passageDb, searchPassages, type Hit } from './passages'
import { sharedDb } from './repo'

/** Semantic recall over the local PDF passage index. Opt-in. Two on-device model tiers:
 *  small - all-MiniLM-L6-v2 (~23 MB, Apache-2.0), WASM, works anywhere.
 *  large - Qwen3-Embedding-0.6B (~540 MB, Apache-2.0) on WebGPU plus a Qwen3-Reranker-0.6B
 *          (~950 MB) that re-scores the best candidates. Picked automatically by hardware.
 *  Vectors live beside the passage index in IndexedDB. Nothing is uploaded. */

export type Tier = 'auto' | 'small' | 'large' | 'off'
const PREF = 'voxel-embed-tier'
const OLD = 'voxel-embed'
export const embedPref = (): Tier => {
  if (typeof localStorage === 'undefined') return 'off'
  const v = localStorage.getItem(PREF)
  if (v === 'auto' || v === 'small' || v === 'large' || v === 'off') return v
  if (localStorage.getItem(OLD) === '1') { localStorage.setItem(PREF, 'auto'); return 'auto' }
  if (localStorage.getItem(OLD) === '0') { localStorage.setItem(PREF, 'off'); return 'off' }
  return 'off'
}

const isAndroid = () => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
/** Resolve 'auto' to a concrete tier from what this machine can do. Android stays off:
 *  the phone uses results synced from the desktop instead of running models itself. */
export function resolveTier(p: Tier = embedPref()): 'small' | 'large' | 'off' {
  if (p === 'off' || isAndroid()) return 'off'
  if (p === 'small' || p === 'large') return p
  const mem = (navigator as any).deviceMemory as number | undefined
  if ((navigator as any).gpu && (mem === undefined || mem >= 8)) return 'large'
  if (mem !== undefined && mem <= 2) return 'off'
  return 'small'
}

export type ModelKey = 'minilm' | 'qwen'
export const MODEL_LABEL: Record<ModelKey, string> = { minilm: 'MiniLM (23 MB)', qwen: 'Qwen3 0.6B (540 MB) + reranker (950 MB)' }
const tierModel = (t: 'small' | 'large'): ModelKey => t === 'large' ? 'qwen' : 'minilm'

export interface EmbedState { status: 'off' | 'downloading' | 'loading' | 'ready' | 'error'; progress: number; vectors: number; tier: Tier; active: 'small' | 'large' | 'off'; rr: 'idle' | 'downloading' | 'ready' | 'error'; error?: string }
const t0 = resolveTier()
export const embedState: EmbedState = { status: t0 === 'off' ? 'off' : 'loading', progress: 0, vectors: 0, tier: embedPref(), active: t0, rr: 'idle' }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(f => f())
const setState = (p: Partial<EmbedState>) => { Object.assign(embedState, p); emit() }
export const onEmbedState = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

/* ---------- worker client ---------- */
let worker: Worker | null = null
let seq = 0
type VecReq = { res: (v: number[][]) => void; rej: (e: Error) => void }
type RrReq = { res: (v: number[]) => void; rej: (e: Error) => void }
const pending = new Map<number, VecReq>()
const pendingRr = new Map<number, RrReq>()

function ensureWorker(): Worker {
  if (worker) return worker
  worker = new Worker(new URL('../workers/embed.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e: MessageEvent) => {
    const m = e.data
    if (m.type === 'progress') setState(m.rr ? { rr: 'downloading' } : { status: 'downloading', progress: m.total ? m.loaded / m.total : 0, ...(m.file ? { file: m.file } : {}) } as any)
    else if (m.type === 'ready') setState({ status: 'ready', progress: 1 })
    else if (m.type === 'error') {
      // Auto tier on a machine that could not actually run the large model: drop to small instead of failing.
      if (embedState.tier === 'auto' && embedState.active === 'large') {
        setState({ active: 'small', status: 'loading', progress: 0, error: undefined })
        worker?.postMessage({ type: 'load', tier: 'small' })
      } else setState({ status: 'error', error: m.message })
    }
    else if (m.type === 'rr-ready') setState({ rr: 'ready' })
    else if (m.type === 'rr-error') setState({ rr: 'error' })
    else if (m.type === 'vectors') {
      const p = pending.get(m.id); pending.delete(m.id); if (!p) return
      if (m.error) p.rej(new Error(m.error)); else p.res(m.vectors)
    } else if (m.type === 'reranked') {
      const p = pendingRr.get(m.id); pendingRr.delete(m.id); if (!p) return
      if (m.error) p.rej(new Error(m.error)); else p.res(m.scores)
    }
  }
  worker.onerror = () => setState({ status: 'error', error: 'worker failed' })
  return worker
}

function embedTexts(texts: string[]): Promise<number[][]> {
  return new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ensureWorker().postMessage({ type: 'embed', id, texts }) })
}
function rerankDocs(query: string, docs: string[]): Promise<number[]> {
  return new Promise((res, rej) => { const id = ++seq; pendingRr.set(id, { res, rej }); ensureWorker().postMessage({ type: 'rerank', id, query, docs }) })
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

/** Embed every passage that has no vectors for the active model yet. Safe to call repeatedly. */
export async function indexVectors(): Promise<void> {
  const active = resolveTier()
  if (indexing || active === 'off' || typeof indexedDB === 'undefined') return
  if (embedState.status !== 'ready') return
  const mk = tierModel(active)
  indexing = true
  try {
    const db = passageDb()
    const have = new Set((await db.vecs.toArray()).map(v => v.id.split('#')[0]).filter(k => k.startsWith(mk + ':')))
    const missing = (await db.passages.toArray()).filter(p => !have.has(mk + ':' + p.id))
    for (const p of missing) {
      try {
        const chunks = chunkText(p.text)
        const vecs = await embedTexts(chunks)
        const rows: Vec[] = chunks.map((c, i) => ({ id: mk + ':' + p.id + '#' + i, fileId: p.fileId, page: p.page, v: new Float32Array(vecs[i]) }))
        await db.vecs.bulkPut(rows)
        setState({ vectors: embedState.vectors + rows.length })
      } catch { /* leave this passage for the next run */ }
      await new Promise(r => setTimeout(r, 0))
    }
    if (!missing.length) {
      // one-time cleanup: vectors written before model tiers existed have no model prefix
      await db.vecs.filter(v => !v.id.startsWith('minilm:') && !v.id.startsWith('qwen:')).delete()
      setState({ vectors: await db.vecs.count() })
    }
  } finally { indexing = false }
}

/** Drop vectors for passages that were re-indexed or removed. */
export async function pruneVectors(fileId: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  await passageDb().vecs.where('fileId').equals(fileId).delete()
}

/** Drop every vector (used when clearing the index from settings). */
export async function clearVectors(): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  await passageDb().vecs.clear()
  setState({ vectors: 0 })
}

/* ---------- hybrid search ---------- */
const dot = (a: Float32Array, b: number[]) => { let s = 0; for (let i = 0; i < b.length; i++) s += a[i] * b[i]; return s }

/** Keyword + meaning search. Falls back to plain keyword search when semantic search is off or not ready. */
export async function searchAll(query: string, limit = 5): Promise<Hit[]> {
  const kw = await searchPassages(query, limit * 2)
  const active = resolveTier()
  if (active === 'off' || embedState.status !== 'ready') return kw.slice(0, limit)
  const mk = tierModel(active)
  try {
    const [qv] = await embedTexts([query])
    const names = new Map((await sharedDb.files.toArray()).filter(f => !f.deletedAt).map(f => [f.id, f.name]))
    const best = new Map<string, { fileId: string; page: number; c: number; idx: number }>()
    await passageDb().vecs.each(v => {
      if (!v.id.startsWith(mk + ':') || !names.has(v.fileId)) return
      const c = dot(v.v, qv); const k = v.fileId + ':' + v.page
      const b = best.get(k); if (!b || c > b.c) best.set(k, { fileId: v.fileId, page: v.page, c, idx: +(v.id.split('#')[1] || 0) })
    })
    let top = [...best.values()].filter(x => x.c >= 0.15).sort((a, b) => b.c - a.c)
    // Large tier: re-score the best candidates with the cross-encoder reranker.
    if (active === 'large' && top.length > 3) {
      try {
        const cand = top.slice(0, 20)
        const docs = await Promise.all(cand.map(async x => ((await passageDb().passages.get(x.fileId + ':' + x.page))?.text || '').slice(0, 1500)))
        const scores = await rerankDocs(query, docs)
        top = cand.map((x, i) => ({ ...x, c: 0.15 + (scores[i] ?? 0) })).sort((a, b) => b.c - a.c)
      } catch { /* reranker unavailable: keep embedding order */ }
    }
    top = top.slice(0, 3)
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
if (typeof window !== 'undefined') (window as any).vxSem = { searchAll, embedState, resolveTier }
export function setEmbedPref(t: Tier) {
  localStorage.setItem(PREF, t)
  const active = resolveTier(t)
  setState({ tier: t, active })
  if (active === 'off') setState({ status: 'off', progress: 0 })
  else { setState({ status: 'loading', progress: 0 }); ensureWorker().postMessage({ type: 'load', tier: active }) }
}

/** Mount once, next to usePassageIndex. Loads the model when enabled and indexes vectors after each passage pass. */
export function useEmbedIndex() {
  useEffect(() => {
    const active = resolveTier()
    if (active === 'off') return
    ensureWorker().postMessage({ type: 'load', tier: active })
    const t = setInterval(() => { if (embedState.status === 'ready') void indexVectors().catch(() => {}) }, 15000)
    const on = () => { if (embedState.status === 'ready') setTimeout(() => void indexVectors().catch(() => {}), 2000) }
    window.addEventListener('voxel-passages', on)
    return () => { clearInterval(t); window.removeEventListener('voxel-passages', on) }
  }, [])
}
