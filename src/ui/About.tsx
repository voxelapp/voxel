import { useEffect, useState } from 'react'
import { THEMES, getTheme, setTheme } from '../data/theme'
import { X } from 'lucide-react'
import { BRAND } from '../brand'
import { useUI } from '../store'
import { Mark } from './Mark'

const VERSION = '0.1.0'
const SHORT = [['Ctrl K', 'Search and commands'], ['Ctrl N', 'Capture a note'], ['Ctrl \\', 'Split view'], ['Ctrl 1-7', 'Switch section']]

export function About() {
  const { aboutOpen, setAboutOpen } = useUI()
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && aboutOpen) setAboutOpen(false) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [aboutOpen])
  const [th, setTh] = useState(getTheme())
  if (!aboutOpen) return null
  return <div className="dlg-bg" onMouseDown={e => e.target === e.currentTarget && setAboutOpen(false)}>
    <div className="dlg about" role="dialog" aria-label={`About ${BRAND.name}`}>
      <button className="iconbtn about-x" aria-label="Close" onClick={() => setAboutOpen(false)}><X size={15} /></button>
      <div className="about-m"><Mark size={44} /></div>
      <h2>{BRAND.name}</h2>
      <p className="muted">One quiet place for everything you study.</p>
      <div className="about-v">Version {VERSION}</div>
      <div className="themes" role="radiogroup" aria-label="Theme">{THEMES.map(t => <button key={t.id} role="radio" aria-checked={th === t.id} className={'tsw ' + t.id + (th === t.id ? ' on' : '')} onClick={() => { setTheme(t.id); setTh(t.id) }}><i />{t.label}</button>)}</div>
      <div className="about-k">{SHORT.map(([k, t]) => <div key={k}><kbd>{k}</kbd><span>{t}</span></div>)}</div>
      <p className="muted small">Your data stays on this device unless you turn on sync. Free software under the GNU AGPLv3. &copy; {BRAND.name} contributors.</p>
      <a className="lnk small" href={`https://github.com/${BRAND.repo}`} target="_blank" rel="noreferrer">Source code</a>
    </div>
  </div>
}
