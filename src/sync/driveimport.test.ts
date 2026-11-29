import { describe, it, expect } from 'vitest'
import { plan, safeName } from './driveimport'
describe('drive import plan', () => {
  it('downloads normal files as they are', () => { expect(plan({ id: 'a', name: 'Notes.pdf', mimeType: 'application/pdf', size: '10' })?.url).toContain('alt=media') })
  it('exports Google documents as PDF', () => { const p = plan({ id: 'b', name: 'Plan', mimeType: 'application/vnd.google-apps.document' }); expect(p?.name).toBe('Plan.pdf'); expect(p?.url).toContain('/export') })
  it('skips folders, shortcuts and other Google types', () => { for (const t of ['folder', 'shortcut', 'form', 'map']) expect(plan({ id: 'c', name: 'x', mimeType: 'application/vnd.google-apps.' + t })).toBeNull() })
  it('cleans names', () => { expect(safeName('a/b:c')).toBe('a b c') })
})
