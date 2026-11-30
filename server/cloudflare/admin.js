// Admin routes for the hosted server. Exactly one account is the admin (ADMIN_USER below).
// Everything here is account metadata and server settings - note/file content is never touched.
import { resolveNs } from './auth.js'

const ADMIN_USER = 'hareesh'
const USER = /^[a-z0-9._-]{3,32}$/

async function adminAcc(env, bearer, now) {
  const ns = await resolveNs(env.DB, bearer, now)
  if (!ns) return null
  const acc = await env.DB.prepare('SELECT user,ns,disabled FROM accounts WHERE ns=?').bind(ns).first()
  return acc && acc.user === ADMIN_USER && !acc.disabled ? acc : null
}

export async function getSetting(DB, k) {
  const r = await DB.prepare('SELECT v FROM settings WHERE k=?').bind(k).first()
  return r ? r.v : null
}

/** Admin routes. Returns {code, body} or null when the path is not an admin route. */
export async function adminRoute(env, method, path, body, bearer, now = Date.now()) {
  const m = /^\/v1\/admin\/(accounts|disable|signup|delete)$/.exec(path)
  if (!m) return path.startsWith('/v1/admin/') ? { code: 404, body: { error: 'not-found' } } : null
  const me = await adminAcc(env, bearer, now)
  if (!me) return { code: 403, body: { error: 'not-admin' } }
  const DB = env.DB, act = m[1]

  if (act === 'accounts' && method === 'GET') {
    const r = await DB.prepare('SELECT a.user AS user, a.created AS created, a.disabled AS disabled, (SELECT MAX(s.created) FROM sessions s WHERE s.ns=a.ns) AS last FROM accounts a ORDER BY a.created').all()
    return { code: 200, body: { accounts: r.results } }
  }

  if (act === 'disable' && method === 'POST') {
    const user = String(body?.user || '').trim().toLowerCase()
    if (!USER.test(user)) return { code: 400, body: { error: 'bad-username' } }
    if (user === ADMIN_USER) return { code: 400, body: { error: 'cannot-change-admin' } }
    const r = await DB.prepare('UPDATE accounts SET disabled=? WHERE user=?').bind(body?.disabled ? 1 : 0, user).run()
    if (!r.meta?.changes) return { code: 404, body: { error: 'not-found' } }
    if (body?.disabled) await DB.prepare('DELETE FROM sessions WHERE ns IN (SELECT ns FROM accounts WHERE user=?)').bind(user).run()
    return { code: 200, body: { ok: true } }
  }

  if (act === 'signup' && method === 'GET') {
    const mode = (await getSetting(DB, 'signup.mode')) ?? env.SIGNUP_MODE ?? 'invite'
    const code = (await getSetting(DB, 'signup.code')) ?? env.SIGNUP_CODE ?? null
    return { code: 200, body: { mode, code } }
  }

  if (act === 'signup' && method === 'POST') {
    const stmts = []
    if (body?.mode !== undefined) {
      if (body.mode !== 'invite' && body.mode !== 'open') return { code: 400, body: { error: 'bad-mode' } }
      stmts.push(DB.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind('signup.mode', body.mode))
    }
    if (body?.code !== undefined) {
      const c = String(body.code)
      if (c.length < 8 || c.length > 64) return { code: 400, body: { error: 'bad-code' } }
      stmts.push(DB.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind('signup.code', c))
    }
    if (!stmts.length) return { code: 400, body: { error: 'nothing-to-change' } }
    await DB.batch(stmts)
    return { code: 200, body: { ok: true } }
  }

  if (act === 'delete' && method === 'POST') {
    const user = String(body?.user || '').trim().toLowerCase()
    if (body?.confirm !== 'DELETE') return { code: 400, body: { error: 'confirm-delete' } }
    if (user === ADMIN_USER) return { code: 400, body: { error: 'cannot-change-admin' } }
    const acc = await DB.prepare('SELECT ns FROM accounts WHERE user=?').bind(user).first()
    if (!acc) return { code: 404, body: { error: 'not-found' } }
    await DB.batch([
      DB.prepare('DELETE FROM chunks WHERE ns=?').bind(acc.ns),
      DB.prepare('DELETE FROM blobs WHERE ns=?').bind(acc.ns),
      DB.prepare('DELETE FROM sessions WHERE ns=?').bind(acc.ns),
      DB.prepare('DELETE FROM mcp_tokens WHERE ns=?').bind(acc.ns),
      DB.prepare('DELETE FROM mcp_log WHERE ns=?').bind(acc.ns),
      DB.prepare('DELETE FROM accounts WHERE ns=?').bind(acc.ns),
    ])
    return { code: 200, body: { ok: true } }
  }

  return { code: 405, body: { error: 'method' } }
}
