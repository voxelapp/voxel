import { useState } from 'react'
import { Plus, X, Settings2, CalendarClock, MoreHorizontal, Trash2, CalendarDays, CheckSquare } from 'lucide-react'
import { patchEvent, deleteEvent } from '../data/events'
import { askConfirm } from '../ui/Ask'
import { showMenu } from '../ui/ContextMenu'
import { useData } from '../ctx'
import { useEvents } from '../data/events'
import { upcomingExams, catsOf, OTHER_CAT, daysText, isCatItem, catOf } from '../data/exams'
import { useUI } from '../store'

const COLORS = ['#4F6BFF', '#7C5CFF', '#0E9F8E', '#A39A8F', '#E8743B', '#E0507A', '#D4A23A']

export function UpcomingTests() {
  const { items, repos } = useData(); const { events } = useEvents(); const [sel, setSel] = useState<string>('all'); const [manage, setManage] = useState(false); const [multi, setMulti] = useState(false); const [picked, setPicked] = useState<Set<string>>(new Set()); const [det, setDet] = useState<string | null>(null)
  const cats = catsOf(items), all = [...cats, OTHER_CAT]
  const ex = upcomingExams(events, Date.now(), 200, cats)
  const shown = sel === 'all' ? ex : ex.filter(x => x.cat === sel)
  const groups = sel === 'all' ? all.map(c => ({ c, rows: ex.filter(x => x.cat === c.id) })).filter(g => g.rows.length) : [{ c: all.find(c => c.id === sel) ?? OTHER_CAT, rows: shown }]
  const add = async () => { await repos.items.create({ type: 'goal', title: 'New category', data: { kind: 'testcat', color: COLORS[(cats.length) % COLORS.length] } as any }) }
  const evOf = (id: string) => events.find(e => e.id === id)
  const undoable = (ids: string[], label: string) => window.dispatchEvent(new CustomEvent('vx-toast', { detail: { t: label, undo: () => ids.forEach(id => patchEvent(id, { deletedAt: null })) } }))
  const remove = async (ids: string[]) => {
    const att = ids.filter(id => evOf(id)?.itemId).length
    if (att && !(await askConfirm(att === 1 ? 'This test has marks or papers attached. Remove it anyway?' : att + ' of these tests have marks or papers attached. Remove them anyway?', 'Remove'))) return
    await Promise.all(ids.map(id => deleteEvent(id))); setPicked(new Set()); setDet(d => d && ids.includes(d) ? null : d)
    undoable(ids, ids.length === 1 ? 'Test removed' : ids.length + ' tests removed')
  }
  const series = (id: string) => { const t = evOf(id)?.title; return t ? ex.filter(x => x.title === t).map(x => x.id) : [id] }
  const show = (id: string) => { const e = evOf(id); if (!e) return; useUI.setState({ calFocus: { id, start: e.start }, view: 'calendar' }) }
  const menu = (e: any, id: string) => { const n = series(id).length; showMenu(e, [{ label: 'Open details', run: () => setDet(id) }, { label: 'Show on calendar', icon: <CalendarDays size={14} />, run: () => show(id) }, { sep: true, label: '' }, { label: 'Remove', icon: <Trash2 size={14} />, danger: true, kbd: 'Del', run: () => remove([id]) }, ...(n > 1 ? [{ label: `Remove all ${n} named the same`, icon: <Trash2 size={14} />, danger: true, run: () => remove(series(id)) }] : [])]) }
  const tog = (id: string) => setPicked(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })
  const custom = items.filter(isCatItem)
  return <section className="card syc ut">
    <header className="ut-h"><h2>Upcoming</h2>
      <div className="ut-chips" role="tablist"><button className={sel === 'all' ? 'on' : ''} onClick={() => setSel('all')}>All<em>{ex.length}</em></button>
        {cats.map(c => <button key={c.id} className={sel === c.id ? 'on' : ''} onClick={() => setSel(c.id)}><i style={{ background: c.color }} />{c.name}<em>{ex.filter(x => x.cat === c.id).length}</em></button>)}
        {ex.some(x => x.cat === 'other') && <button className={sel === 'other' ? 'on' : ''} onClick={() => setSel('other')}><i style={{ background: OTHER_CAT.color }} />Other<em>{ex.filter(x => x.cat === 'other').length}</em></button>}</div>
      <button className={'iconbtn' + (multi ? ' on' : '')} aria-label="Select tests" title="Select tests" onClick={() => { setMulti(v => !v); setPicked(new Set()) }}><CheckSquare size={15} /></button>
      <button className={'iconbtn' + (manage ? ' on' : '')} aria-label="Manage categories" title="Manage categories" onClick={() => setManage(v => !v)}><Settings2 size={15} /></button></header>
    {manage && <div className="ut-m">
      {BUILTIN_NOTE}
      {custom.map(i => <div key={i.id} className="ut-mr"><span className="ut-sw">{COLORS.map(c => <button key={c} className={i.data?.color === c ? 'on' : ''} style={{ background: c }} aria-label={c} onClick={() => repos.items.update(i.id, { data: { ...i.data, color: c } } as any)} />)}</span>
        <input className="field" defaultValue={i.title} aria-label="Category name" onBlur={e => e.target.value.trim() && e.target.value !== i.title && repos.items.update(i.id, { title: e.target.value.trim() } as any)} />
        <button className="iconbtn" aria-label="Delete category" onClick={() => repos.items.remove(i.id)}><X size={14} /></button></div>)}
      <button className="btn sm" onClick={add}><Plus size={13} />New category</button></div>}
    {multi && <div className="ut-bar"><span>{picked.size ? picked.size + ' selected' : 'Pick tests to remove'}</span><span style={{ flex: 1 }} /><button className="btn sm" onClick={() => setPicked(new Set(shown.map(x => x.id)))}>Select all{sel === 'all' ? '' : ' here'}</button><button className="btn sm danger" disabled={!picked.size} onClick={() => remove([...picked])}><Trash2 size={13} />Remove</button></div>}
    {!ex.length ? <div className="ut-empty"><CalendarClock size={18} /><div><b>No upcoming tests</b><span>Calendar events with words like exam, test or mock, or any event you mark as a test, appear here. Open an event and pick a test category.</span></div><button className="btn sm" onClick={() => useUI.getState().go('calendar')}>Open calendar</button></div>
      : groups.map(({ c, rows }) => <div key={c.id} className="ut-g">
        {sel === 'all' && <div className="ut-gh"><i style={{ background: c.color }} /><b>{c.name}</b><span>{rows.length === 1 ? '1 upcoming' : rows.length + ' upcoming'}</span></div>}
        {rows.length ? rows.map(x => <div key={x.id} role="button" tabIndex={0} className={'ut-r' + (x.days <= 3 ? ' soon' : '') + (picked.has(x.id) ? ' picked' : '')} onClick={() => multi ? tog(x.id) : setDet(x.id)} onContextMenu={e => menu(e, x.id)} onKeyDown={e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(picked.size && picked.has(x.id) ? [...picked] : [x.id]) } else if (e.key === 'Enter') multi ? tog(x.id) : setDet(x.id) }}>{multi ? <input type="checkbox" checked={picked.has(x.id)} readOnly aria-label="Select" /> : <i style={{ background: c.color }} />}<b>{x.title}</b><span>{new Date(x.start).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span><em>{daysText(x.days)}</em><button className="iconbtn ut-k" aria-label="More" onClick={e => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); menu({ preventDefault() {}, stopPropagation() {}, clientX: r.left, clientY: r.bottom }, x.id) }}><MoreHorizontal size={15} /></button></div>) : <div className="ut-none">Nothing upcoming in this category.</div>}</div>)}
    {det && evOf(det) && <Detail id={det} ev={evOf(det)!} cats={all} onClose={() => setDet(null)} onShow={() => show(det)} onDel={() => remove([det])} onSeries={series(det).length > 1 ? () => remove(series(det)) : undefined} />}
  </section>
}

const pad = (n: number) => String(n).padStart(2, '0')
function Detail({ id, ev, cats, onClose, onShow, onDel, onSeries }: { id: string; ev: any; cats: { id: string; name: string }[]; onClose: () => void; onShow: () => void; onDel: () => void; onSeries?: () => void }) {
  const d = new Date(ev.start), [title, setTitle] = useState(ev.title), [date, setDate] = useState(d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())), [time, setTime] = useState(ev.allDay ? '' : pad(d.getHours()) + ':' + pad(d.getMinutes()))
  const cur = ev.testCat && ev.testCat !== 'none' ? ev.testCat : catOf(ev)
  const save = async () => {
    const [y, m, dd] = date.split('-').map(Number); const [hh, mm] = time ? time.split(':').map(Number) : [0, 0]
    const dur = Math.max(ev.end - ev.start, 0); const start = new Date(y, m - 1, dd, hh, mm).getTime()
    await patchEvent(id, { title: title.trim() || ev.title, start, end: start + (ev.allDay && !time ? dur : dur || 3600000), allDay: !time && ev.allDay })
    onClose()
  }
  return <div className="dlg-bg" onMouseDown={e => e.target === e.currentTarget && onClose()} onKeyDown={e => e.key === 'Escape' && onClose()}>
    <div className="dlg ut-d" role="dialog" aria-label="Test details">
      <header className="ut-dh"><h2>Test details</h2><button className="iconbtn" aria-label="Close" onClick={onClose}><X size={16} /></button></header>
      <div className="ut-db">
        <label className="ut-f"><span>Title</span><input className="field" value={title} onChange={e => setTitle(e.target.value)} autoFocus /></label>
        <div className="ut-f2"><label className="ut-f"><span>Date</span><input className="field" type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
          <label className="ut-f"><span>Time</span><input className="field" type="time" value={time} onChange={e => setTime(e.target.value)} /></label></div>
        <label className="ut-f"><span>Category</span><select className="field" value={cur} onChange={e => patchEvent(id, { testCat: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        {onSeries && <button className="linkbtn ut-ser" onClick={onSeries}>Remove every test named "{ev.title}"</button>}
      </div>
      <footer className="ut-df"><button className="btn quiet sm ut-rm" onClick={onDel}><Trash2 size={13} />Remove</button><span style={{ flex: 1 }} /><button className="btn sm" onClick={onShow}><CalendarDays size={13} />Show on calendar</button><button className="btn primary sm" onClick={save}>Save</button></footer>
    </div></div>
}
const BUILTIN_NOTE = <p className="muted small ut-note">College entrance, Coaching tests and School exam are built in. Add your own; assign an event to one from its popover in Calendar.</p>
