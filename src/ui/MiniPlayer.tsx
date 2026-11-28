import { Play, Pause, Waves, Music2, X } from 'lucide-react'
import { usePlayer } from '../data/player'
import { useTimer, useNow, fmt } from '../data/time'
import { useUI } from '../store'

/* Focus sound pill: only exists while a session runs with a sound. x (on hover) ends the sound, not the session. */
export function PlayerBar() {
  const p = usePlayer(); const { active } = useTimer(); const now = useNow(!!active)
  if (!p.cur || !active) return null
  return (
    <div className="pill" role="region" aria-label="Focus sound">
      <button className="pill-id" onClick={() => useUI.getState().go('focus')} title="Open Focus">
        {p.cur.kind === 'ambient' ? <Waves size={14} /> : <Music2 size={14} />}
        <span><b>{p.cur.name}</b> · {fmt(now - active.start)}</span></button>
      <input type="range" className="pill-vol" min={0} max={1} step={0.01} value={p.vol} aria-label="Volume" onChange={e => p.setVol(+e.target.value)} style={{ ['--p' as any]: p.vol * 100 + '%' }} />
      <button className="pill-play" aria-label={p.playing ? 'Pause' : 'Play'} onClick={p.toggle}>{p.playing ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" style={{ marginLeft: 1 }} />}</button>
      <button className="pill-x" aria-label="Stop sound" title="Stop sound (session keeps running)" onClick={p.stop}><X size={12} /></button>
    </div>
  )
}
