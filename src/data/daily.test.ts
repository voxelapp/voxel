import { describe, it, expect } from 'vitest'
import { dayKey, dailyBody, findDaily, dailyTitle } from './daily'
const t = new Date('2026-03-10T12:00:00').getTime()
const task = (id: string, title: string, dueAt: number, status = 'open') => ({ id, type: 'task', title, dueAt, status, wingId: 'w', deletedAt: null } as any)
describe('daily note', () => {
  it('keys by local date', () => { expect(dayKey(t)).toBe('2026-03-10'); expect(dailyTitle(t)).toBe('Daily 2026-03-10') })
  it('lists the days open tasks in the plan', () => {
    const b = dailyBody([task('a', 'Read ch 3', t), task('b', 'Other day', t + 86400000 * 2), task('c', 'Done', t, 'done')], 'w', t)
    expect(b).toContain('- [ ] Read ch 3'); expect(b).not.toContain('Other day'); expect(b).not.toContain('Done')
  })
  it('finds an existing note for that space only', () => {
    const n = { id: 'n', type: 'note', title: 'Daily 2026-03-10', wingId: 'w', deletedAt: null } as any
    expect(findDaily([n], 'w', t)?.id).toBe('n'); expect(findDaily([n], 'x', t)).toBeUndefined()
  })
})
