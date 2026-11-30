import { test } from 'node:test'; import assert from 'node:assert'; import { DatabaseSync } from 'node:sqlite'
import worker from './worker.js'
const sq = new DatabaseSync(':memory:'); sq.exec(await (await import('node:fs/promises')).readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
const conv = v => v instanceof ArrayBuffer ? (v.byteLength ? new Uint8Array(v) : new Uint8Array(1)) : v
const DB = { async batch(list) { sq.exec('BEGIN'); try { const out = []; for (const x of list) out.push(await (x.isSelect ? x.all() : x.run())); sq.exec('COMMIT'); return out } catch (e) { sq.exec('ROLLBACK'); throw e } },
  prepare(q) { let args = []; const st = sq.prepare(q); const o = { isSelect: /^\s*select/i.test(q), bind(...a) { args = a.map(conv); return o },
  async run() { st.run(...args); return {} }, async first() { return st.get(...args) ?? null }, async all() { return { results: st.all(...args) } } }; return o } }
const env = { DB, SIGNUP_CODE: 'invite-xyz' }
const call = (p, body, tok, ip = '1.1.1.1', method = 'POST', e = env) => worker.fetch(new Request('http://x' + p, { method, body: body ? JSON.stringify(body) : undefined, headers: { ...(tok ? { Authorization: 'Bearer ' + tok } : {}), 'cf-connecting-ip': ip } }), e)
const j = async r => ({ s: r.status, ...(await r.json().catch(() => ({}))) })
test('signup, login, sync across sessions, logout, recovery, limits', async () => {
  assert.equal((await call('/v1/auth/signup', { user: 'amy', password: 'longenough1', invite: 'x' }, null, '9.9.9.9', 'POST', { DB })).status, 403)
  assert.equal((await j(await call('/v1/auth/signup', { user: 'amy', password: 'longenough1', invite: 'wrong' }))).error, 'bad-invite')
  assert.equal((await j(await call('/v1/auth/signup', { user: 'amy', password: 'short', invite: 'invite-xyz' }))).error, 'weak-password')
  const a = await j(await call('/v1/auth/signup', { user: 'Amy', password: 'longenough1', invite: 'invite-xyz' })); assert.equal(a.s, 200); assert.ok(a.token && a.recovery)
  assert.equal((await j(await call('/v1/auth/signup', { user: 'amy', password: 'longenough1', invite: 'invite-xyz' }))).error, 'taken')
  const row = sq.prepare('SELECT * FROM accounts').get(); assert.ok(!JSON.stringify(row).includes('longenough1')); assert.ok(row.hash.length === 64)
  const put = (t, body) => call('/v1/blob/items-1.json', body, t, '1.1.1.1', 'PUT')
  await worker.fetch(new Request('http://x/v1/blob/items-1.json', { method: 'PUT', body: 'hello', headers: { Authorization: 'Bearer ' + a.token, 'X-Slate-Version': '5' } }), env)
  const b = await j(await call('/v1/auth/login', { user: 'amy', password: 'longenough1' })); assert.equal(b.s, 200); assert.notEqual(b.token, a.token)
  assert.equal(await (await worker.fetch(new Request('http://x/v1/blob/items-1.json', { headers: { Authorization: 'Bearer ' + b.token } }), env)).text(), 'hello')
  assert.equal((await call('/v1/list', null, 'bogus', '1.1.1.1', 'GET')).status, 401)
  assert.equal((await call('/v1/auth/logout', null, a.token)).status, 200); assert.equal((await call('/v1/list', null, a.token, '1.1.1.1', 'GET')).status, 401); assert.equal((await call('/v1/list', null, b.token, '1.1.1.1', 'GET')).status, 200)
  const ch = await call('/v1/auth/password', { password: 'wrongwrong1', next: 'brandnewpass1' }, b.token); assert.equal(ch.status, 401)
  assert.equal((await call('/v1/auth/password', { password: 'longenough1', next: 'brandnewpass1' }, b.token)).status, 200)
  assert.equal((await j(await call('/v1/auth/login', { user: 'amy', password: 'longenough1' }, null, '2.2.2.2'))).error, 'bad-login')
  const r = await j(await call('/v1/auth/recover', { user: 'amy', recovery: a.recovery, password: 'x', next: 'recoveredpass1' }, null, '3.3.3.3')); assert.equal(r.s, 200); assert.notEqual(r.recovery, a.recovery)
  assert.equal((await call('/v1/auth/recover', { user: 'amy', recovery: a.recovery, next: 'recoveredpass2' }, null, '3.3.3.3')).status, 401)
  assert.equal((await call('/v1/auth/login', { user: 'amy', password: 'recoveredpass1' }, null, '4.4.4.4')).status, 200)
  assert.equal((await call('/v1/list', null, b.token, '1.1.1.1', 'GET')).status, 401)
  let last; for (let i = 0; i < 9; i++) last = (await call('/v1/auth/login', { user: 'amy', password: 'nope' + i }, null, '5.5.5.5')).status
  assert.equal(last, 429); assert.equal((await call('/v1/auth/login', { user: 'amy', password: 'recoveredpass1' }, null, '6.6.6.6')).status, 429)
})
