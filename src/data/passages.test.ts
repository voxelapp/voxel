import { describe, it, expect } from 'vitest'
import { scorePassage, snippet, wordScore } from './passages'
describe('passage search', () => {
  it('matches exact, prefix and one slip', () => { expect(wordScore('matrix', 'matrix')).toBe(1); expect(wordScore('matr', 'matrix')).toBe(.8); expect(wordScore('matirx', 'matrix')).toBe(.6); expect(wordScore('cat', 'dog')).toBe(0) })
  it('needs every word and likes phrases', () => {
    const t = 'The adjoint of a matrix is the transpose of its cofactor matrix.'
    expect(scorePassage('adjoint matrix', t)).toBeGreaterThan(0)
    expect(scorePassage('adjiont matrx', t)).toBeGreaterThan(0)
    expect(scorePassage('adjoint banana', t)).toBe(0)
    expect(scorePassage('adjoint of a matrix', t)).toBeGreaterThan(scorePassage('matrix adjoint', t))
  })
  it('cuts a snippet around the match', () => { const s = snippet('x '.repeat(100) + 'adjoint of a matrix ' + 'y '.repeat(100), 'adjoint'); expect(s).toContain('adjoint'); expect(s.length).toBeLessThan(150) })
})
