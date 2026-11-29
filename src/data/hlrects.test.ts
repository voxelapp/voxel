import { describe, it, expect } from 'vitest'
import { mergeLines, R } from './hlrects'
describe('highlight rect merge', () => {
  it('joins ragged fragments of one line into one aligned box', () => {
    const r: R[] = [[10, 100, 80, 14], [92, 98, 120, 18], [215, 101, 60, 13]]
    const m = mergeLines(r)
    expect(m.length).toBe(1)
    expect(m[0][0]).toBe(10); expect(m[0][0] + m[0][2]).toBe(275)
  })
  it('keeps separate lines apart', () => {
    const m = mergeLines([[10, 100, 200, 14], [10, 130, 150, 14]])
    expect(m.length).toBe(2); expect(m[0][3]).toBe(m[1][3])
  })
  it('ignores empty boxes', () => { expect(mergeLines([[0, 0, 0, 10]])).toEqual([]) })
})
