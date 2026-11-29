import { addSample, clearSample, KEEP_SPACES_KEY, type Repos } from './repo'
import PRESETS from './presets.json'
import { newSyllabusData } from './syllabus'

export const WELCOME_KEY = 'voxel.welcome', TOUR_KEY = 'voxel.tour', NAME_KEY = 'voxel.name'
export const needsWelcome = () => { try { return localStorage.getItem(WELCOME_KEY) !== '1' } catch { return false } }
export const needsTour = () => { try { return localStorage.getItem(WELCOME_KEY) === '1' && localStorage.getItem(TOUR_KEY) !== '1' } catch { return false } }
export const userName = () => { try { return (localStorage.getItem(NAME_KEY) || '').trim() } catch { return '' } }
export const SUGGESTED = ['Physics', 'Chemistry', 'Maths', 'Biology', 'English', 'History', 'Computer Science', 'Economics']
export const COLORS = ['#5b5bd6', '#2a9d8f', '#d98324', '#c4527a', '#3b82c4', '#8a6fd1', '#4f9d4f', '#c9a227']
export interface Prefs { name: string; spaces: string[]; presetIds: string[]; sample: boolean }

const uid = () => Math.random().toString(36).slice(2, 10)
/** Applies the onboarding choices: name, spaces, optional official syllabi, and whether the sample content stays. */
export async function applyPrefs(r: Repos, p: Prefs): Promise<string | null> {
  const name = p.name.trim().slice(0, 40)
  if (name) localStorage.setItem(NAME_KEY, name); else localStorage.removeItem(NAME_KEY)
  try { localStorage.setItem(KEEP_SPACES_KEY, JSON.stringify(p.spaces.map(x => x.trim()).filter(Boolean))) } catch { /* ignore */ }
  if (p.sample) {
    const g = (await r.wings.list()).find(w => w.name === 'General')
    await addSample(r)
    if (g) { const all = await r.db.items.toArray(); if (!all.some(i => !i.deletedAt && i.wingId === g.id)) { const now = Date.now(); await r.db.wings.update(g.id, { deletedAt: now, updatedAt: now }) } }
  } else {
    await clearSample(r)
    const live = await r.db.items.toArray(), used = new Set(live.filter(i => !i.deletedAt).map(i => i.wingId))
    for (const w of await r.wings.list()) if (!used.has(w.id)) {
      const now = Date.now()
      await r.db.transaction('rw', r.db.wings, r.db.outbox, async () => { await r.db.wings.update(w.id, { deletedAt: now, updatedAt: now }); await r.db.outbox.add({ table: 'wings', rowId: w.id, op: 'upsert', at: now }) })
    }
  }
  const landing = p.sample ? (await r.wings.list())[0]?.id ?? null : null
  const have = new Set((await r.wings.list()).map(w => w.name.toLowerCase()))
  let k = (await r.wings.list()).length
  const created: string[] = []
  for (const s of p.spaces.map(x => x.trim()).filter(Boolean)) if (!have.has(s.toLowerCase())) { const w = await r.wings.create(s, COLORS[k++ % COLORS.length]); created.push(w.id); have.add(s.toLowerCase()) }
  let all = await r.wings.list()
  if (!all.length) { const w = await r.wings.create('General', COLORS[0]); created.push(w.id); all = [w] }
  const home = created[0] ?? all[0].id
  for (const id of p.presetIds) {
    const pre = PRESETS.find(x => x.id === id); if (!pre) continue
    const secs = pre.sections.map(s => ({ id: uid(), name: s.name, topics: s.topics.map(t => ({ id: uid(), t, s: 0 as const })) }))
    await r.items.create({ type: 'goal', title: pre.name, wingId: home, data: newSyllabusData(secs, pre.source) as any })
  }
  r.notify()
  return landing ?? home
}
