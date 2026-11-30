/// <reference lib="webworker" />
/** Semantic search worker, two model tiers picked by the main thread:
 *  small - Xenova/all-MiniLM-L6-v2 (Apache-2.0), q8, ~23 MB, WASM.
 *  large - onnx-community/Qwen3-Embedding-0.6B-ONNX (Apache-2.0), q4f16 ~540 MB on WebGPU
 *          (q8 ~585 MB WASM fallback), plus onnx-community/Qwen3-Reranker-0.6B-ONNX (Apache-2.0)
 *          loaded on demand to re-score the best candidates.
 *  Everything runs on this device; no text leaves it. */
import { pipeline, AutoTokenizer, AutoModelForCausalLM, env } from '@huggingface/transformers'

env.allowLocalModels = false

const MODELS = {
  small: { id: 'Xenova/all-MiniLM-L6-v2', dtype: 'q8', device: 'wasm' },
  large: { id: 'onnx-community/Qwen3-Embedding-0.6B-ONNX', dtype: 'q4f16', device: 'webgpu' },
} as const
const RERANKER = { id: 'onnx-community/Qwen3-Reranker-0.6B-ONNX', dtype: 'q4', device: 'webgpu' } as const

let tier: 'small' | 'large' = 'small'
let ex: any = null
let loading = false
let rrTok: any = null, rrModel: any = null, rrLoading = false, rrFailed = false
const post = (m: any) => (self as any).postMessage(m)

async function load(t: 'small' | 'large') {
  if (ex && tier === t) { post({ type: 'ready', tier }); return }
  if (loading) return
  loading = true; tier = t; ex = null
  const cfg = MODELS[t]
  try {
    const opts: any = {
      dtype: cfg.dtype,
      device: cfg.device,
      progress_callback: (p: any) => {
        if (p.status === 'progress' && p.file?.endsWith?.('.onnx')) post({ type: 'progress', file: p.file, loaded: p.loaded, total: p.total })
      },
    }
    try { ex = await pipeline('feature-extraction', cfg.id, opts) }
    catch (e) {
      // WebGPU or the fancy dtype unavailable: fall back to plain WASM int8
      if (t === 'large') { opts.dtype = 'q8'; opts.device = 'wasm'; ex = await pipeline('feature-extraction', cfg.id, opts) }
      else throw e
    }
    post({ type: 'ready', tier, device: opts.device, dtype: opts.dtype })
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

/* ---------- reranker (large tier, loaded on first use) ---------- */
const RR_SYS = 'Judge whether the Document meets the requirements based on the Query and the Instruct provided. Note that the answer can only be "yes" or "no".'
const rrPrompt = (query: string, doc: string) =>
  `<|im_start|>system\n${RR_SYS}<|im_end|>\n<|im_start|>user\n<Instruct>: Given a search query, retrieve passages that answer the query\n\n<Query>: ${query}\n\n<Document>: ${doc}<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n`

async function ensureReranker(): Promise<boolean> {
  if (rrModel && rrTok) return true
  if (rrLoading || rrFailed) return false
  rrLoading = true
  try {
    post({ type: 'rr-loading' })
    rrTok = await AutoTokenizer.from_pretrained(RERANKER.id)
    rrModel = await AutoModelForCausalLM.from_pretrained(RERANKER.id, {
      dtype: RERANKER.dtype, device: RERANKER.device,
      progress_callback: (p: any) => { if (p.status === 'progress' && p.file?.endsWith?.('.onnx')) post({ type: 'progress', rr: true, loaded: p.loaded, total: p.total }) },
    })
    post({ type: 'rr-ready' })
    return true
  } catch (e: any) { rrFailed = true; post({ type: 'rr-error', message: String(e?.message || e) }); return false }
  finally { rrLoading = false }
}

async function rerank(id: number, query: string, docs: string[]) {
  if (!(await ensureReranker())) { post({ type: 'reranked', id, error: 'reranker unavailable' }); return }
  try {
    const yes = rrTok.convert_tokens_to_ids('yes'), no = rrTok.convert_tokens_to_ids('no')
    const scores: number[] = []
    for (const d of docs) {
      const inputs = rrTok(rrPrompt(query, d.slice(0, 1500)), { truncation: true, max_length: 2048 })
      const out = await rrModel(inputs)
      const seq = out.logits.dims[1], vs = out.logits.dims[2]
      const last = out.logits.data.slice((seq - 1) * vs, seq * vs)
      const eY = Math.exp(last[yes]), eN = Math.exp(last[no])
      scores.push(eY / (eY + eN))
    }
    post({ type: 'reranked', id, scores })
  } catch (e: any) { post({ type: 'reranked', id, error: String(e?.message || e) }) }
}

self.onmessage = (e: MessageEvent) => {
  const m = e.data
  if (m.type === 'load') void load(m.tier === 'large' ? 'large' : 'small')
  else if (m.type === 'embed') void embed(m.id, m.texts)
  else if (m.type === 'rerank') void rerank(m.id, m.query, m.docs)
}
