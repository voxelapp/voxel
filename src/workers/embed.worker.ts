/// <reference lib="webworker" />
/** Semantic search worker: loads a small local embedding model and turns text into vectors.
 *  Model: Xenova/all-MiniLM-L6-v2 (Apache-2.0), q8 quantized, ~23 MB, downloaded once and cached by the browser.
 *  Everything runs on this device; no text leaves it. */
import { pipeline, env } from '@huggingface/transformers'

env.allowLocalModels = false

let ex: any = null
let loading = false
const post = (m: any) => (self as any).postMessage(m)

async function load() {
  if (ex || loading) return
  loading = true
  try {
    ex = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
      dtype: 'q8',
      progress_callback: (p: any) => {
        if (p.status === 'progress' && p.file?.endsWith?.('.onnx')) post({ type: 'progress', loaded: p.loaded, total: p.total })
      },
    })
    post({ type: 'ready' })
  } catch (e: any) {
    post({ type: 'error', message: String(e?.message || e) })
  } finally { loading = false }
}

async function embed(id: number, texts: string[]) {
  if (!ex) { post({ type: 'vectors', id, error: 'not ready' }); return }
  try {
    const out: number[][] = []
    for (const t of texts) {
      const r = await ex([t.slice(0, 2000)], { pooling: 'mean', normalize: true })
      out.push(r.tolist()[0])
    }
    post({ type: 'vectors', id, vectors: out })
  } catch (e: any) { post({ type: 'vectors', id, error: String(e?.message || e) }) }
}

self.onmessage = (e: MessageEvent) => {
  const m = e.data
  if (m.type === 'load') void load()
  else if (m.type === 'embed') void embed(m.id, m.texts)
}
