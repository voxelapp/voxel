import { useEffect, useState } from 'react'
import { Select } from './Controls'
import { THEMES, getTheme, setTheme } from '../data/theme'
import { X } from 'lucide-react'
import { BRAND } from '../brand'
import { useUI } from '../store'
import { Mark } from './Mark'
import { getRem, setRem, notify } from '../data/reminders'
import { canUpdate, checkUpdate, installUpdate, useUpdate } from '../data/updater'
import { FEATURES, setFeatures, useFeatures } from '../data/features'

declare const __APP_VERSION__: string
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : ''
const SHORT = [['Ctrl K', 'Search and commands'], ['Ctrl N', 'Capture a note'], ['Ctrl \\', 'Split view'], ['Ctrl 1-9', 'Switch section']]

export function About() {
  const { aboutOpen, setAboutOpen } = useUI()
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && aboutOpen) setAboutOpen(false) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [aboutOpen])
  const ft = useFeatures()
  const up = useUpdate()
  const [th, setTh] = useState(getTheme())
  const [rem, setR] = useState(getRem())
  const upd = (p: Partial<typeof rem>) => { setRem(p); setR(getRem()) }
  if (!aboutOpen) return null
  return <div className="dlg-bg" onMouseDown={e => e.target === e.currentTarget && setAboutOpen(false)}>
    <div className="dlg about" role="dialog" aria-label={`About ${BRAND.name}`}>
      <button className="iconbtn about-x" aria-label="Close" onClick={() => setAboutOpen(false)}><X size={15} /></button>
      <div className="about-m"><Mark size={44} /></div>
      <h2>{BRAND.name}</h2>
      <p className="muted">One quiet place for your notes, tasks and plans.</p>
      <div className="about-v">Version {VERSION}</div>
      <div className="about-links"><button className="btn sm" onClick={() => { setAboutOpen(false); window.dispatchEvent(new Event('vx-tour')) }}>Take the tour</button><button className="btn sm" onClick={() => { setAboutOpen(false); window.dispatchEvent(new Event('vx-welcome')) }}>Welcome screens</button></div>
      <div className="themes" role="radiogroup" aria-label="Theme">{THEMES.map(t => <button key={t.id} role="radio" aria-checked={th === t.id} className={'tsw ' + t.id + (th === t.id ? ' on' : '')} onClick={() => { setTheme(t.id); setTh(t.id) }}><i />{t.label}</button>)}</div>
      {canUpdate && <div className="remset"><label className="rs-row"><span>Updates<small className="rs-s">{up.phase === 'checking' ? 'Checking…' : up.phase === 'ready' || up.phase === 'installing' ? `Version ${up.version} is ready` : up.phase === 'current' ? 'You are on the latest version' : up.phase === 'error' ? 'Could not check. Try again later.' : 'Voxel checks on launch and every few hours'}</small></span>
        {up.phase === 'ready' || up.phase === 'installing' ? <button className="btn sm primary" disabled={up.phase === 'installing'} onClick={installUpdate}>{up.phase === 'installing' ? 'Restarting…' : 'Restart to update'}</button> : <button className="btn sm" disabled={up.phase === 'checking'} onClick={() => checkUpdate()}>Check for updates</button>}</label></div>}
      <div className="remset"><span className="rs-h">Parts of Voxel</span>{FEATURES.map(f => <label key={f.id} className="rs-row"><span>{f.label}<small className="rs-s">{f.hint}</small></span><input type="checkbox" className="sw" role="switch" checked={ft[f.id]} onChange={e => setFeatures({ [f.id]: e.target.checked })} /></label>)}</div>
      <div className="remset"><label className="rs-row"><span>Reminders</span><input type="checkbox" className="sw" role="switch" checked={rem.on} onChange={e => upd({ on: e.target.checked })} /></label>
        {rem.on && <><label className="rs-row"><span>Events</span><Select value={String(rem.eventLead)} onChange={v => upd({ eventLead: +v })} options={[0, 5, 10, 15, 30, 60].map(n => ({ value: String(n), label: n ? n + ' min before' : 'At start' }))} label="Events, minutes before" /></label>
        <label className="rs-row"><span>Tasks</span><Select value={String(rem.taskLead)} onChange={v => upd({ taskLead: +v })} options={[0, 5, 15, 30, 60].map(n => ({ value: String(n), label: n ? n + ' min before' : 'When due' }))} label="Tasks, minutes before" /></label>
        <label className="rs-row"><span>Date-only tasks</span><Select value={String(rem.allDayHour)} onChange={v => upd({ allDayHour: +v })} options={[7, 8, 9, 10, 12, 18].map(h => ({ value: String(h), label: 'At ' + (h > 12 ? h - 12 + ' PM' : h === 12 ? '12 PM' : h + ' AM') }))} label="Date-only tasks at" /></label>
        <button className="btn sm" onClick={() => notify('Voxel reminders', 'This is how a reminder looks')}>Send a test reminder</button></>}</div>
      <div className="about-k">{SHORT.map(([k, t]) => <div key={k}><kbd>{k}</kbd><span>{t}</span></div>)}</div>
      <p className="muted small">Your data stays on this device unless you turn on sync. Free software under the GNU AGPLv3. &copy; {BRAND.name} contributors.</p>
      <a className="lnk small" href={`https://github.com/${BRAND.repo}`} target="_blank" rel="noreferrer">Source code</a>
    </div>
  </div>
}
