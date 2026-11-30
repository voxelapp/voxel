import { test } from 'node:test'; import assert from 'node:assert'; import { DatabaseSync } from 'node:sqlite'
import worker from './worker.js'
const sq = new DatabaseSync(':memory:'); sq.exec(await (await import('node:fs/promises')).readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
const conv = v => v instanceof ArrayBuffer ? (v.byteLength ? new Uint8Array(v) : new Uint8Array(1)) : v
const DB = { async batch(list) { sq.exec('BEGIN'); try { const out = []; for (const x of list) out.push(await (x.isSelect ? x.all() : x.run())); sq.exec('COMMIT'); return out } catch (e) { sq.exec('ROLLBACK'); throw e } },
  prepare(q) { let args = []; const st = sq.prepare(q); const o = { isSelect: /^\s*select/i.test(q), bind(...a) { args = a.map(conv); return o },
  async run() { const r = st.run(...args); return { meta: { changes: r.changes } } }, async first() { return st.get(...args) ?? null }, async all() { return { results: st.all(...args) } } }; return o } }
const env = { DB, SIGNUP_CODE: 'invite-xyz', SIGNUP_MODE: 'invite' }
const call = (p, body, tok, method = 'POST') => worker.fetch(new Request('http://x' + p, { method, body: body ? JSON.stringify(body) : undefined, headers: { ...(tok ? { Authorization: 'Bearer ' + tok } : {}), 'cf-connecting-ip': '2.2.2.2' } }), env)
const j = async r => ({ s: r.status, ...(await r.json().catch(() => ({}))) })
test('admin: gate, list, disable, signup settings, delete', async () => {
  const admin = await j(await call('/v1/auth/signup', { user: 'Hareesh', password: 'admin-pass-1', invite: 'invite-xyz' }))
  const bob = await j(await call('/v1/auth/signup', { user: 'bobby', password: 'bobby-pass-1', invite: 'invite-xyz' }))
  assert.equal(admin.s, 200); assert.equal(bob.s, 200)
  // gate: no token, wrong user
  assert.equal((await call('/v1/admin/accounts', null, null, 'GET')).status, 403)
  assert.equal((await j(await call('/v1/admin/accounts', null, bob.token, 'GET'))).error, 'not-admin')
  // list
  const list = await j(await call('/v1/admin/accounts', null, admin.token, 'GET'))
  assert.equal(list.s, 200); assert.deepEqual(list.accounts.map(a => a.user), ['hareesh', 'bobby'])
  assert.ok(!JSON.stringify(list).includes('hash') && !JSON.stringify(list.accounts[0]).includes('salt'))
  // cannot disable/delete self
  assert.equal((await j(await call('/v1/admin/disable', { user: 'hareesh', disabled: true }, admin.token))).error, 'cannot-change-admin')
  assert.equal((await j(await call('/v1/admin/delete', { user: 'hareesh', confirm: 'DELETE' }, admin.token))).error, 'cannot-change-admin')
  // disable blocks login and existing sessions
  assert.equal((await j(await call('/v1/admin/disable', { user: 'bobby', disabled: true }, admin.token))).s, 200)
  assert.equal((await j(await call('/v1/auth/login', { user: 'bobby', password: 'bobby-pass-1' }))).error, 'account-disabled')
  assert.equal((await call('/v1/list', null, bob.token, 'GET')).status, 401)
  // re-enable
  assert.equal((await j(await call('/v1/admin/disable', { user: 'bobby', disabled: false }, admin.token))).s, 200)
  assert.equal((await j(await call('/v1/auth/login', { user: 'bobby', password: 'bobby-pass-1' }))).s, 200)
  // signup settings: view env defaults, then override code and mode
  const su = await j(await call('/v1/admin/signup', null, admin.token, 'GET'))
  assert.deepEqual(su, { s: 200, mode: 'invite', code: 'invite-xyz' })
  assert.equal((await j(await call('/v1/admin/signup', { code: 'rotated-code-1' }, admin.token))).s, 200)
  assert.equal((await j(await call('/v1/auth/signup', { user: 'cora', password: 'cora-pass-123', invite: 'invite-xyz' }))).error, 'bad-invite')
  assert.equal((await j(await call('/v1/auth/signup', { user: 'cora', password: 'cora-pass-123', invite: 'rotated-code-1' }))).s, 200)
  assert.equal((await j(await call('/v1/admin/signup', { mode: 'open' }, admin.token))).s, 200)
  assert.equal((await j(await call('/v1/auth/signup', { user: 'dave', password: 'dave-pass-123' }))).s, 200)
  // delete removes the account and its synced data
  await worker.fetch(new Request('http://x/v1/blob/items-x.json', { method: 'PUT', body: 'hello', headers: { Authorization: 'Bearer ' + bob.token, 'X-Slate-Version': '5' } }), env)
  assert.equal((await j(await call('/v1/admin/delete', { user: 'bobby', confirm: 'x' }, admin.token))).error, 'confirm-delete')
  assert.equal((await j(await call('/v1/admin/delete', { user: 'bobby', confirm: 'DELETE' }, admin.token))).s, 200)
  assert.equal((await j(await call('/v1/auth/login', { user: 'bobby', password: 'bobby-pass-1' }))).error, 'bad-login')
  assert.equal((await call('/v1/blob/items-x.json', null, bob.token, 'GET')).status, 401)
  const left = await j(await call('/v1/admin/accounts', null, admin.token, 'GET'))
  assert.deepEqual(left.accounts.map(a => a.user).sort(), ['cora', 'dave', 'hareesh'])
})
