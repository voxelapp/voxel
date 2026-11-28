import { describe, it, expect } from 'vitest'
import { shortName } from './Towers'
describe('shortName', () => {
  it('keeps subjects distinct', () => {
    expect(shortName('CBSE Class XII Physics (Code 042)')).toBe('CBSE Physics')
    expect(shortName('CBSE Class XII Chemistry (Code 043)')).not.toBe(shortName('CBSE Class XII Physics (Code 042)'))
    expect(shortName('JEE Main Paper 1 (B.E./B.Tech.)')).toBe('JEE Main')
  })
  it('falls back to the title', () => { expect(shortName('Biology')).toBe('Biology') })
})
