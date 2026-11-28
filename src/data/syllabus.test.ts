import { describe, it, expect } from 'vitest'
import { parseOutline, counts, nextLevel } from './syllabus'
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
})
