import { describe, it, expect } from 'vitest'
import { fuzzy } from './Overlays'
describe('fuzzy', () => { it('ranks', () => { expect(fuzzy('abc', 'a_b_c')).toBeGreaterThan(0); expect(fuzzy('xyz', 'abc')).toBe(0); expect(fuzzy('ab', 'abc')).toBeGreaterThan(fuzzy('ab', 'a_b')) }) })
