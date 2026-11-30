import { SettingsView } from './views/Settings'
import { AskAI } from './panels/AskAI'
import { applyPrefs } from './data/prefs'
import { useFeatures, getFeatures, viewFeature } from './data/features'
import { winCtl } from './data/tauri'
import { syncChrome } from './data/theme'
import { useEffect, useMemo, useState } from 'react'
import '@fontsource-variable/inter/index.css'
import { createRoot } from 'react-dom/client'
import { createRepos, seedIfEmpty, purgeUnrequestedSample, mergeDuplicateSpaces } from './data/repo'
import { Item, Wing } from './shared/types'
import { Search } from 'lucide-react'
import { useUI } from './store'
import { startNav, installNavKeys, navBack, navForward, useNavState } from './data/nav'
import { installTabSync } from './sync/tabs'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ALL_WING, DataCtx } from './ctx'
import { Sidebar } from './ui/Sidebar'
import { MobileNav } from './ui/MobileNav'
import { Home } from './views/Home'
import { Lists } from './views/Lists'
import { installDiag } from './data/diag'
import { QA, qaBoot } from './qa'
import { Reader } from './views/Reader'
import { Files } from './views/Files'
import { CalendarView } from './views/Calendar'
import { Focus } from './views/Focus'
import { usePlayerInit, useFocusSound } from './data/player'
import { usePomoDriver } from './data/pomo'
import { usePassageIndex } from './data/passages'
import { useEmbedIndex } from './data/embed'
import { CardsView } from './views/Cards'
import { AskHost } from './ui/Ask'
import { AgentsDialog } from './ui/Agents'
import { Wordmark } from './ui/Mark'
import { SyllabusView } from './views/Syllabus'
import { TestsView } from './views/Tests'
import { Onboarding } from './ui/Onboarding'
import { Tour } from './ui/Tour'
import { needsWelcome, needsTour, WELCOME_KEY, TOUR_KEY } from './data/onboard'
import { getSession } from './web/account'
import { useReminders } from './data/reminders'
import { useEvents } from './data/events'
import { TimerChip, StopSummary } from './ui/FocusBits'
import { About } from './ui/About'
import { UpdateBar } from './ui/UpdateBar'
import { SplitPane } from './ui/SplitPane'
import { PlayerBar } from './ui/MiniPlayer'
import { useRoomBeat } from './data/room'
import { WebGate } from './web/WebGate'
import { addFiles } from './data/files'
import { SubjectBar } from './ui/SubjectBar'
import { CommandPalette, QuickCapture } from './panels/Overlays'
import { ContextMenuHost } from './ui/ContextMenu'
import { installKeyGuard } from './ui/keyguard'
import { installFlush } from './data/flush'
import { startAutoBackup } from './data/autobackup'
import './style.css'

function WinButtons() {
  const c = winCtl(); const [mx, setMx] = useState(false)
  useEffect(() => { let off: (() => void) | undefined; const sync = () => { c.isMax()?.then(setMx) }; sync(); c.onResize(sync)?.then(f => { off = f }); return () => off?.() }, [])
  return <div className="wc"><button aria-label="Minimize" onClick={c.min}><svg viewBox="0 0 10 10"><path d="M1 5h8" /></svg></button>
    <button aria-label={mx ? 'Restore' : 'Maximize'} onClick={c.max}>{mx ? <svg viewBox="0 0 10 10"><path d="M2.5 3.5h4.5v4.5H2.5zM4 3.5V2h4v4H7" /></svg> : <svg viewBox="0 0 10 10"><rect x="1.5" y="1.5" width="7" height="7" /></svg>}</button>
    <button className="x" aria-label="Close" onClick={c.close}><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg></button></div>
}
installDiag()
function App() {
  useRoomBeat()
  const repos = useMemo(() => createRepos(), [])
  const [wings, setWings] = useState<Wing[]>([]); const [items, setItems] = useState<Item[]>([])
  const { view, wingId, setWing, go, split, splitW, reader, aiOpen, aiQuery, setAiOpen } = useUI(); const ft = useFeatures()
  usePlayerInit(); useFocusSound(); usePomoDriver(); usePassageIndex(); useEmbedIndex()
  useEffect(() => { const off = (view === 'cards' && !ft.cards) || (view === 'syllabus' && !ft.goals) || (view === 'tests' && !ft.tests) || (view === 'focus' && !ft.focus); if (off) go('home') }, [view, ft, go])
  const [ov, setOv] = useState<null | 'cmd' | 'cap'>(null)
  const reloadWings = () => repos.wings.list().then(setWings)
  useEffect(() => { seedIfEmpty(repos).then(() => purgeUnrequestedSample(repos)).then(() => mergeDuplicateSpaces(repos)).then(() => repos.wings.list().then(w => { setWings(w) })) }, [repos])
  useEffect(() => repos.items.subscribe({}, setItems), [repos])
  useEffect(() => { if (wingId && wings.length && !wings.some(w => w.id === wingId)) setWing(null as any) }, [wings, wingId])
  useEffect(() => { const f = () => { void mergeDuplicateSpaces(repos).then(() => { repos.notify(); reloadWings() }) }; window.addEventListener('palace-synced', f); return () => window.removeEventListener('palace-synced', f) }, [repos])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase()
      if (mod && key === 'k') { e.preventDefault(); setOv('cmd') }
      else if (mod && key === 'n') { e.preventDefault(); setOv('cap') }
      else if (mod && key === '\\') { e.preventDefault(); const u = useUI.getState(); u.setSplit(u.split ? null : { kind: 'note' }) }
      else if (mod && /^[1-9]$/.test(key)) { e.preventDefault(); { const f = getFeatures(); const vs = (['home', 'notes', 'tasks', 'planner', 'calendar', 'files', 'focus', 'cards', 'syllabus', 'tests'] as const).filter(v => { const k = viewFeature(v); return !k || f[k] }); const t = vs[+key - 1]; if (t) go(t) } }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const [drag, setDrag] = useState(false); const [toast, setToast] = useState<{ n: number; t: string; undo?: () => void } | null>(null)
  useEffect(() => {
    let depth = 0
    const has = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files')
    const enter = (e: DragEvent) => { if (has(e)) { e.preventDefault(); depth++; setDrag(true) } }
    const over = (e: DragEvent) => { if (has(e)) e.preventDefault() }
    const leave = (e: DragEvent) => { if (has(e) && --depth <= 0) { depth = 0; setDrag(false) } }
    const drop = async (e: DragEvent) => {
      if (!has(e)) return; e.preventDefault(); depth = 0; setDrag(false)
      const ui = useUI.getState(); const itemId = (ui.view === 'notes' || ui.view === 'tasks') ? ui.sel : null
      const r = await addFiles([...e.dataTransfer!.files], itemId)
      if (!r.length) { setToast({ n: Date.now(), t: 'Nothing added (files over 200 MB are skipped)' }); return }
      if (!itemId) useUI.setState({ view: 'files', fileSel: r[0].id })
      setToast({ n: Date.now(), t: `Attached ${r.length} file${r.length > 1 ? 's' : ''}${itemId ? ' to this item' : ''}` })
    }
    window.addEventListener('dragenter', enter); window.addEventListener('dragover', over); window.addEventListener('dragleave', leave); window.addEventListener('drop', drop)
    return () => { window.removeEventListener('dragenter', enter); window.removeEventListener('dragover', over); window.removeEventListener('dragleave', leave); window.removeEventListener('drop', drop) }
  }, [])
  useEffect(() => { const f = (e: Event) => { const d = (e as CustomEvent).detail; setToast(typeof d === 'string' ? { n: Date.now(), t: d } : { n: Date.now(), t: d.t, undo: d.undo }) }; window.addEventListener('vx-toast', f); return () => window.removeEventListener('vx-toast', f) }, [])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), toast.undo ? 6000 : 2400); return () => clearTimeout(t) } }, [toast])
  const zen = useUI(u => u.zen), sel = useUI(u => u.sel)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const u = useUI.getState(); const inNote = (u.view === 'notes' || u.view === 'tasks') && !!u.sel
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f' && inNote) { e.preventDefault(); u.setZen(!u.zen) }
      else if (e.key === 'F11' && inNote) { e.preventDefault(); u.setZen(!u.zen) }
      else if (e.key === 'Escape' && u.zen && !document.querySelector('.scrim,.more-menu,.ctxm-bg')) u.setZen(false)
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const [nosb, setNosb] = useState(() => { const v = localStorage.getItem('voxel.nosb'); return v === null ? window.innerWidth < 1024 && window.innerWidth > 700 : v === '1' })
  const nav = useNavState(); useEffect(() => { startNav(); installNavKeys() }, [])
  const toggleSb = () => toggleSbApp()
  const toggleSbApp = () => setNosb(v => { localStorage.setItem('voxel.nosb', v ? '0' : '1'); return !v })
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); toggleSb() } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  // A signed-in device already has an account: never send it through first-run setup.
  useEffect(() => { void qaBoot(repos) }, [repos])
  const [welcome, setWelcome] = useState(() => { if (QA) return false; if (needsWelcome() && getSession()) { try { localStorage.setItem(WELCOME_KEY, '1'); localStorage.setItem(TOUR_KEY, '1') } catch { /* ignore */ } return false } return needsWelcome() }), [tour, setTour] = useState(false)
  useEffect(() => { if (!welcome && needsTour()) setTour(true) }, [welcome])
  useEffect(() => { const f = (e: Event) => setOv((e as CustomEvent).detail); window.addEventListener('vx-ov', f); return () => window.removeEventListener('vx-ov', f) }, [])
  useEffect(() => { const w = () => setWelcome(true), t = () => setTour(true); window.addEventListener('vx-welcome', w); window.addEventListener('vx-tour', t); return () => { window.removeEventListener('vx-welcome', w); window.removeEventListener('vx-tour', t) } }, [])
  const frameless = !!(window as any).slate?.frameless
  useEffect(() => { document.documentElement.classList.toggle('has-tb', frameless) }, [frameless])
  const { events: remEvents } = useEvents()
  useReminders(items, remEvents)
  const wing = wings.find(w => w.id === wingId) ?? ALL_WING
  if (!wings.length) return <div className="boot"><i className="logo" /></div>
  const data = { repos, items, wings, wing, reloadWings, capture: () => setOv('cap'), search: () => setOv('cmd') }
  return (
    <DataCtx.Provider value={data}>
      <button className="sbtoggle" title="Toggle sidebar (Ctrl+B)" onClick={toggleSb}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="3" width="12" height="10" rx="2" /><path d="M6 3v10" /></svg></button><div className="navbtns"><button aria-label="Back" title="Back (Alt+Left)" disabled={!nav.canBack} onClick={navBack}><ArrowLeft size={15} /></button><button aria-label="Forward" title="Forward (Alt+Right)" disabled={!nav.canForward} onClick={navForward}><ArrowRight size={15} /></button></div>
      {frameless && <div className="titlebar"><button className="tbbrand" aria-label="Settings" title="Settings" onClick={() => { useUI.getState().closeReader(); useUI.getState().go("settings") }}><Wordmark size={14} /></button><div className="tbdrag" data-tauri-drag-region /><button className="tbsearch" onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}><Search size={13} />Search<kbd>Ctrl K</kbd></button>{(window as any).slate?.tauri && <WinButtons />}</div>}
      <div className={"app" + (nosb ? " nosb" : "") + (zen && (view === 'notes' || view === 'tasks') && sel ? " zen" : "")}>
        <Sidebar />
        <main className="main">
          {['home', 'notes', 'tasks', 'calendar', 'planner', 'cards', 'syllabus', 'tests'].includes(view) && <SubjectBar />}
          <div className="panes"><div className={"pane-a" + (split ? " has-split" : "")} style={split ? { flex: `0 0 ${splitW * 100}%` } : undefined}>
          {view === 'home' && <Home key="h" />}
          {view === 'notes' && <Lists key="n" kind="note" />}
          {view === 'tasks' && <Lists key="t" kind="task" />}
          {view === 'calendar' && <CalendarView key="c" />}
          {view === 'planner' && <CalendarView key="p" planner />}
          {view === 'files' && <Files key="f" />}
          {view === 'settings' && <SettingsView key="set" />}
          {view === 'cards' && ft.cards && <CardsView key="k" />}
          {view === 'syllabus' && ft.goals && <SyllabusView key="s" />}
          {view === 'tests' && ft.tests && <TestsView key="x" />}
          {view === 'focus' && ft.focus && <Focus key="o" />}
          </div>{split && <SplitPane />}</div>
          {ft.focus && <PlayerBar />}
        </main>
        {reader && <Reader />}
      </div>
      <MobileNav />
      {ft.focus && <><TimerChip /><StopSummary /></>}
      <AgentsDialog /><About /><UpdateBar /><AskHost />{aiOpen && <AskAI repos={repos} mode={aiOpen} query={aiQuery} onClose={() => setAiOpen(null)} />}
      {drag && <div className="dropveil"><span>Drop to attach</span></div>}
      {toast && <div className="toast" key={toast.n} style={toast.undo ? { animationDuration: '6s', pointerEvents: 'auto' } : undefined}>{toast.t}{toast.undo && <button className="toast-undo" onClick={() => { toast.undo!(); setToast(null) }}>Undo</button>}</div>}
      {welcome && <Onboarding repos={repos} onDone={async w => { await reloadWings(); setWing(null as any); setWelcome(false); useUI.getState().go('home') }} />}
      {tour && !welcome && <Tour repos={repos} hasSample={items.some(i => !i.deletedAt && i.data?.sample)} onClose={() => setTour(false)} />}
      <ContextMenuHost />
      {ov === 'cmd' && <CommandPalette items={items} repos={repos} wingId={wing.id || null} onClose={() => setOv(null)} />}
      {ov === 'cap' && <QuickCapture repos={repos} wingId={wing.id || null} onClose={() => setOv(null)} />}
    </DataCtx.Provider>
  )
}
installFlush(); startAutoBackup()
// The key guard makes the desktop app feel native; in a real browser Ctrl+F/R/L and F12 belong to the user.
if ((window as any).slate?.tauri) installKeyGuard()
installTabSync()
createRoot(document.getElementById('root')!).render(<WebGate><App /></WebGate>)

applyPrefs()
syncChrome()
