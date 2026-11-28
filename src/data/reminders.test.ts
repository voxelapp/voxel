import { describe, it, expect } from 'vitest'
import { dueReminders, DEF, taskMoment } from './reminders'
const T = (id: string, dueAt: number | null, status = 'open') => ({ id, type: 'task', title: id, status, dueAt, deletedAt: null } as any)
const E = (id: string, start: number) => ({ id, title: id, start, end: start + 3600e3, allDay: false, deletedAt: null } as any)
const base = new Date('2026-03-10T08:00:00').getTime()
describe('reminders', () => {
  it('fires a task at its due time, not before', () => {
    const t = T('a', base + 3600e3)
    expect(dueReminders([t], [], base, DEF, new Set())).toHaveLength(0)
    expect(dueReminders([t], [], base + 3600e3, DEF, new Set())).toHaveLength(1)
  })
  it('skips done, stale and already seen', () => {
    const now = base + 10 * 3600e3
    expect(dueReminders([T('a', base + 3600e3, 'done')], [], now, DEF, new Set())).toHaveLength(0)
    expect(dueReminders([T('a', base)], [], now, DEF, new Set())).toHaveLength(0)
    expect(dueReminders([T('a', now)], [], now, DEF, new Set([`t:a:${now}`]))).toHaveLength(0)
  })
  it('date-only tasks remind at the configured hour', () => {
    const d = new Date('2026-03-10T00:00:00').getTime()
    expect(new Date(taskMoment(d, 9)).getHours()).toBe(9)
    expect(dueReminders([T('a', d)], [], new Date('2026-03-10T08:59:00').getTime(), DEF, new Set())).toHaveLength(0)
    expect(dueReminders([T('a', d)], [], new Date('2026-03-10T09:01:00').getTime(), DEF, new Set())).toHaveLength(1)
  })
  it('events fire inside the lead window and respect off', () => {
    const e = E('e', base + 8 * 60e3)
    expect(dueReminders([], [e], base, DEF, new Set())[0].body).toMatch(/Starts in 8 min/)
    expect(dueReminders([], [E('f', base + 30 * 60e3)], base, DEF, new Set())).toHaveLength(0)
    expect(dueReminders([], [e], base, { ...DEF, on: false }, new Set())).toHaveLength(0)
  })
})
