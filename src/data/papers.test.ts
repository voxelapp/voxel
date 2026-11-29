import { describe, it, expect } from 'vitest'
import { phase, totalOf, paperPct, insights, daysUntil, PaperData } from './papers'

const day = 86400000, now = new Date('2026-06-10T10:00:00').getTime()
const mk = (d: number, marks: (number | null)[], max = 100): PaperData => ({ kind: 'paper', date: now + d * day, type: 'Mock test', subjects: ['Physics', 'Chemistry', 'Maths'].slice(0, marks.length).map((name, i) => ({ name, score: marks[i], max })) })

describe('papers', () => {
  it('splits upcoming, awaiting marks and done', () => {
    expect(phase(mk(3, [null, null, null]), now)).toBe('upcoming')
    expect(phase(mk(0, [null]), now)).toBe('upcoming')
    expect(phase(mk(-2, [null, null]), now)).toBe('awaiting')
    expect(phase(mk(-2, [50, 60]), now)).toBe('done')
    expect(phase(mk(2, [50]), now)).toBe('done')
  })
  it('totals and percent', () => {
    const p = mk(-1, [60, 75, 90]); expect(totalOf(p)).toEqual({ score: 225, max: 300 }); expect(paperPct(p)).toBe(75)
    expect(daysUntil(mk(5, [null]), now)).toBe(5)
  })
  it('per-subject stats find the weakest subject and trend', () => {
    const r = insights([
      { title: 'a', p: mk(-30, [50, 70, 80]) }, { title: 'b', p: mk(-20, [55, 72, 78]) },
      { title: 'c', p: mk(-10, [65, 70, 85]) }, { title: 'd', p: mk(-5, [70, 68, 90]) },
      { title: 'open', p: mk(5, [null, null, null]) }])
    expect(r.count).toBe(4); expect(r.weakest?.name).toBe('Physics'); expect(r.weakest?.trend).toBeGreaterThan(0)
    expect(r.subjects.find(s => s.name === 'Maths')?.best).toBe(90)
    expect(r.series.map(s => s.title)).toEqual(['a', 'b', 'c', 'd']); expect(r.delta).toBeGreaterThan(0)
  })
  it('handles empty and single entries', () => {
    expect(insights([]).count).toBe(0); const one = insights([{ title: 'x', p: mk(-1, [40, 50]) }])
    expect(one.delta).toBe(0); expect(one.subjects[0].trend).toBe(0)
  })
})

import { pairedIds } from './papers'
describe('paired timed records', () => {
  it('finds the run and the paper of one sitting', () => {
    const mk = (id: string, data: any) => ({ id, title: 'Mock', type: 'goal', data, deletedAt: null }) as any
    const a = mk('a', { kind: 'test', startedAt: 5 }), b = mk('b', { kind: 'paper', fromTimed: true, date: 5 }), c = mk('c', { kind: 'paper', date: 5 })
    expect(pairedIds([a, b, c], a)).toEqual(['b']); expect(pairedIds([a, b, c], b)).toEqual(['a']); expect(pairedIds([a, b, c], c)).toEqual([])
  })
})
