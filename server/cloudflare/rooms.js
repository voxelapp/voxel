// Study rooms: a small, account-free presence service. A room is just a 6 character code.
// Only a nickname, a status, the elapsed time of the current session and three totals are stored.
// Nothing about notes, tasks or titles ever reaches the server. Shared by the Worker and the Node server.
export const CODE = /^[A-HJ-NP-Z2-9]{6}$/
const ID = /^[a-z0-9]{8,32}$/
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
  if (!rows.some(r => r.id === id) && rows.filter(r => now - r.seen < KEEP_MS).length >= MAX_MEMBERS) return { code: 409, body: { error: 'full' } }
  const st = ['studying', 'break', 'idle'].includes(body.status) ? body.status : 'idle'
  const el = int(body.el, 0, 6 * 3600_000)
  await store.upsert(code, { id, nick, status: st, since: now - el, label: clean(body.label, 40), today: int(body.today, 0, 24 * 3600_000), week: int(body.week, 0, 7 * 24 * 3600_000), streak: int(body.streak, 0, 9999), goal: int(body.goal, 0, 1440), seen: now })
  if (Math.random() < 0.02) await store.purge(now - KEEP_MS)
  return { code: 200, body: await view(store, code, now) }
}
export async function view(store, code, now = Date.now()) {
  const rows = (await store.list(code)).filter(r => now - r.seen < KEEP_MS)
  return { now, members: rows.map(r => ({ id: r.id, nick: r.nick, status: r.status, el: r.status === 'idle' ? 0 : Math.max(0, now - r.since), label: r.label, today: r.today, week: r.week, streak: r.streak, goal: r.goal || 0, online: now - r.seen < ONLINE_MS })) }
}
export async function leave(store, code, id) { if (!CODE.test(code) || !ID.test(String(id))) return { code: 400, body: { error: 'bad-request' } }; await store.remove(code, id); return { code: 200, body: { ok: true } } }

/** Routes shared by both servers. Returns null when the path is not a room path. */
export async function route(store, method, path, body, now) {
  const m = /^\/v1\/room\/([A-Za-z0-9]{6})\/(hb|leave)$/.exec(path); if (!m) return null
  if (method !== 'POST') return { code: 405, body: { error: 'method' } }
  const code = m[1].toUpperCase()
  return m[2] === 'hb' ? heartbeat(store, code, body, now) : leave(store, code, body?.id)
}
export const memoryStore = () => { const m = new Map(); return {
  async upsert(c, r) { (m.get(c) ?? m.set(c, new Map()).get(c)).set(r.id, r) },
  async list(c) { return [...(m.get(c)?.values() ?? [])] },
  async remove(c, id) { m.get(c)?.delete(id) },
  async purge(b) { for (const [c, g] of m) { for (const [i, r] of g) if (r.seen < b) g.delete(i); if (!g.size) m.delete(c) } } } }
export const ROOMS_SQL = 'CREATE TABLE IF NOT EXISTS room_members(code TEXT NOT NULL, id TEXT NOT NULL, nick TEXT NOT NULL, status TEXT NOT NULL, since INTEGER NOT NULL, label TEXT NOT NULL DEFAULT \'\', today INTEGER NOT NULL DEFAULT 0, week INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, goal INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL, PRIMARY KEY(code,id));'
const UP = 'INSERT INTO room_members(code,id,nick,status,since,label,today,week,streak,goal,seen) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(code,id) DO UPDATE SET nick=excluded.nick,status=excluded.status,since=excluded.since,label=excluded.label,today=excluded.today,week=excluded.week,streak=excluded.streak,goal=excluded.goal,seen=excluded.seen'
const A = r => [r.id, r.nick, r.status, r.since, r.label, r.today, r.week, r.streak, r.goal, r.seen]
/** D1 store (Workers). */
export const d1Store = db => ({
  async upsert(c, r) { await db.prepare(UP).bind(c, ...A(r)).run() },
  async list(c) { return (await db.prepare('SELECT id,nick,status,since,label,today,week,streak,goal,seen FROM room_members WHERE code=?').bind(c).all()).results },
  async remove(c, id) { await db.prepare('DELETE FROM room_members WHERE code=? AND id=?').bind(c, id).run() },
  async purge(b) { await db.prepare('DELETE FROM room_members WHERE seen<?').bind(b).run() } })
/** node:sqlite store (self-host). */
export const sqliteStore = db => { db.exec(ROOMS_SQL); return {
  async upsert(c, r) { db.prepare(UP).run(c, ...A(r)) },
  async list(c) { return db.prepare('SELECT id,nick,status,since,label,today,week,streak,goal,seen FROM room_members WHERE code=?').all(c) },
  async remove(c, id) { db.prepare('DELETE FROM room_members WHERE code=? AND id=?').run(c, id) },
  async purge(b) { db.prepare('DELETE FROM room_members WHERE seen<?').run(b) } } }
