import { useState } from 'react'
import { Home, FileText, CheckSquare, CalendarDays, Timer, Layers, ListChecks, ClipboardCheck, Paperclip, Search, Cloud, Info, X, MoreHorizontal, ListTodo, Settings as SettingsIc } from 'lucide-react'
import { useUI, View } from '../store'
import { useData } from '../ctx'
import { useFeatures, viewFeature } from '../data/features'

const MAIN: { v: View; label: string; icon: any }[] = [
  { v: 'home', label: 'Home', icon: Home }, { v: 'tasks', label: 'Tasks', icon: CheckSquare }, { v: 'focus', label: 'Focus', icon: Timer }, { v: 'syllabus', label: 'Goals', icon: ListChecks },
]
const MORE: { v: View; label: string; icon: any }[] = [
  { v: 'notes', label: 'Notes', icon: FileText }, { v: 'planner', label: 'Planner', icon: ListTodo }, { v: 'calendar', label: 'Calendar', icon: CalendarDays }, { v: 'tests', label: 'Tests', icon: ClipboardCheck }, { v: 'cards', label: 'Cards', icon: Layers }, { v: 'files', label: 'Files', icon: Paperclip }, { v: 'settings', label: 'Settings', icon: SettingsIc },
]
/** Bottom tab bar for narrow screens (phones). Hidden by CSS on desktop widths. */
export function MobileNav() {
  const { view, go, setAboutOpen, setSyncOpen } = useUI(); const { search } = useData(); const [more, setMore] = useState(false)
  const ft = useFeatures(); const on = (m: { v: View }) => { const f = viewFeature(m.v); return !f || ft[f] }
  const MAINF = MAIN.filter(on), MOREF = MORE.filter(on)
  const inMore = MOREF.some(m => m.v === view)
  const pick = (v: View) => { go(v); setMore(false) }
  return <>
    {more && <div className="mn-sheet-bg" onClick={() => setMore(false)}><div className="mn-sheet" onClick={e => e.stopPropagation()}>
      <div className="mn-grid">{MOREF.map(m => <button key={m.v} className={view === m.v ? 'on' : ''} onClick={() => pick(m.v)}><m.icon size={20} />{m.label}</button>)}
        <button onClick={() => { setMore(false); search() }}><Search size={20} />Search</button>
        <button onClick={() => { setMore(false); setSyncOpen(true) }}><Cloud size={20} />Sync</button>
        <button onClick={() => { setMore(false); setAboutOpen(true) }}><Info size={20} />About</button></div>
    </div></div>}
    <nav className="mnav" aria-label="Main navigation">
      {MAINF.map(m => <button key={m.v} className={view === m.v ? 'on' : ''} onClick={() => pick(m.v)}><m.icon size={21} /><span>{m.label}</span></button>)}
      <button className={inMore || more ? 'on' : ''} onClick={() => setMore(o => !o)} aria-expanded={more}>{more ? <X size={21} /> : <MoreHorizontal size={21} />}<span>More</span></button>
    </nav>
  </>
}
