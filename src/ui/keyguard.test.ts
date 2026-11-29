import { describe, it, expect } from 'vitest'
import { blockedAccel } from './keyguard'
const k = (key: string, o: object = {}) => ({ key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...o })
describe('browser shortcuts', () => {
  it('blocks the ones that open browser UI', () => { for (const x of ['j', 'u', 's', 'p', 'f', 'l', 'd', 'g']) expect(blockedAccel(k(x, { ctrlKey: true }), true)).toBe(true); expect(blockedAccel(k('ArrowLeft', { altKey: true }), true)).toBe(true) })
  it('reload and devtools only in release', () => { expect(blockedAccel(k('r', { ctrlKey: true }), true)).toBe(true); expect(blockedAccel(k('r', { ctrlKey: true }), false)).toBe(false); expect(blockedAccel(k('F12'), true)).toBe(true); expect(blockedAccel(k('I', { ctrlKey: true, shiftKey: true }), true)).toBe(true) })
  it('leaves the app keys alone', () => { for (const x of ['k', 'n', 'z', 'c', 'v', 'x', 'a', 'b', 'i', 'w', 't']) expect(blockedAccel(k(x, { ctrlKey: true }), true)).toBe(false); expect(blockedAccel(k('F11'), true)).toBe(false); expect(blockedAccel(k('ArrowLeft'), true)).toBe(false) })
})
