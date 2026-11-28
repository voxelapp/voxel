import { describe, it, expect } from 'vitest'
import { parseQuick } from './events'
describe('parseQuick', () => {
  const now = new Date(2026, 10, 28, 9, 0).getTime() // Saturday
  it('parses day, time, duration', () => {
    const r = parseQuick('maths tuition tuesday 6pm for 2h', now)!
    const s = new Date(r.start); expect([s.getDay(), s.getHours(), (r.end - r.start) / 3600000, r.title]).toEqual([2, 18, 2, 'Maths tuition'])
    const t = new Date(parseQuick('dentist tomorrow at 4:30 pm', now)!.start); expect([t.getDate(), t.getHours(), t.getMinutes()]).toEqual([29, 16, 30])
    expect(parseQuick('buy milk', now)).toBeNull()
  })
})

import { parseTaskInput } from './events'
describe('parseTaskInput', () => {
  it('parses priority, tag and date', () => {
    const now = new Date(2026, 10, 28, 9, 0).getTime()
    const r = parseTaskInput('pay fees tomorrow p1 #finance', now)
    expect([r.title, r.pri, r.tags, new Date(r.dueAt!).getDate()]).toEqual(['Pay fees', 1, ['finance'], 29])
    expect(parseTaskInput('read chapter 4', now).dueAt).toBeNull()
  })
})
