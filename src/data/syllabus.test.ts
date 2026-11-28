import { describe, it, expect } from 'vitest'
import { parseOutline, counts, nextLevel, blocksThisWeek, withLevel, weekStart } from './syllabus'
describe('syllabus', () => {
  it('parses headings, bullets and numbering', () => {
    const s = parseOutline('# Unit 1\n- Cells\n- Enzymes\n\nUnit 2:\n1. Genetics\n   2) Ecology\n')
    expect(s.map(x => [x.name, x.topics.map(t => t.t)])).toEqual([['Unit 1', ['Cells', 'Enzymes']], ['Unit 2', ['Genetics', 'Ecology']]])
  })
  it('puts leading topics in a default section and drops empty sections', () => {
    expect(parseOutline('Alpha\nBeta')[0].name).toBe('Topics')
    expect(parseOutline('# Empty\n# Full\nx')).toHaveLength(1)
  })
  it('counts progress', () => {
    const s = parseOutline('# A\na\nb\nc\nd'); s[0].topics[0].s = 2; s[0].topics[1].s = 1
    expect(counts(s)).toMatchObject({ n: 4, done: 1, learning: 1, pct: 25, started: 38 })
  })
  it('cycles levels', () => { expect(nextLevel(0)).toBe(1); expect(nextLevel(2)).toBe(0) })
  it('counts blocks placed this week', () => {
    const now = new Date(2026, 10, 28, 12).getTime(), w = weekStart(now)
    const secs = [{ id: 's', name: 'S', topics: [{ id: 'a', t: 'a', s: 2 as const, at: w + 1 }, { id: 'b', t: 'b', s: 2 as const, at: w - 1 }, { id: 'c', t: 'c', s: 1 as const }] }]
    expect(blocksThisWeek(secs, now)).toBe(1)
  })
  it('stamps time on confident only', () => {
    const t = withLevel({ id: 'a', t: 'a', s: 1 }, 5); expect(t).toEqual({ id: 'a', t: 'a', s: 2, at: 5 })
    expect(withLevel(t, 6).at).toBeUndefined()
  })
})
