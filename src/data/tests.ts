import type { Item } from '../shared/types'

export type Mark = 'c' | 'w' | 's' | null
export interface TestRun {
  kind: 'test'; title: string; durationMin: number; total: number; plus: number; minus: number
  startedAt: number; endedAt: number | null; marks: Mark[]; secs: number[]
}
export const isTest = (i: Item) => i.type === 'goal' && i.data?.kind === 'test' && !i.deletedAt

export function newRun(title: string, durationMin: number, total: number, plus: number, minus: number, now = Date.now()): TestRun {
  return { kind: 'test', title, durationMin, total, plus, minus, startedAt: now, endedAt: null, marks: Array(total).fill(null), secs: Array(total).fill(0) }
}
export function score(r: TestRun) {
  const c = r.marks.filter(m => m === 'c').length, w = r.marks.filter(m => m === 'w').length, s = r.marks.filter(m => m === 's').length
  const attempted = c + w, left = r.total - attempted - s
  return { c, w, s, left, attempted, marks: c * r.plus - w * r.minus, max: r.total * r.plus, accuracy: attempted ? Math.round((c / attempted) * 100) : 0 }
}
export const cycleMark = (m: Mark): Mark => m === null ? 'c' : m === 'c' ? 'w' : m === 'w' ? 's' : null
/** Slowest questions by time spent, for the review screen. */
export const slowest = (r: TestRun, n = 3) => r.secs.map((t, i) => ({ q: i + 1, t })).filter(x => x.t > 0).sort((a, b) => b.t - a.t).slice(0, n)
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const remaining = (r: TestRun, now: number) => Math.max(0, r.durationMin * 60 - Math.floor((now - r.startedAt) / 1000))
