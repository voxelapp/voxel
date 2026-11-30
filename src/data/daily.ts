import type { Item } from '../shared/types'
import type { Repos } from './repo'
import { useUI } from '../store'

const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const dailyTitle = (t: number) => `Daily ${dayKey(t)}`
// A daily note is matched by its marker or by the legacy title format, so Home, Calendar and Ctrl+K always land on the same note.
export const findDaily = (items: Item[], wingId: string | null, t: number) => items.find(i => i.type === 'note' && !i.deletedAt && i.wingId === wingId && (i.data?.daily === dayKey(t) || i.title === dailyTitle(t)))

/** Body for a new daily note: the day's open tasks as a checklist, then room to write. */
export function dailyBody(items: Item[], wingId: string | null, t: number) {
  const a = new Date(t).setHours(0, 0, 0, 0), b = a + 86400000
  const due = items.filter(i => i.type === 'task' && !i.deletedAt && i.status !== 'done' && i.wingId === wingId && i.dueAt && i.dueAt >= a && i.dueAt < b)
  const date = new Date(t).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  return `# ${date}\n\n## Plan\n${due.length ? due.map(i => `- [ ] ${i.title}`).join('\n') : '- [ ] Main goal for today'}\n\n## Notes\n\n## What went well\n\n## Tomorrow\n- [ ] Main goal for tomorrow`
}

export async function openDailyNote(repos: Repos, items: Item[], wingId: string | null, t = Date.now()) {
  let n = findDaily(items, wingId, t)
  if (!n) n = await repos.items.create({ type: 'note', title: dailyTitle(t), wingId, body: dailyBody(items, wingId, t), tags: ['daily'], data: { daily: dayKey(t) } } as any)
  if (!findDaily(items, wingId, t)) await new Promise(r => setTimeout(r, 250)) // let the new note reach the list before selecting it
  useUI.getState().open(n.id)
}
