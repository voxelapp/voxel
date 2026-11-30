import { showMenu } from '../ui/ContextMenu'
import { deleteWithUndo } from '../data/trash'
import { completeTask } from '../data/complete'
import { useState } from 'react'
import { Plus, Pin } from 'lucide-react'
import { useData, ago, excerpt, dueLabel, isOverdue, inScope } from '../ctx'
import { useUI } from '../store'
import { useWeek, fmtH } from '../data/time'
import { clearSample } from '../data/repo'
import { parseTaskInput, useEvents } from '../data/events'
import { userName } from '../data/onboard'
import { upcomingExams, daysText, catsOf, OTHER_CAT } from '../data/exams'
import { isPaper, dataOf, phase, daysUntil } from '../data/papers'
import { openDailyNote, findDaily } from '../data/daily'
import { isSyllabus, sectionsOf, counts, blocksThisWeek, weekGoal, setWeekGoal } from '../data/syllabus'
import { Empty } from '../ui/Empty'
import { GoalRings } from '../ui/GoalRings'
import { Rings } from '../ui/Rings'
import { get } from '../data/prefs'
import { useFeatures } from '../data/features'
import { askConfirm, askText } from '../ui/Ask'
import { CheckSquare, FileText } from 'lucide-react'

export function Home() {
  const { items, wing, wings, repos, capture } = useData(); const { go } = useUI(); const ft = useFeatures(); const w = useWeek(); const [q, setQ] = useState('')
  const { events, cals } = useEvents(); const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime()
  const syls = items.filter(i => isSyllabus(i) && inScope(i.wingId, wing.id)).map(i => ({ i, c: counts(sectionsOf(i)) }))
  const nowT = Date.now()
  const [goal, setGoal] = useState(weekGoal()); const placed = syls.reduce((a, x) => a + blocksThisWeek(sectionsOf(x.i), nowT), 0)
  const paperEx = items.filter(i => isPaper(i) && phase(dataOf(i), nowT) === 'upcoming').map(i => ({ id: i.id, title: i.title, start: dataOf(i).date, days: daysUntil(dataOf(i), nowT), allDay: true, to: 'tests' as const }))
  const exams = [...upcomingExams(events, nowT, 6, catsOf(items)).map(e => ({ ...e, to: 'calendar' as const })), ...paperEx].filter((e, k, a) => a.findIndex(o => o.title.toLowerCase() === e.title.toLowerCase() && o.days === e.days) === k).sort((a, b) => a.start - b.start).slice(0, 4)
  const todayEv = events.filter(e => !e.allDay && e.start >= t0 && e.start < t0 + 86400000).sort((a, b) => a.start - b.start)
  const hm = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const mine = items.filter(i => !i.deletedAt && inScope(i.wingId, wing.id))
  const notes = mine.filter(i => i.type === 'note'), open = mine.filter(i => i.type === 'task' && i.status !== 'done')
  const h = new Date().getHours(); const nm = userName(), greet = (h < 5 ? 'Working late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + (nm ? ', ' + nm : '')
  const upnext = [...open].sort((a, b) => (a.dueAt ?? 9e15) - (b.dueAt ?? 9e15)).slice(0, 6)
  const overdue = open.filter(t => t.dueAt && isOverdue(t.dueAt, false)).length, today = open.filter(t => t.dueAt && dueLabel(t.dueAt) === 'Today').length
  const pinned = notes.filter(n => n.pinned)
  const sample = items.some(i => !i.deletedAt && i.data?.sample)
  const pv = q.trim() ? parseTaskInput(q) : null
  const quick = async () => { const t = q.trim(); if (!t) return; const p = parseTaskInput(t); await repos.items.create({ type: 'task', title: p.title || t, wingId: wing.id || null, dueAt: p.dueAt, tags: p.tags, data: p.pri < 4 ? { pri: p.pri } : undefined } as any); setQ('') }
  const maxd = Math.max(1, ...w.days.map(d => d.v))
  const spaceName = (id: string | null) => wings.find(x => x.id === id)?.name
  return (
    <div className="view">
      <header className="head"><div><h1>{greet}</h1><div className="sub">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · {wing.name}</div></div>
        <div className="act"><button className="btn" onClick={() => openDailyNote(repos, items, wing.id || null)}>{findDaily(items, wing.id || null, Date.now()) ? "Today's note" : "Start today's note"}</button> <button className="btn primary" onClick={capture}><Plus size={14} />Capture<kbd>Ctrl N</kbd></button></div></header>
      <div className="scroll"><div className="home">
        <div>
          <div className="quick"><input className="field" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && quick()} placeholder="Add a task and press Enter" aria-label="Quick task" />
            {pv && (pv.dueAt || pv.pri < 4 || pv.tags.length > 0) && <div className="qa-prev"><span className="muted">Will add</span>{pv.dueAt && <span className="chip blue">{dueLabel(pv.dueAt)}</span>}{pv.pri < 4 && <span className={'chip pri' + pv.pri}>P{pv.pri}</span>}{pv.tags.map(t => <span key={t} className="chip">{t}</span>)}</div>}</div>
          {(() => { const doneToday = mine.filter(i => i.type === 'task' && i.status === 'done' && i.updatedAt >= t0).length, totalT = doneToday + open.filter(t => !t.dueAt || t.dueAt < t0 + 86400000).length
            const planned = events.filter(e => !e.allDay && !e.deletedAt && e.start >= t0 && e.start < t0 + 86400000).reduce((n, e) => n + (e.end - e.start) / 60000, 0), cap = +get('voxel-cap', '360')
            const fg = +get('palace-goal-min', '180'), fm = Math.round(w.today / 60000)
            const rows = [{ k: 'Tasks', f: totalT ? doneToday / totalT : 0, color: 'var(--accent)', v: `${doneToday} of ${totalT} done` }, { k: 'Planned', f: planned / cap, color: 'var(--ink-2)', v: `${fmtH(planned * 60000)} of ${fmtH(cap * 60000)}` }, ...(ft.focus ? [{ k: 'Focus', f: fm / fg, color: '#E8743B', v: `${fmtH(fm * 60000)} of ${fmtH(fg * 60000)}` }] : [])]
            return <section className="sec day-rings"><header><span className="eyebrow">Your day</span><button className="secgo" onClick={() => go('planner')}>Open planner</button></header>
              <div className="dr"><Rings size={112} rings={rows.map(r => ({ f: r.f, color: r.color.startsWith('var(') ? getComputedStyle(document.documentElement).getPropertyValue(r.color.slice(4, -1)).trim() || '#4F6BFF' : r.color, label: r.k }))} />
                <ul>{rows.map(r => <li key={r.k}><i style={{ background: r.color }} /><b>{r.k}</b><span>{r.v}</span></li>)}</ul></div></section> })()}
          {ft.goals && syls.length > 0 && <section className="sec"><header><span className="eyebrow">Progress</span><button className="secgo" onClick={() => go('syllabus')}>Open goals</button></header>
            <GoalRings subs={syls.map(({ i }) => ({ id: i.id, title: i.title, sections: sectionsOf(i), color: wings.find(w => w.id === i.wingId)?.color }))} onPick={() => go('syllabus')} /></section>}
          <section className="sec"><header><span className="eyebrow">Today</span><button className="secgo" onClick={() => go('calendar')}>Open calendar</button></header>
            {todayEv.map(e => <button className="row evrow" key={e.id} onClick={() => go('calendar')}><i className="evdot" style={{ background: cals.find(c => c.id === e.calId)?.color ?? 'var(--ink-3)' }} /><div className="tx"><div className="tt">{e.title}</div></div><span className="when">{hm(e.start)} to {hm(e.end)}</span></button>)}
            {!todayEv.length && <div className="muted small" style={{ padding: '10px 2px' }}>Nothing scheduled today.</div>}</section>
          <section className="sec"><header><span className="eyebrow">Up next</span><button className="secgo" onClick={() => go('tasks')}>All tasks</button></header>
            {upnext.map(t => <div className="row" key={t.id} onContextMenu={e => showMenu(e, [{ label: 'Open', run: () => useUI.setState({ sel: t.id, view: 'tasks' }) }, { label: 'Delete', danger: true, run: () => deleteWithUndo(t.id) }])} onClick={() => useUI.setState({ sel: t.id, view: 'tasks' })}>
              <input type="checkbox" aria-label="Complete" onClick={e => e.stopPropagation()} onChange={e => completeTask(repos, t.id, t.title, e.target.closest('.row'), t.status)} />
              <div className="tx"><div className="tt">{t.title}</div>{t.tags.length > 0 && <div className="meta">{t.tags.map(x => <span className="chip" key={x}>{x}</span>)}</div>}</div>
              {t.dueAt && <span className={'chip ' + (isOverdue(t.dueAt, false) ? 'red' : dueLabel(t.dueAt) === 'Today' ? 'blue' : 'gray')}>{dueLabel(t.dueAt)}</span>}</div>)}
            {!upnext.length && <Empty icon={<CheckSquare size={18} />} title="All clear" hint="No open tasks here." />}</section>
          <section className="sec"><header><span className="eyebrow">Recently edited</span><button className="secgo" onClick={() => go('notes')}>All notes</button></header>
            {notes.slice(0, 5).map(n => <div className="row" key={n.id} onContextMenu={e => showMenu(e, [{ label: 'Open', run: () => useUI.getState().open(n.id) }, { label: 'Delete', danger: true, run: () => deleteWithUndo(n.id) }])} onClick={() => useUI.getState().open(n.id)}>
              <div className="tx"><div className="tt">{n.title || 'Untitled'}</div><div className="ex">{excerpt(n.body) || 'Empty note'}</div>{n.tags.length > 0 && <div className="meta">{n.tags.map(x => <span className="chip" key={x}>{x}</span>)}</div>}</div>
              <span className="when">{ago(n.updatedAt)}</span></div>)}
            {!notes.length && <Empty icon={<FileText size={18} />} title="No notes yet" hint="Capture a thought with Ctrl N." />}</section>
        </div>
        <aside>
          {exams.length > 0 && <section className="side-card"><span className="eyebrow">Exams</span><button className="cardgo" onClick={() => go('calendar')}>Calendar</button>
            <div className="exams">{exams.map(x => <button key={x.id} className={'exam' + (x.days <= 3 ? ' soon' : '')} onClick={() => go(x.to)}><div className="et"><b>{x.title}</b><span>{new Date(x.start).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span></div><em>{daysText(x.days)}</em></button>)}</div></section>}
          {ft.goals && syls.length > 0 && <section className="side-card"><span className="eyebrow">Goals</span><button className="cardgo" onClick={() => go('syllabus')}>Open</button>
            <div className="exams">{syls.map(({ i, c }) => <button key={i.id} className="exam" onClick={() => go('syllabus')}><div className="et"><b>{i.title}</b><span>{c.done} of {c.n} topics confident</span></div><em>{c.pct}%</em></button>)}</div></section>}
          {ft.goals && syls.length > 0 && <section className="side-card"><span className="eyebrow">Weekly goal</span><button className="cardgo" onClick={async () => { const v = await askText('Blocks to place this week', String(goal)); const n = parseInt(v || '', 10); if (n > 0) { setWeekGoal(n); setGoal(weekGoal()) } }}>Edit</button>
            <div className="wgoal"><b>{placed}</b><span> of {goal} blocks placed</span></div><div className="wgbar"><i style={{ width: Math.min(100, Math.round(placed / goal * 100)) + '%' }} /></div></section>}
          {ft.focus && <section className="side-card"><span className="eyebrow">This week</span><button className="cardgo" onClick={() => go('focus')}>Focus</button>
            <div className="facts" style={{ marginTop: 12 }}><button className="fact" onClick={() => go('focus')}><b>{fmtH(w.today)}</b><span>Today</span></button><button className="fact" onClick={() => go('focus')}><b>{fmtH(w.week)}</b><span>7 days</span></button><button className="fact" onClick={() => go('focus')}><b>{w.streak}d</b><span>Streak</span></button></div>
            <div className="week">{w.days.map((d, i) => <button key={i} onClick={() => go('focus')} title={new Date(d.a).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }) + ' · ' + fmtH(d.v)} className={'wd' + (d.a === w.todayStart ? ' now' : '')}><span>{'SMTWTFS'[new Date(d.a).getDay()]}</span><div className="bar"><i style={{ height: Math.max(3, (d.v / maxd) * 36) }} /></div><b>{new Date(d.a).getDate()}</b></button>)}</div></section>}
          <section className="side-card"><span className="eyebrow">Tasks</span><button className="cardgo" onClick={() => useUI.getState().goTasks('all')}>All tasks</button>
            <div className="facts" style={{ marginTop: 12 }}><button className="fact" onClick={() => useUI.getState().goTasks('all')}><b>{open.length}</b><span>Open</span></button><button className="fact" onClick={() => useUI.getState().goTasks('today')}><b>{today}</b><span>Due today</span></button><button className="fact" onClick={() => useUI.getState().goTasks('overdue')}><b style={overdue ? { color: 'var(--danger)' } : undefined}>{overdue}</b><span>Overdue</span></button></div></section>
          {pinned.length > 0 && <section className="side-card"><span className="eyebrow">Pinned</span>{pinned.map(n => <div key={n.id} className="row" style={{ padding: '10px 0', borderBottom: 0 }} onClick={() => useUI.getState().open(n.id)}><Pin size={14} color="var(--ink-3)" /><div className="tx"><div className="tt">{n.title}</div></div></div>)}</section>}
          {sample && <div className="tipline">Showing sample content. <button className="btn sm" style={{ marginLeft: 8 }} onClick={async () => { if (await askConfirm('Delete all sample notes, tasks, exams and focus history? Your own content is kept.', 'Clear sample content')) clearSample(repos) }}>Clear sample content</button></div>}
        </aside>
      </div></div>
    </div>
  )
}
