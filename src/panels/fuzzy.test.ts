import { describe, it, expect } from 'vitest'
import { fuzzy } from '../data/fuzzy'
describe('fuzzy', () => {
  it('ranks', () => { expect(fuzzy('abc', 'a_b_c')).toBeGreaterThan(0); expect(fuzzy('xyz', 'abc')).toBe(0); expect(fuzzy('ab', 'abc')).toBeGreaterThan(fuzzy('ab', 'a_b')) })
  it('forgives typos in a word', () => {
    expect(fuzzy('determinatns', '4. Determinants - Corrected Notes.pdf')).toBeGreaterThan(40)
    expect(fuzzy('detrminants', 'Determinants')).toBeGreaterThan(40)
    expect(fuzzy('detreminants', 'Determinants')).toBeGreaterThan(40)
  })
  it('does not match unrelated text by scattered letters', () => { expect(fuzzy('determinatns', "Open today's note")).toBe(0); expect(fuzzy('determinatns', 'Create note')).toBe(0) })
})
