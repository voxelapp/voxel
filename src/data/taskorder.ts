import type { Item } from '../shared/types'

export type TaskView = 'date' | 'priority'
export const PRI_NAME = ['', 'Urgent', 'High', 'Medium', 'No priority'] as const
export const priOf = (i: Item): 1 | 2 | 3 | 4 => { const p = Number(i.data?.pri); return p >= 1 && p <= 3 ? (p as 1 | 2 | 3) : 4 }
const day0 = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
const NONE = 9e15

/** Date view order: calendar day first, then priority, then time of day, then oldest first. */
export const byDatePri = (a: Item, b: Item) => (a.dueAt == null ? NONE : day0(a.dueAt)) - (b.dueAt == null ? NONE : day0(b.dueAt)) || priOf(a) - priOf(b) || (a.dueAt ?? NONE) - (b.dueAt ?? NONE) || a.createdAt - b.createdAt
/** Priority view order: priority first, then due date, then oldest first. */
export const byPriDate = (a: Item, b: Item) => priOf(a) - priOf(b) || (a.dueAt ?? NONE) - (b.dueAt ?? NONE) || a.createdAt - b.createdAt

export function groupTasks(live: Item[], view: TaskView, now = Date.now()): (readonly [string, Item[]])[] {
  if (view === 'priority') return ([1, 2, 3, 4] as const).map(p => [p === 4 ? 'No priority' : `P${p} ${PRI_NAME[p]}`, live.filter(i => priOf(i) === p).sort(byPriDate)] as const).filter(([, l]) => l.length)
  const t0 = day0(now)
  const bucket = (i: Item) => i.dueAt == null ? 'No date' : i.dueAt < t0 ? 'Overdue' : i.dueAt < t0 + 86400000 ? 'Today' : 'Upcoming'
  return ['Overdue', 'Today', 'Upcoming', 'No date'].map(g => [g, live.filter(i => bucket(i) === g).sort(byDatePri)] as const).filter(([, l]) => l.length)
}
