import { describe, it, expect } from 'vitest'
import { upcomingExams, daysLeft } from './exams'
const E = (id: string, title: string, start: number, mins = 180, allDay = false) => ({ id, title, start, end: start + mins * 60000, allDay, calId: 'c', updatedAt: 0, deletedAt: null } as any)
const now = new Date('2026-03-10T12:00:00').getTime(), D = 86400000
describe('exams', () => {
  it('counts calendar days', () => { expect(daysLeft(now + 3 * D, now)).toBe(3); expect(daysLeft(now + 2 * 3600e3, now)).toBe(0) })
  it('keeps exams, drops other events and past ones, sorted', () => {
    const r = upcomingExams([E('a', 'Final: Physics', now + 12 * D), E('b', 'Gym', now + D), E('c', 'Midterm: Maths', now + 5 * D), E('d', 'Final: Old', now - 3 * D), E('e', 'Results day', now + D, 60, true), E('f', 'Exam revision plan', now + D)], now)
    expect(r.map(x => x.id)).toEqual(['c', 'a'])
  })
  it('shows an exam that is running now', () => { expect(upcomingExams([E('a', 'Quiz', now - 3600e3, 120)], now)).toHaveLength(1) })
})
