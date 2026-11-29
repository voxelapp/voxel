// Voxel sync server: a small token-authenticated blob store over SQLite.
// The Voxel app does conflict handling (newest updatedAt wins, deletes are tombstones),
// so the server only stores named blobs with a version number. Each token is a private namespace.
// Zero dependencies. Needs Node 22.13+ (built-in node:sqlite).
import http from 'node:http'
import crypto from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { route as roomRoute, sqliteStore } from './rooms.js'

const PORT = +(process.env.PORT || 8787)
const DB_PATH = process.env.SLATE_DB || './data/slate.db'
const MAX = +(process.env.SLATE_MAX_BYTES || 100 * 1024 * 1024)
const ORIGIN = process.env.SLATE_CORS_ORIGIN || '*'
const sha = s => crypto.createHash('sha256').update(s).digest('hex')

import fs from 'node:fs'; import path from 'node:path'
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
const db = new DatabaseSync(DB_PATH)
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS blobs(ns TEXT NOT NULL, name TEXT NOT NULL, u INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(ns,name));
CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY, label TEXT, created INTEGER);`)

// Tokens: SLATE_TOKENS="alice:longrandom1,bob:longrandom2" (label:token), or a single bare token.
// With none set, one token is generated on first start and printed once.
const addToken = (label, tok) => db.prepare('INSERT OR IGNORE INTO tokens(hash,label,created) VALUES(?,?,?)').run(sha(tok), label, Date.now())
for (const part of (process.env.SLATE_TOKENS || '').split(',').map(s => s.trim()).filter(Boolean)) {
  const i = part.indexOf(':'); i > 0 ? addToken(part.slice(0, i), part.slice(i + 1)) : addToken('default', part)
}
if (!db.prepare('SELECT 1 FROM tokens LIMIT 1').get()) {
  const tok = crypto.randomBytes(24).toString('base64url'); addToken('default', tok)
  console.log('\n  First start. Your sync token (shown once, copy it now):\n\n    ' + tok + '\n')
}

const rooms = sqliteStore(db)
const q = {
  list: db.prepare('SELECT name,u FROM blobs WHERE ns=?'),
  get: db.prepare('SELECT data,u FROM blobs WHERE ns=? AND name=?'),
  put: db.prepare('INSERT INTO blobs(ns,name,u,data) VALUES(?,?,?,?) ON CONFLICT(ns,name) DO UPDATE SET u=excluded.u,data=excluded.data WHERE excluded.u>=blobs.u'),
  del: db.prepare('DELETE FROM blobs WHERE ns=? AND name=?'),
  tok: db.prepare('SELECT 1 FROM tokens WHERE hash=?'),
}
const NAME = /^[A-Za-z0-9._-]{1,200}$/

export const server = http.createServer(async (req, res) => {
  const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET,PUT,DELETE,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Authorization,Content-Type,X-Slate-Version', 'Access-Control-Max-Age': '86400' }
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { ...cors, 'Content-Type': type }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)) }
  if (req.method === 'OPTIONS') return send(204, '')
  const url = new URL(req.url, 'http://x')
  if (url.pathname === '/' || url.pathname === '/health') return send(200, { ok: true, service: 'slate-sync', version: 1 })
  if (url.pathname.startsWith('/v1/room/')) {
    let raw = ''; for await (const c of req) { raw += c; if (raw.length > 4096) return send(413, { error: 'too-large' }) }
    let b = {}; try { b = raw ? JSON.parse(raw) : {} } catch { return send(400, { error: 'bad-json' }) }
    const r = await roomRoute(rooms, req.method, url.pathname, b); if (r) return send(r.code, r.body)
  }
  const m = /^\/v1\/(?:(list)|blob\/([^/]+))$/.exec(url.pathname)
  if (!m) return send(404, { error: 'not-found' })
  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const ns = sha(tok)
  if (!tok || !q.tok.get(ns)) return send(401, { error: 'bad-token' })
  try {
    if (m[1]) return send(200, { items: q.list.all(ns).map(r => ({ name: r.name, u: r.u })) })
    const name = decodeURIComponent(m[2]); if (!NAME.test(name)) return send(400, { error: 'bad-name' })
    if (req.method === 'GET') { const r = q.get.get(ns, name); return r ? send(200, Buffer.from(r.data), 'application/octet-stream') : send(404, { error: 'missing' }) }
    if (req.method === 'DELETE') { q.del.run(ns, name); return send(200, { ok: true }) }
    if (req.method === 'PUT') {
      const u = +(req.headers['x-slate-version'] || url.searchParams.get('u') || 0)
      const chunks = []; let n = 0
      for await (const c of req) { n += c.length; if (n > MAX) return send(413, { error: 'too-large' }); chunks.push(c) }
      q.put.run(ns, name, u, Buffer.concat(chunks)); return send(200, { ok: true })
    }
    return send(405, { error: 'method' })
  } catch (e) { console.error(e); return send(500, { error: 'server' }) }
})
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) server.listen(PORT, () => console.log('Voxel sync server listening on :' + PORT))
