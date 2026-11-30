import { useEffect, useRef, useState } from 'react'
import { Check, FileText, Play, Plus, Trash2, X } from 'lucide-react'
import { CalEvent, Cal, Item } from '../shared/types'
import { showMenu } from '../ui/ContextMenu'
import { addEvent, patchEvent, deleteEvent, parseQuick } from '../data/events'
import { fmtH } from '../data/time'
import { Select } from '../ui/Controls'
import { useData } from '../ctx'
import { catsOf } from '../data/exams'

export const HOUR = 80
/** All-day events and timed events of 16 hours or more render as banners in the all-day row, never as a full-height block. */
const wide = (e: { allDay?: boolean; start: number; end: number }) => !!e.allDay || e.end - e.start >= 16 * 3600000
export const evTop = (start: number, dayT: number) => ((start - dayT) / 3600000) * HOUR
export const evHeight = (start: number, end: number) => Math.max(22, ((end - start) / 3600000) * HOUR)
const H0 = 0, H1 = 24, SNAP = 15, DAY = 86400000
const hm = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', '')
const fmtDay = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString('en-US', o)
interface Props { planner?: boolean; days: number[]; today: number; events: CalEvent[]; cals: Cal[]; tasks: (k: string) => Item[]; sess: (k: string) => { id: string; label: string; start: number; end: number; wingId?: string | null }[]
  daily: (k: string) => Item | undefined; keyOf: (t: number) => string; color: (w: string | null | undefined) => string; wingOf: (e: any) => string | null; openTask: (i: Item) => void; openDaily: (t: number) => void; sum: (k: string) => number; focusNew: number; taskOf: (id: string | null | undefined) => Item | undefined; toggleTask: (i: Item, row?: Element | null) => void; dropTask: (id: string, start: number) => void; startFocus: (e: CalEvent) => void }

export function WeekGrid(p: Props) {
  const { days, today, events, cals } = p
  const body = useRef<HTMLDivElement>(null); const [now, setNow] = useState(Date.now()); const [pop, setPop] = useState<string | null>(null); const [moreDay, setMoreDay] = useState<number | null>(null)
  const [drag, setDrag] = useState<{ id: string; start: number; end: number } | null>(null)
  const [draft, setDraft] = useState<{ day: number; a: number; b: number } | null>(null); const [over, setOver] = useState<number | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const calOf = (id: string) => cals.find(c => c.id === id)
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i) }, [])
  useEffect(() => { if (!body.current) return; const nh = (Date.now() - today) / 3600000; body.current.scrollTop = p.planner && days.includes(today) ? Math.max(0, (nh - 2) * HOUR) : 7 * HOUR - 8 }, [days[0]])
  useEffect(() => { if (p.focusNew) newAt(Math.ceil((Date.now() - new Date(today).getTime()) / 3600000) * 3600000 + today, 60) }, [p.focusNew])
  const newAt = async (start: number, mins: number) => { const e = await addEvent({ title: 'New event', start, end: start + mins * 60000, calId: cals[0]?.id ?? '' }); setFresh(e.id); setPop(e.id) }
  const snap = (ms: number) => Math.round(ms / (SNAP * 60000)) * SNAP * 60000
  const colAt = (x: number) => { const r = body.current!.querySelector('.cw-cols')!.getBoundingClientRect(); return Math.min(days.length - 1, Math.max(0, Math.floor((x - r.left) / (r.width / days.length)))) }
  const yMs = (y: number) => { const r = body.current!.querySelector('.cw-cols')!.getBoundingClientRect(); return ((y - r.top) / HOUR) * 3600000 }
  const startCreate = (e: React.PointerEvent, di: number) => {
    if ((e.target as HTMLElement).closest('.ev-b')) return; const day = days[di]; const a = Math.floor(yMs(e.clientY) / (SNAP * 60000)) * SNAP * 60000; let b = a + 3600000; setDraft({ day, a, b }); setPop(null)
    const el = e.currentTarget as HTMLElement; el.setPointerCapture(e.pointerId); let moved = false
    const mv = (ev: PointerEvent) => { moved = true; b = Math.max(a + SNAP * 60000, snap(yMs(ev.clientY))); setDraft({ day, a, b }) }
    const up = async () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); setDraft(null); await newAt(day + a, ((moved ? b : a + 3600000) - a) / 60000) }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up)
  }
  const startMove = (e: React.PointerEvent, ev: CalEvent, mode: 'move' | 'resize') => {
    e.stopPropagation(); const el = e.currentTarget as HTMLElement; el.setPointerCapture(e.pointerId)
    const sy = e.clientY, sx = e.clientX, s0 = ev.start, e0 = ev.end, c0 = colAt(sx); let cur = { id: ev.id, start: s0, end: e0 }; let moved = false
    const mv = (m: PointerEvent) => {
      const dy = snap(((m.clientY - sy) / HOUR) * 3600000); if (Math.abs(m.clientY - sy) + Math.abs(m.clientX - sx) > 4) moved = true
      if (mode === 'resize') cur = { id: ev.id, start: s0, end: Math.max(s0 + SNAP * 60000, e0 + dy) }
      else { const dd = (colAt(m.clientX) - c0) * DAY; cur = { id: ev.id, start: s0 + dy + dd, end: e0 + dy + dd } }
      setDrag(cur)
    }
    const up = async () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); setDrag(null); if (moved) await patchEvent(ev.id, { start: cur.start, end: cur.end }); else setPop(ev.id) }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up)
  }
  const layout = (list: CalEvent[]) => { // simple overlap packing
    const s = [...list].sort((a, b) => a.start - b.start); const cols: number[] = []; const out = new Map<string, [number, number]>()
    const groups: CalEvent[][] = []; let gEnd = 0
    for (const e of s) { if (!groups.length || e.start >= gEnd) { groups.push([]); gEnd = 0 } groups[groups.length - 1].push(e); gEnd = Math.max(gEnd, e.end) }
    for (const g of groups) { const ends: number[] = []; const idx = new Map<string, number>(); for (const e of g) { let k = ends.findIndex(x => x <= e.start); if (k < 0) { k = ends.length; ends.push(0) } ends[k] = e.end; idx.set(e.id, k) } for (const e of g) out.set(e.id, [idx.get(e.id)!, ends.length]) }
    void cols; return out
  }
  const popEv = pop ? events.find(e => e.id === pop) : null
  const nowTop = ((now - today) / 3600000) * HOUR
  const evOf = (e: CalEvent) => drag && drag.id === e.id ? { ...e, start: drag.start, end: drag.end } : e
  return (
    <div className="cal-w">
      <div className="cw-head" style={{ ['--n' as any]: days.length }}><span />{days.map(t => <div key={t} className={t === today ? 'today' : ''}><span>{fmtDay(t, { weekday: 'short' })}</span><b>{new Date(t).getDate()}</b>{p.sum(p.keyOf(t)) > 0 && <em>{fmtH(p.sum(p.keyOf(t)))}</em>}</div>)}</div>
      <div className="cw-all" style={{ ['--n' as any]: days.length }}><span>All day</span>{days.map(t => { const k = p.keyOf(t); const ad = events.filter(e => wide(e) && p.keyOf(e.start) <= k && p.keyOf(Math.max(e.start, e.end - 1)) >= k)
        type Chip = { id: string; node: JSX.Element }
        const chips: Chip[] = [...ad.map(e => ({ id: e.id, node: <button key={e.id} data-evid={e.id} className="ad" title={e.title} style={{ ['--c' as any]: calOf(e.calId)?.color }} onClick={() => setPop(e.id)}><span>{e.title}</span></button> })), ...(p.planner ? [] : p.tasks(k)).map(i => ({ id: i.id, node: <button key={i.id} title={i.title} className={'ad task' + (i.status === 'done' ? ' done' : '')} onClick={() => p.openTask(i)}><i style={{ borderColor: p.color(i.wingId) }} /><span>{i.title}</span></button> }))]
        const open = moreDay === t; const shown = open ? chips : chips.slice(0, 2)
        return <div key={t}>{shown.map(c => c.node)}
          {chips.length > 2 && <button className="ad-more" onClick={() => setMoreDay(open ? null : t)}>{open ? 'Show less' : `+${chips.length - 2} more`}</button>}
          <button className={'cd-n wide' + (p.daily(k) ? ' has' : '')} onClick={() => p.openDaily(t)}>{p.daily(k) ? <><FileText size={12} /><span>Note</span></> : <><Plus size={12} /><span>Note</span></>}</button></div> })}</div>
      <div className="cw-body" ref={body}><div className="cw-inner" style={{ ['--n' as any]: days.length, height: (H1 - H0) * HOUR }}>
        <div className="cw-hours">{Array.from({ length: H1 - H0 }, (_, n) => <span key={n} style={{ height: HOUR }}>{n === 0 ? '' : new Date(2000, 0, 1, H0 + n).toLocaleTimeString('en-US', { hour: 'numeric' })}</span>)}</div>
        <div className="cw-cols">{days.map((t, di) => { const k = p.keyOf(t); const list = events.filter(e => !wide(e) && p.keyOf(evOf(e).start) === k).map(evOf); const lay = layout(list)
          return <div key={t} className={'cw-col' + (t === today ? ' today' : '') + (over === t ? ' dropping' : '')} onPointerDown={e => startCreate(e, di)} onDragOver={e => { if (e.dataTransfer.types.includes('text/slate-task')) { e.preventDefault(); setOver(t) } }} onDragLeave={() => setOver(null)} onDrop={e => { const id = e.dataTransfer.getData('text/slate-task'); setOver(null); if (!id) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); p.dropTask(id, t + Math.max(0, Math.floor(((e.clientY - r.top) / HOUR) * 4) * 15 * 60000)) }}>
            {p.sess(k).map(e => { const top = ((e.start - t) / 3600000) * HOUR, h = Math.max(16, ((e.end - e.start) / 3600000) * HOUR); return <div key={e.id} className="blk" style={{ top, height: h, ['--c' as any]: p.color(p.wingOf(e)) }} title={'Focus · ' + e.label}><b>{e.label}</b></div> })}
            {list.map(e => { const tk = p.taskOf(e.itemId); const [c, n] = lay.get(e.id)!; const top = evTop(e.start, t), h = evHeight(e.start, e.end); const cal = calOf(e.calId)
              return <div key={e.id} data-evid={e.id} className={'ev-b' + (tk ? ' task' : '') + (tk?.status === 'done' ? ' done' : '') + (drag?.id === e.id ? ' dragging' : '') + (pop === e.id ? ' on' : '')} style={{ top, height: h - 2, left: `calc(${(c / n) * 100}% + 3px)`, width: `calc(${100 / n}% - 6px)`, ['--c' as any]: tk ? p.color(tk.wingId) : cal?.color ?? 'var(--ink-3)' }} onContextMenu={ev => showMenu(ev, [{ label: 'Open', run: () => setPop(e.id) }, ...(tk ? [{ label: tk.status === 'done' ? 'Mark not done' : 'Mark task done', run: () => p.toggleTask(tk) }] : []), ...(tk ? [] : [{ label: 'Delete event', danger: true, run: () => deleteEvent(e.id) }])])} onPointerDown={ev => startMove(ev, e, 'move')}>
                {tk && <button className="tk-c" aria-label={tk.status === 'done' ? 'Mark not done' : 'Mark done'} onPointerDown={ev => ev.stopPropagation()} onClick={ev => { ev.stopPropagation(); p.toggleTask(tk, (ev.currentTarget as HTMLElement).closest('.ev-b')) }}>{tk.status === 'done' && <Check size={10} />}</button>}<b>{e.title}</b>{h > 52 ? <span>{hm(e.start)} – {hm(e.end)}</span> : h > 30 ? <span className="one">{hm(e.start)}</span> : null}<i className="rz" onPointerDown={ev => startMove(ev, e, 'resize')} /></div> })}
            {p.planner && !list.length && <div className="pl-hint" style={{ top: (t === today ? Math.max(9, Math.ceil((now - today) / 3600000)) : 9) * HOUR + 8 }}><b>Nothing scheduled</b><span>{typeof window !== 'undefined' && window.innerWidth <= 1024 ? 'Press + to drop a task in the next free slot.' : 'Drag a task from the backlog, or press + to drop it in the next free slot.'}</span></div>}{draft && draft.day === t && <div className="ev-b ghost" style={{ top: (draft.a / 3600000) * HOUR, height: ((draft.b - draft.a) / 3600000) * HOUR, ['--c' as any]: cals[0]?.color }}><b>New event</b></div>}
            {t === today && <div className="nowline" style={{ top: nowTop }}><i /></div>}
          </div> })}</div>
      </div></div>
      {popEv && <Popover ev={popEv} cals={cals} task={p.taskOf(popEv.itemId)} fresh={fresh === popEv.id} onToggle={p.toggleTask} onFocus={() => { p.startFocus(popEv); setPop(null); setFresh(null) }} onClose={() => { setPop(null); setFresh(null) }} />}
    </div>
  )
}

function Popover({ ev, cals, task, fresh, onToggle, onFocus, onClose }: { ev: CalEvent; cals: Cal[]; task?: Item; fresh?: boolean; onToggle: (i: Item) => void; onFocus: () => void; onClose: () => void }) {
  const [title, setTitle] = useState(ev.title)
  const toIn = (t: number) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
  // Ignore half-typed or empty values, keep end after start (a moved start shifts the end by the old duration).
  const setT = (which: 'start' | 'end', v: string) => {
    if (!/^\d{2}:\d{2}$/.test(v)) return
    const [h, m] = v.split(':').map(Number); if (!Number.isFinite(h) || !Number.isFinite(m)) return
    const d = new Date(ev[which]); d.setHours(h, m, 0, 0); const t = d.getTime()
    if (which === 'start') patchEvent(ev.id, { start: t, end: Math.max(t + 15 * 60000, t + (ev.end - ev.start)) } as any)
    else patchEvent(ev.id, { end: Math.max(t, ev.start + 15 * 60000) } as any)
  }
  // Escape right after creating leaves no orphan "New event" behind.
  const cancel = () => { if (fresh && title === ev.title && ev.title === 'New event') deleteEvent(ev.id); onClose() }
  const save = () => { const t = title.trim(); if (!t || t === ev.title) return
    const q = fresh ? parseQuick(t) : null
    if (q) patchEvent(ev.id, { title: q.title, start: q.start, end: q.end } as any)
    else patchEvent(ev.id, { title: t }) }
  return <><div className="pm-scrim" onClick={() => { save(); onClose() }} />
    <div className="ev-pop" role="dialog" aria-label="Edit event"><div className="ev-pop-h"><i style={{ background: cals.find(c => c.id === ev.calId)?.color }} /><input autoFocus value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { save(); onClose() } if (e.key === 'Escape') cancel() }} onFocus={e => e.target.select()} /><button className="iconbtn" onClick={() => { save(); onClose() }}><X size={14} /></button></div>
      <div className="ev-pop-r"><span>{new Date(ev.start).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span></div>
      {!ev.allDay && <div className="ev-pop-r"><input type="time" value={toIn(ev.start)} onChange={e => setT('start', e.target.value)} /><span className="muted">to</span><input type="time" value={toIn(ev.end)} onChange={e => setT('end', e.target.value)} /></div>}
      <div className="ev-pop-r"><span>Test category</span><Select value={ev.testCat ?? ''} onChange={v => patchEvent(ev.id, { testCat: v || null })} options={[{ value: '', label: 'Automatic' }, { value: 'none', label: 'Not a test' }, ...catsOf(useData().items).map(c => ({ value: c.id, label: c.name }))]} label="Test category" /></div>
      <div className="ev-pop-cals">{cals.map(c => <button key={c.id} className={ev.calId === c.id ? 'on' : ''} style={{ ['--c' as any]: c.color }} onClick={() => patchEvent(ev.id, { calId: c.id })}><i />{c.name}</button>)}</div>
      <div className="ev-pop-a">{task && <button className="btn sm" onClick={() => onToggle(task)}><Check size={13} />{task.status === 'done' ? 'Mark not done' : 'Mark task done'}</button>}<button className="btn sm" onClick={onFocus}><Play size={12} />Start focus</button><span style={{ flex: 1 }} /><button className="btn sm danger" onClick={() => { deleteEvent(ev.id); onClose() }}><Trash2 size={13} />{task ? 'Unschedule' : 'Delete'}</button></div></div></>
}
