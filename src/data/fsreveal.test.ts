import { describe, it, expect } from 'vitest'
import { revealHeader } from './fsreveal'
describe('full screen header reveal', () => {
  it('shows at the top edge and hides when the pointer leaves', () => {
    expect(revealHeader(0, false)).toBe(true)
    expect(revealHeader(30, true)).toBe(true)
    expect(revealHeader(30, false)).toBe(false)
    expect(revealHeader(400, true)).toBe(false)
  })
  it('never traps: any pointer position far from the bar hides it', () => {
    for (const y of [100, 300, 900]) for (const s of [true, false]) expect(revealHeader(y, s)).toBe(false)
  })
})
