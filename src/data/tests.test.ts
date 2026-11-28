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

import { newPaperRun, sectionScores, score as sc2, sectionIndex, toPaperData } from './tests'
describe('multi-subject paper', () => {
  const r = newPaperRun('Mock', 180, [{ name: 'Physics', total: 2, plus: 4, minus: 1 }, { name: 'Maths', total: 3, plus: 2, minus: 0 }])
  r.marks = ['c', 'w', 'c', 'c', 's']
  it('scores each section with its own rules', () => {
    expect(sectionScores(r).map(x => x.marks)).toEqual([3, 4])
    expect(sc2(r)).toMatchObject({ marks: 7, max: 14, c: 3, w: 1, s: 1 })
  })
  it('maps questions to sections and exports tracker marks', () => {
    expect([0, 1, 2, 4].map(q => sectionIndex(r, q))).toEqual([0, 0, 1, 1])
    expect(toPaperData(r).subjects).toEqual([{ name: 'Physics', score: 3, max: 8 }, { name: 'Maths', score: 4, max: 6 }])
  })
})
