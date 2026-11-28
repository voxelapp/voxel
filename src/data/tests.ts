import type { Item } from '../shared/types'

export type Mark = 'c' | 'w' | 's' | null
export interface TestRun {
  kind: 'test'; title: string; durationMin: number; total: number; plus: number; minus: number
  /** Subject sections in paper order. Absent on single-subject runs. */
  sections?: Section[]
  startedAt: number; endedAt: number | null; marks: Mark[]; secs: number[]
}
export interface Section { name: string; total: number; plus: number; minus: number }
export const isTest = (i: Item) => i.type === 'goal' && i.data?.kind === 'test' && !i.deletedAt

export function newRun(title: string, durationMin: number, total: number, plus: number, minus: number, now = Date.now()): TestRun {
  return { kind: 'test', title, durationMin, total, plus, minus, startedAt: now, endedAt: null, marks: Array(total).fill(null), secs: Array(total).fill(0) }
}
/** A paper with several subject sections; questions run in section order. */
export function newPaperRun(title: string, durationMin: number, sections: Section[], now = Date.now()): TestRun {
  const total = sections.reduce((a, x) => a + x.total, 0)
  return { ...newRun(title, durationMin, total, sections[0]?.plus ?? 1, sections[0]?.minus ?? 0, now), sections }
}
export const sectionIndex = (r: TestRun, q: number) => { let a = 0; for (let i = 0; i < (r.sections?.length ?? 0); i++) { a += r.sections![i].total; if (q < a) return i } return 0 }
const rule = (r: TestRun, q: number) => r.sections?.length ? r.sections[sectionIndex(r, q)] : r
/** Marks, maximum and counts for each section (or one entry for a single-subject run). */
export function sectionScores(r: TestRun) {
  const secs = r.sections?.length ? r.sections : [{ name: '', total: r.total, plus: r.plus, minus: r.minus }]
  let at = 0
  return secs.map(sec => {
    const ms = r.marks.slice(at, at + sec.total); at += sec.total
    const c = ms.filter(m => m === 'c').length, w = ms.filter(m => m === 'w').length, sk = ms.filter(m => m === 's').length
    return { name: sec.name, total: sec.total, c, w, s: sk, attempted: c + w, marks: c * sec.plus - w * sec.minus, max: sec.total * sec.plus }
  })
}
export function score(r: TestRun) {
  if (r.sections?.length) {
    const ss = sectionScores(r), c = ss.reduce((a, x) => a + x.c, 0), w = ss.reduce((a, x) => a + x.w, 0), sk = ss.reduce((a, x) => a + x.s, 0)
    const attempted = c + w
    return { c, w, s: sk, left: r.total - attempted - sk, attempted, marks: ss.reduce((a, x) => a + x.marks, 0), max: ss.reduce((a, x) => a + x.max, 0), accuracy: attempted ? Math.round((c / attempted) * 100) : 0 }
  }
  const c = r.marks.filter(m => m === 'c').length, w = r.marks.filter(m => m === 'w').length, s = r.marks.filter(m => m === 's').length
  const attempted = c + w, left = r.total - attempted - s
  return { c, w, s, left, attempted, marks: c * r.plus - w * r.minus, max: r.total * r.plus, accuracy: attempted ? Math.round((c / attempted) * 100) : 0 }
}
export const cycleMark = (m: Mark): Mark => m === null ? 'c' : m === 'c' ? 'w' : m === 'w' ? 's' : null
/** Slowest questions by time spent, for the review screen. */
export const slowest = (r: TestRun, n = 3) => r.secs.map((t, i) => ({ q: i + 1, t })).filter(x => x.t > 0).sort((a, b) => b.t - a.t).slice(0, n)
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const remaining = (r: TestRun, now: number) => Math.max(0, r.durationMin * 60 - Math.floor((now - r.startedAt) / 1000))
/** The tracker entry for a finished run: one mark line per subject section. */
export const toPaperData = (r: TestRun) => ({ kind: 'paper' as const, date: r.startedAt, type: 'Mock test', durationMin: r.durationMin, subjects: sectionScores(r).map(x => ({ name: x.name || 'Total', score: x.marks, max: x.max })), notes: '', mistakes: '', fromTimed: true })
