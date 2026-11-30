// Voxel sync on Cloudflare Workers + D1. Same API as server/server.mjs, so the app needs no changes.
// The app resolves conflicts; this only stores named blobs per token. D1 rows are capped at 2 MB,
// so single blobs above LIMIT are refused (attachments that large need object storage).
import { handleMcp, manage } from './mcp.js'
import { route as roomRoute, d1Store } from './rooms.js'
import { authRoute, resolveNs } from './auth.js'
import { adminRoute } from './admin.js'
const LIMIT = 60_000_000
const CH = 900_000
const NAME = /^[A-Za-z0-9._-]{1,200}$/
const MAX_NS_BYTES = 400 * 1024 * 1024
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('')

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PUT,DELETE,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Authorization,Content-Type,X-Slate-Version', 'Access-Control-Max-Age': '86400' }
    const send = (code, body, type = 'application/json') => new Response(code === 204 ? null : (typeof body === 'string' || body instanceof ArrayBuffer ? body : JSON.stringify(body)), { status: code, headers: { ...cors, 'Content-Type': type } })
    if (req.method === 'OPTIONS') return send(204, '')
    const url = new URL(req.url)
    if (url.pathname === '/' || url.pathname === '/health') return send(200, { ok: true, service: 'slate-sync', version: 1 })
    try {
      if (url.pathname.startsWith('/v1/room/')) {
        const raw = await req.text(); if (raw.length > 4096) return send(413, { error: 'too-large' })
        let b = {}; try { b = raw ? JSON.parse(raw) : {} } catch { return send(400, { error: 'bad-json' }) }
        const r = await roomRoute(d1Store(env.DB), req.method, url.pathname, b); if (r) return send(r.code, r.body)
      }
      if (url.pathname.startsWith('/v1/admin/')) {
        const b = req.method === 'GET' ? {} : await req.json().catch(() => ({}))
        const r = await adminRoute(env, req.method, url.pathname, b, (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''))
        if (r) return send(r.code, r.body)
      }
      if (url.pathname.startsWith('/v1/auth/')) {
        const raw = await req.text(); if (raw.length > 4096) return send(413, { error: 'too-large' })
        let b = {}; try { b = raw ? JSON.parse(raw) : {} } catch { return send(400, { error: 'bad-json' }) }
        const r = await authRoute(env, req.method, url.pathname, b, req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || '', req.headers.get('user-agent'), (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')); if (r) return send(r.code, r.body)
      }
      if (url.pathname === '/mcp') return await handleMcp(req, env, send)
      if (url.pathname === '/v1/register' && req.method === 'POST') {
        if (env.OPEN_REGISTRATION !== '1') return send(403, { error: 'registration-closed' })
        const raw = crypto.getRandomValues(new Uint8Array(24)); const tok = btoa(String.fromCharCode(...raw)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
        await env.DB.prepare('INSERT INTO tokens(hash,created) VALUES(?,?)').bind(await sha(tok), Date.now()).run()
        return send(200, { token: tok })
      }
      const m = /^\/v1\/(?:(list)|blob\/([^/]+)|(mcp\/.*))$/.exec(url.pathname)
      if (!m) return send(404, { error: 'not-found' })
      const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
      const ns = await resolveNs(env.DB, tok)
      if (!ns) return send(401, { error: 'bad-token' })
      if (m[3]) return await manage(req, url, env, ns, send)
      if (m[1]) { const r = await env.DB.prepare('SELECT name,u FROM blobs WHERE ns=?').bind(ns).all(); return send(200, { items: r.results.map(x => ({ name: x.name, u: x.u })) }) }
      const name = decodeURIComponent(m[2]); if (!NAME.test(name)) return send(400, { error: 'bad-name' })
      if (req.method === 'GET') {
        const r = await env.DB.prepare('SELECT data,chunks FROM blobs WHERE ns=? AND name=?').bind(ns, name).first(); if (!r) return send(404, { error: 'missing' })
        if (!r.chunks) return send(200, new Uint8Array(r.data).buffer, 'application/octet-stream')
        const parts = []; for (let i = 0; i < r.chunks; i += 4) { const q = await env.DB.batch(Array.from({ length: Math.min(4, r.chunks - i) }, (_, k) => env.DB.prepare('SELECT data FROM chunks WHERE ns=? AND name=? AND i=?').bind(ns, name, i + k))); for (const x of q) parts.push(new Uint8Array(x.results[0].data)) }
        const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length }
        return send(200, out.buffer, 'application/octet-stream')
      }
      if (req.method === 'DELETE') { await env.DB.batch([env.DB.prepare('DELETE FROM chunks WHERE ns=? AND name=?').bind(ns, name), env.DB.prepare('DELETE FROM blobs WHERE ns=? AND name=?').bind(ns, name)]); return send(200, { ok: true }) }
      if (req.method === 'PUT') {
        const u = +(req.headers.get('x-slate-version') || url.searchParams.get('u') || 0)
        const body = await req.arrayBuffer(); if (body.byteLength > LIMIT) return send(413, { error: 'too-large' })
        const used = await env.DB.prepare('SELECT COALESCE(SUM(size),0) AS n FROM blobs WHERE ns=? AND name<>?').bind(ns, name).first()
        if (used.n + body.byteLength > MAX_NS_BYTES) return send(413, { error: 'quota' })
        const cur = await env.DB.prepare('SELECT u FROM blobs WHERE ns=? AND name=?').bind(ns, name).first()
        if (cur && u < cur.u) return send(200, { ok: true, skipped: true })
        const n = body.byteLength > CH ? Math.ceil(body.byteLength / CH) : 0
        const st = [env.DB.prepare('DELETE FROM chunks WHERE ns=? AND name=?').bind(ns, name)]
        for (let i = 0; i < n; i++) st.push(env.DB.prepare('INSERT INTO chunks(ns,name,i,data) VALUES(?,?,?,?)').bind(ns, name, i, body.slice(i * CH, (i + 1) * CH)))
        st.push(env.DB.prepare('INSERT INTO blobs(ns,name,u,data,chunks,size) VALUES(?,?,?,?,?,?) ON CONFLICT(ns,name) DO UPDATE SET u=excluded.u,data=excluded.data,chunks=excluded.chunks,size=excluded.size').bind(ns, name, u, n ? new ArrayBuffer(0) : body, n, body.byteLength))
        const last = st.pop(); for (let i = 0; i < st.length; i += 5) await env.DB.batch(st.slice(i, i + 5)); await last.run()
        return send(200, { ok: true })
      }
      return send(405, { error: 'method' })
    } catch (e) { return send(500, { error: 'server' }) }
  },
}
