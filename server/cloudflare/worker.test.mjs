import { test } from 'node:test'; import assert from 'node:assert'; import { DatabaseSync } from 'node:sqlite'
import worker from './worker.js'
const sq = new DatabaseSync(':memory:'); sq.exec(await (await import('node:fs/promises')).readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
// node:sqlite binds an empty blob as NULL, D1 does not; pad it so NOT NULL columns accept it
const conv = v => v instanceof ArrayBuffer ? (v.byteLength ? new Uint8Array(v) : new Uint8Array(1)) : v
const DB = { async batch(list) { sq.exec('BEGIN'); try { const out = []; for (const x of list) out.push(await (x.isSelect ? x.all() : x.run())); sq.exec('COMMIT'); return out } catch (e) { sq.exec('ROLLBACK'); throw e } }, prepare(sql) { let args = []; const st = sq.prepare(sql); const o = { isSelect: /^\s*select/i.test(sql), bind(...a) { args = a.map(conv); return o },
  async run() { st.run(...args); return {} }, async first() { return st.get(...args) ?? null }, async all() { return { results: st.all(...args) } } }; return o } }
const env = { DB, OPEN_REGISTRATION: '1' }
const call = (t, p, init = {}) => worker.fetch(new Request('http://x' + p, { ...init, headers: { ...(t ? { Authorization: 'Bearer ' + t } : {}), ...(init.headers || {}) } }), env)
test('register, auth, put/get/list, last-write-wins, isolation, limits', async () => {
  const a = (await (await call(null, '/v1/register', { method: 'POST' })).json()).token, b = (await (await call(null, '/v1/register', { method: 'POST' })).json()).token
  assert.equal((await call('nope', '/v1/list')).status, 401)
  const put = (t, v, body) => call(t, '/v1/blob/items-1.json', { method: 'PUT', headers: { 'X-Slate-Version': v }, body })
  assert.equal((await put(a, '10', 'one')).status, 200); await put(a, '5', 'older')
  assert.equal(await (await call(a, '/v1/blob/items-1.json')).text(), 'one')
  await put(a, '20', 'two'); assert.equal(await (await call(a, '/v1/blob/items-1.json')).text(), 'two')
  assert.deepEqual((await (await call(a, '/v1/list')).json()).items, [{ name: 'items-1.json', u: 20 }])
  assert.deepEqual((await (await call(b, '/v1/list')).json()).items, [])
  assert.equal((await call(b, '/v1/blob/items-1.json')).status, 404)
  assert.equal((await put(a, '30', new Uint8Array(1_900_000).fill(7))).status, 200)
  assert.equal((await (await call(a, '/v1/blob/items-1.json')).arrayBuffer()).byteLength, 1_900_000)
  assert.equal((await put(a, '31', new Uint8Array(60_000_001))).status, 413)
  assert.equal((await call(a, '/v1/blob/bad%20name', { method: 'PUT', body: 'x' })).status, 400)
  assert.equal((await call(a, '/v1/blob/items-1.json', { method: 'DELETE' })).status, 200)
  assert.equal((await call(a, '/v1/blob/items-1.json')).status, 404)
  assert.equal((await worker.fetch(new Request('http://x/v1/register', { method: 'POST' }), { DB, OPEN_REGISTRATION: '0' })).status, 403)
})
