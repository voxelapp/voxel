import type { Section } from '../data/syllabus'

export interface RingSub { id: string; title: string; sections: Section[]; color?: string }
const cleanName = (t: string) => { const r = t.replace(/\s*\([^)]*\)/g, '').replace(/\bClass\s+(XII|XI|12|11|10)\b/i, '').replace(/\bPaper\s*\d+\b/i, '').replace(/\s+/g, ' ').trim() || t; return r }
export const splitName = (t: string, max = 13) => { const r = cleanName(t), m = r.match(/^([A-Z]{2,6})\s+(.+)$/); const cut = (x: string) => x.length > max ? x.slice(0, max - 1).trimEnd() + '…' : x; return m ? { a: m[1], b: cut(m[2]) } : { a: '', b: cut(r) } }

const PAL = ['#4F6BFF', '#8a78d4', '#3a9d8d', '#dc7d5a', '#d4a23a', '#d0618f']
const MAX_RINGS = 5

/** Progress for every goal: nested rings (confident arc, then a lighter learning arc) with a plain list beside them. */
export function GoalRings({ subs, onPick, size = 232 }: { subs: RingSub[]; onPick?: (id: string) => void; size?: number }) {
  const rows = subs.map((s, i) => {
    const t = s.sections.flatMap(x => x.topics), n = t.length || 1
    const done = t.filter(x => x.s === 2).length, learn = t.filter(x => x.s === 1).length
    return { s, color: s.color || PAL[i % PAL.length], done, learn, n: t.length, f: done / n, l: learn / n }
  })
  const tot = rows.reduce((a, r) => a + r.n, 0) || 1, all = Math.round(rows.reduce((a, r) => a + r.done, 0) / tot * 100)
  const c = size / 2, sw = Math.max(9, Math.min(15, size / (MAX_RINGS * 3.4))), gap = sw + 5, r0 = c - sw / 2 - 2
  const rings = rows.slice(0, MAX_RINGS)
  return (
    <div className="gr">
      <svg className="gr-svg" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${all}% confident across ${rows.length} goals`}>
        <defs>{rings.map((r, i) => <linearGradient key={i} id={`gr${i}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={r.color} /><stop offset="1" stopColor={r.color} stopOpacity=".62" /></linearGradient>)}</defs>
        {rings.map((r, i) => {
          const rad = r0 - i * gap, C = 2 * Math.PI * rad, d = C * r.f, l = C * r.l
          return <g key={r.s.id} transform={`rotate(-90 ${c} ${c})`} className="gr-ring" style={{ ['--d' as any]: i * 90 + 'ms' }}>
            <circle cx={c} cy={c} r={rad} fill="none" stroke="var(--track)" strokeWidth={sw} />
            {r.l > 0 && <circle className="gr-arc" cx={c} cy={c} r={rad} fill="none" stroke={r.color} strokeOpacity=".28" strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${Math.min(C, d + l)} ${C}`} style={{ ['--len' as any]: Math.min(C, d + l) }} />}
            {r.f > 0 && <circle className="gr-arc" cx={c} cy={c} r={rad} fill="none" stroke={`url(#gr${i})`} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${Math.max(.1, d)} ${C}`} style={{ ['--len' as any]: Math.max(.1, d) }} />}
          </g>
        })}
        <text x={c} y={c + 2} textAnchor="middle" className="gr-big">{all}<tspan className="gr-pc">%</tspan></text>
        <text x={c} y={c + 20} textAnchor="middle" className="gr-sub">confident</text>
      </svg>
      <ul className="gr-list">
        {rows.map(r => { const nm = splitName(r.s.title, 30), p = Math.round(r.f * 100)
          return <li key={r.s.id}><button onClick={() => onPick?.(r.s.id)} title={r.s.title}>
            <i style={{ background: r.color }} /><b>{nm.a ? nm.a + ' ' : ''}{nm.b}</b><span>{r.done}/{r.n}</span><em>{p}%</em>
            <u><s style={{ width: p + '%', background: r.color }} /><s className="l" style={{ width: Math.round(r.l * 100) + '%', background: r.color }} /></u>
          </button></li> })}
      </ul>
    </div>
  )
}
