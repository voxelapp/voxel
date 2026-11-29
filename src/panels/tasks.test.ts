import { describe, it, expect } from 'vitest'
import { toggleTask, renderMd } from './md'
import { excerpt } from '../ctx'
describe('task boxes', () => {
  const b = '## A\n- [ ] one\n- [x] two\n```\n- [ ] code\n```\n1. [ ] three\n'
  it('toggles the Nth box and skips code fences', () => {
    expect(toggleTask(b, 0)).toContain('- [x] one'); expect(toggleTask(b, 1)).toContain('- [ ] two'); expect(toggleTask(b, 2)).toContain('1. [x] three'); expect(toggleTask(b, 2)).toContain('- [ ] code')
  })
  it('excerpt drops list and box markers', () => { expect(excerpt('Intro.\n- [ ] Drive sync\n- [x] Rings')).toBe('Intro. Drive sync Rings') })
})
