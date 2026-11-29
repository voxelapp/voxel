import type { ReactNode } from 'react'

export interface RingSpec { f: number; color: string; label: string }
/** Concentric progress rings: flat stroke, round caps, a quiet track, one fill animation. Values above 1 are clamped and flagged complete. */
export function Rings({ rings, size = 120, center }: { rings: RingSpec[]; size?: number; center?: ReactNode }) {
  const c = size / 2, sw = Math.max(7, Math.min(12, size / (rings.length * 3.6 + 2))), gap = sw + 4, r0 = c - sw / 2 - 1
  return <svg className="rg" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={rings.map(r => `${r.label} ${Math.round(Math.min(1, r.f) * 100)}%`).join(', ')}>
    {rings.map((r, i) => { const rad = r0 - i * gap, C = 2 * Math.PI * rad, f = Math.max(0, Math.min(1, r.f)), d = Math.max(f > 0 ? .1 : 0, C * f)
      return <g key={i} transform={`rotate(-90 ${c} ${c})`} style={{ ['--d' as any]: i * 80 + 'ms' }}>
        <circle cx={c} cy={c} r={rad} fill="none" stroke={r.color} strokeOpacity=".16" strokeWidth={sw} />
        {f > 0 && <circle className="gr-arc rg-arc" cx={c} cy={c} r={rad} fill="none" stroke={r.color} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${d} ${C}`} />}
      </g> })}
    {center && <foreignObject x={c - size * .22} y={c - size * .22} width={size * .44} height={size * .44}><div className="rg-c">{center}</div></foreignObject>}
  </svg>
}
