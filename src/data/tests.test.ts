import { describe, it, expect } from 'vitest'
import { newRun, score, cycleMark, slowest, remaining, mmss } from './tests'
describe('tests', () => {
  it('scores with negative marking', () => {
    const r = newRun('t', 60, 5, 4, 1); r.marks = ['c', 'c', 'w', 's', null]
    expect(score(r)).toMatchObject({ c: 2, w: 1, s: 1, left: 1, marks: 7, max: 20, accuracy: 67 })
  })
  it('cycles marks', () => { expect(cycleMark(null)).toBe('c'); expect(cycleMark('s')).toBe(null) })
  it('finds slowest questions', () => { const r = newRun('t', 10, 4, 1, 0); r.secs = [10, 90, 0, 40]; expect(slowest(r, 2)).toEqual([{ q: 2, t: 90 }, { q: 4, t: 40 }]) })
  it('counts down', () => { const r = newRun('t', 1, 1, 1, 0, 1000); expect(remaining(r, 1000 + 20000)).toBe(40); expect(remaining(r, 1000 + 99000)).toBe(0); expect(mmss(75)).toBe('1:15') })
})
