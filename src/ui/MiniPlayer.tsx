import { Play, Pause, X } from 'lucide-react'
import { usePlayer } from '../data/player'
import { useTimer, useNow, fmt } from '../data/time'
import { useUI } from '../store'

/* Sound: compact now-playing row at the bottom of the sidebar. Shows whenever a sound is loaded. */
export function SideNow() {
  const p = usePlayer(); const { active } = useTimer(); const now = useNow(!!active)
  if (!p.cur) return null
  return (
    <div className="snow" role="region" aria-label="Now playing">
      <button className="snow-play" aria-label={p.playing ? 'Pause' : 'Play'} onClick={p.toggle}>{p.playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" style={{ marginLeft: 1 }} />}</button>
      <button className="snow-id" onClick={() => useUI.getState().go('focus')} title="Open Focus">
        <b>{p.cur.name}</b><span>{p.cur.kind === 'ambient' ? 'Ambient' : 'Music'}{active ? ' · ' + fmt(now - active.start) : ''}</span></button>
      <button className="snow-x" aria-label="Stop sound" title="Stop sound" onClick={p.stop}><X size={12} /></button>
      <input type="range" className="snow-vol" min={0} max={1} step={0.01} value={p.vol} aria-label="Volume" onChange={e => p.setVol(+e.target.value)} style={{ ['--p' as any]: p.vol * 100 + '%' }} />
    </div>
  )
}

/* Collapsed form: a small icon with play state, only visible when the sidebar is hidden. */
export function PlayerBar() {
  const p = usePlayer()
  if (!p.cur) return null
  return (
    <button className={'nowdot' + (p.playing ? ' on' : '')} aria-label={p.playing ? 'Pause sound' : 'Play sound'} title={p.cur.name + (p.playing ? ' (playing)' : ' (paused)')} onClick={p.toggle}>
      {p.playing ? <span className="eq"><i /><i /><i /></span> : <Play size={13} fill="currentColor" style={{ marginLeft: 1 }} />}
    </button>
  )
}
