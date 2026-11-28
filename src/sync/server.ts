import { Remote, RemoteEntry } from './engine'

// Sync server remote + optional end-to-end encryption (AES-GCM, key from passphrase via PBKDF2).
// With a passphrase the server only stores ciphertext; names and versions stay readable.
const SALT = new TextEncoder().encode('slate-sync-v1')
async function keyFor(pass: string) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: SALT, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
async function enc(k: CryptoKey, data: Blob): Promise<Blob> { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, await data.arrayBuffer()); return new Blob([iv, ct]) }
async function dec(k: CryptoKey, data: Blob): Promise<Blob> { const b = new Uint8Array(await data.arrayBuffer()); return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))]) }

export interface ServerCfg { url: string; token: string; passphrase?: string }
export const normUrl = (u: string) => u.trim().replace(/\/+$/, '')
export function serverRemote(cfg: ServerCfg): Remote {
  const base = normUrl(cfg.url); const key = cfg.passphrase ? keyFor(cfg.passphrase) : null
  const call = async (path: string, init: RequestInit = {}) => {
    const r = await fetch(base + path, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + cfg.token } })
    if (!r.ok) throw new Error(r.status === 401 ? 'Server rejected the token' : 'Server ' + r.status)
    return r
  }
  return {
    async list(): Promise<RemoteEntry[]> { return (await (await call('/v1/list')).json()).items },
    async read(name) { const b = await (await call('/v1/blob/' + encodeURIComponent(name))).blob(); return key ? dec(await key, b) : b },
    async write(name, data, u) { await call('/v1/blob/' + encodeURIComponent(name), { method: 'PUT', headers: { 'X-Slate-Version': String(u) }, body: key ? await enc(await key, data) : data }) },
  }
}
export async function testServer(cfg: ServerCfg): Promise<{ ok: boolean; error?: string }> {
  try {
    const h = await fetch(normUrl(cfg.url) + '/health'); if (!h.ok) return { ok: false, error: 'Not a sync server' }
    await serverRemote(cfg).list(); return { ok: true }
  } catch (e: any) { return { ok: false, error: e.message === 'Failed to fetch' ? 'Cannot reach the server' : e.message } }
}
