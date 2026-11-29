import { describe, it, expect } from 'vitest'
import { emptyCopy } from './Files'
describe('files empty state', () => {
  it('says no matches only when filtering', () => { expect(emptyCopy(true, true).title).toBe('No matches') })
  it('says the folder is empty when files exist elsewhere', () => { expect(emptyCopy(false, true).title).toBe('This folder is empty') })
  it('says no files only when there are none at all', () => { expect(emptyCopy(false, false).title).toBe('No files yet') })
})
