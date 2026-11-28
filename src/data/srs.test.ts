import { describe, it, expect } from 'vitest'
import { newSched, schedule, DAY, MIN, clozeNums, renderCloze, preview } from './srs'
const T = 1_000_000_000_000
describe('srs', () => {
  it('new card: again stays in learning, good walks the steps then graduates to 1 day', () => {
    let s = schedule(newSched(T), 1, T); expect(s.state).toBe('learn'); expect(s.due).toBe(T + 1 * MIN)
    s = schedule(newSched(T), 3, T); expect(s.state).toBe('learn'); expect(s.due).toBe(T + 10 * MIN)
    s = schedule(s, 3, T + 10 * MIN); expect(s.state).toBe('review'); expect(s.ivl).toBe(1)
  })
  it('easy on a new card graduates at 4 days', () => { const s = schedule(newSched(T), 4, T); expect(s.state).toBe('review'); expect(s.ivl).toBe(4) })
  it('review good multiplies by ease, hard lowers ease, easy raises it', () => {
    const r = { ...newSched(T), state: 'review' as const, ivl: 10, ease: 2.5, due: T }
    expect(schedule(r, 3, T).ivl).toBe(25); expect(schedule(r, 2, T).ease).toBeCloseTo(2.35); expect(schedule(r, 4, T).ease).toBeCloseTo(2.65)
    expect(schedule(r, 4, T).ivl).toBe(Math.round(10 * 2.5 * 1.3))
  })
  it('lapse goes to relearning, drops ease (floor 1.3), counts lapses, and returns to review', () => {
    const r = { ...newSched(T), state: 'review' as const, ivl: 20, ease: 1.35, due: T }
    const l = schedule(r, 1, T); expect(l.state).toBe('relearn'); expect(l.lapses).toBe(1); expect(l.ease).toBe(1.3); expect(l.due).toBe(T + 10 * MIN)
    const back = schedule(l, 3, T + 10 * MIN); expect(back.state).toBe('review'); expect(back.ivl).toBeGreaterThanOrEqual(1)
  })
  it('overdue reviews get credit', () => {
    const r = { ...newSched(T), state: 'review' as const, ivl: 10, ease: 2.5, due: T - 4 * DAY }
    expect(schedule(r, 3, T).ivl).toBeGreaterThan(25)
  })
  it('previews are short labels', () => { expect(preview(newSched(T), T)).toEqual(['1m', '6m', '10m', '4d']) })
  it('cloze', () => {
    const t = 'The {{c1::mitochondria}} makes {{c2::ATP::molecule}}'
    expect(clozeNums(t)).toEqual([1, 2]); expect(renderCloze(t, 2, false)).toContain('[molecule]'); expect(renderCloze(t, 2, false)).toContain('mitochondria')
    expect(renderCloze(t, 1, true)).toContain('<mark class="cz">mitochondria</mark>')
  })
})
