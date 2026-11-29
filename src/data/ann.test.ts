import { describe, it, expect } from 'vitest'
import { hit, move, bounds, thin, annText, type Obj } from './ann'
const pen: Obj = { id: 'a', t: 'pen', p: 1, c: '#000', w: 2, pts: [0, 0, .5, 10, 0, .5, 20, 0, .5] }
describe('annotations', () => {
  it('eraser hits near a stroke and misses far away', () => { expect(hit(pen, 10, 3, 4)).toBe(true); expect(hit(pen, 10, 30, 4)).toBe(false) })
  it('move shifts every point', () => { const m = move(pen, 5, 7); expect(m.pts![0]).toBe(5); expect(m.pts![1]).toBe(7); expect(m.pts![2]).toBe(.5) })
  it('bounds cover a rect', () => { expect(bounds({ id: 'r', t: 'rect', p: 1, c: '#000', w: 1, x: 10, y: 20, w2: 30, h: 40 })).toEqual({ x: 10, y: 20, w: 30, h: 40 }) })
  it('thin drops duplicate points', () => { expect(thin([0, 0, 1, .1, 0, 1, 5, 0, 1]).length).toBe(6) })
  it('annotation text is searchable', () => { expect(annText({ v: 1, objs: [{ id: 't', t: 'text', p: 3, c: '#000', w: 1, x: 0, y: 0, text: 'check this' }] })).toBe('p3: check this') })
})
