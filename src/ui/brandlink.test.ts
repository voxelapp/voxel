// @ts-nocheck
import { readFileSync } from 'fs'
import { describe, it, expect } from 'vitest'
describe('logo links', () => {
  it('title bar and sidebar logos open the Settings page', () => {
    for (const f of ['src/main.tsx', 'src/ui/Sidebar.tsx']) {
      const s = readFileSync(f, 'utf8')
      const m = s.match(/<button className="(?:tbbrand|brand brand-b)".*go\("settings"\)/)
      expect(m).not.toBeNull()
    }
  })
})
