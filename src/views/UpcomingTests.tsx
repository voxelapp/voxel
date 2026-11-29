import { useState } from 'react'
import { Plus, X, Settings2, CalendarClock } from 'lucide-react'
import { useData } from '../ctx'
import { useEvents } from '../data/events'
import { upcomingExams, catsOf, OTHER_CAT, daysText, isCatItem } from '../data/exams'
import { useUI } from '../store'

const COLORS = ['#4F6BFF', '#7C5CFF', '#0E9F8E', '#2FA36B', '#E8743B', '#E0507A', '#D4A23A']

export function UpcomingTests() {
  const { items, repos } = useData(); const { events } = useEvents(); const [sel, setSel] = useState<string>('all'); const [manage, setManage] = useState(false)
  const cats = catsOf(items), all = [...cats, OTHER_CAT]
  const ex = upcomingExams(events, Date.now(), 200, cats)
  const shown = sel === 'all' ? ex : ex.filter(x => x.cat === sel)
  const groups = sel === 'all' ? all.map(c => ({ c, rows: ex.filter(x => x.cat === c.id) })).filter(g => g.rows.length) : [{ c: all.find(c => c.id === sel) ?? OTHER_CAT, rows: shown }]
  const add = async () => { await repos.items.create({ type: 'goal', title: 'New category', data: { kind: 'testcat', color: COLORS[(cats.length) % COLORS.length] } as any }) }
  const custom = items.filter(isCatItem)
  return <section className="card syc ut">
    <header className="ut-h"><h2>Upcoming</h2>
      <div className="ut-chips" role="tablist"><button className={sel === 'all' ? 'on' : ''} onClick={() => setSel('all')}>All<em>{ex.length}</em></button>
        {cats.map(c => <button key={c.id} className={sel === c.id ? 'on' : ''} onClick={() => setSel(c.id)}><i style={{ background: c.color }} />{c.name}<em>{ex.filter(x => x.cat === c.id).length}</em></button>)}
        {ex.some(x => x.cat === 'other') && <button className={sel === 'other' ? 'on' : ''} onClick={() => setSel('other')}><i style={{ background: OTHER_CAT.color }} />Other<em>{ex.filter(x => x.cat === 'other').length}</em></button>}</div>
      <button className={'iconbtn' + (manage ? ' on' : '')} aria-label="Manage categories" title="Manage categories" onClick={() => setManage(v => !v)}><Settings2 size={15} /></button></header>
    {manage && <div className="ut-m">
      {BUILTIN_NOTE}
      {custom.map(i => <div key={i.id} className="ut-mr"><span className="ut-sw">{COLORS.map(c => <button key={c} className={i.data?.color === c ? 'on' : ''} style={{ background: c }} aria-label={c} onClick={() => repos.items.update(i.id, { data: { ...i.data, color: c } } as any)} />)}</span>
        <input className="field" defaultValue={i.title} aria-label="Category name" onBlur={e => e.target.value.trim() && e.target.value !== i.title && repos.items.update(i.id, { title: e.target.value.trim() } as any)} />
        <button className="iconbtn" aria-label="Delete category" onClick={() => repos.items.remove(i.id)}><X size={14} /></button></div>)}
      <button className="btn sm" onClick={add}><Plus size={13} />New category</button></div>}
    {!ex.length ? <div className="ut-empty"><CalendarClock size={18} /><div><b>No upcoming tests</b><span>Calendar events with words like exam, test or mock, or any event you mark as a test, appear here. Open an event and pick a test category.</span></div><button className="btn sm" onClick={() => useUI.getState().go('calendar')}>Open calendar</button></div>
      : groups.map(({ c, rows }) => <div key={c.id} className="ut-g">
        {sel === 'all' && <div className="ut-gh"><i style={{ background: c.color }} /><b>{c.name}</b><span>{rows.length === 1 ? '1 upcoming' : rows.length + ' upcoming'}</span></div>}
        {rows.length ? rows.map(x => <button key={x.id} className={'ut-r' + (x.days <= 3 ? ' soon' : '')} onClick={() => useUI.getState().go('calendar')}><i style={{ background: c.color }} /><b>{x.title}</b><span>{new Date(x.start).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span><em>{daysText(x.days)}</em></button>) : <div className="ut-none">Nothing upcoming in this category.</div>}</div>)}
  </section>
}
const BUILTIN_NOTE = <p className="muted small ut-note">College entrance, Coaching tests and School exam are built in. Add your own; assign an event to one from its popover in Calendar.</p>
