import { describe, it, expect } from 'vitest'
import { startSitting, leftSec, pauseSitting, resumeSitting, clock, elapsedSec } from './sitting'
describe('timed sitting', () => {
  it('counts down', () => { const s = startSitting('t', 60, 0); expect(leftSec(s, 10_000)).toBe(3590); expect(leftSec(s, 4_000_000)).toBe(0) })
  it('pause stops the clock', () => { let s = startSitting('t', 60, 0); s = pauseSitting(s, 60_000); expect(elapsedSec(s, 999_000)).toBe(60); s = resumeSitting(s, 120_000); expect(elapsedSec(s, 180_000)).toBe(120) })
  it('formats', () => { expect(clock(10800)).toBe('3:00:00'); expect(clock(125)).toBe('02:05') })
})
