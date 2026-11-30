import { sget, sset } from '../sync/settingkeys'

export interface AiCfg { provider: 'opencode' | 'custom'; baseUrl: string; model: string; key: string; headers: Record<string, string> }
/* Device-only on purpose: the key never joins SETTING_KEYS, never syncs, never logs. */
const KEY = 'voxel.ai.cfg'
export const AI_PROVIDERS = {
  opencode: { label: 'OpenCode Go', baseUrl: 'https://opencode.ai/inference/openai/v1', model: 'kimi-k3', hint: 'Paste a personal API key from the OpenCode Console. Go covers chat models like Kimi, GLM and MiniMax.' },
  custom: { label: 'OpenAI-compatible', baseUrl: '', model: '', hint: 'Any endpoint that speaks /chat/completions: a gateway, a proxy, or a local server.' },
} as const
const DEFAULTS: AiCfg = { provider: 'opencode', baseUrl: AI_PROVIDERS.opencode.baseUrl, model: AI_PROVIDERS.opencode.model, key: '', headers: {} }
export function aiCfg(): AiCfg {
  try { const c = { ...DEFAULTS, ...JSON.parse(sget(KEY) || '{}') }; c.headers = c.headers && typeof c.headers === 'object' ? c.headers : {}; return c } catch { return { ...DEFAULTS } }
}
export function saveAiCfg(p: Partial<AiCfg>) { const c = { ...aiCfg(), ...p }; if (p.provider && !('baseUrl' in p)) c.baseUrl = AI_PROVIDERS[p.provider].baseUrl; if (p.provider && !('model' in p)) c.model = AI_PROVIDERS[p.provider].model; sset(KEY, JSON.stringify(c)) }
export const aiReady = () => !!aiCfg().key.trim()

export interface Msg { role: 'system' | 'user' | 'assistant'; content: string }
export async function aiChat(messages: Msg[], maxTokens = 1400): Promise<string> {
  const c = aiCfg(); if (!c.key.trim()) throw new Error('no-key')
  const r = await fetch(c.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.key.trim(), ...c.headers },
    body: JSON.stringify({ model: c.model || 'kimi-k3', messages, max_tokens: maxTokens }),
  })
  if (!r.ok) {
    const t = await r.text().catch(() => '')
    if (r.status === 401 || r.status === 403) throw new Error('The key was rejected (' + r.status + '). Check it in Settings, and that the model is available to your plan.')
    if (r.status === 429) throw new Error('Rate limited. Try again in a moment.')
    throw new Error('Request failed (' + r.status + ')' + (t ? ': ' + t.slice(0, 160) : ''))
  }
  const j = await r.json()
  const out = j?.choices?.[0]?.message?.content
  if (typeof out !== 'string' || !out.trim()) throw new Error('The model returned an empty answer.')
  return out.trim()
}
export async function aiModels(): Promise<string[]> {
  const c = aiCfg(); if (!c.key.trim()) return []
  const r = await fetch(c.baseUrl.replace(/\/+$/, '') + '/models', { headers: { authorization: 'Bearer ' + c.key.trim(), ...c.headers } })
  if (!r.ok) throw new Error(String(r.status))
  const j = await r.json()
  return ((j?.data ?? []) as { id?: string }[]).map(m => m.id || '').filter(Boolean).sort()
}
