import { describe, it, expect } from 'vitest'
import { planOpen } from './openfile'
const f = (o: any) => ({ id: 'a', name: 'x.pdf', mime: 'application/pdf', size: 10, blob: { size: 10 }, deletedAt: null, path: 'A/B', ...o }) as any
describe('planOpen', () => {
  it('opens pdfs in the reader, even in subfolders', () => { expect(planOpen(f({}))).toEqual({ ok: true, how: 'reader' }) })
  it('detects a pdf by name when the type is blank', () => { expect(planOpen(f({ mime: '' }))).toEqual({ ok: true, how: 'reader' }) })
  it('opens other files in the quick look', () => { expect(planOpen(f({ mime: 'image/png', name: 'a.png' }))).toEqual({ ok: true, how: 'peek' }) })
  it('explains a missing file or empty data', () => {
    expect(planOpen(null).ok).toBe(false); expect(planOpen(f({ deletedAt: 5 })).ok).toBe(false); expect(planOpen(f({ blob: { size: 0 } })).ok).toBe(false)
  })
})
