import { describe, it, expect } from 'vitest'
import { NavHistory } from './navhist'
const mk = () => new NavHistory<string>(s => s)
describe('NavHistory', () => {
  it('starts empty with nothing to go to', () => { const h = mk(); expect(h.canBack).toBe(false); expect(h.canForward).toBe(false); expect(h.back()).toBeNull() })
  it('goes back and forward', () => { const h = mk(); h.visit('a'); h.visit('b'); h.visit('c'); expect(h.back()).toBe('b'); expect(h.back()).toBe('a'); expect(h.canBack).toBe(false); expect(h.forward()).toBe('b'); expect(h.canForward).toBe(true) })
  it('ignores a repeat of the current place', () => { const h = mk(); h.visit('a'); h.visit('a'); expect(h.size).toBe(1) })
  it('drops the forward part on a new visit', () => { const h = mk(); h.visit('a'); h.visit('b'); h.back(); h.visit('c'); expect(h.canForward).toBe(false); expect(h.back()).toBe('a') })
  it('replaces the current place in place', () => { const h = mk(); h.visit('a'); h.visit('b'); h.replace('c'); expect(h.size).toBe(2); expect(h.back()).toBe('a'); expect(h.forward()).toBe('c') })
  it('keeps at most cap entries', () => { const h = new NavHistory<number>(String, 3); for (let i = 0; i < 6; i++) h.visit(i); expect(h.size).toBe(3); expect(h.back()).toBe(4) })
})
