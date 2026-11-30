import { test } from 'node:test'; import assert from 'node:assert'
import { DatabaseSync } from 'node:sqlite'
import { heartbeat, say, view, leave, memoryStore, sqliteStore, route, newCode, CODE } from './rooms.js'
for (const [name, mk] of [['memory', () => memoryStore()], ['sqlite', () => sqliteStore(new DatabaseSync(':memory:'))]]) {
  test('two clients see each other (' + name + ')', async () => {
    const st = mk(), T = 1_000_000_000, code = newCode()
    assert.ok(CODE.test(code))
    const a = { id: 'aaaaaaaa1', nick: 'Sam', status: 'studying', el: 90_000, today: 3_600_000, week: 9e6, streak: 4, goal: 180 }
    const b = { id: 'bbbbbbbb1', nick: 'Alex', status: 'break', el: 5000, today: 1000, week: 2000, streak: 0 }
    assert.equal((await heartbeat(st, code, a, T)).code, 200)
    const r = await heartbeat(st, code, b, T + 10_000)
    assert.equal(r.body.members.length, 2)
    const sam = r.body.members.find(m => m.nick === 'Sam'); assert.equal(sam.el, 100_000); assert.equal(sam.status, 'studying'); assert.equal(sam.today, 3_600_000); assert.equal(sam.goal, 180)
    const later = await view(st, code, T + 125_000); assert.equal(later.members.find(m => m.nick === 'Sam').online, false); assert.equal(later.members.find(m => m.nick === 'Alex').online, true)
    await leave(st, code, a.id); assert.equal((await view(st, code, T + 55_000)).members.length, 1)
  })
  test('room chat (' + name + ')', async () => {
    const st = mk(), code = 'ABCDEF', T = 5_000_000
    const a = { id: 'aaaaaaaa1', nick: 'Sam' }, b = { id: 'bbbbbbbb1', nick: 'Alex' }
    await heartbeat(st, code, a, T); await heartbeat(st, code, b, T)
    assert.equal((await say(st, code, { id: 'zzzzzzzz1', nick: 'X', text: 'hi' }, T)).code, 403)
    assert.equal((await say(st, code, { ...a, text: '   ' }, T)).code, 400)
    const r1 = await say(st, code, { ...a, text: 'hello <b>there</b>' }, T + 1000); assert.equal(r1.code, 200); assert.equal(r1.body.msgs.length, 1); assert.equal(r1.body.msgs[0].text, 'hello bthere/b')
    assert.equal((await say(st, code, { ...a, text: 'again' }, T + 1200)).code, 429)
    await say(st, code, { ...b, text: 'yo' }, T + 3000)
    const h = await heartbeat(st, code, { ...b, since: r1.body.msgs[0].id }, T + 4000); assert.equal(h.body.msgs.length, 1); assert.equal(h.body.msgs[0].nick, 'Alex')
    const all = await heartbeat(st, code, { ...b, since: 0 }, T + 5000); assert.equal(all.body.msgs.length, 2)
    assert.equal((await say(st, code, { ...a, text: 'x'.repeat(900) }, T + 9000)).body.msgs.at(-1).text.length, 500)
  })
  test('validation and room limit (' + name + ')', async () => {
    const st = mk(), code = 'ABCDEF'
    assert.equal((await heartbeat(st, 'bad', {}, 1)).code, 400)
    assert.equal((await heartbeat(st, code, { id: 'x', nick: 'a' }, 1)).code, 400)
    assert.equal((await heartbeat(st, code, { id: 'aaaaaaaa1', nick: '  ' }, 1)).code, 400)
    const n = await heartbeat(st, code, { id: 'aaaaaaaa1', nick: '<b>Zed</b>\u0007', today: -5, week: 1e15, status: 'hacking' }, 5)
    assert.equal(n.body.members[0].nick, 'bZed/b'); assert.equal(n.body.members[0].today, 0); assert.equal(n.body.members[0].status, 'idle')
    for (let i = 0; i < 11; i++) await heartbeat(st, code, { id: 'user000' + String(i).padStart(2, '0'), nick: 'u' + i }, 6)
    assert.equal((await heartbeat(st, code, { id: 'overflow1', nick: 'late' }, 7)).code, 409)
    assert.equal((await route(st, 'GET', '/v1/room/ABCDEF/hb', {}, 1)).code, 405)
    assert.equal(await route(st, 'POST', '/v1/other', {}, 1), null)
  })
}
import { setGoal, GOAL_ID } from './rooms.js'
test('shared room goal', async () => {
  const st = memoryStore(), code = 'ABCDEF', T = 9_000_000
  const a = { id: 'aaaaaaaa1', nick: 'Sam', goal: 60 }, b = { id: 'bbbbbbbb1', nick: 'Alex' }
  await heartbeat(st, code, a, T); await heartbeat(st, code, b, T)
  assert.equal((await setGoal(st, code, { id: 'zzzzzzzz1', min: 300 }, T)).code, 403)
  const r = await setGoal(st, code, { id: a.id, min: 300 }, T + 1000)
  assert.equal(r.body.roomGoal.min, 300); assert.equal(r.body.roomGoal.by, 'Sam'); assert.equal(r.body.members.length, 2)
  assert.ok(!r.body.members.some(m => m.id === GOAL_ID))
  assert.equal((await heartbeat(st, code, b, T + 5000)).body.roomGoal.min, 300)
  const later = T + 11 * 3600_000; await heartbeat(st, code, b, later); await heartbeat(st, code, b, later + 3600_000)
  assert.equal((await heartbeat(st, code, b, later + 3600_000 + 10)).body.roomGoal.min, 300)
  assert.equal((await setGoal(st, code, { id: b.id, min: 99999 }, later)).body.roomGoal.min, 5940)
})
