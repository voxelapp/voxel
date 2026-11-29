import { Rings } from '../ui/Rings'
import { completeTask } from '../data/complete'
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, FileText, Plus, GripVertical, Wand2 } from 'lucide-react'
import { weekStart, workHours } from '../data/prefs'
import { useData, dueLabel, inScope } from '../ctx'
import { useUI } from '../store'
import { useEntries, dayStart, fmtH } from '../data/time'
import { Item } from '../shared/types'
import { useEvents, addEvent, importIcsText } from '../data/events'
import { toast } from '../ui/FocusBits'
import { WeekGrid } from './WeekGrid'
import { eventsByDay } from '../data/calIndex'
import { BUILTIN_CATS, isTestEvent, catOf } from '../data/exams'
import { useEffect } from 'react'

const DAY = 86400000
const key = (t: number) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
const hm = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const H0 = 6, H1 = 23, HH = 36

export function CalendarView({ planner = false }: { planner?: boolean } = {}) {
  const { items, wings, repos, wing } = useData(); const entries = useEntries()
  const [selDay, setSelDay] = useState<number | null>(null); const [allBl, setAllBl] = useState(false); const [blOpen, setBlOpen] = useState(() => { const v = localStorage.getItem('voxel-backlog'); return v ? v === '1' : window.innerWidth >= 1500 }); const togBl = () => setBlOpen(v => { localStorage.setItem('voxel-backlog', v ? '0' : '1'); return !v })
  const { events, cals } = useEvents(); const [focusNew, setFocusNew] = useState(0); const calFocus = useUI(s => s.calFocus)
  useEffect(() => { if (!calFocus || planner) return; const d = dayStart(calFocus.start); setCur(d); setSelDay(d); setMode(m => m === 'agenda' ? 'week' : m); let n = 0; const iv = setInterval(() => { const el = document.querySelector('[data-evid="' + calFocus.id + '"]') as HTMLElement | null; if (el || ++n > 15) { clearInterval(iv); if (el) { el.scrollIntoView({ block: 'center', inline: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2600) } useUI.setState({ calFocus: null }) } }, 80); return () => clearInterval(iv) }, [calFocus])
  const [mode, setMode] = useState<'month' | 'week' | 'day' | 'agenda'>(() => planner ? 'day' : (localStorage.getItem('slate-calmode') as any) || 'week')
  useEffect(() => { if (!planner) localStorage.setItem('slate-calmode', mode) }, [mode]); useEffect(() => { const q = window.matchMedia('(max-width:760px)'); const f = () => { if (q.matches) setMode(m => m === 'week' ? 'day' : m) }; f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, []); const [cur, setCur] = useState(() => dayStart(Date.now()))
  const today = dayStart(Date.now())
  const color = (wid: string | null | undefined) => wings.find(w => w.id === wid)?.color ?? 'var(--ink-3)'
  const idx = useMemo(() => {
    const tasks = new Map<string, Item[]>(), daily = new Map<string, Item>()
    for (const i of items) { if (i.deletedAt) continue
      if (i.type === 'task' && i.dueAt != null) { const k = key(i.dueAt); tasks.set(k, [...(tasks.get(k) ?? []), i]) }
      if (i.data?.daily) daily.set(i.data.daily, i) }
    const sess = new Map<string, typeof entries>()
    for (const e of entries) { const k = key(e.start); sess.set(k, [...(sess.get(k) ?? []), e]) }
    const evd = eventsByDay(events)
    return { tasks, daily, sess, evd }
  }, [items, entries, events])
  const wingOf = (e: { wingId?: string | null; itemId: string | null }) => e.wingId ?? items.find(i => i.id === e.itemId)?.wingId ?? null
  const first = new Date(cur); first.setDate(1)
  const ws = weekStart(); const wkStart = (t: number) => t - ((new Date(t).getDay() - ws + 7) % 7) * DAY
  const days = mode === 'agenda' ? Array.from({ length: 30 }, (_, n) => cur + n * DAY) : mode === 'month' ? Array.from({ length: 42 }, (_, n) => wkStart(dayStart(first.getTime())) + n * DAY) : mode === 'day' ? [cur] : Array.from({ length: 7 }, (_, n) => wkStart(cur) + n * DAY)
  const step = (n: number) => { const d = new Date(cur); if (mode === 'month') d.setMonth(d.getMonth() + n, 1); else d.setDate(d.getDate() + (mode === 'day' ? 1 : mode === 'agenda' ? 30 : 7) * n); setCur(dayStart(d.getTime())) }
  const title = mode === 'agenda' ? 'Next 30 days' : mode === 'month' ? new Date(cur).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : mode === 'day' ? new Date(cur).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : new Date(days[0]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' to ' + new Date(days[6]).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const openTask = (i: Item) => useUI.setState({ sel: i.id, view: 'tasks' })
  const openDaily = async (t: number) => {
    const k = key(t); const ex = idx.daily.get(k)
    const it = ex ?? await repos.items.create({ type: 'note', title: new Date(t).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), body: '## Plan\n\n## Notes\n\n', tags: ['daily'], data: { daily: k }, wingId: wing.id || null })
    useUI.setState({ sel: it.id, view: 'notes' })
  }
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return; if (e.key === 'c') { e.preventDefault(); if (mode === 'month') setMode('week'); setFocusNew(n => n + 1) } else if (e.key === 't') setCur(today); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'd') setMode('day'); else if (e.key === 'w') setMode('week'); else if (e.key === 'm') setMode('month') }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) })
  const taskOf = (id: string | null | undefined) => id ? items.find(i => i.id === id && !i.deletedAt) : undefined
  const toggleTask = (i: Item, row?: Element | null) => i.status === 'done' ? repos.items.update(i.id, { status: 'todo' } as any) : completeTask(repos, i.id, i.title, row, i.status)
  const startFocus = (e: { title: string; itemId?: string | null; wingId?: string | null }) => { const t = taskOf(e.itemId); useUI.getState().setFocusPre({ wingId: t?.wingId ?? e.wingId ?? wing.id, intent: t?.title ?? e.title }); useUI.getState().go('focus') }
  const scheduled = new Set(events.filter(e => e.itemId).map(e => e.itemId))
  const backlog = items.filter(i => !i.deletedAt && i.type === 'task' && i.status !== 'done' && !scheduled.has(i.id) && (allBl || inScope(i.wingId, wing.id))).sort((a, b) => (a.dueAt ?? 9e15) - (b.dueAt ?? 9e15))
  const estOf = (i: Item) => Math.max(15, +(i.data?.est ?? 45))
  const place = async (i: Item, start: number) => { await addEvent({ title: i.title, start, end: start + estOf(i) * 60000, calId: cals[0]?.id ?? '', itemId: i.id, wingId: i.wingId }) }
  const dropTask = (id: string, start: number) => { const i = taskOf(id); if (i) place(i, start) }
  const freeFrom = (day: number) => { const busy = events.filter(e => !e.allDay && e.end > day && e.start < day + DAY).sort((a, b) => a.start - b.start); let t = Math.max(day + workHours()[0] * 3600000, day === today ? Math.ceil(Date.now() / 900000) * 900000 : 0); return (dur: number) => { for (const b of busy) if (t < b.end && t + dur > b.start) t = Math.ceil(b.end / 900000) * 900000; const s = t; t += dur + 10 * 60000; busy.push({ start: s, end: s + dur } as any); return s } }
  const quickAdd = (i: Item) => { const d = mode === 'day' ? cur : today; place(i, freeFrom(d)(estOf(i) * 60000)) }
  const planDay = async () => { const d = mode === 'day' ? cur : today; const next = freeFrom(d); const pick = backlog.filter(i => i.dueAt != null && i.dueAt < d + 2 * DAY).slice(0, 6); for (const i of pick) await place(i, next(estOf(i) * 60000)) }
  const sum = (k: string) => (idx.sess.get(k) ?? []).reduce((s, e) => s + e.end - e.start, 0)
  return (
    <div className="view">
      <header className="head"><div><h1>{planner ? (cur === today ? 'Today' : new Date(cur).toLocaleDateString('en-US', { weekday: 'long' })) : 'Calendar'}</h1><div className="sub">{planner ? new Date(cur).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : title}</div></div>
        <div className="act"><button className="btn" onClick={() => setCur(today)}>Today</button>{!planner && (mode === 'week' || mode === 'day') ? <button className={'btn' + (blOpen ? ' on' : '')} onClick={togBl} aria-pressed={blOpen}>Backlog</button> : null}
          <button className="iconbtn" aria-label="Previous" onClick={() => step(-1)}><ChevronLeft size={16} /></button><button className="iconbtn" aria-label="Next" onClick={() => step(1)}><ChevronRight size={16} /></button>
          {!planner && <><input id="ics-in" type="file" accept=".ics,text/calendar" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { const r = await importIcsText(await f.text(), cals[0]?.id ?? ''); toast(r.added ? `Imported ${r.added} ${r.added === 1 ? 'event' : 'events'}${r.skipped ? `, ${r.skipped} already there` : ''}` : r.skipped ? 'Nothing new, those events are already here' : 'No events found in that file') } catch { toast("Couldn't read that calendar file") } }} /><button className="btn" title="Import events from an .ics file, for example a Google Calendar export" onClick={() => document.getElementById('ics-in')?.click()}>Import</button></>}<button className="btn primary" onClick={() => { if (mode === 'month') setMode('week'); setFocusNew(n => n + 1) }}><Plus size={14} />Event<kbd>C</kbd></button><div className="seg" hidden={planner}><button className={mode === 'month' ? 'on' : ''} onClick={() => setMode('month')}>Month</button><button className={'wkbtn' + (mode === 'week' ? ' on' : '')} onClick={() => setMode('week')}>Week</button><button className={mode === 'day' ? 'on' : ''} onClick={() => setMode('day')}>Day</button><button className={mode === 'agenda' ? 'on' : ''} onClick={() => setMode('agenda')}>Agenda</button></div></div></header>
      {planner && (() => { const k = key(cur); const evs = events.filter(e => !e.deletedAt && !e.allDay && key(e.start) === k).sort((x, y) => x.start - y.start); const mins = evs.reduce((n, e) => n + (e.end - e.start) / 60000, 0); const cap = +(localStorage.getItem('voxel-cap') ?? 360); const free = Math.max(0, cap - mins); const f = (m: number) => m >= 60 ? `${Math.floor(m / 60)}h${Math.round(m % 60) ? ' ' + Math.round(m % 60) + 'm' : ''}` : `${Math.round(m)}m`; const end = evs.length ? hm(Math.max(...evs.map(e => e.end))) : null
        return <div className="pl-cap"><Rings size={44} rings={[{ f: cap ? mins / cap : 0, color: mins > cap ? '#E5533D' : '#4F6BFF', label: 'Planned' }]} /><div className="pl-nums"><span className="pl-big">{f(mins)}</span><span>planned of {f(cap)}</span></div><div className="pl-bar" title={`${f(mins)} planned`}>{evs.map(e => <i key={e.id} style={{ width: Math.min(100, ((e.end - e.start) / 60000 / Math.max(cap, mins)) * 100) + '%', background: cals.find(x => x.id === e.calId)?.color ?? 'var(--accent)' }} />)}</div><div className="pl-nums r">{mins > cap ? <b className="over">{f(mins - cap)} over</b> : <span className="pl-big">{f(free)}</span>}<span>{mins > cap ? 'beyond your day' : 'free'}{end ? ` · ends ${end}` : ''}</span></div></div> })()}
      {mode === 'agenda' ? <div className="agenda">{(() => { const rows = days.map(t => { const k = key(t); return { t, evs: events.filter(e => !e.deletedAt && (e.allDay ? key(e.start) <= k && key(Math.max(e.start, e.end - 1)) >= k : key(e.start) === k)).sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start), ts: idx.tasks.get(k) ?? [] } }).filter(r => r.evs.length || r.ts.length || r.t === today)
        if (!rows.some(r => r.evs.length || r.ts.length)) return <div className="ag-empty"><b>Nothing in the next 30 days</b><span>Events and due tasks will line up here.</span></div>
        return rows.map(({ t, evs, ts }) => { const d = new Date(t); return <section key={t} className={'ag-day' + (t === today ? ' today' : '')}>
          <header className="ag-h"><b>{d.toLocaleDateString('en-US', { weekday: 'long' })}</b><span>{d.getDate()} {d.toLocaleDateString('en-US', { month: 'short' })}</span>{t === today && <em>Today</em>}</header>
          <div className="ag-list">{!evs.length && !ts.length && <div className="ag-none">Nothing planned</div>}
            {evs.map(e => { const c = cals.find(x => x.id === e.calId)?.color ?? 'var(--ink-3)'; return <div className={'ag-card' + (e.allDay ? ' all' : '')} key={e.id} style={{ ['--c' as any]: c }}><span className="ag-t">{e.allDay ? 'All day' : hm(e.start)}</span><b>{e.title}</b><span className="ag-cal">{cals.find(x => x.id === e.calId)?.name}</span></div> })}
            {ts.map(i => <button className={'ag-card task' + (i.status === 'done' ? ' done' : '')} key={i.id} onClick={() => openTask(i)} style={{ ['--c' as any]: color(i.wingId) }}><span className="ag-t">Due</span><b>{i.title}</b></button>)}</div></section> }) })()}</div>
      : mode === 'month' ? <div className="cal-wrap"><div className="cal-m">
        <div className="cal-dow">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((_, i, a) => a[(i + ws) % 7]).map(d => <span key={d}>{d}</span>)}</div>
        <div className="cal-grid">{days.map(t => { const k = key(t), ts = idx.tasks.get(k) ?? [], f = sum(k), dn = idx.daily.get(k), out = new Date(t).getMonth() !== new Date(cur).getMonth()
          return <div key={t} className={'cd' + (selDay === t ? ' sel' : '') + (t === today ? ' today' : '') + (out ? ' out' : '')} onClick={() => setSelDay(t)} onDoubleClick={() => { setCur(t); setMode('week') }}>
            <div className="cd-h"><b>{new Date(t).getDate()}</b>{f > 0 && <span className="cd-f">{fmtH(f)}</span>}
              <button className={'cd-n' + (dn ? ' has' : '')} aria-label="Daily note" title={dn ? 'Open daily note' : 'Create daily note'} onClick={e => { e.stopPropagation(); openDaily(t) }}>{dn ? <FileText size={12} /> : <Plus size={12} />}</button></div>
            {(() => { const evs = [...(idx.evd.get(k) ?? [])].sort((a, b) => Number(isTestEvent(b)) - Number(isTestEvent(a)) || Number(b.allDay) - Number(a.allDay) || a.start - b.start); const n = evs.length + ts.length, slots = n > 3 ? 2 : 3
              const chips = [...evs.map(e => { const cat = isTestEvent(e) ? BUILTIN_CATS.find(c => c.id === catOf(e)) : null; return <button key={e.id} data-evid={e.id} className={'ev' + (isTestEvent(e) ? ' test' : '')} title={e.title} onClick={ev => { ev.stopPropagation(); setSelDay(t) }}><i style={{ background: cat?.color ?? cals.find(c => c.id === e.calId)?.color ?? 'var(--ink-3)' }} /><span className="ev-t">{e.title}</span></button> }),
                ...ts.map(i => <button key={i.id} title={i.title} className={'ev' + (i.status === 'done' ? ' done' : '')} onClick={e => { e.stopPropagation(); openTask(i) }}><i style={{ background: color(i.wingId) }} /><span className="ev-t">{i.title}</span></button>)]
              return <>{chips.slice(0, slots)}{n > slots && <button className="more" onClick={e => { e.stopPropagation(); setSelDay(t) }}>+{n - slots} more</button>}</> })()}
          </div> })}</div></div>
        {selDay != null && (() => { const k = key(selDay), ts = idx.tasks.get(k) ?? [], ss = idx.sess.get(k) ?? [], dn = idx.daily.get(k); return <aside className="dpanel"><h3>{new Date(selDay).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
          <div><span className="eyebrow">Events</span>{(idx.evd.get(k) ?? []).map(e => <div className="blk2" key={e.id}><i className="sdot" style={{ ['--c' as any]: cals.find(c => c.id === e.calId)?.color ?? 'var(--ink-3)' }} /><b>{e.title}</b><span className="muted">{e.allDay ? 'All day' : hm(e.start) + ' to ' + hm(e.end)}</span></div>)}{!(idx.evd.get(k) ?? []).length && <span className="muted">No events</span>}</div>
          <div><span className="eyebrow">Due</span>{ts.map(i => <button key={i.id} className={'ev' + (i.status === 'done' ? ' done' : '')} onClick={() => openTask(i)}><i style={{ background: color(i.wingId) }} />{i.title}</button>)}{!ts.length && <span className="muted">Nothing due</span>}</div>
          <div><span className="eyebrow">Focus · {fmtH(sum(k))}</span>{ss.map(e => <div className="blk2" key={e.id}><i className="sdot" style={{ ['--c' as any]: color(wingOf(e)) }} /><b>{e.label}</b><span className="muted">{hm(e.start)} · {fmtH(e.end - e.start)}</span></div>)}{!ss.length && <span className="muted">No sessions</span>}</div>
          <button className="btn" onClick={() => openDaily(selDay)}><FileText size={14} />{dn ? 'Open daily note' : 'Create daily note'}</button></aside> })()}</div>
      : <div className={"cal-plan" + (planner ? " pl" : "")}><WeekGrid planner={planner} days={days} today={today} events={events} cals={cals} tasks={k => idx.tasks.get(k) ?? []} sess={k => idx.sess.get(k) ?? []} daily={k => idx.daily.get(k)} keyOf={key} color={color} wingOf={wingOf} openTask={openTask} openDaily={openDaily} sum={sum} focusNew={focusNew} taskOf={taskOf} toggleTask={toggleTask} dropTask={dropTask} startFocus={startFocus} />
        {(blOpen || planner) && <aside className="backlog"><div className="bl-h"><b>Backlog</b><span className="muted">{backlog.length}</span><span style={{ flex: 1 }} /><button className="linkbtn" onClick={() => setAllBl(v => !v)}>{allBl ? 'This space' : 'All spaces'}</button></div>
                    <button className="btn sm planbtn" onClick={planDay} disabled={!backlog.some(i => i.dueAt != null && i.dueAt < (mode === 'day' ? cur : today) + 2 * DAY)}><Wand2 size={13} />Plan my day</button>
          <div className="bl-list">{(() => { const dl = (i: Item) => i.dueAt == null ? 2 : i.dueAt < today + DAY ? 0 : 1; const gs = [['Due today', 0], ['Coming up', 1], ['No date', 2]] as const; return gs.map(([name, g]) => { const rows = backlog.filter(i => dl(i) === g); return rows.length ? <div key={name} className="bl-g"><span className="eyebrow">{name}</span>{rows.map(i => <div key={i.id} className="bl-row" draggable onDragStart={e => { e.dataTransfer.setData('text/slate-task', i.id); e.dataTransfer.effectAllowed = 'copy' }}><i className="sdot" style={{ ['--c' as any]: color(i.wingId) }} /><div className="bt"><b>{i.title}</b><span className="muted">{i.dueAt != null && g === 1 ? dueLabel(i.dueAt) : ''}</span></div><span className="bl-est">{estOf(i)}m</span><button className="iconbtn" aria-label="Schedule" title="Place in the next free slot" onClick={() => quickAdd(i)}><Plus size={14} /></button></div>)}</div> : null }) })()}{!backlog.length && <div className="empty small"><b>Nothing to schedule</b><span>Add tasks in Tasks, then lay them out here.</span></div>}</div></aside>}</div>}
    </div>
  )
}
