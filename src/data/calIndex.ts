import type { CalEvent } from '../shared/types'
const DAY = 86400000
const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
export const dayKey = (t: number) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
/** Every day an event touches, so month, week and agenda all place it. Date-only events with end equal to start still land on their day. */
export function eventsByDay(events: CalEvent[]): Map<string, CalEvent[]> {
  const m = new Map<string, CalEvent[]>()
  for (const e of events) {
    if (e.deletedAt) continue
    const last = Math.max(e.start, e.end - 1)
    for (let t = dayStart(e.start), n = 0; t <= last && n < 400; t += DAY, n++) { const k = dayKey(t); m.set(k, [...(m.get(k) ?? []), e]) }
  }
  return m
}
