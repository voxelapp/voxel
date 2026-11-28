import { describe, it, expect } from 'vitest'
import { after, clampCfg, DEFAULT_CFG } from './pomo'
describe('pomodoro sequence', () => {
  it('goes focus, short, focus until the last round, then a long break', () => {
    let s = { mode: 'focus' as const, round: 1 } as { mode: 'focus' | 'short' | 'long'; round: number }
    const seen: string[] = []
    for (let i = 0; i < 9; i++) { seen.push(s.mode + s.round); s = after(s.mode, s.round, DEFAULT_CFG) }
    expect(seen).toEqual(['focus1', 'short1', 'focus2', 'short2', 'focus3', 'short3', 'focus4', 'long4', 'focus1'])
  })
  it('clamps durations and rounds', () => {
    const c = clampCfg({ ...DEFAULT_CFG, focus: 0, short: 999, rounds: 1 })
    expect(c.focus).toBe(1); expect(c.short).toBe(60); expect(c.rounds).toBe(2)
  })
})
