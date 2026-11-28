import { test } from 'node:test'; import assert from 'node:assert'
process.env.SLATE_DB = ':memory:'.replace(':memory:', './data/test-' + process.pid + '.db'); process.env.SLATE_TOKENS = 'a:tokenAAAA,b:tokenBBBB'
const { server } = await import('./server.mjs')
await new Promise(r => server.listen(0, r)); const base = 'http://127.0.0.1:' + server.address().port
const call = (t, p, init = {}) => fetch(base + p, { ...init, headers: { Authorization: 'Bearer ' + t, ...(init.headers || {}) } })
test('auth, put/get/list, last-write-wins, isolation', async () => {
  assert.equal((await call('nope', '/v1/list')).status, 401)
  assert.equal((await call('tokenAAAA', '/v1/blob/items-1.json', { method: 'PUT', headers: { 'X-Slate-Version': '10' }, body: 'one' })).status, 200)
  await call('tokenAAAA', '/v1/blob/items-1.json', { method: 'PUT', headers: { 'X-Slate-Version': '5' }, body: 'older' })
  assert.equal(await (await call('tokenAAAA', '/v1/blob/items-1.json')).text(), 'one')
  await call('tokenAAAA', '/v1/blob/items-1.json', { method: 'PUT', headers: { 'X-Slate-Version': '20' }, body: 'two' })
  assert.equal(await (await call('tokenAAAA', '/v1/blob/items-1.json')).text(), 'two')
  assert.deepEqual((await (await call('tokenAAAA', '/v1/list')).json()).items, [{ name: 'items-1.json', u: 20 }])
  assert.deepEqual((await (await call('tokenBBBB', '/v1/list')).json()).items, [])
  assert.equal((await call('tokenBBBB', '/v1/blob/items-1.json')).status, 404)
  server.close(); process.exit(0)
})
