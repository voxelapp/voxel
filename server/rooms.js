// Study rooms: a small, account-free presence service. A room is just a 6 character code.
// Only a nickname, a status, the elapsed time of the current session and three totals are stored.
// Nothing about notes, tasks or titles ever reaches the server. Shared by the Worker and the Node server.
export const CODE = /^[A-HJ-NP-Z2-9]{6}$/
const ID = /^[a-z0-9]{8,32}$/
export const MSG_KEEP_MS = 7 * 86400_000, MSG_ROOM_MAX = 400, MSG_LEN = 500
export const GOAL_ID = 'roomgoal0'
export const MAX_MEMBERS = 12, ONLINE_MS = 120_000, KEEP_MS = 12 * 3600_000
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n)
const int = (v, lo, hi) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo }
export const newCode = (rand = n => crypto.getRandomValues(new Uint8Array(n))) => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return [...rand(6)].map(b => a[b % a.length]).join('') }

/** store: async { upsert(code, row), list(code), remove(code, id), purge(before) } */
export async function heartbeat(store, code, body, now = Date.now()) {
  if (!CODE.test(code)) return { code: 400, body: { error: 'bad-code' } }
  const id = String(body?.id ?? ''); if (!ID.test(id)) return { code: 400, body: { error: 'bad-id' } }
  const nick = clean(body.nick, 20); if (!nick) return { code: 400, body: { error: 'bad-nick' } }
  const rows = await store.list(code)
  if (!rows.some(r => r.id === id) && rows.filter(r => r.id !== GOAL_ID && now - r.seen < KEEP_MS).length >= MAX_MEMBERS) return { code: 409, body: { error: 'full' } }
  const st = ['studying', 'break', 'idle'].includes(body.status) ? body.status : 'idle'
  const el = int(body.el, 0, 6 * 3600_000)
  await store.upsert(code, { id, nick, status: st, since: now - el, label: clean(body.label, 40), today: int(body.today, 0, 24 * 3600_000), week: int(body.week, 0, 7 * 24 * 3600_000), streak: int(body.streak, 0, 9999), goal: int(body.goal, 0, 1440), seen: now })
  if (Math.random() < 0.02) await store.purge(now - KEEP_MS)
  if (Math.random() < 0.02 && store.purgeMsgs) await store.purgeMsgs(now - MSG_KEEP_MS).catch(() => {})
  const g = rows.find(r => r.id === GOAL_ID); if (g) await store.upsert(code, { ...g, seen: now })
  const v = await view(store, code, now)
  if (store.msgs) v.msgs = await store.msgs(code, int(body.since, 0, 2 ** 40)).catch(() => [])
  return { code: 200, body: v }
}
export async function say(store, code, body, now = Date.now()) {
  if (!CODE.test(code)) return { code: 400, body: { error: 'bad-code' } }
  const id = String(body?.id ?? ''); if (!ID.test(id)) return { code: 400, body: { error: 'bad-id' } }
  const nick = clean(body.nick, 20), text = clean(body.text, MSG_LEN); if (!nick || !text) return { code: 400, body: { error: 'empty' } }
  const rows = await store.list(code); if (!rows.some(r => r.id === id)) return { code: 403, body: { error: 'join-first' } }
  const last = await store.lastMsg(code, id); if (last && now - last < 800) return { code: 429, body: { error: 'slow-down' } }
  await store.addMsg(code, { uid: id, nick, text, ts: now }, MSG_ROOM_MAX)
  return { code: 200, body: { ok: true, msgs: await store.msgs(code, int(body.since, 0, 2 ** 40)) } }
}
export async function setGoal(store, code, body, now = Date.now()) {
  if (!CODE.test(code)) return { code: 400, body: { error: 'bad-code' } }
  const id = String(body?.id ?? ''); if (!ID.test(id)) return { code: 400, body: { error: 'bad-id' } }
  const rows = await store.list(code), me = rows.find(r => r.id === id); if (!me) return { code: 403, body: { error: 'join-first' } }
  await store.upsert(code, { id: GOAL_ID, nick: '_', status: 'idle', since: now, label: me.nick, today: 0, week: 0, streak: 0, goal: int(body.min, 0, 99 * 60), seen: now })
  return { code: 200, body: await view(store, code, now) }
}
export async function view(store, code, now = Date.now()) {
  const all = (await store.list(code)).filter(r => now - r.seen < KEEP_MS), rows = all.filter(r => r.id !== GOAL_ID), g = all.find(r => r.id === GOAL_ID)
  return { now, roomGoal: { min: g ? g.goal || 0 : 0, by: g ? g.label : '', at: g ? g.since : 0 }, members: rows.map(r => ({ id: r.id, nick: r.nick, status: r.status, el: r.status === 'idle' ? 0 : Math.max(0, now - r.since), label: r.label, today: r.today, week: r.week, streak: r.streak, goal: r.goal || 0, online: now - r.seen < ONLINE_MS })) }
}
export async function leave(store, code, id) { if (!CODE.test(code) || !ID.test(String(id))) return { code: 400, body: { error: 'bad-request' } }; await store.remove(code, id); return { code: 200, body: { ok: true } } }

/** Routes shared by both servers. Returns null when the path is not a room path. */
export async function route(store, method, path, body, now) {
  const m = /^\/v1\/room\/([A-Za-z0-9]{6})\/(hb|leave|say|goal)$/.exec(path); if (!m) return null
  if (method !== 'POST') return { code: 405, body: { error: 'method' } }
  const code = m[1].toUpperCase()
  return m[2] === 'hb' ? heartbeat(store, code, body, now) : m[2] === 'say' ? say(store, code, body, now) : m[2] === 'goal' ? setGoal(store, code, body, now) : leave(store, code, body?.id)
}
export const memoryStore = () => { const m = new Map(); return {
  async upsert(c, r) { (m.get(c) ?? m.set(c, new Map()).get(c)).set(r.id, r) },
  async list(c) { return [...(m.get(c)?.values() ?? [])] },
  async remove(c, id) { m.get(c)?.delete(id) },
  _m: new Map(), _n: 0,
  async addMsg(c, r, max) { const a = this._m.get(c) ?? this._m.set(c, []).get(c); a.push({ id: ++this._n, ...r }); while (a.length > max) a.shift() },
  async msgs(c, since) { return (this._m.get(c) ?? []).filter(x => x.id > since).slice(-60) },
  async lastMsg(c, uid) { const a = (this._m.get(c) ?? []).filter(x => x.uid === uid); return a.length ? a[a.length - 1].ts : 0 },
  async purgeMsgs(b) { for (const [, a] of this._m) { while (a.length && a[0].ts < b) a.shift() } },
  async purge(b) { for (const [c, g] of m) { for (const [i, r] of g) if (r.seen < b) g.delete(i); if (!g.size) m.delete(c) } } } }
export const ROOMS_SQL = 'CREATE TABLE IF NOT EXISTS room_members(code TEXT NOT NULL, id TEXT NOT NULL, nick TEXT NOT NULL, status TEXT NOT NULL, since INTEGER NOT NULL, label TEXT NOT NULL DEFAULT \'\', today INTEGER NOT NULL DEFAULT 0, week INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, goal INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL, PRIMARY KEY(code,id)); CREATE TABLE IF NOT EXISTS room_msgs(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, uid TEXT NOT NULL, nick TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS room_msgs_c ON room_msgs(code, id);'
const UP = 'INSERT INTO room_members(code,id,nick,status,since,label,today,week,streak,goal,seen) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(code,id) DO UPDATE SET nick=excluded.nick,status=excluded.status,since=excluded.since,label=excluded.label,today=excluded.today,week=excluded.week,streak=excluded.streak,goal=excluded.goal,seen=excluded.seen'
const A = r => [r.id, r.nick, r.status, r.since, r.label, r.today, r.week, r.streak, r.goal, r.seen]
/** D1 store (Workers). */
export const d1Store = db => ({
  async upsert(c, r) { await db.prepare(UP).bind(c, ...A(r)).run() },
  async list(c) { return (await db.prepare('SELECT id,nick,status,since,label,today,week,streak,goal,seen FROM room_members WHERE code=?').bind(c).all()).results },
  async remove(c, id) { await db.prepare('DELETE FROM room_members WHERE code=? AND id=?').bind(c, id).run() },
  async purge(b) { await db.prepare('DELETE FROM room_members WHERE seen<?').bind(b).run() },
  async addMsg(c, r, max) { await db.batch([db.prepare('INSERT INTO room_msgs(code,uid,nick,text,ts) VALUES(?,?,?,?,?)').bind(c, r.uid, r.nick, r.text, r.ts), db.prepare('DELETE FROM room_msgs WHERE code=? AND id NOT IN (SELECT id FROM room_msgs WHERE code=? ORDER BY id DESC LIMIT ?)').bind(c, c, max)]) },
  async msgs(c, since) { return (await db.prepare('SELECT id,uid,nick,text,ts FROM room_msgs WHERE code=? AND id>? ORDER BY id DESC LIMIT 60').bind(c, since).all()).results.reverse() },
  async lastMsg(c, uid) { const r = await db.prepare('SELECT MAX(ts) AS t FROM room_msgs WHERE code=? AND uid=?').bind(c, uid).first(); return r?.t ?? 0 },
  async purgeMsgs(b) { await db.prepare('DELETE FROM room_msgs WHERE ts<?').bind(b).run() } })
/** node:sqlite store (self-host). */
export const sqliteStore = db => { db.exec(ROOMS_SQL); return {
  async upsert(c, r) { db.prepare(UP).run(c, ...A(r)) },
  async list(c) { return db.prepare('SELECT id,nick,status,since,label,today,week,streak,goal,seen FROM room_members WHERE code=?').all(c) },
  async remove(c, id) { db.prepare('DELETE FROM room_members WHERE code=? AND id=?').run(c, id) },
  async purge(b) { db.prepare('DELETE FROM room_members WHERE seen<?').run(b) },
  async addMsg(c, r, max) { db.prepare('INSERT INTO room_msgs(code,uid,nick,text,ts) VALUES(?,?,?,?,?)').run(c, r.uid, r.nick, r.text, r.ts); db.prepare('DELETE FROM room_msgs WHERE code=? AND id NOT IN (SELECT id FROM room_msgs WHERE code=? ORDER BY id DESC LIMIT ?)').run(c, c, max) },
  async msgs(c, since) { return db.prepare('SELECT id,uid,nick,text,ts FROM room_msgs WHERE code=? AND id>? ORDER BY id DESC LIMIT 60').all(c, since).reverse() },
  async lastMsg(c, uid) { return db.prepare('SELECT MAX(ts) AS t FROM room_msgs WHERE code=? AND uid=?').get(c, uid)?.t ?? 0 },
  async purgeMsgs(b) { db.prepare('DELETE FROM room_msgs WHERE ts<?').run(b) } } }
