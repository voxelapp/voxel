import { useEffect, useState } from 'react'
import { Square, Check, Pause, Play } from 'lucide-react'
import { useTimer, useNow, fmt, fmtH } from '../data/time'
import { useData } from '../ctx'
import { useUI } from '../store'
import { usePomo } from '../data/pomo'

export const toast = (t: string) => window.dispatchEvent(new CustomEvent('vx-toast', { detail: t }))

export function TimerChip() {
  const { active, stop } = useTimer(); const now = Math.max(useNow(!!active), Date.now()); const view = useUI(s => s.view); const go = useUI(s => s.go)
  useEffect(() => {
    const base = document.title.replace(/^● [\d:]+ · /, '')
    if (active) document.title = '● ' + fmt(Math.max(0, now - active.start)) + ' · ' + base
    else document.title = base
    return () => { document.title = base }
  }, [active, active ? Math.floor(now / 1000) : 0])
  const po = usePomo(); const pn = Math.max(now, Date.now(), useNow(po.status === 'running'))
  if (view === 'focus') return null
  // A running task timer outranks a paused Pomodoro; a running Pomodoro outranks everything.
  if (po.status === 'running' || (!active && po.status !== 'idle')) {
    const left = po.status === 'running' ? Math.max(0, po.endAt - pn) : po.left, sec = Math.ceil(left / 1000), t = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0')
    return (
      <div className="fchip" role="status" aria-live="off">
        <button className="fchip-main" onClick={() => go('focus')} title="Open Focus"><i className={po.status === 'running' ? 'pulse' : ''} /><span className="fchip-t">{t}</span><span className="fchip-l">{po.mode === 'focus' ? (po.label || 'Focus') + ' · ' + po.round + '/' + po.cfg.rounds : po.mode === 'short' ? 'Short break' : 'Long break'}</span></button>
        <button className="fchip-x" onClick={() => void (po.status === 'running' ? po.pause() : po.start())} aria-label={po.status === 'running' ? 'Pause' : 'Resume'} title={po.status === 'running' ? 'Pause' : 'Resume'}>{po.status === 'running' ? <Pause size={11} /> : <Play size={11} />}</button>
      </div>)
  }
  if (!active) return null
  return (
    <div className="fchip" role="status" aria-live="off">
      <button className="fchip-main" onClick={() => go('focus')} title="Open Focus">
        <i className="pulse" /><span className="fchip-t">{fmt(Math.max(0, now - active.start))}</span><span className="fchip-l">{active.label}</span>
      </button>
      <button className="fchip-x" onClick={() => void stop()} aria-label="Stop focus timer" title="Stop"><Square size={11} /></button>
    </div>
  )
}

export function StopSummary() {
  const { pending, commit } = useTimer(); const { wings } = useData()
  const [label, setLabel] = useState(''); const [wing, setWing] = useState<string | null>(null); const [notes, setNotes] = useState('')
  useEffect(() => { if (pending) { setLabel(pending.a.label === 'Study session' ? '' : pending.a.label); setWing(pending.a.wingId ?? null); setNotes('') } }, [pending])
  useEffect(() => {
    if (!pending) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); void commit() } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void commit({ label: label || pending.a.label, wingId: wing, notes }) }
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true)
  }, [pending, label, wing, notes])
  if (!pending) return null
  const dur = pending.end - pending.a.start; const bare = !pending.a.wingId || pending.a.label === 'Study session'
  const w = wings.find(x => x.id === wing)
  const save = () => commit({ label: label || pending.a.label, wingId: wing, notes })
  return (
    <div className="dlg-bg" onMouseDown={e => { if (e.target === e.currentTarget) void commit() }}>
      <div className="dlg fsum" role="dialog" aria-label="Session summary">
        <div className="fsum-top"><span className="fsum-ok"><Check size={16} /></span><div><div className="eyebrow">Session complete</div><b className="fsum-d">{fmtH(dur) === '0m' ? fmt(dur) : fmtH(dur)}</b></div>
          <span className="muted fsum-r">{new Date(pending.a.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} to {new Date(pending.end).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span></div>
        <div className="dlg-s">
          <label className="fsum-f"><span className="eyebrow">Subject</span>
            <div className="chips">{wings.map(x => <button key={x.id} className={'chip' + (wing === x.id ? ' on' : '')} onClick={() => setWing(wing === x.id ? null : x.id)}><i style={{ background: x.color }} />{x.name}</button>)}</div>
            {!w && <span className="muted small">{bare ? 'No subject yet' : ''}</span>}</label>
          <label className="fsum-f"><span className="eyebrow">Topic</span><input className="fsum-in" value={label} placeholder="What did you work on?" onChange={e => setLabel(e.target.value)} autoFocus={bare} /></label>
          <label className="fsum-f"><span className="eyebrow">Notes</span><textarea className="fsum-in" rows={3} value={notes} placeholder="Anything to remember about this session" onChange={e => setNotes(e.target.value)} /></label>
        </div>
        <div className="dlg-f"><button className="btn ghost" onClick={() => void commit(null)}>Discard</button>
          <span style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={() => void commit()}>Save as is</button><button className="btn primary" onClick={save}>Save</button></span></div>
      </div>
    </div>
  )
}
