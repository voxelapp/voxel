import { describe, it, expect } from 'vitest'
import { groupTasks, priOf } from './taskorder'
const T = (id: string, pri: number | undefined, dueAt: number | null, createdAt = 0) => ({ id, type: 'task', title: id, status: 'open', dueAt, createdAt, data: pri ? { pri } : {} }) as any
const now = new Date(2026, 10, 29, 12).getTime(), at = (dd: number, h: number) => new Date(2026, 10, dd, h).getTime()
describe('task order', () => {
  it('same day: higher priority wins over earlier time', () => {
    const g = groupTasks([T('early-low', 3, at(30, 8)), T('late-urgent', 1, at(30, 20)), T('none', undefined, at(30, 6))], 'date', now)
    expect(g[0][1].map(i => i.id)).toEqual(['late-urgent', 'early-low', 'none'])
  })
  it('days still come first in upcoming', () => {
    const g = groupTasks([T('b', 1, new Date(2026, 11, 1, 9).getTime()), T('a', 3, at(30, 9))], 'date', now)
    expect(g[0][1].map(i => i.id)).toEqual(['a', 'b'])
  })
  it('priority view groups P1..none and sorts by due inside', () => {
    const g = groupTasks([T('x', undefined, null), T('p2late', 2, at(30, 9)), T('p2soon', 2, at(29, 18)), T('p1', 1, null)], 'priority', now)
    expect(g.map(([n]) => n)).toEqual(['P1 Urgent', 'P2 High', 'No priority'])
    expect(g[1][1].map(i => i.id)).toEqual(['p2soon', 'p2late'])
  })
  it('buckets by calendar day, not by clock time', () => {
    const g = groupTasks([T('earlier-today', 2, at(29, 7)), T('overdue', 2, at(28, 23))], 'date', now)
    expect(g.map(([n]) => n)).toEqual(['Overdue', 'Today'])
  })
  it('priOf defaults to 4', () => expect(priOf(T('z', undefined, null))).toBe(4))
})
