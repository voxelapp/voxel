import { describe, it, expect } from 'vitest'
import { eventsByDay, dayKey } from './calIndex'
import { isTestEvent, upcomingExams } from './exams'
import type { CalEvent } from '../shared/types'
const D = 86400000
const base = new Date(2026, 11, 7, 0, 0, 0, 0).getTime()
const ev = (id: string, title: string, start: number, end: number, extra: Partial<CalEvent> = {}): CalEvent => ({ id, title, start, end, allDay: false, calId: 'c', updatedAt: 1, deletedAt: null, ...extra } as CalEvent)
const sample: CalEvent[] = [
  ev('a', 'CLAT UG', base, base, { allDay: true }),
  ev('b', 'Mock test, Physics', base + 9 * 3600000, base + 11 * 3600000),
  ev('c', 'Custom paper', base + D, base + 3 * D, { allDay: true, testCat: 'school' }),
  ev('d', 'Entrance exam', base + 2 * D - 3600000, base + 2 * D + 3 * 3600000),
  ev('e', 'JEE Main session', base + 5 * D, base + 5 * D + 1),
]
describe('every test appears on the calendar', () => {
  it('places every test on each day it touches', () => {
    const m = eventsByDay(sample)
    for (const e of sample.filter(isTestEvent)) {
      const last = Math.max(e.start, e.end - 1)
      for (let t = new Date(e.start).setHours(0, 0, 0, 0); t <= last; t += D) expect((m.get(dayKey(t)) ?? []).map(x => x.id), e.title).toContain(e.id)
    }
  })
  it('lists the same tests the Tests page lists', () => {
    const m = eventsByDay(sample); const onCal = new Set([...m.values()].flat().map(e => e.id))
    for (const x of upcomingExams(sample, base - D, 50)) expect(onCal.has(x.id), x.title).toBe(true)
  })
  it('keeps date-only events with end equal to start', () => {
    expect((eventsByDay([sample[0]]).get(dayKey(base)) ?? []).length).toBe(1)
  })
})
