// Voxel MCP server (streamable HTTP, JSON responses) on the sync Worker.
// Tokens are separate from the sync token: scoped (ro / rw / rwd), revocable, rotatable.
// Deletes are soft (deletedAt). Every write is logged with before/after so it can be undone from the app.
const enc = new TextEncoder(), dec = new TextDecoder()
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('')
const rank = { ro: 1, rw: 2, rwd: 3 }
const now = () => Date.now()

export async function getRec(env, ns, name) {
  const r = await env.DB.prepare('SELECT data,chunks FROM blobs WHERE ns=? AND name=?').bind(ns, name).first()
  if (!r || r.chunks) return null
  try { return JSON.parse(dec.decode(new Uint8Array(r.data))) } catch { return null }
}
async function putRec(env, ns, name, obj) {
  const body = enc.encode(JSON.stringify(obj)); const u = obj.updatedAt ?? now()
  await env.DB.prepare('INSERT INTO blobs(ns,name,u,data,chunks,size) VALUES(?,?,?,?,0,?) ON CONFLICT(ns,name) DO UPDATE SET u=excluded.u,data=excluded.data,chunks=0,size=excluded.size').bind(ns, name, u, body, body.byteLength).run()
}
async function allRecs(env, ns, prefix) {
  const r = await env.DB.prepare('SELECT data FROM blobs WHERE ns=? AND name LIKE ? AND chunks=0').bind(ns, prefix + '-%').all()
  const out = []; for (const x of r.results) { try { out.push(JSON.parse(dec.decode(new Uint8Array(x.data)))) } catch {} }
  return out
}
const uuid = () => crypto.randomUUID()
const day = t => new Date(t).toISOString().slice(0, 10)

async function log(env, ctx, tool, tbl, id, before, after) {
  await env.DB.prepare('INSERT INTO mcp_log(ns,ts,label,tool,tbl,rid,before,after,undone) VALUES(?,?,?,?,?,?,?,?,0)').bind(ctx.ns, now(), ctx.label, tool, tbl, id, before ? JSON.stringify(before) : null, after ? JSON.stringify(after) : null).run()
}
async function save(env, ctx, tool, tbl, rec, before) { await putRec(env, ctx.ns, `${tbl}-${rec.id}.json`, rec); await log(env, ctx, tool, tbl, rec.id, before, rec); return rec }

const slim = i => ({ id: i.id, type: i.type, title: i.title, status: i.status, dueAt: i.dueAt ? new Date(i.dueAt).toISOString() : null, space: i.wingId, tags: i.tags, pinned: i.pinned, updated: new Date(i.updatedAt).toISOString() })
const parseTime = v => { if (v == null || v === '') return null; if (typeof v === 'number') return v; const t = Date.parse(v); if (Number.isNaN(t)) throw new Error('bad date: ' + v); return t }

const S = (props, req = []) => ({ type: 'object', properties: props, required: req, additionalProperties: false })
const str = d => ({ type: 'string', description: d }), num = d => ({ type: 'number', description: d }), arr = d => ({ type: 'array', items: { type: 'string' }, description: d })
const TOOLS = [
  ['voxel_list_spaces', 'ro', 'List spaces (wings) with ids.', S({})],
  ['voxel_search', 'ro', 'Search notes and tasks by text (title, body, tags).', S({ query: str('text to find'), type: str('note, task, goal or omit for all'), limit: num('max results, default 20') }, ['query'])],
  ['voxel_list_tasks', 'ro', 'List tasks. status: open (default), done or all.', S({ status: str('open | done | all'), due_before: str('ISO date'), space: str('space id'), limit: num('default 50') })],
  ['voxel_get_item', 'ro', 'Get one note, task or goal in full, including body.', S({ id: str('item id') }, ['id'])],
  ['voxel_create_note', 'rw', 'Create a note.', S({ title: str('title'), body: str('markdown body'), space: str('space id'), tags: arr('tags') }, ['title'])],
  ['voxel_create_task', 'rw', 'Create a task.', S({ title: str('title'), body: str('details'), due: str('ISO date or datetime'), space: str('space id'), tags: arr('tags'), estimate_minutes: num('time estimate') }, ['title'])],
  ['voxel_update_item', 'rw', 'Update a note or task. Only given fields change. status: open or done.', S({ id: str('item id'), title: str('title'), body: str('body'), status: str('open | done'), due: str('ISO date, or empty string to clear'), space: str('space id'), tags: arr('tags'), pinned: { type: 'boolean' } }, ['id'])],
  ['voxel_delete_item', 'rwd', 'Move a note or task to trash (restorable for 30 days).', S({ id: str('item id') }, ['id'])],
  ['voxel_restore_item', 'rw', 'Restore an item or event from trash.', S({ id: str('item id or event id') }, ['id'])],
  ['voxel_list_trash', 'ro', 'List trashed items and events from the last 30 days.', S({})],
  ['voxel_list_events', 'ro', 'List calendar events between two ISO dates (default: next 14 days).', S({ from: str('ISO date'), to: str('ISO date') })],
  ['voxel_create_event', 'rw', 'Create a calendar event.', S({ title: str('title'), start: str('ISO datetime, or date for all-day'), end: str('ISO datetime'), all_day: { type: 'boolean' }, calendar: str('calendar id (optional)') }, ['title', 'start'])],
  ['voxel_update_event', 'rw', 'Update a calendar event.', S({ id: str('event id'), title: str('title'), start: str('ISO datetime'), end: str('ISO datetime') }, ['id'])],
  ['voxel_delete_event', 'rwd', 'Move a calendar event to trash (restorable for 30 days).', S({ id: str('event id') }, ['id'])],
  ['voxel_goals_progress', 'ro', 'Progress for every goal / syllabus: sections, topics, percent confident.', S({})],
  ['voxel_log_focus', 'rw', 'Log a focus session that already happened.', S({ label: str('what you worked on'), minutes: num('length in minutes'), end: str('ISO datetime, default now'), task_id: str('task id (optional)') }, ['label', 'minutes'])],
  ['voxel_list_files', 'ro', 'List files and folders. Folders are records with mime inode/directory; path is the folder path.', S({ folder: str('folder path, e.g. Physics/Mech; omit for all'), query: str('name filter') })],
  ['voxel_create_folder', 'rw', 'Create a folder in Files.', S({ path: str('full path, e.g. Physics/Mech') }, ['path'])],
  ['voxel_move_file', 'rw', 'Rename or move a file (set name and/or folder path).', S({ id: str('file id'), name: str('new name'), folder: str('new folder path, empty for root') }, ['id'])],
  ['voxel_delete_file', 'rwd', 'Move a file or folder record to trash (restorable for 30 days).', S({ id: str('file id') }, ['id'])],
].map(([name, scope, description, inputSchema]) => ({ name, scope, description, inputSchema }))

async function call(env, ctx, name, a) {
  const t = TOOLS.find(x => x.name === name); if (!t) throw new Error('unknown tool')
  if (rank[ctx.scope] < rank[t.scope]) throw new Error(`This token is ${ctx.scope}; ${name} needs ${t.scope}. Create a token with that scope in Voxel settings.`)
  const items = async () => (await allRecs(env, ctx.ns, 'items'))
  const live = i => !i.deletedAt
  switch (name) {
    case 'voxel_list_spaces': return (await allRecs(env, ctx.ns, 'wings')).filter(live).map(w => ({ id: w.id, name: w.name }))
    case 'voxel_search': { const q = a.query.toLowerCase(); const lim = a.limit || 20
      return (await items()).filter(i => live(i) && (!a.type || i.type === a.type) && (i.title + ' ' + (i.body || '') + ' ' + (i.tags || []).join(' ')).toLowerCase().includes(q)).sort((x, y) => y.updatedAt - x.updatedAt).slice(0, lim).map(i => ({ ...slim(i), snippet: (i.body || '').slice(0, 160) })) }
    case 'voxel_list_tasks': { const st = a.status || 'open'; const before = parseTime(a.due_before)
      return (await items()).filter(i => live(i) && i.type === 'task' && (st === 'all' || (st === 'done') === (i.status === 'done')) && (!a.space || i.wingId === a.space) && (before == null || (i.dueAt != null && i.dueAt < before))).sort((x, y) => (x.dueAt ?? 9e15) - (y.dueAt ?? 9e15)).slice(0, a.limit || 50).map(slim) }
    case 'voxel_get_item': { const i = await getRec(env, ctx.ns, `items-${a.id}.json`); if (!i) throw new Error('not found'); return { ...slim(i), body: i.body, data: i.data } }
    case 'voxel_create_note': case 'voxel_create_task': { const n = now(); const task = name === 'voxel_create_task'
      const rec = { id: uuid(), wingId: a.space ?? null, type: task ? 'task' : 'note', title: a.title, body: a.body || '', data: task && a.estimate_minutes ? { est: a.estimate_minutes } : {}, tags: a.tags || [], status: 'open', pinned: false, dueAt: task ? parseTime(a.due) : null, parentId: null, createdAt: n, updatedAt: n, deletedAt: null }
      return slim(await save(env, ctx, name, 'items', rec, null)) }
    case 'voxel_update_item': { const b = await getRec(env, ctx.ns, `items-${a.id}.json`); if (!b) throw new Error('not found')
      const r = { ...b, updatedAt: now() }; if (a.title != null) r.title = a.title; if (a.body != null) r.body = a.body; if (a.status != null) r.status = a.status === 'done' ? 'done' : 'open'
      if (a.due !== undefined) r.dueAt = parseTime(a.due); if (a.space !== undefined) r.wingId = a.space || null; if (a.tags) r.tags = a.tags; if (a.pinned != null) r.pinned = a.pinned
      return slim(await save(env, ctx, name, 'items', r, b)) }
    case 'voxel_delete_item': return trash(env, ctx, name, 'items', a.id)
    case 'voxel_delete_event': return trash(env, ctx, name, 'events', a.id)
    case 'voxel_delete_file': return trash(env, ctx, name, 'files', a.id)
    case 'voxel_restore_item': { for (const tbl of ['items', 'events', 'files']) { const b = await getRec(env, ctx.ns, `${tbl}-${a.id}.json`); if (b) { await save(env, ctx, name, tbl, { ...b, deletedAt: null, updatedAt: now() }, b); return { restored: a.id, kind: tbl } } } throw new Error('not found') }
    case 'voxel_list_trash': { const cut = now() - 30 * 864e5; const out = []
      for (const tbl of ['items', 'events', 'files']) for (const r of await allRecs(env, ctx.ns, tbl)) if (r.deletedAt && r.deletedAt > cut) out.push({ id: r.id, kind: tbl, title: r.title ?? r.name, deleted: new Date(r.deletedAt).toISOString() })
      return out }
    case 'voxel_list_events': { const from = parseTime(a.from) ?? now(), to = parseTime(a.to) ?? from + 14 * 864e5
      return (await allRecs(env, ctx.ns, 'events')).filter(e => !e.deletedAt && e.start < to && e.end > from).sort((x, y) => x.start - y.start).map(e => ({ id: e.id, title: e.title, start: new Date(e.start).toISOString(), end: new Date(e.end).toISOString(), allDay: e.allDay, calendar: e.calId })) }
    case 'voxel_create_event': { const n = now(); const start = parseTime(a.start); const allDay = !!a.all_day
      let cal = a.calendar; if (!cal) { const cs = (await allRecs(env, ctx.ns, 'cals')).filter(c => !c.deletedAt); cal = cs[0]?.id; if (!cal) { cal = uuid(); await save(env, ctx, name, 'cals', { id: cal, name: 'Calendar', color: '#4F6BFF', updatedAt: n, deletedAt: null }, null) } }
      const rec = { id: uuid(), title: a.title, start, end: parseTime(a.end) ?? start + (allDay ? 864e5 - 6e4 : 36e5), allDay, calId: cal, itemId: null, wingId: null, updatedAt: n, deletedAt: null }
      await save(env, ctx, name, 'events', rec, null); return { id: rec.id, title: rec.title, start: new Date(rec.start).toISOString() } }
    case 'voxel_update_event': { const b = await getRec(env, ctx.ns, `events-${a.id}.json`); if (!b) throw new Error('not found'); const r = { ...b, updatedAt: now() }
      if (a.title != null) r.title = a.title; if (a.start) r.start = parseTime(a.start); if (a.end) r.end = parseTime(a.end); await save(env, ctx, name, 'events', r, b); return { id: r.id, title: r.title } }
    case 'voxel_goals_progress': return (await items()).filter(i => live(i) && i.type === 'goal' && i.data?.kind === 'syllabus').map(g => { const secs = g.data.sections || []; let n = 0, d = 0, l = 0; for (const s of secs) for (const t of s.topics) { n++; if (t.s === 2) d++; if (t.s === 1) l++ }
      return { id: g.id, title: g.title, topics: n, confident: d, learning: l, percent: n ? Math.round(d / n * 100) : 0, sections: secs.map(s => ({ name: s.name, topics: s.topics.length, confident: s.topics.filter(t => t.s === 2).length })) } })
    case 'voxel_log_focus': { const end = parseTime(a.end) ?? now(); const n = now()
      const rec = { id: uuid(), itemId: a.task_id || null, label: a.label, start: end - a.minutes * 6e4, end, updatedAt: n }; await save(env, ctx, name, 'time', rec, null); return { id: rec.id, minutes: a.minutes } }
    case 'voxel_list_files': { const q = (a.query || '').toLowerCase()
      return (await allRecs(env, ctx.ns, 'files')).filter(f => !f.deletedAt && (a.folder == null || (f.path || '') === a.folder) && (!q || f.name.toLowerCase().includes(q))).slice(0, 300).map(f => ({ id: f.id, name: f.name, path: f.path || '', folder: f.mime === 'inode/directory', size: f.size })) }
    case 'voxel_create_folder': { const parts = a.path.split('/').filter(Boolean); if (!parts.length) throw new Error('empty path'); const n = now()
      const rec = { id: uuid(), itemId: null, name: parts[parts.length - 1], mime: 'inode/directory', size: 0, createdAt: n, updatedAt: n, deletedAt: null, path: parts.slice(0, -1).join('/') }; await save(env, ctx, name, 'files', rec, null); return { id: rec.id, path: parts.join('/') } }
    case 'voxel_move_file': { const b = await getRec(env, ctx.ns, `files-${a.id}.json`); if (!b) throw new Error('not found'); const r = { ...b, updatedAt: now() }
      if (a.name) r.name = a.name; if (a.folder !== undefined) r.path = a.folder; await save(env, ctx, name, 'files', r, b); return { id: r.id, name: r.name, path: r.path || '' } }
  }
}
async function trash(env, ctx, tool, tbl, id) {
  const b = await getRec(env, ctx.ns, `${tbl}-${id}.json`); if (!b) throw new Error('not found')
  const n = now(); await save(env, ctx, tool, tbl, { ...b, deletedAt: n, updatedAt: n }, b); return { trashed: id, restorableUntil: new Date(n + 30 * 864e5).toISOString() }
}

export async function handleMcp(req, env, send) {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const row = tok ? await env.DB.prepare('SELECT ns,label,scope,revoked FROM mcp_tokens WHERE hash=?').bind(await sha(tok)).first() : null
  if (!row || row.revoked) return send(401, { error: 'bad-token' })
  const ctx = { ns: row.ns, label: row.label, scope: row.scope }
  await env.DB.prepare('UPDATE mcp_tokens SET last_used=? WHERE hash=?').bind(now(), await sha(tok)).run()
  if (req.method !== 'POST') return send(405, { error: 'method' })
  let msg; try { msg = await req.json() } catch { return send(400, { jsonrpc: '2.0', error: { code: -32700, message: 'parse error' }, id: null }) }
  const one = async m => {
    if (m.id === undefined) return null
    const ok = result => ({ jsonrpc: '2.0', id: m.id, result }), bad = (code, message) => ({ jsonrpc: '2.0', id: m.id, error: { code, message } })
    switch (m.method) {
      case 'initialize': return ok({ protocolVersion: m.params?.protocolVersion || '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'voxel', version: '1' }, instructions: 'Voxel notes, tasks, calendar, goals, focus and files. Deletes are soft and restorable for 30 days.' })
      case 'ping': return ok({})
      case 'tools/list': return ok({ tools: TOOLS.filter(t => rank[ctx.scope] >= rank[t.scope] || true).map(({ name, description, inputSchema, scope }) => ({ name, description: `${description} [needs ${scope}]`, inputSchema })) })
      case 'tools/call': try { const r = await call(env, ctx, m.params.name, m.params.arguments || {}); return ok({ content: [{ type: 'text', text: JSON.stringify(r, null, 1) }] }) } catch (e) { return ok({ isError: true, content: [{ type: 'text', text: String(e.message || e) }] }) }
      default: return bad(-32601, 'method not found')
    }
  }
  if (Array.isArray(msg)) { const r = (await Promise.all(msg.map(one))).filter(Boolean); return r.length ? send(200, r) : send(202, '') }
  const r = await one(msg); return r ? send(200, r) : send(202, '')
}

// Owner management (authenticated with the sync token, see worker.js).
export async function manage(req, url, env, ns, send) {
  const p = url.pathname.replace(/^\/v1\/mcp/, '')
  const mk = async (label, scope) => { const raw = crypto.getRandomValues(new Uint8Array(24)); const tok = 'vxm_' + btoa(String.fromCharCode(...raw)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); const h = await sha(tok)
    await env.DB.prepare('INSERT INTO mcp_tokens(hash,ns,label,scope,created,last_used,revoked) VALUES(?,?,?,?,?,0,0)').bind(h, ns, label, scope, now()).run(); return { token: tok, id: h.slice(0, 12) } }
  const find = async id => (await env.DB.prepare('SELECT hash,label,scope FROM mcp_tokens WHERE ns=? AND substr(hash,1,12)=? AND revoked=0').bind(ns, id).first())
  if (p === '/tokens' && req.method === 'GET') { const r = await env.DB.prepare('SELECT hash,label,scope,created,last_used,revoked FROM mcp_tokens WHERE ns=? ORDER BY created DESC').bind(ns).all(); return send(200, { tokens: r.results.map(t => ({ id: t.hash.slice(0, 12), label: t.label, scope: t.scope, created: t.created, lastUsed: t.last_used, revoked: !!t.revoked })) }) }
  if (p === '/tokens' && req.method === 'POST') { const b = await req.json().catch(() => ({})); const scope = ['ro', 'rw', 'rwd'].includes(b.scope) ? b.scope : 'rw'; return send(200, { ...(await mk(String(b.label || 'Agent').slice(0, 60), scope)), scope }) }
  let m = /^\/tokens\/([0-9a-f]{12})(\/rotate)?$/.exec(p)
  if (m) { const t = await find(m[1]); if (!t) return send(404, { error: 'not-found' })
    if (m[2] && req.method === 'POST') { await env.DB.prepare('UPDATE mcp_tokens SET revoked=1 WHERE hash=?').bind(t.hash).run(); return send(200, { ...(await mk(t.label, t.scope)), scope: t.scope }) }
    if (req.method === 'DELETE') { await env.DB.prepare('UPDATE mcp_tokens SET revoked=1 WHERE hash=?').bind(t.hash).run(); return send(200, { ok: true }) } }
  if (p === '/log' && req.method === 'GET') { const r = await env.DB.prepare('SELECT id,ts,label,tool,tbl,rid,before,after,undone FROM mcp_log WHERE ns=? ORDER BY id DESC LIMIT 100').bind(ns).all()
    return send(200, { log: r.results.map(l => { const o = l.after ? JSON.parse(l.after) : l.before ? JSON.parse(l.before) : {}; return { id: l.id, ts: l.ts, agent: l.label, tool: l.tool, kind: l.tbl, rid: l.rid, title: o.title ?? o.name ?? o.label ?? '', created: !l.before, undone: !!l.undone } }) }) }
  m = /^\/log\/(\d+)\/undo$/.exec(p)
  if (m && req.method === 'POST') { const l = await env.DB.prepare('SELECT * FROM mcp_log WHERE ns=? AND id=?').bind(ns, +m[1]).first(); if (!l || l.undone) return send(404, { error: 'not-found' })
    const name = `${l.tbl}-${l.rid}.json`; const n = now()
    if (l.before) await putRec(env, ns, name, { ...JSON.parse(l.before), updatedAt: n }); else { const cur = await getRec(env, ns, name); if (cur) await putRec(env, ns, name, { ...cur, deletedAt: n, updatedAt: n }) }
    await env.DB.prepare('UPDATE mcp_log SET undone=1 WHERE id=?').bind(l.id).run(); return send(200, { ok: true }) }
  return send(404, { error: 'not-found' })
}
