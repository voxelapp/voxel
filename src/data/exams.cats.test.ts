import { describe, it, expect } from 'vitest'
import { upcomingExams, catOf, isTestEvent } from './exams'
const D = 86400000, now = Date.UTC(2026, 10, 29, 6)
const ev = (title: string, d: number, extra: object = {}) => ({ id: title, title, start: now + d * D, end: now + d * D + 3600000, allDay: true, calId: 'c', updatedAt: 0, deletedAt: null, ...extra }) as any
describe('upcoming tests', () => {
  it('finds entrance and school exams by title', () => {
    const r = upcomingExams([ev('Mock test 3', 2), ev('Half-yearly examination schedule week 1', 5), ev('JEE Main session 2', 9), ev('CLAT UG 2027', 12)], now)
    expect(r.map(x => x.cat)).toEqual(['coaching', 'school', 'entrance', 'entrance'])
  })
  it('coaching tests are not entrance exams', () => {
    expect(catOf(ev('DMT-8 | Sample Institute JEE Test', 1))).toBe('coaching'); expect(catOf(ev('Weekly test, Physics', 1))).toBe('coaching'); expect(catOf(ev('JEE Main session 1', 1))).toBe('entrance')
  })
  it('ignores admin events about an exam', () => { expect(isTestEvent(ev('JEE Main: check form correction', 1))).toBe(false); expect(isTestEvent(ev('College interview', 1))).toBe(false) })
  it('an explicit category wins, and "none" opts out', () => {
    expect(catOf(ev('Weekly check', 1, { testCat: 'school' }))).toBe('school'); expect(isTestEvent(ev('Weekly check', 1, { testCat: 'school' }))).toBe(true)
    expect(isTestEvent(ev('Mock test', 1, { testCat: 'none' }))).toBe(false)
  })
})
