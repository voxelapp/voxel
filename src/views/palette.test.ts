import { describe, it, expect } from 'vitest'
import { palette } from './Together'
import type { Member } from '../data/room'
const m = (id: string): Member => ({ id, nick: id, status: 'idle', el: 0, label: '', today: 0, week: 0, streak: 0, online: true })
describe('room member colors', () => {
  it('gives every member a distinct color and keeps it stable', () => {
    const ms = ['x9f2', 'ab1', 'k7', 'z0', 'm4'].map(m)
    const p1 = palette(ms)
    expect(new Set(p1.values()).size).toBe(ms.length)
    const p2 = palette([...ms].reverse())
    for (const x of ms) expect(p2.get(x.id)).toBe(p1.get(x.id))
  })
  it('recycles colors only when the room is bigger than the palette', () => {
    const ms = Array.from({ length: 12 }, (_, i) => m('id' + i))
    const p = palette(ms)
    expect(p.size).toBe(12)
    expect(new Set([...p.values()].slice(0, 8)).size).toBe(8)
  })
})
