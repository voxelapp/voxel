import React, { useMemo, useState, useRef, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEntries, fmtH, dayStart } from '../data/time'
import { useData } from '../ctx'

type Range = 'day' | 'week' | 'month' | 'year' | 'all'
const RANGES: { id: Range; label: string }[] = [{ id: 'day', label: 'Day' }, { id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }, { id: 'year', label: 'Year' }, { id: 'all', label: 'All time' }]
const addDays = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime() }
const addMonths = (t: number, n: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime() }
const mStart = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime() }
const yStart = (t: number) => new Date(new Date(t).getFullYear(), 0, 1).getTime()
const wStart = (t: number) => { const s = dayStart(t); return addDays(s, -((new Date(s).getDay() + 6) % 7)) }
const fd = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString('en-US', o)
const clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const dur = (ms: number) => ms >= 100 * 3600000 ? Math.round(ms / 3600000).toLocaleString('en-US') + 'h' : fmtH(ms).replace(/ 0m$/, '')

function bounds(r: Range, anchor: number, first: number): [number, number] {
  if (r === 'day') { const a = dayStart(anchor); return [a, addDays(a, 1)] }
  if (r === 'week') { const a = wStart(anchor); return [a, addDays(a, 7)] }
  if (r === 'month') { const a = mStart(anchor); return [a, addMonths(a, 1)] }
  if (r === 'year') { const a = yStart(anchor); return [a, new Date(new Date(a).getFullYear() + 1, 0, 1).getTime()] }
  return [dayStart(first), addDays(dayStart(Date.now()), 1)]
}
function step(r: Range, anchor: number, dir: number) {
  if (r === 'day') return addDays(anchor, dir)
  if (r === 'week') return addDays(anchor, 7 * dir)
  if (r === 'month') return addMonths(anchor, dir)
  const d = new Date(anchor); return new Date(d.getFullYear() + dir, d.getMonth(), 1).getTime()
}
function title(r: Range, a: number, b: number, today: number) {
  if (r === 'day') return a === today ? 'Today' : a === addDays(today, -1) ? 'Yesterday' : fd(a, { weekday: 'long', month: 'short', day: 'numeric', year: a < yStart(today) ? 'numeric' : undefined })
  if (r === 'week') { const e = addDays(b, -1); return a === wStart(today) ? 'This week' : fd(a, { month: 'short', day: 'numeric' }) + ' to ' + fd(e, { month: 'short', day: 'numeric', year: 'numeric' }) }
  if (r === 'month') return fd(a, { month: 'long', year: 'numeric' })
  if (r === 'year') return String(new Date(a).getFullYear())
  return 'Since ' + fd(a, { month: 'short', day: 'numeric', year: 'numeric' })
}

type Piece = { t: number; ms: number; w: string; s: number; e: number }
export function FocusStats({ goal, onGoal, onStart }: { goal: number; onGoal: () => void; onStart?: () => void }) {
  const entries = useEntries(); const { items, wings } = useData()
  const today = dayStart(Date.now()); const goalMs = goal * 60000
  const wcolor = (id: string) => wings.find(x => x.id === id)?.color ?? 'var(--ink-3)'
  const wname = (id: string) => wings.find(x => x.id === id)?.name ?? 'General'
  const [range, setRange] = useState<Range>('week'); const [anchor, setAnchor] = useState(Date.now()); const [tday, setTday] = useState(today)
  const [more, setMore] = useState(20)
  const itemWing = useMemo(() => new Map(items.map(i => [i.id, i.wingId ?? ''])), [items])
  const wingOf = (e: { wingId?: string | null; itemId: string | null }) => e.wingId ?? (e.itemId ? itemWing.get(e.itemId) : '') ?? ''
  const pieces = useMemo<Piece[]>(() => {
    const out: Piece[] = []
    for (const e of entries) { if (!(e.end > e.start)) continue; const w = (e.wingId ?? (e.itemId ? itemWing.get(e.itemId) : '') ?? '') || ''; let s = e.start; let guard = 0; while (s < e.end && guard++ < 40) { const de = addDays(dayStart(s), 1), pe = Math.min(e.end, de); out.push({ t: dayStart(s), ms: pe - s, w, s, e: pe }); s = pe } }
    return out
  }, [entries, itemWing])
  const first = useMemo(() => pieces.length ? Math.min(...pieces.map(p => p.t)) : today, [pieces, today])
  const perDay = useMemo(() => { const m = new Map<number, number>(); for (const p of pieces) m.set(p.t, (m.get(p.t) ?? 0) + p.ms); return m }, [pieces])
  const [a, b] = bounds(range, anchor, first)
  const inP = (x: Piece, lo = a, hi = b) => x.t >= lo && x.t < hi
  const sel = pieces.filter(x => inP(x))
  const total = sel.reduce((s, x) => s + x.ms, 0)
  const elapsed = Math.max(1, Math.round((Math.min(b, addDays(today, 1)) - a) / 86400000))
  const dayVals = useMemo(() => { const out: [number, number][] = []; for (let t = a; t < Math.min(b, addDays(today, 1)); t = addDays(t, 1)) out.push([t, perDay.get(t) ?? 0]); return out }, [a, b, perDay, today])
  const activeDays = dayVals.filter(d => d[1] > 0).length
  const bestDay = dayVals.reduce((m, d) => d[1] > m[1] ? d : m, [0, 0] as [number, number])
  const goalDays = dayVals.filter(d => d[1] >= goalMs).length
  const nSess = entries.filter(e => e.start >= a && e.start < b && e.end > e.start).length
  const longest = entries.reduce((m, e) => e.start >= a && e.start < b ? Math.max(m, e.end - e.start) : m, 0)
  let prev: number | null = null
  if (range !== 'all') { const [pa, pb] = bounds(range, step(range, anchor, -1), first); prev = pieces.filter(x => inP(x, pa, pb)).reduce((s, x) => s + x.ms, 0) }
  let prevSess: number | null = null, prevAct: number | null = null, prevElapsed = 1
  if (range !== 'all') { const [pa, pb] = bounds(range, step(range, anchor, -1), first); prevSess = entries.filter(e => e.end > e.start && e.start >= pa && e.start < pb).length; prevAct = new Set(pieces.filter(x => inP(x, pa, pb) && x.ms > 0).map(x => x.t)).size; prevElapsed = Math.max(1, Math.round((pb - pa) / 86400000)) }
  const pct = (cur: number, old: number | null) => old == null || old === 0 ? null : Math.round(((cur - old) / old) * 100)
  const delta = prev == null || prev === 0 ? null : Math.round(((total - prev) / prev) * 100)
  const isNow = range === 'all' || (anchor >= a && Date.now() >= a && Date.now() < b)
  const canNext = range !== 'all' && b <= Date.now()

  // chart buckets
  const buckets = useMemo(() => {
    const out: { lo: number; hi: number; v: number; lab: string; tip: string; seg: Map<string, number> }[] = []
    const fill = (edges: number[], lab: (t: number, i: number) => string, tip: (t: number) => string) => {
      for (let i = 0; i < edges.length - 1; i++) { const lo = edges[i], hi = edges[i + 1]; out.push({ lo, hi, v: 0, lab: lab(lo, i), tip: tip(lo), seg: new Map() }) }
    }
    if (range === 'day') fill(Array.from({ length: 25 }, (_, i) => a + i * 3600000), (_, i) => i % 6 === 0 ? String(i === 0 ? 12 : i > 12 ? i - 12 : i) + (i < 12 ? 'a' : 'p') : '', t => clock(t))
    else if (range === 'week') fill(Array.from({ length: 8 }, (_, i) => addDays(a, i)), t => fd(t, { weekday: 'short' }), t => fd(t, { weekday: 'long', month: 'short', day: 'numeric' }))
    else if (range === 'month') { const n = Math.round((b - a) / 86400000); fill(Array.from({ length: n + 1 }, (_, i) => addDays(a, i)), (t, i) => (i + 1) % 5 === 0 || i === 0 ? String(i + 1) : '', t => fd(t, { weekday: 'short', month: 'short', day: 'numeric' })) }
    else if (range === 'year') fill(Array.from({ length: 13 }, (_, i) => new Date(new Date(a).getFullYear(), i, 1).getTime()), t => fd(t, { month: 'short' }), t => fd(t, { month: 'long', year: 'numeric' }))
    else {
      const months = Math.max(1, (new Date(today).getFullYear() - new Date(a).getFullYear()) * 12 + new Date(today).getMonth() - new Date(a).getMonth() + 1)
      if (months <= 24) fill(Array.from({ length: months + 1 }, (_, i) => addMonths(mStart(a), i)), (t, i) => months <= 12 || i % 2 === 0 ? fd(t, { month: 'short' }) + (new Date(t).getMonth() === 0 || i === 0 ? " '" + String(new Date(t).getFullYear()).slice(2) : '') : '', t => fd(t, { month: 'long', year: 'numeric' }))
      else { const y0 = new Date(a).getFullYear(), y1 = new Date(today).getFullYear(); fill(Array.from({ length: y1 - y0 + 2 }, (_, i) => new Date(y0 + i, 0, 1).getTime()), t => String(new Date(t).getFullYear()), t => String(new Date(t).getFullYear())) }
    }
    if (range === 'day') { for (const e of entries) for (const k of out) { const o = Math.min(e.end, k.hi) - Math.max(e.start, k.lo); if (o > 0) { k.v += o; const w = wingOf(e) ?? ''; k.seg.set(w, (k.seg.get(w) ?? 0) + o) } } }
    else for (const p of sel) { const k = out.find(x => p.t >= x.lo && p.t < x.hi); if (k) { k.v += p.ms; k.seg.set(p.w, (k.seg.get(p.w) ?? 0) + p.ms) } }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, a, b, sel.length, total, entries])
  const cmax = Math.max(1, ...buckets.map(x => x.v), range === 'week' || range === 'month' ? goalMs : 0)
  const showGoalLine = range === 'week' || range === 'month'
  const showVals = buckets.length <= 12 && range !== 'day'

  // period picker (calendar-style grid, shaded by hours)
  const picker = useMemo(() => {
    const cells: { lo: number; hi: number; lab: string; sub: string; v: number }[] = []; let cap = ''
    const d0 = new Date(a)
    if (range === 'day') { const ms = mStart(a); cap = fd(ms, { month: 'long', year: 'numeric' }); const lead = (new Date(ms).getDay() + 6) % 7; for (let i = 0; i < lead; i++) cells.push({ lo: 0, hi: 0, lab: '', sub: '', v: 0 }); for (let t = ms; t < addMonths(ms, 1); t = addDays(t, 1)) cells.push({ lo: t, hi: addDays(t, 1), lab: String(new Date(t).getDate()), sub: '', v: 0 }) }
    else if (range === 'week') { const q = Math.floor(d0.getMonth() / 3); const qs = new Date(d0.getFullYear(), q * 3, 1).getTime(); cap = 'Q' + (q + 1) + ' ' + d0.getFullYear(); for (let t = wStart(qs); t < addMonths(qs, 3); t = addDays(t, 7)) cells.push({ lo: t, hi: addDays(t, 7), lab: fd(t, { month: 'numeric', day: 'numeric' }) + ' ~', sub: '', v: 0 }) }
    else if (range === 'month') { cap = String(d0.getFullYear()); for (let i = 0; i < 12; i++) { const t = new Date(d0.getFullYear(), i, 1).getTime(); cells.push({ lo: t, hi: addMonths(t, 1), lab: fd(t, { month: 'short' }), sub: '', v: 0 }) } }
    else if (range === 'year') { cap = 'Years'; for (let y = new Date(first).getFullYear(); y <= new Date(today).getFullYear(); y++) cells.push({ lo: new Date(y, 0, 1).getTime(), hi: new Date(y + 1, 0, 1).getTime(), lab: String(y), sub: '', v: 0 }) }
    for (const [t, v] of perDay) for (const c of cells) if (c.hi && t >= c.lo && t < c.hi) { c.v += v; break }
    return { cells, cap, max: Math.max(1, ...cells.map(c => c.v)) }
  }, [range, a, perDay, first, today])
  const pstep = range === 'day' ? 1 : range === 'week' ? 3 : 12

  // cumulative compare (this period vs the previous one)
  const cum = useMemo(() => {
    if (range !== 'week' && range !== 'month') return null
    const [pa, pb] = bounds(range, step(range, anchor, -1), first); const n = Math.round((b - a) / 86400000)
    const mk = (lo: number, hi: number, cap: number) => { let s = 0; const o: number[] = []; for (let i = 0; i < Math.round((hi - lo) / 86400000) && i < n; i++) { const t = addDays(lo, i); if (t > cap) break; s += perDay.get(t) ?? 0; o.push(s) } return o }
    const cur = mk(a, b, today), old = mk(pa, pb, Infinity); while (old.length < n) old.push(old[old.length - 1] ?? 0)
    const idx = Math.max(0, cur.length - 1)
    return { cur, old, n, mx: Math.max(1, ...cur, ...old), diff: cur.length ? cur[idx] - old[idx] : 0, idx }
  }, [range, anchor, a, b, first, perDay, today])

  // start / finish times per day
  const se = useMemo(() => {
    if (range !== 'week' && range !== 'month') return null
    const n = Math.round((b - a) / 86400000); const pts: { i: number; s: number; e: number }[] = []
    for (let i = 0; i < n; i++) { const t = addDays(a, i); const ps = pieces.filter(x => x.t === t); if (!ps.length) continue; pts.push({ i, s: Math.min(...ps.map(x => x.s)) - t, e: Math.max(...ps.map(x => x.e)) - t }) }
    if (pts.length < 1) return null
    const lo = Math.max(0, Math.floor(Math.min(...pts.map(p => p.s)) / 3600000) - 1), hi = Math.min(24, Math.ceil(Math.max(...pts.map(p => p.e)) / 3600000) + 1)
    return { n, pts, lo, hi, avgS: pts.reduce((x, p) => x + p.s, 0) / pts.length, avgE: pts.reduce((x, p) => x + p.e, 0) / pts.length }
  }, [range, a, b, pieces])
  const tc = (ms: number) => { const m = Math.round(ms / 60000); const h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? 'a' : 'p') }

  // subjects
  const bySub = new Map<string, number>(); for (const p of sel) bySub.set(p.w, (bySub.get(p.w) ?? 0) + p.ms)
  const subs = [...bySub.entries()].sort((x, y) => y[1] - x[1]).map(([id, ms]) => { const w = wings.find(x => x.id === id); return { id, ms, name: w?.name ?? 'General', color: w?.color ?? 'var(--ink-3)' } })
  const R = 52, C = 2 * Math.PI * R; let acc = 0

  // heatmap over all history
  const hm = useMemo(() => {
    const start = Math.min(wStart(first), addDays(wStart(today), -7 * 51)); const weeks = Math.round((wStart(today) - start) / (7 * 86400000)) + 1
    const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => { const t = addDays(start, w * 7 + d); return { t, v: perDay.get(t) ?? 0, fut: t > today } }))
    const mx = Math.max(1, ...[...perDay.values()]); const days = [...perDay.entries()].filter(x => x[1] > 0).map(x => x[0]).sort((p, q) => p - q)
    let longest = 0, run = 0, prevD = 0; for (const d of days) { run = prevD && d === addDays(prevD, 1) ? run + 1 : 1; longest = Math.max(longest, run); prevD = d }
    let cur = 0; for (let t = perDay.get(today) ? today : addDays(today, -1); (perDay.get(t) ?? 0) > 0; t = addDays(t, -1)) cur++
    return { cols, mx, active: days.length, longest, cur, weeks }
  }, [perDay, first, today])
  const hmRef = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = hmRef.current; if (el) el.scrollLeft = el.scrollWidth }, [hm.weeks])

  // timeline
  const tpieces = pieces.filter(x => x.t === tday).sort((x, y) => x.s - y.s)
  const tTotal = tpieces.reduce((s, x) => s + x.ms, 0)
  const tEntries = entries.filter(e => e.end > e.start && dayStart(e.start) === tday).sort((x, y) => x.start - y.start)

  // monthly trend over all history
  const trend = useMemo(() => {
    const m = new Map<number, number>(); for (const p of pieces) { const k = mStart(p.t); m.set(k, (m.get(k) ?? 0) + p.ms) }
    const f = mStart(first), out: [number, number][] = []; for (let t = f; t <= mStart(today); t = addMonths(t, 1)) out.push([t, m.get(t) ?? 0]); return out.slice(-36)
  }, [pieces, first, today])
  const tmax = Math.max(1, ...trend.map(x => x[1]))

  // session list for period
  const list = entries.filter(e => e.end > e.start && e.start >= a && e.start < b).sort((x, y) => y.start - x.start)
  const shown = list.slice(0, more); const ldays = [...new Set(shown.map(e => dayStart(e.start)))]
  const empty = !entries.some(e => e.end > e.start)

  return (
    <section className="fstats" aria-label="Study statistics">
      <div className="fs-pills" role="tablist">{RANGES.map(r => <button key={r.id} role="tab" aria-selected={range === r.id} className={range === r.id ? 'on' : ''} onClick={() => { setRange(r.id); setAnchor(Date.now()) }}>{r.label}</button>)}</div>
      <div className="fs-rib" role="list">
        {[{ k: 'Focus time', v: dur(total), d: delta }, { k: range === 'day' ? 'Sessions' : 'Daily average', v: range === 'day' ? String(nSess) : dur(total / elapsed), d: range === 'day' ? pct(nSess, prevSess) : prev == null ? null : pct(total / elapsed, prev / prevElapsed) }, { k: 'Sessions', v: String(nSess), d: pct(nSess, prevSess), hide: range === 'day' }, { k: 'Active days', v: String(activeDays), d: pct(activeDays, prevAct), hide: range === 'day' }, { k: 'Longest session', v: longest ? dur(longest) : '-', d: null }, { k: 'Streak', v: String(hm.cur), d: null, sub: 'best ' + hm.longest }].filter(x => !x.hide).map(x => <div key={x.k} role="listitem"><span>{x.k}</span><b>{x.v}</b>{x.d != null ? <em className={x.d >= 0 ? 'up' : 'dn'}>{x.d >= 0 ? '+' : ''}{x.d}%</em> : <em className="nil">{x.sub ?? (range === 'all' ? 'all history' : '')}</em>}</div>)}
      </div>
      <div className="fs-top">
        {range !== 'all' && <div className="fs-pick">
          <div className="fs-pc"><button aria-label="Earlier" disabled={range === 'year'} onClick={() => setAnchor(addMonths(anchor, -pstep))}><ChevronLeft size={15} /></button><b>{picker.cap}</b><button aria-label="Later" disabled={range === 'year' || addMonths(a, pstep) > Date.now()} onClick={() => setAnchor(addMonths(anchor, pstep))}><ChevronRight size={15} /></button></div>
          <div className={'fs-pg ' + range}>{range === 'day' && ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={'h' + i} className="wd">{x}</span>)}
            {picker.cells.map((c, i) => !c.hi ? <span key={i} /> : <button key={i} disabled={c.lo > today} className={'pc' + (c.lo === a ? ' sel' : '') + (c.v ? ' has' : '')} style={{ ['--a' as any]: c.v ? .18 + .82 * (c.v / picker.max) : 0 }} onClick={() => setAnchor(c.lo)} title={c.v ? dur(c.v) : 'no focus'}><span>{c.lab}</span>{range !== 'day' && c.v > 0 && <b>{dur(c.v)}</b>}</button>)}</div>
        </div>}
        <div className="fs-sum">
          <div className="fs-rng"><span>{title(range, a, b, today)}</span>{range !== 'all' && <div className="fs-n sm"><button aria-label="Previous" onClick={() => setAnchor(step(range, anchor, -1))}><ChevronLeft size={15} /></button><button className="fs-t" disabled={isNow} onClick={() => setAnchor(Date.now())}>Today</button><button aria-label="Next" disabled={!canNext} onClick={() => setAnchor(step(range, anchor, 1))}><ChevronRight size={15} /></button></div>}</div>

          {total === 0 && <div className="fs-es"><b>{range === 'day' && isNow ? 'Nothing studied yet today' : range === 'all' ? 'No focus time recorded yet' : 'No focus time in this period'}</b><span>{isNow && range !== 'all' ? 'Start a timer and your time, subjects and streak show up here.' : range === 'all' ? 'Run your first focus session and your history starts here.' : 'Pick another day on the left, or start a session.'}</span>{onStart && <button className="btn primary sm" onClick={onStart}>Start a timer</button>}</div>}
          {cum && (cum.cur.some(v => v > 0) || cum.old.some(v => v > 0)) && <div className="fs-cmp"><div className="cl"><span>Compared to last {range}{cum.idx < cum.n - 1 ? ' at this point' : ''}</span><b className={cum.diff >= 0 ? 'up' : 'dn'}>{cum.diff >= 0 ? '+' : '-'}{dur(Math.abs(cum.diff))}</b>
            <div className="lg"><i className="o" />This {range}<i className="g" />Last {range}</div></div>
            <svg viewBox="0 0 200 70" preserveAspectRatio="none" aria-hidden="true"><path className="old" d={`M0,70 ${cum.old.map((v, i) => `L${(i / cum.n) * 200},${68 - (v / cum.mx) * 64} L${((i + 1) / cum.n) * 200},${68 - (v / cum.mx) * 64}`).join(' ')} L200,70 Z`} /><polyline className="cur" vectorEffect="non-scaling-stroke" points={cum.cur.map((v, i) => `${(i / cum.n) * 200},${68 - (v / cum.mx) * 64} ${((i + 1) / cum.n) * 200},${68 - (v / cum.mx) * 64}`).join(' ')} /></svg></div>}

        </div>
      </div>

      <div className="fs-card">
        <header><span className="eyebrow">{range === 'day' ? 'By hour' : range === 'all' ? (buckets.length && buckets[0].tip.length === 4 ? 'By year' : 'By month') : range === 'year' ? 'By month' : 'By day'}</span>{showGoalLine && <span className="fs-key"><i />Daily goal {dur(goalMs)}<button className="linkbtn" onClick={onGoal}>Change</button></span>}</header>
        <div className={'fs-bars' + (buckets.length > 20 ? ' dense' : '')} style={{ ['--n' as any]: buckets.length }}>
          {showGoalLine && <u style={{ bottom: `calc(24px + (100% - 42px) * ${goalMs / cmax})` }} />}
          {buckets.map((k, i) => <div key={i} className={'c' + (k.v ? '' : ' z') + (k.lo <= Date.now() && Date.now() < k.hi ? ' now' : '') + (showGoalLine && k.v >= goalMs ? ' hit' : '')} title={k.tip + ': ' + (k.v ? dur(k.v) : 'no focus')}><em>{showVals && k.v ? dur(k.v) : ''}</em><i style={{ height: Math.max(k.v ? 4 : 2, (k.v / cmax) * 100) + '%' }}>{[...k.seg.entries()].sort((x, y) => y[1] - x[1]).map(([w, v]) => <s key={w} style={{ flexGrow: v, background: wcolor(w) }} />)}</i><span>{k.lab}</span></div>)}
        </div>
        {empty && <div className="fs-empty">Your sessions will chart here. Start a timer and come back.</div>}
      </div>

      {se && <div className="fs-card">
        <header><span className="eyebrow">Start and finish</span><span className="fs-key"><i className="dk" />Start avg {tc(se.avgS)}<i className="lt" />Finish avg {tc(se.avgE)}</span></header>
        <div className="fs-se"><div className="ax">{[se.lo, Math.round((se.lo * 2 + se.hi) / 3), Math.round((se.lo + se.hi * 2) / 3), se.hi].map((h, i) => <span key={i}>{(h % 12 || 12) + (h % 24 < 12 ? 'a' : 'p')}</span>)}</div>
          <div className="pl"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line className="av" vectorEffect="non-scaling-stroke" x1="0" x2="100" y1={((se.avgS / 3600000 - se.lo) / (se.hi - se.lo)) * 100} y2={((se.avgS / 3600000 - se.lo) / (se.hi - se.lo)) * 100} /><line className="av" vectorEffect="non-scaling-stroke" x1="0" x2="100" y1={((se.avgE / 3600000 - se.lo) / (se.hi - se.lo)) * 100} y2={((se.avgE / 3600000 - se.lo) / (se.hi - se.lo)) * 100} />
            <polyline className="ls" vectorEffect="non-scaling-stroke" points={se.pts.map(p => `${((p.i + .5) / se.n) * 100},${((p.s / 3600000 - se.lo) / (se.hi - se.lo)) * 100}`).join(' ')} /><polyline className="le" vectorEffect="non-scaling-stroke" points={se.pts.map(p => `${((p.i + .5) / se.n) * 100},${((p.e / 3600000 - se.lo) / (se.hi - se.lo)) * 100}`).join(' ')} /></svg>
            {se.pts.map(p => <React.Fragment key={p.i}><i className="ds" style={{ left: ((p.i + .5) / se.n) * 100 + '%', top: ((p.s / 3600000 - se.lo) / (se.hi - se.lo)) * 100 + '%' }} title={'Started ' + tc(p.s)}>{se.n <= 7 && <em>{tc(p.s)}</em>}</i><i className="de" style={{ left: ((p.i + .5) / se.n) * 100 + '%', top: ((p.e / 3600000 - se.lo) / (se.hi - se.lo)) * 100 + '%' }} title={'Finished ' + tc(p.e)}>{se.n <= 7 && <em>{tc(p.e)}</em>}</i></React.Fragment>)}</div></div>
      </div>}

      <div className="fs-two">
        <div className="fs-card">
          <header><span className="eyebrow">By subject</span></header>
          {subs.length ? <div className="fs-don">
            <svg viewBox="0 0 140 140" role="img" aria-label="Time by subject"><circle cx="70" cy="70" r={R} className="tr" />
              {subs.map(s => { const f = s.ms / (total || 1), len = f * C, el = <circle key={s.id} cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${Math.max(0, len - (subs.length > 1 ? 1.5 : 0))} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" />; acc += len; return el })}
              <text x="70" y="68" textAnchor="middle" className="dt">{dur(total)}</text><text x="70" y="84" textAnchor="middle" className="ds">total</text></svg>
            <div className="fs-leg">{subs.map(s => <div key={s.id}><span className="sd" style={{ background: s.color }} /><span className="sn">{s.name}</span><b>{dur(s.ms)}</b><em>{Math.round((s.ms / (total || 1)) * 100)}%</em></div>)}</div>
          </div> : <div className="fs-empty in">Nothing logged in this period.</div>}
        </div>
        <div className="fs-card">
          <header><span className="eyebrow">Goal vs actual</span><button className="linkbtn" onClick={onGoal}>Change goal</button></header>
          <div className="fs-goal">
            {[{ k: 'Today', v: perDay.get(today) ?? 0, g: goalMs }, { k: 'This week', v: [...Array(7)].reduce((s, _, i) => s + (perDay.get(addDays(wStart(today), i)) ?? 0), 0), g: goalMs * 7 }, { k: 'This month', v: [...perDay.entries()].filter(([t]) => t >= mStart(today)).reduce((s, x) => s + x[1], 0), g: goalMs * new Date(new Date(today).getFullYear(), new Date(today).getMonth() + 1, 0).getDate() }].map(r => { const p = r.g ? Math.min(100, (r.v / r.g) * 100) : 0; return <div key={r.k} className="gr"><div><span>{r.k}</span><b>{dur(r.v)}</b><em>of {dur(r.g)}</em></div><div className="gb"><i className={p >= 100 ? 'ok' : ''} style={{ width: p + '%' }} /></div></div> })}
          </div>
        </div>
      </div>

      <div className="fs-card">
        <header><span className="eyebrow">Every day you studied</span><span className="fs-key">{hm.active} active {hm.active === 1 ? 'day' : 'days'} · longest streak {hm.longest}</span></header>
        <div className="fs-hm" ref={hmRef}><div className="hmx">
          <div className="hml">{['Mon', '', 'Wed', '', 'Fri', '', ''].map((x, i) => <span key={i}>{x}</span>)}</div>
          <div className="hmc">{hm.cols.map((c, ci) => <div key={ci} className="hmw"><em>{ci === 0 || new Date(c[0].t).getMonth() !== new Date(hm.cols[ci - 1][0].t).getMonth() ? fd(c[0].t, { month: 'short' }) + (new Date(c[0].t).getMonth() === 0 ? ' ' + new Date(c[0].t).getFullYear() : '') : ''}</em>
            {c.map((d, di) => <i key={di} className={'hmd' + (d.fut ? ' fut' : '') + (d.t === today ? ' now' : '')} title={fd(d.t, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) + ': ' + (d.v ? dur(d.v) : 'no focus')} style={{ ['--a' as any]: d.v ? .22 + .78 * Math.min(1, d.v / Math.max(goalMs, hm.mx * .6)) : 0 }} onClick={() => { setTday(d.t); setRange('day'); setAnchor(d.t) }} />)}</div>)}</div></div></div>
        <div className="hm-leg"><span>Less</span>{[0, .3, .55, .8, 1].map(x => <i key={x} style={{ ['--a' as any]: x ? .22 + x * .78 : 0 }} />)}<span>More</span></div>
      </div>

      <div className="fs-card">
        <header><span className="eyebrow">Day timeline</span>
          <div className="fs-n sm"><button aria-label="Previous day" onClick={() => setTday(addDays(tday, -1))}><ChevronLeft size={15} /></button><span className="fs-d">{title('day', tday, 0, today)}</span><button aria-label="Next day" disabled={tday >= today} onClick={() => setTday(addDays(tday, 1))}><ChevronRight size={15} /></button></div></header>
        <div className="tl"><div className="tl-t">{tpieces.map((p, i) => <i key={i} title={`${clock(p.s)} to ${clock(p.e)} · ${wname(p.w)}`} style={{ left: ((p.s - tday) / 86400000) * 100 + '%', width: Math.max(.35, ((p.e - p.s) / 86400000) * 100) + '%', background: wcolor(p.w) }} />)}</div>
          <div className="tl-a">{[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => <span key={h} style={{ left: (h / 24) * 100 + '%' }}>{h === 0 || h === 24 ? '12a' : h === 12 ? '12p' : h > 12 ? h - 12 + 'p' : h + 'a'}</span>)}</div></div>
        <div className="tl-s"><b>{dur(tTotal)}</b><span>{tEntries.length} {tEntries.length === 1 ? 'session' : 'sessions'}</span>{tpieces.length > 0 && <span>{clock(tpieces[0].s)} to {clock(tpieces[tpieces.length - 1].e)}</span>}</div>
        {!tEntries.length && <div className="fs-empty in">No sessions on this day.</div>}
      </div>

      {trend.length >= 2 && <div className="fs-card">
        <header><span className="eyebrow">Long-term trend</span><span className="fs-key">monthly totals · {trend.length} {trend.length === 1 ? 'month' : 'months'}</span></header>
        <div className="fs-tr"><svg viewBox="0 0 600 130" preserveAspectRatio="none" aria-hidden="true"><path className="ar" d={`M0,130 ${trend.map((x, i) => `L${(i / (trend.length - 1)) * 600},${124 - (x[1] / tmax) * 112}`).join(' ')} L600,130 Z`} /><polyline className="ln" vectorEffect="non-scaling-stroke" points={trend.map((x, i) => `${(i / (trend.length - 1)) * 600},${124 - (x[1] / tmax) * 112}`).join(' ')} /></svg>
          <div className="trl"><span>{fd(trend[0][0], { month: 'short', year: 'numeric' })}</span><span>peak {dur(tmax)} · {fd(trend.reduce((m, x) => x[1] > m[1] ? x : m)[0], { month: 'short', year: 'numeric' })}</span><span>{fd(trend[trend.length - 1][0], { month: 'short', year: 'numeric' })}</span></div></div>
      </div>}

      <div className="fs-card">
        <header><span className="eyebrow">Sessions</span><span className="fs-key">{list.length} in this period</span></header>
        {ldays.map(d => <div key={d}><div className="dh"><span>{title('day', d, 0, today)}</span><span>{dur(perDay.get(d) ?? 0)}</span></div>
          {shown.filter(e => dayStart(e.start) === d).map(e => <div className="ses" key={e.id}><span className="sd" style={{ background: wcolor(wingOf(e) ?? '') }} /><span className="st2">{e.label}</span><span className="muted">{wname(wingOf(e) ?? '')}</span><span className="muted">{clock(e.start)} to {clock(e.end)}</span><span className="muted sdur">{dur(e.end - e.start)}</span></div>)}</div>)}
        {!list.length && <div className="fs-empty in">No sessions in this period.</div>}
        {list.length > more && <button className="btn quiet sm fs-more" onClick={() => setMore(more + 30)}>Show more</button>}
      </div>
    </section>
  )
}
