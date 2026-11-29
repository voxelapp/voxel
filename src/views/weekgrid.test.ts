import { describe, it, expect } from 'vitest'
import { evTop, HOUR } from './WeekGrid'
describe('week grid geometry', () => {
  it('a 2:00 PM event starts exactly on the 2 PM line', () => {
    const day = new Date(2026, 10, 29).getTime(); const s = new Date(2026, 10, 29, 14, 0).getTime()
    expect(evTop(s, day)).toBe(14 * HOUR)
  })
  it('half hours land mid-row', () => {
    const day = new Date(2026, 10, 29).getTime()
    expect(evTop(new Date(2026, 10, 29, 14, 30).getTime(), day)).toBe(14.5 * HOUR)
  })
})
