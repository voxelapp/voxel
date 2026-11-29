import type { Item } from '../shared/types'

export const PAPER_TYPES = ['Mock test', 'Unit test', 'Class test', 'Board exam', 'Entrance exam', 'Past paper'] as const
export interface SubjectMark { name: string; score: number | null; max: number }
export interface PaperData {
  kind: 'paper'; date: number; type: string; subjects: SubjectMark[]
  durationMin?: number; rank?: string; notes?: string; mistakes?: string
}
export const isPaper = (i: Item) => i.type === 'goal' && i.data?.kind === 'paper' && !i.deletedAt
export const dataOf = (i: Item) => i.data as PaperData
const day0 = (t: number) => new Date(t).setHours(0, 0, 0, 0)

export const hasMarks = (p: PaperData) => p.subjects.length > 0 && p.subjects.every(s => s.score !== null)
export const totalOf = (p: PaperData) => p.subjects.reduce((a, s) => ({ score: a.score + (s.score ?? 0), max: a.max + s.max }), { score: 0, max: 0 })
export const pct = (score: number, max: number) => max > 0 ? Math.round((score / max) * 1000) / 10 : 0
export const paperPct = (p: PaperData) => { const t = totalOf(p); return pct(t.score, t.max) }

export type Phase = 'upcoming' | 'awaiting' | 'done'
/** Upcoming: date today or later and no marks. Awaiting: date passed, marks not entered yet. Done: marks entered. */
export function phase(p: PaperData, now: number): Phase {
  if (hasMarks(p)) return 'done'
  return day0(p.date) >= day0(now) ? 'upcoming' : 'awaiting'
}
export const daysUntil = (p: PaperData, now: number) => Math.round((day0(p.date) - day0(now)) / 86400000)

export interface SubjectStat { name: string; avg: number; last: number; trend: number; count: number; best: number }
export interface Insights { count: number; avg: number; best: { title: string; pct: number } | null; series: { at: number; pct: number; title: string }[]; subjects: SubjectStat[]; weakest: SubjectStat | null; delta: number }

/** Analytics over scored papers: overall trend, per-subject averages with a recent-vs-earlier trend, weakest subject. */
export function insights(items: { title: string; p: PaperData }[]): Insights {
  const done = items.filter(x => hasMarks(x.p)).sort((a, b) => a.p.date - b.p.date)
  const series = done.map(x => ({ at: x.p.date, pct: paperPct(x.p), title: x.title }))
  const by = new Map<string, number[]>()
  for (const x of done) for (const s of x.p.subjects) if (s.score !== null && s.max > 0) { const k = s.name.trim() || 'General'; by.set(k, [...(by.get(k) ?? []), pct(s.score, s.max)]) }
  const mean = (a: number[]) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : 0
  const subjects: SubjectStat[] = [...by].map(([name, v]) => {
    const n = Math.min(3, Math.floor(v.length / 2)), recent = n ? mean(v.slice(-n)) : v[v.length - 1], before = n ? mean(v.slice(0, v.length - n)) : v[0]
    return { name, avg: mean(v), last: v[v.length - 1], trend: v.length > 1 ? Math.round((recent - before) * 10) / 10 : 0, count: v.length, best: Math.max(...v) }
  }).sort((a, b) => a.avg - b.avg)
  const best = series.length ? series.reduce((a, b) => b.pct > a.pct ? b : a) : null
  const h = Math.floor(series.length / 2), delta = series.length >= 2 ? Math.round((mean(series.slice(-Math.max(1, Math.min(3, h))).map(s => s.pct)) - mean(series.slice(0, series.length - Math.max(1, Math.min(3, h))).map(s => s.pct))) * 10) / 10 : 0
  return { count: done.length, avg: mean(series.map(s => s.pct)), best: best && { title: best.title, pct: best.pct }, series, subjects, weakest: subjects.length > 1 ? subjects[0] : null, delta }
}

/** Older timed runs saved two records (a run and a paper) for one sitting. Deleting either one has to remove both. */
export function pairedIds(items: Item[], it: Item): string[] {
  const d = it.data as any, start = d?.kind === 'test' ? d.startedAt : d?.kind === 'paper' && d.fromTimed ? d.date : null
  if (!start) return []
  return items.filter(x => x.id !== it.id && !x.deletedAt && x.title === it.title && ((x.data as any)?.kind === 'test' ? (x.data as any).startedAt : (x.data as any)?.kind === 'paper' && (x.data as any).fromTimed ? (x.data as any).date : null) === start).map(x => x.id)
}
