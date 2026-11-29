import type { Section } from '../data/syllabus'

export interface TowerSub { id: string; title: string; sections: Section[]; color?: string }

const W = 22, H = 13 // half-width of a cube, side height

function Cube({ x, y, s, delay = 0 }: { x: number; y: number; s: 0 | 1 | 2; delay?: number }) {
  const top = `${x},${y - W / 2} ${x + W},${y} ${x},${y + W / 2} ${x - W},${y}`
  const left = `${x - W},${y} ${x},${y + W / 2} ${x},${y + W / 2 + H} ${x - W},${y + H}`
  const right = `${x + W},${y} ${x},${y + W / 2} ${x},${y + W / 2 + H} ${x + W},${y + H}`
  if (s === 0) return <g className="cb ghost"><polygon points={top} /><polygon points={left} /><polygon points={right} /></g>
  return <g className={'cb ' + (s === 2 ? 'solid' : 'learn')} style={{ animationDelay: delay + 'ms' }}><polygon className="t" points={top} /><polygon className="l" points={left} /><polygon className="r" points={right} /></g>
}

/** Short tower label: drops bracketed codes, class and paper numbers so CBSE Physics and CBSE Chemistry stay distinct. */
export const splitName = (t: string, max = 13) => { const r = cleanName(t), m = r.match(/^([A-Z]{2,6})\s+(.+)$/); const cut = (x: string) => x.length > max ? x.slice(0, max - 1).trimEnd() + '…' : x; return m ? { a: m[1], b: cut(m[2]) } : { a: '', b: cut(r) } }
const cleanName = (t: string) => { const r = t.replace(/\s*\([^)]*\)/g, '').replace(/\bClass\s+(XII|XI|12|11|10)\b/i, '').replace(/\bPaper\s*\d+\b/i, '').replace(/\s+/g, ' ').trim() || t; return r }
export const shortName = (t: string) => { const x = splitName(t); return (x.a ? x.a + ' ' : '') + x.b }

// One column per subject. Confident blocks sit at the bottom, then learning, then ghosts.
export function Towers({ subs, onPick }: { subs: TowerSub[]; onPick?: (id: string) => void }) {
  const cap = 14, colW = 96
  const rows = subs.map(s => {
    const t = s.sections.flatMap(x => x.topics)
    const done = t.filter(x => x.s === 2).length, learn = t.filter(x => x.s === 1).length, n = t.length
    const shown = Math.min(n, cap), k = n > cap ? n / cap : 1
    const d = Math.round(done / k), l = Math.round(learn / k)
    const blocks: (0 | 1 | 2)[] = Array.from({ length: shown }, (_, i) => (i < d ? 2 : i < d + l ? 1 : 0))
    return { s, blocks, done, n }
  })
  const h = 20 + (cap + 1) * H + 76
  return (
    <svg className="towers" preserveAspectRatio="xMinYMax meet" viewBox={`0 0 ${Math.max(3, rows.length) * colW} ${h}`} role="img" aria-label="Subject towers">
      {rows.map((r, ci) => {
        const cx = ci * colW + colW / 2, base = h - 76
        return (
          <g key={r.s.id} className="tcol" onClick={() => onPick?.(r.s.id)} style={{ cursor: onPick ? 'pointer' : undefined }}>
            {r.blocks.map((b, bi) => <Cube key={bi} x={cx} y={base - bi * H} s={b} delay={ci * 70 + bi * 40} />)}
            {splitName(r.s.title).a && <text x={cx} y={h - 38} textAnchor="middle" className="tc">{splitName(r.s.title).a}</text>}
            <text x={cx} y={h - 22} textAnchor="middle" className="tl"><title>{r.s.title}</title>{splitName(r.s.title).b}</text>
            <text x={cx} y={h - 6} textAnchor="middle" className="tc">{r.done}/{r.n}</text>
          </g>
        )
      })}
    </svg>
  )
}
