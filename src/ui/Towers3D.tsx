import { useEffect, useRef, useState } from 'react'
import { Towers, splitName, type TowerSub } from './Towers'

const hasGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } }

/** Real 3D towers (three.js, loaded on demand). Falls back to the SVG towers without WebGL or on error. */
export function Towers3D({ subs, onPick, height = 250 }: { subs: TowerSub[]; onPick?: (id: string) => void; height?: number }) {
  const host = useRef<HTMLDivElement>(null)
  const [xs, setXs] = useState<number[]>([])
  const [ok, setOk] = useState(() => hasGL())
  const key = subs.map(s => s.id + (s.color ?? '') + ':' + s.sections.flatMap(x => x.topics).map(t => t.s).join('')).join('|')
  useEffect(() => {
    if (!ok || !host.current) return
    let stop = () => {}
    let dead = false
    const el = host.current
    import('./towers3d-scene').then(m => { if (!dead) stop = m.mountTowers(el, subs, { onPick, height, onLayout: setXs }) }).catch(() => setOk(false))
    return () => { dead = true; stop() }
  }, [ok, key, height])
  if (!ok) return <Towers subs={subs} onPick={onPick} />
  const cols = subs.length
  return (
    <div className="t3" style={{ maxWidth: Math.max(380, cols * 190) }}>
      <div ref={host} className="t3-canvas" style={{ height }} />
      <div className="t3-labels">
        {subs.map(s => { const t = s.sections.flatMap(x => x.topics), d = t.filter(x => x.s === 2).length, n = splitName(s.title, 24)
          return <button key={s.id} style={{ left: xs[subs.indexOf(s)] ?? 0, opacity: xs.length ? 1 : 0 }} onClick={() => onPick?.(s.id)} title={s.title}><b>{n.a ? n.a + ' ' : ''}{n.b}</b><span>{d}/{t.length}</span></button> })}
      </div>
    </div>
  )
}
