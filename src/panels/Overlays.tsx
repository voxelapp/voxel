import { planOpen } from '../data/openfile'
import { fail, diag } from '../data/diag'
import { getFeatures, viewFeature } from '../data/features'
import { fuzzy } from '../data/fuzzy'
import { snippet, type Hit } from '../data/passages'
import { searchAll } from '../data/embed'
import { openDailyNote } from '../data/daily'
import { notesHtml, exportPdf } from '../data/pdf'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Item } from '../shared/types'
import { Repos } from '../data/repo'
import { useUI } from '../store'
import { Search, Moon, CalendarDays, FilePlus, CheckSquare, FileText, Timer, ArrowRight, Play, Pause, Eraser, LayoutDashboard, Sparkles, Paperclip, Waves } from 'lucide-react'
import { useFiles, size } from '../data/files'
import { useDecks, useCards } from '../data/cards'
import { usePlayer } from '../data/player'
import { useTimer } from '../data/time'
import { THEMES, setTheme } from '../data/theme'
import { toast } from '../ui/FocusBits'
import { clearSample } from '../data/repo'
import { TEMPLATES } from '../data/templates'
import { parseQuick, addEvent, parseTaskInput } from '../data/events'
import { sharedDb } from '../data/repo'
import { Layers, CalendarPlus } from 'lucide-react'

export { fuzzy }

const openItem = (i: Item) => { useUI.setState({ sel: i.id, view: i.type === 'task' ? 'tasks' : 'notes' }) }

type Entry = { id: string; group: string; label: string; hint?: string; icon: any; run: () => void | Promise<void>; score: number; soon?: boolean }
import { BRAND } from '../brand'
const ASK = 'Ask ' + BRAND.name
const INF = 'In files'
const KIND: Record<string, string> = { Actions: 'Command', Notes: 'Note', Tasks: 'Task', Files: 'File', [INF]: 'Page', [ASK]: 'Ask' }
const GROUPS = ['Actions', 'Notes', 'Tasks', 'Cards', 'Files', INF, ASK]

export function CommandPalette({ items, repos, wingId, onClose }: { items: Item[]; repos: Repos; wingId: string | null; onClose: () => void }) {
  const [q, setQ] = useState(''); const [sel, setSel] = useState(0); const [hits, setHits] = useState<{ q: string; h: Hit[] }>({ q: '', h: [] })
  useEffect(() => { const t = q.trim(); if (t.length < 3) { setHits({ q: '', h: [] }); return } let dead = false; const id = setTimeout(() => { void searchAll(t, 5).then(h => { if (!dead) setHits({ q: t, h }) }).catch(() => {}) }, 160); return () => { dead = true; clearTimeout(id) } }, [q])
  const ref = useRef<HTMLInputElement>(null); const listRef = useRef<HTMLUListElement>(null)
  const decks = useDecks(); const fcards = useCards(); const files = useFiles(); const pl = usePlayer(); const timer = useTimer()
  useEffect(() => { ref.current?.focus() }, [])
  const done = (fn: () => void | Promise<void>) => async () => { onClose(); await fn() }
  const actionsAll: Omit<Entry, 'score'>[] = [
    { id: 'a-note', group: 'Actions', label: 'New note', hint: 'Ctrl N', icon: FilePlus, run: done(async () => openItem(await repos.items.create({ type: 'note', title: 'Untitled', wingId }))) },
    { id: 'a-task', group: 'Actions', label: 'New task', icon: CheckSquare, run: done(async () => openItem(await repos.items.create({ type: 'task', title: 'New task', wingId }))) },
    { id: 'a-focus', group: 'Actions', label: timer.active ? 'Stop focus timer' : 'Start focus timer', icon: Timer, run: done(() => timer.active ? timer.stop() : timer.start(null, 'Study session', useUI.getState().wingId).then(() => { toast('Focus timer started. Click the timer chip to open Focus.') })) },
    ...(['home', 'notes', 'tasks', 'planner', 'calendar', 'files', 'focus', 'cards', 'syllabus', 'tests'] as const).filter(v => { const k = viewFeature(v); return !k || getFeatures()[k] }).map((v, n) => ({ id: 'g-' + v, group: 'Actions', label: 'Go to ' + (v === 'syllabus' ? 'Goals' : v[0].toUpperCase() + v.slice(1)), hint: 'Ctrl ' + (n + 1), icon: ArrowRight, run: done(() => useUI.getState().go(v)) })),
    ...(['note', 'file', 'tasks', 'calendar', 'focus'] as const).map(k => ({ id: 'sp-' + k, group: 'Actions', label: 'Open split: ' + ({ note: 'Note', file: 'File / PDF', tasks: 'Tasks', calendar: 'Calendar', focus: 'Focus' })[k], hint: 'Ctrl \\', icon: ArrowRight, run: done(() => useUI.getState().setSplit({ kind: k })) })),
    ...(useUI.getState().split ? [{ id: 'sp-x', group: 'Actions', label: 'Close split view', icon: ArrowRight, run: done(() => useUI.getState().setSplit(null)) }] : []),
    { id: 'a-about', group: 'Actions', label: `About ${BRAND.name}`, icon: ArrowRight, run: done(() => useUI.getState().setAboutOpen(true)) },
    { id: 'a-set', group: 'Actions', label: 'Settings', icon: ArrowRight, run: done(() => useUI.getState().go('settings')) },
    { id: 'a-sync', group: 'Actions', label: 'Sync settings', icon: ArrowRight, run: done(() => useUI.getState().setSyncOpen(true)) },
    ...THEMES.map(t => ({ id: 'theme-' + t.id, group: 'Actions', label: 'Theme: ' + t.label, icon: Moon, run: done(() => setTheme(t.id)) })),
    ...TEMPLATES.map(t => ({ id: 'tpl-' + t.id, group: 'Actions', label: 'New from template: ' + t.label, icon: FileText, run: done(async () => openItem(await repos.items.create({ type: 'note', title: t.title, body: t.body, tags: t.tags, wingId }))) })),
    { id: 'a-tour', group: 'Actions', label: 'Take the guided tour', icon: ArrowRight, run: done(() => { window.dispatchEvent(new Event('vx-tour')) }) },
    { id: 'a-daily', group: 'Actions', label: "Open today's note", icon: ArrowRight, run: done(() => openDailyNote(repos, items, wingId)) },
    { id: 'a-pdf', group: 'Actions', label: 'Export notes as PDF', icon: ArrowRight, run: done(async () => { const ns = items.filter(i => i.type === 'note' && !i.deletedAt && i.wingId === wingId).sort((a, b) => a.title.localeCompare(b.title)); if (!ns.length) return; const r = await exportPdf(notesHtml(ns, items, 'Notes'), 'Notes'); window.dispatchEvent(new CustomEvent('vx-toast', { detail: r.ok ? (r.path ? 'Saved PDF' : 'Opened print view') : r.error === 'cancelled' ? 'Export cancelled' : 'Export failed' })) }) },
    { id: 'a-canvas', group: 'Actions', label: 'Open note as canvas', icon: LayoutDashboard, run: done(async () => { const id = useUI.getState().sel; const it = items.find(i => i.id === id && i.type === 'note'); if (!it) return openItem(await repos.items.create({ type: 'note', title: 'Untitled canvas', wingId, data: { canvasOn: true, canvas: { nodes: [], edges: [], view: { x: 0, y: 0, z: 1 } } } })); useUI.getState().go('notes'); await repos.items.update(it.id, { data: { ...it.data, canvasOn: true, canvas: it.data?.canvas ?? { nodes: [], edges: [], view: { x: 0, y: 0, z: 1 } } } }) }) },
    { id: 'a-clear', group: 'Actions', label: 'Clear sample content', icon: Eraser, run: done(() => clearSample(repos)) },
  ]
  const ask = [
    { id: 'ai-ask', label: q.trim() ? `${ASK}: "${q.trim()}"` : `${ASK} anything`, run: done(() => useUI.getState().setAiOpen('ask', q.trim())) },
    { id: 'ai-sum', label: 'Summarize this note', run: done(() => useUI.getState().setAiOpen('sum')) },
    { id: 'ai-task', label: 'Make tasks from this note', run: done(() => useUI.getState().setAiOpen('task')) },
    { id: 'ai-cards', label: 'Make flashcards from this note', run: done(() => useUI.getState().setAiOpen('cards')) },
  ].map(x => ({ ...x, group: ASK, icon: Sparkles }))
  const results: Entry[] = useMemo(() => {
    const t = q.trim(); const out: Entry[] = []
    const add = (e: Omit<Entry, 'score'>, sc: number) => { if (sc > 0) out.push({ ...e, score: sc }) }
    for (const a of actionsAll) add(a, t ? fuzzy(t, a.label) * 1.2 : 1)
    for (const i of items.filter(i => !i.deletedAt)) {
      const sc = t ? Math.max(fuzzy(t, i.title) * 2, fuzzy(t, i.body), fuzzy(t, i.tags.join(' '))) : 0
      if (t) add({ id: i.id, group: i.type === 'task' ? 'Tasks' : 'Notes', label: i.title, hint: i.tags[0], icon: i.type === 'task' ? CheckSquare : FileText, run: done(() => openItem(i)) }, sc)
    }
    if (!t) for (const i of [...items].filter(i => !i.deletedAt && i.type === 'note').sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4)) add({ id: i.id, group: 'Notes', label: i.title, hint: 'Recent', icon: FileText, run: done(() => openItem(i)) }, 1)
    if (t) {
      for (const d of decks) { add({ id: 'dk-' + d.id, group: 'Cards', label: d.name, hint: 'Deck', icon: Layers, run: done(() => useUI.getState().openDeck(d.id)) }, fuzzy(t, d.name) * 1.4); if (fcards.some(c => c.deckId === d.id)) add({ id: 'st-' + d.id, group: 'Actions', label: 'Study: ' + d.name, icon: Layers, run: done(() => useUI.getState().openDeck(d.id, true)) }, fuzzy(t, 'study ' + d.name)) }
      const seen = new Set<string>(); for (const c of fcards) { if (seen.has(c.noteId)) continue; seen.add(c.noteId); const txt = c.front.replace(/\{\{c\d+::(.*?)(?:::.*?)?\}\}/g, '$1'); add({ id: 'cd-' + c.noteId, group: 'Cards', label: txt.slice(0, 80), hint: decks.find(d => d.id === c.deckId)?.name, icon: Layers, run: done(() => useUI.getState().openDeck(c.deckId)) }, fuzzy(t, txt + ' ' + c.back)) }
      for (const f of files) add({ id: f.id, group: 'Files', label: f.name, hint: size(f.size), icon: Paperclip, run: done(() => openFromSearch(f.id)) }, fuzzy(t, f.name) * 1.5)
      out.push(...ask.map((x, n) => ({ ...x, score: n === 0 ? 0.5 : fuzzy(t, x.label) })).filter(x => x.score > 0) as Entry[])
      const qe = parseQuick(t); if (qe) out.unshift({ id: 'c-event', group: 'Actions', label: `Add event: ${qe.title}`, hint: new Date(qe.start).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) + ' · ' + Math.round((qe.end - qe.start) / 60000) + 'm', icon: CalendarPlus, score: 2, run: done(async () => { const c = (await sharedDb.cals.toArray()).find(x => !x.deletedAt); await addEvent({ ...qe, calId: c?.id ?? '' }); useUI.getState().go('calendar') }) })
      out.push({ id: 'c-note', group: 'Actions', label: `Create note "${t}"`, icon: FilePlus, score: 0.4, run: done(async () => openItem(await repos.items.create({ type: 'note', title: t, wingId }))) })
      out.push({ id: 'c-task', group: 'Actions', label: `Create task "${t}"`, icon: CheckSquare, score: 0.4, run: done(async () => openItem(await repos.items.create({ type: 'task', title: t, wingId }))) })
    }
    if (t && hits.q === t) for (const h of hits.h) add({ id: 'pg-' + h.fileId + h.page, group: INF, label: snippet(h.text, t), hint: h.name.replace(/\.pdf$/i, '') + ' · p.' + h.page, icon: Paperclip, run: done(() => { localStorage.setItem('voxel-pg:' + h.fileId, String(h.page)); localStorage.setItem('voxel-hl:' + h.fileId, h.anchor || t); void openFromSearch(h.fileId) }) }, h.score * 3)
    const lim: Record<string, number> = { Actions: t ? 5 : 6, Notes: 5, Tasks: 4, Cards: 4, Files: 3, [INF]: 4, [ASK]: 3 }
    const grouped: Entry[] = []
    const best = (g: string) => Math.max(0, ...out.filter(e => e.group === g && e.id !== 'c-note' && e.id !== 'c-task').map(e => e.score))
    const order = t ? [...GROUPS.filter(g => g !== ASK)].sort((x, y) => best(y) - best(x)).concat(ASK) : GROUPS
    for (const g of order) grouped.push(...out.filter(e => e.group === g).sort((a, b) => b.score - a.score).slice(0, lim[g]))
    return grouped
  }, [q, items, files, decks, fcards, hits, pl.tracks, pl.playing, pl.cur, timer.active])
  useEffect(() => { listRef.current?.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }) }, [sel])
  return (
    <div className="scrim" onClick={onClose}>
      <div className="cmd glass" onClick={e => e.stopPropagation()}>
        <div className="cmd-top"><Search size={16} /><input ref={ref} className="cmd-in" value={q} placeholder="Search for notes, tasks, files and commands..." onChange={e => { setQ(e.target.value); setSel(0) }}
          onKeyDown={e => {
            if (e.key === 'Escape') onClose()
            else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(results.length - 1, s + 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)) }
            else if (e.key === 'Enter') { const r = results[sel]; if (r && !r.soon) r.run() }
          }} /><span className="cmd-esc">Esc<kbd>esc</kbd></span></div>
        <ul ref={listRef}>
          {results.map((r, n) => { const I = r.icon; return <Fragment key={r.group + r.id + n}>
            {(n === 0 || results[n - 1].group !== r.group) && <li className="cg">{r.group}</li>}
            <li className={(n === sel ? 'sel ' : '') + (r.soon ? 'soon' : '')} onMouseMove={() => sel !== n && setSel(n)} onMouseDown={e => e.preventDefault()} onClick={() => !r.soon && r.run()}>
              <span className="ci"><I size={14} /></span><span className="cl">{r.label}</span>{r.hint && <span className="ch">{r.hint}</span>}<span className="ct">{KIND[r.group] ?? r.group}</span></li></Fragment> })}
          {!results.length && <li className="hintline">No matches</li>}
        </ul>
        <div className="cmd-foot"><span className="mk">⋮</span><span className="sp" /><span>Navigate<kbd>↑</kbd><kbd>↓</kbd></span><i /><span>Open<kbd>↵</kbd></span></div>
      </div>
    </div>
  )
}

export function QuickCapture({ repos, wingId, onClose }: { repos: Repos; wingId: string | null; onClose: () => void }) {
  const [text, setText] = useState(''); const [type, setType] = useState<'note' | 'task'>('task'); const [saved, setSaved] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  const save = async (keepOpen: boolean) => {
    const t = text.trim(); if (!t) return
    if (type === 'task') { const pv = parseTaskInput(t); await repos.items.create({ type, title: pv.title, wingId, dueAt: pv.dueAt, tags: pv.tags, data: pv.pri < 4 ? { pri: pv.pri } : {} }) }
    else await repos.items.create({ type, title: t, wingId }); setText(''); setSaved(n => n + 1)
    if (!keepOpen) onClose()
  }
  return (
    <div className="scrim" onClick={onClose}>
      <div className="cmd glass" onClick={e => e.stopPropagation()}>
        <div className="cap-head"><span className="cap-title" style={{ fontWeight: 800 }}>Quick capture</span>
          <div className="seg"><button className={type === 'task' ? 'on' : ''} onClick={() => setType('task')}>Task</button>
          <button className={type === 'note' ? 'on' : ''} onClick={() => setType('note')}>Note</button></div>
          <span className="muted">Tab switch · Enter save · Shift+Enter save and add another</span></div>
        <input ref={ref} className="cmd-in" value={text} placeholder={type === 'task' ? 'What needs doing?' : 'Jot a thought...'} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') onClose(); else if (e.key === 'Tab') { e.preventDefault(); setType(t => t === 'task' ? 'note' : 'task') } else if (e.key === 'Enter') save(e.shiftKey) }} />
        {saved > 0 && <div className="saved" key={saved}>Saved. {saved} added.</div>}
      </div>
    </div>
  )
}

async function openFromSearch(id: string) {
  try {
    const f = await sharedDb.files.get(id); const p = planOpen(f)
    if (!p.ok) { fail(p.why); return }
    diag('open', (p.how === 'reader' ? 'reader ' : 'peek ') + (f!.path ? 'in folder' : 'top level'))
    const ui = useUI.getState()
    if (p.how === 'reader') ui.openReader(id); else { ui.openFile(id); useUI.setState({ lookFor: id }) }
  } catch (e) { fail("Couldn't open that file", e) }
}
