// Accounts for the hosted web app. Passwords are PBKDF2-SHA256 hashed with a per-account salt (100k rounds,
// the Workers maximum). Sessions are random tokens stored only as SHA-256 hashes. Sign-up needs an invite code
// kept in the SIGNUP_CODE secret (closed if unset). Set the SIGNUP_MODE variable to "open" to allow sign-up without a code. Failed logins are rate limited in D1.
const ITER = 100_000, SESSION_MS = 30 * 864e5, WINDOW_MS = 15 * 60e3, MAX_FAILS = 8, MAX_SIGNUPS_PER_IP = 5
const enc = new TextEncoder()
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const rnd = n => { const r = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...r)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
const USER = /^[a-z0-9._-]{3,32}$/
async function pbkdf2(pw, salt, iter = ITER) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: iter }, k, 256))
}
const eq = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 }
const recoveryCode = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('').replace(/(.{4})/g, '$1-').slice(0, -1)

async function limited(DB, keys, now) {
  await DB.prepare('DELETE FROM auth_fail WHERE ts<?').bind(now - WINDOW_MS).run()
  for (const k of keys) { const r = await DB.prepare('SELECT COUNT(*) AS n FROM auth_fail WHERE k=?').bind(k).first(); if ((r?.n || 0) >= MAX_FAILS) return true }
  return false
}
const fail = (DB, keys, now) => DB.batch(keys.map(k => DB.prepare('INSERT INTO auth_fail(k,ts) VALUES(?,?)').bind(k, now)))
async function open(DB, ns, ua, now) {
  const tok = rnd(32)
  await DB.prepare('INSERT INTO sessions(hash,ns,created,expires,ua) VALUES(?,?,?,?,?)').bind(await sha(tok), ns, now, now + SESSION_MS, String(ua || '').slice(0, 80)).run()
  return tok
}
/** Resolve a bearer token to a namespace: a live session first, then a legacy sync token. Null if neither. */
export async function resolveNs(DB, tok, now = Date.now()) {
  if (!tok) return null
  const h = await sha(tok)
  const s = await DB.prepare('SELECT ns,expires FROM sessions WHERE hash=?').bind(h).first()
  if (s) {
    if (s.expires <= now) return null
    const a = await DB.prepare('SELECT disabled FROM accounts WHERE ns=?').bind(s.ns).first()
    return a && a.disabled ? null : s.ns
  }
  return (await DB.prepare('SELECT 1 AS x FROM tokens WHERE hash=?').bind(h).first()) ? h : null
}
/** Auth routes. Returns {code, body} or null when the path is not an auth route. */
export async function authRoute(env, method, path, body, ip, ua, bearer, now = Date.now()) {
  const m = /^\/v1\/auth\/(signup|login|logout|logout-all|password|recover|me)$/.exec(path); if (!m || (method !== 'POST' && m[1] !== 'me')) return m ? { code: 405, body: { error: 'method' } } : null
  const DB = env.DB, act = m[1], user = String(body?.user || '').trim().toLowerCase(), pw = String(body?.password || '')
  if (act === 'me') { const ns = await resolveNs(DB, bearer, now); return ns ? { code: 200, body: { ok: true } } : { code: 401, body: { error: 'bad-token' } } }
  if (act === 'logout' || act === 'logout-all') {
    const h = await sha(bearer || ''); const s = await DB.prepare('SELECT ns FROM sessions WHERE hash=?').bind(h).first(); if (!s) return { code: 401, body: { error: 'bad-token' } }
    await (act === 'logout' ? DB.prepare('DELETE FROM sessions WHERE hash=?').bind(h) : DB.prepare('DELETE FROM sessions WHERE ns=?').bind(s.ns)).run(); return { code: 200, body: { ok: true } }
  }
  const ipk = 'ip:' + await sha(ip || 'none'), uk = 'u:' + await sha(user)
  if (await limited(DB, [ipk, uk], now)) return { code: 429, body: { error: 'too-many-attempts' } }
  if (act === 'signup') {
    const sMode = await DB.prepare('SELECT v FROM settings WHERE k=?').bind('signup.mode').first()
    const sCode = await DB.prepare('SELECT v FROM settings WHERE k=?').bind('signup.code').first()
    const mode = sMode ? sMode.v : env.SIGNUP_MODE, code = sCode ? sCode.v : env.SIGNUP_CODE
    const openSignup = mode === 'open'
    if (!openSignup && !code) return { code: 403, body: { error: 'signup-closed' } }
    if (!USER.test(user)) return { code: 400, body: { error: 'bad-username' } }
    if (pw.length < 10 || pw.length > 200) return { code: 400, body: { error: 'weak-password' } }
    const n = await DB.prepare('SELECT COUNT(*) AS n FROM accounts WHERE ip=? AND created>?').bind(ipk, now - 864e5).first()
    if ((n?.n || 0) >= MAX_SIGNUPS_PER_IP) return { code: 429, body: { error: 'too-many-attempts' } }
    if (!openSignup && !eq(await sha(String(body?.invite || '')), await sha(code))) { await fail(DB, [ipk], now); return { code: 403, body: { error: 'bad-invite' } } }
    if (await DB.prepare('SELECT 1 AS x FROM accounts WHERE user=?').bind(user).first()) return { code: 409, body: { error: 'taken' } }
    const salt = rnd(16), ns = 'a' + rnd(18), rec = recoveryCode()
    await DB.prepare('INSERT INTO accounts(user,ns,salt,hash,iter,rec_salt,rec_hash,created,ip) VALUES(?,?,?,?,?,?,?,?,?)').bind(user, ns, salt, await pbkdf2(pw, salt), ITER, 'r' + salt, await pbkdf2(rec, 'r' + salt), now, ipk).run()
    return { code: 200, body: { token: await open(DB, ns, ua, now), recovery: rec } }
  }
  const acc = await DB.prepare('SELECT * FROM accounts WHERE user=?').bind(user).first()
  const bad = async () => { await fail(DB, [ipk, uk], now); return { code: 401, body: { error: 'bad-login' } } }
  if (act === 'login') {
    // run the hash even for unknown users so timing does not reveal which usernames exist
    const h = await pbkdf2(pw, acc ? acc.salt : 'x'.repeat(22), acc ? acc.iter : ITER)
    if (!acc || !eq(h, acc.hash)) return bad()
    if (acc.disabled) return { code: 403, body: { error: 'account-disabled' } }
    return { code: 200, body: { token: await open(DB, acc.ns, ua, now) } }
  }
  if (act === 'password') {
    const ns = await resolveNs(DB, bearer, now); const a2 = ns && await DB.prepare('SELECT * FROM accounts WHERE ns=?').bind(ns).first(); if (!a2) return { code: 401, body: { error: 'bad-token' } }
    const np = String(body?.next || ''); if (np.length < 10 || np.length > 200) return { code: 400, body: { error: 'weak-password' } }
    if (!eq(await pbkdf2(pw, a2.salt, a2.iter), a2.hash)) { await fail(DB, [ipk, 'u:' + await sha(a2.user)], now); return { code: 401, body: { error: 'bad-login' } } }
    const salt = rnd(16); await DB.batch([DB.prepare('UPDATE accounts SET salt=?,hash=?,iter=? WHERE ns=?').bind(salt, await pbkdf2(np, salt), ITER, ns), DB.prepare('DELETE FROM sessions WHERE ns=? AND hash<>?').bind(ns, await sha(bearer))])
    return { code: 200, body: { ok: true } }
  }
  if (act === 'recover') {
    const np = String(body?.next || ''); if (np.length < 10 || np.length > 200) return { code: 400, body: { error: 'weak-password' } }
    const h = await pbkdf2(String(body?.recovery || '').toUpperCase().trim(), acc ? acc.rec_salt : 'x'.repeat(22))
    if (!acc || !eq(h, acc.rec_hash)) return bad()
    const salt = rnd(16), rec = recoveryCode()
    await DB.batch([DB.prepare('UPDATE accounts SET salt=?,hash=?,iter=?,rec_salt=?,rec_hash=? WHERE ns=?').bind(salt, await pbkdf2(np, salt), ITER, 'r' + salt, await pbkdf2(rec, 'r' + salt), acc.ns), DB.prepare('DELETE FROM sessions WHERE ns=?').bind(acc.ns)])
    return { code: 200, body: { token: await open(DB, acc.ns, ua, now), recovery: rec } }
  }
  return { code: 404, body: { error: 'not-found' } }
}
