import { SideNow } from './MiniPlayer'
import { BRAND } from '../brand'
import { useState } from 'react'
import { askText, askConfirm } from './Ask'
import { Wordmark } from './Mark'
import { Home, FileText, CheckSquare, Paperclip, Timer, Layers, Search, Plus, CalendarDays, ListTodo, Cloud, ListChecks, ClipboardCheck } from 'lucide-react'
import { useUI, View } from '../store'
import { useSync } from '../sync/service'
import { useData, ago } from '../ctx'
import { useFiles } from '../data/files'
import { useFeatures, viewFeature } from '../data/features'

const NAV: { v: View; label: string; icon: any }[] = [
  { v: 'home', label: 'Home', icon: Home }, { v: 'notes', label: 'Notes', icon: FileText }, { v: 'tasks', label: 'Tasks', icon: CheckSquare },
  { v: 'planner', label: 'Planner', icon: ListTodo }, { v: 'calendar', label: 'Calendar', icon: CalendarDays }, { v: 'files', label: 'Files', icon: Paperclip }, { v: 'focus', label: 'Focus', icon: Timer }, { v: 'cards', label: 'Cards', icon: Layers }, { v: 'syllabus', label: 'Goals', icon: ListChecks }, { v: 'tests', label: 'Tests', icon: ClipboardCheck },
]
export function Sidebar() {
  const sy = useSync()
  const lastBk = +(localStorage.getItem('voxel-lastbackup') || 0); const backupDue = sy.phase === 'off' && Date.now() - lastBk > 7 * 864e5
  const { view, go, wingId, setWing } = useUI(); const { items, wings, repos, reloadWings, search } = useData()
  const files = useFiles(); const ft = useFeatures()
  const [spCm, setSpCm] = useState<{ x: number; y: number; id: string } | null>(null)
  const live = items.filter(i => !i.deletedAt)
  const count: Partial<Record<View, number>> = { notes: live.filter(i => i.type === 'note').length, tasks: live.filter(i => i.type === 'task' && i.status !== 'done').length, files: files.length }
  return (
    <aside className="side glass" aria-label="Main navigation">
      <button className="brand brand-b" aria-label="Settings" title="Settings" onClick={() => useUI.getState().go("settings")}><Wordmark size={19} /></button>
      <button className="search-btn" onClick={search}><Search size={15} />Search<kbd>Ctrl K</kbd></button>
      <nav className="nav">{NAV.filter(n => { const f = viewFeature(n.v); return !f || ft[f] }).map(n => <button key={n.v} className={view === n.v ? 'on' : ''} onClick={() => go(n.v)}><n.icon size={17} />{n.label}{count[n.v] ? <span className="n">{count[n.v]}</span> : null}</button>)}</nav>
      <div className="sect">Spaces<button className="iconbtn" style={{ width: 24, height: 24 }} title="New space" aria-label="New space" onClick={async () => { const n = await askText('Name the space', '', 'Create'); if (n?.trim()) repos.wings.create(n.trim(), ['#5b5bd6', '#2f9e8f', '#d9822b', '#c74b8b', '#6b7280'][wings.length % 5]).then(w => { reloadWings(); setWing(w.id) }) }}><Plus size={14} /></button></div>
      <div className="spaces"><button className={!wingId ? 'on' : ''} onClick={() => setWing(null as any)}><i className="sdot" style={{ background: 'var(--ink-3)' }} />All spaces</button>{wings.map(w => <button key={w.id} className={w.id === wingId ? 'on' : ''} style={{ ['--c' as any]: w.color }} onClick={() => setWing(wingId === w.id ? null as any : w.id)} onContextMenu={e => { e.preventDefault(); setSpCm({ x: e.clientX, y: e.clientY, id: w.id }) }}><i className="sdot" />{w.name}</button>)}</div>
      {spCm && (() => { const w = wings.find(x => x.id === spCm.id); if (!w) return null; const close = () => setSpCm(null); const COLORS = ['#5b5bd6', '#2f9e8f', '#d9822b', '#c74b8b', '#6b7280']; return <div className="ctxm-bg" onClick={close} onContextMenu={e => { e.preventDefault(); close() }}><div className="ctxm" style={{ left: spCm.x, top: spCm.y }}><button onClick={async () => { const v = await askText('Rename space', w.name, 'Rename'); if (v?.trim()) { await repos.wings.update(w.id, { name: v.trim() }); reloadWings() } close() }}>Rename</button>{COLORS.filter(c => c !== w.color).map(c => <button key={c} onClick={async () => { await repos.wings.update(w.id, { color: c }); reloadWings(); close() }}><i className="sdot" style={{ background: c }} />Set color</button>)}{wings.length > 1 && <button onClick={async () => { if (await askConfirm(`Delete the "${w.name}" space? Its notes and tasks stay in All spaces.`, 'Delete space')) { await repos.wings.remove(w.id); if (wingId === w.id) setWing(null as any); reloadWings() } close() }}>Delete space</button>}</div></div> })()}
      <div className="sp" />
      {ft.focus && <SideNow />}
      <button className={'syncchip ' + sy.phase + (backupDue ? ' due' : '')} onClick={() => useUI.getState().setSyncOpen(true)} title={sy.error ?? (backupDue ? 'Export a backup file or turn on sync' : 'Sync settings')}><Cloud size={14} />{sy.phase === 'syncing' ? 'Syncing…' : sy.phase === 'off' ? (backupDue ? 'Back up your data' : 'Sync: off') : sy.phase === 'error' ? 'Sync paused, retrying' : 'Synced ' + (sy.last ? ago(sy.last).toLowerCase() : '')}</button>
    </aside>
  )
}
