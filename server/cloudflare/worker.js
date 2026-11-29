// Voxel sync on Cloudflare Workers + D1. Same API as server/server.mjs, so the app needs no changes.
// The app resolves conflicts; this only stores named blobs per token. D1 rows are capped at 2 MB,
// so single blobs above LIMIT are refused (attachments that large need object storage).
const LIMIT = 1_800_000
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
      if (url.pathname === '/v1/register' && req.method === 'POST') {
        if (env.OPEN_REGISTRATION !== '1') return send(403, { error: 'registration-closed' })
        const raw = crypto.getRandomValues(new Uint8Array(24)); const tok = btoa(String.fromCharCode(...raw)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
        await env.DB.prepare('INSERT INTO tokens(hash,created) VALUES(?,?)').bind(await sha(tok), Date.now()).run()
        return send(200, { token: tok })
      }
      const m = /^\/v1\/(?:(list)|blob\/([^/]+))$/.exec(url.pathname)
      if (!m) return send(404, { error: 'not-found' })
      const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
      const ns = tok ? await sha(tok) : ''
      if (!tok || !(await env.DB.prepare('SELECT 1 AS x FROM tokens WHERE hash=?').bind(ns).first())) return send(401, { error: 'bad-token' })
      if (m[1]) { const r = await env.DB.prepare('SELECT name,u FROM blobs WHERE ns=?').bind(ns).all(); return send(200, { items: r.results.map(x => ({ name: x.name, u: x.u })) }) }
      const name = decodeURIComponent(m[2]); if (!NAME.test(name)) return send(400, { error: 'bad-name' })
      if (req.method === 'GET') { const r = await env.DB.prepare('SELECT data FROM blobs WHERE ns=? AND name=?').bind(ns, name).first(); return r ? send(200, new Uint8Array(r.data).buffer, 'application/octet-stream') : send(404, { error: 'missing' }) }
      if (req.method === 'DELETE') { await env.DB.prepare('DELETE FROM blobs WHERE ns=? AND name=?').bind(ns, name).run(); return send(200, { ok: true }) }
      if (req.method === 'PUT') {
        const u = +(req.headers.get('x-slate-version') || url.searchParams.get('u') || 0)
        const body = await req.arrayBuffer(); if (body.byteLength > LIMIT) return send(413, { error: 'too-large' })
        const used = await env.DB.prepare('SELECT COALESCE(SUM(LENGTH(data)),0) AS n FROM blobs WHERE ns=? AND name<>?').bind(ns, name).first()
        if (used.n + body.byteLength > MAX_NS_BYTES) return send(413, { error: 'quota' })
        await env.DB.prepare('INSERT INTO blobs(ns,name,u,data) VALUES(?,?,?,?) ON CONFLICT(ns,name) DO UPDATE SET u=excluded.u,data=excluded.data WHERE excluded.u>=blobs.u').bind(ns, name, u, body).run()
        return send(200, { ok: true })
      }
      return send(405, { error: 'method' })
    } catch (e) { return send(500, { error: 'server' }) }
  },
}
