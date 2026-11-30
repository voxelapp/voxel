import { showMenu } from '../ui/ContextMenu'
import { deleteWithUndo } from '../data/trash'
import { completeTask } from '../data/complete'
import { useEffect, useMemo, useState } from 'react'
import { FileText, CheckSquare, Plus, Search } from 'lucide-react'
import { useData, ago, excerpt, dueLabel, isOverdue, inScope } from '../ctx'
import { useUI } from '../store'
import { Item } from '../shared/types'
import { Editor } from './Editor'
import { Empty } from '../ui/Empty'
import { parseTaskInput } from '../data/events'
import { groupTasks, priOf, type TaskView } from '../data/taskorder'

export function Lists({ kind }: { kind: 'note' | 'task' }) {
  const { repos, items, wing, wings } = useData(); const { sel } = useUI(); const [det, setDet] = useState(false)
  const [q, setQ] = useState(''); const [text, setText] = useState(''); const [flt, setFlt] = useState<'all' | 'today' | 'overdue' | 'p1'>(() => { const f = useUI.getState().taskFlt; if (f) useUI.setState({ taskFlt: null }); return f ?? 'all' })
  const isTask = kind === 'task'
  const all = useMemo(() => items.filter(i => i.type === kind && !i.deletedAt && inScope(i.wingId, wing.id)), [items, kind, wing.id])
  const fl = (i: Item) => flt === 'all' || (flt === 'p1' ? i.data?.pri === 1 && i.status !== 'done' : flt === 'today' ? !!i.dueAt && dueLabel(i.dueAt) === 'Today' : !!i.dueAt && isOverdue(i.dueAt, i.status === 'done'))
  const list = all.filter(i => (!isTask || fl(i)) && (!q || (i.title + ' ' + i.body + ' ' + i.tags.join(' ')).toLowerCase().includes(q.toLowerCase())))
  const cur = all.find(i => i.id === sel) ?? null
  const raw = sel ? items.find(i => i.id === sel) : null
  // Auto-pick the first row only when nothing is selected, the selection was deleted, or it left this scope.
  // A selected id missing from the list is usually a just-created item the live query has not delivered yet (wikilink create); wait for it instead of clobbering the selection.
  const gone = !!(sel && raw && raw.deletedAt)
  const outOfScope = !!(sel && raw && !raw.deletedAt && (raw.type !== kind || !inScope(raw.wingId, wing.id)))
  useEffect(() => { if (!cur && list[0] && !q && (!sel || gone || outOfScope)) useUI.setState({ sel: list[0].id }) }, [cur, all.length, wing.id, sel, gone, outOfScope])
  const pv = isTask && text.trim() ? parseTaskInput(text) : null
  const add = async () => { const t = text.trim(); if (!t) return; const it = pv ? await repos.items.create({ type: 'task', title: pv.title, wingId: wing.id || null, dueAt: pv.dueAt, tags: pv.tags, data: pv.pri < 4 ? { pri: pv.pri } : {} }) : await repos.items.create({ type: kind, title: t, wingId: wing.id || null }); setText(''); useUI.setState({ sel: it.id }) }
  const done = list.filter(i => i.status === 'done')
  const live = list.filter(i => i.status !== 'done')
  const [tv, setTv] = useState<TaskView>(() => (localStorage.getItem('voxel-task-view') as TaskView) || 'date'); const setView = (v: TaskView) => { setTv(v); localStorage.setItem('voxel-task-view', v) }
  const groups = groupTasks(live, tv)
  const open = live
  const Row = ({ i }: { i: Item }) => (
    <div className={'row' + (cur?.id === i.id ? ' on' : '')} onContextMenu={e => { useUI.setState({ sel: i.id }); showMenu(e, [
      { label: 'Open', run: () => { useUI.setState({ sel: i.id }); setDet(true) } },
      ...(isTask ? [{ label: i.status === 'done' ? 'Mark not done' : 'Mark done', run: () => i.status === 'done' ? repos.items.update(i.id, { status: 'open' }) : completeTask(repos, i.id, i.title, null as any, i.status) }] : []),
      { label: i.pinned ? 'Unpin' : 'Pin', run: () => repos.items.update(i.id, { pinned: !i.pinned }) },
      { label: 'Copy title', run: () => { void navigator.clipboard?.writeText(i.title || '') } },
      { label: '', sep: true }, { label: 'Move to space', head: true },
      ...wings.filter(w => w.id !== i.wingId).map(w => ({ label: w.name, run: () => repos.items.update(i.id, { wingId: w.id }) })),
      { label: '', sep: true }, { label: 'Delete', danger: true, run: () => deleteWithUndo(i.id) }]) }} onClick={() => { useUI.setState({ sel: i.id }); setDet(true) }} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && (useUI.setState({ sel: i.id }), setDet(true))}>
      {isTask && <input type="checkbox" data-pri={i.data?.pri ?? 4} aria-label="Complete" checked={i.status === 'done'} onClick={e => e.stopPropagation()} onChange={e => e.target.checked ? completeTask(repos, i.id, i.title, e.target.closest('.row'), i.status) : repos.items.update(i.id, { status: 'open' })} />}
      <div className="tx"><div className={'tt' + (i.status === 'done' ? ' done' : '')}>{!wing.id && <i className="sdot" style={{ ['--c' as any]: wings.find(w => w.id === i.wingId)?.color, display: 'inline-block', marginRight: 7, verticalAlign: 'middle' }} />}{i.title || 'Untitled'}</div>
        {!isTask && <div className="ex">{excerpt(i.body) || 'Empty note'}</div>}
        {(i.tags.length > 0 || (isTask && (i.dueAt || priOf(i) < 4))) && <div className="meta">{isTask && priOf(i) < 4 && <span className={'chip pri' + priOf(i)}>P{priOf(i)}</span>}{isTask && i.dueAt && <span className={'chip ' + (isOverdue(i.dueAt, i.status === 'done') ? 'red' : dueLabel(i.dueAt) === 'Today' ? 'blue' : 'gray')}>{dueLabel(i.dueAt)}</span>}{i.tags.slice(0, 3).map(t => <span className="chip" key={t}>{t}</span>)}</div>}</div>
      {!isTask && <span className="when">{ago(i.updatedAt)}</span>}
    </div>)
  return (
    <div className="view">
      <header className="head"><div><h1>{isTask ? 'Tasks' : 'Notes'}</h1><div className="sub">{wing.name} · {isTask ? `${open.length} open` : `${all.length} notes`}</div></div></header>
      <div className={'split' + (det ? ' det' : '')}>
        <section className="pane glass" aria-label={isTask ? 'Task list' : 'Note list'}>
          <div className="pane-h">
            <div style={{ display: 'flex', gap: 8 }}><input className="field" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder={isTask ? 'Add a task and press Enter' : 'New note title'} aria-label="New" />
              <button className="btn primary" style={{ width: 32, padding: 0, justifyContent: 'center' }} onClick={add} aria-label="Add"><Plus size={15} /></button></div>
            <div style={{ position: 'relative' }}><Search size={14} style={{ position: 'absolute', left: 10, top: 9, color: 'var(--ink-3)' }} /><input className="field" style={{ paddingLeft: 30 }} value={q} onChange={e => setQ(e.target.value)} placeholder={'Filter ' + (isTask ? 'tasks' : 'notes')} aria-label="Filter" /></div>
            {pv && (pv.dueAt || pv.pri < 4 || pv.tags.length > 0) && <div className="qa-prev"><span className="muted">Will add</span>{pv.dueAt && <span className="chip blue">{dueLabel(pv.dueAt)}</span>}{pv.pri < 4 && <span className={'chip pri' + pv.pri}>P{pv.pri}</span>}{pv.tags.map(t => <span key={t} className="chip">{t}</span>)}</div>}
            {isTask && <div className="seg sm2 tv" role="group" aria-label="Order tasks"><button className={tv === 'date' ? 'on' : ''} onClick={() => setView('date')}>By date</button><button className={tv === 'priority' ? 'on' : ''} onClick={() => setView('priority')}>By priority</button></div>}
            {isTask && <div className="flt">{([['all', 'All'], ['today', 'Today'], ['overdue', 'Overdue'], ['p1', 'Priority 1']] as const).map(([k, l]) => <button key={k} className={flt === k ? 'on' : ''} onClick={() => setFlt(k)}>{l}</button>)}</div>}
          </div>
          <div className="lst" onKeyDown={e => { if (e.target instanceof HTMLInputElement) return; const k = e.key; if (isTask && cur && /^[1-4]$/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); void repos.items.update(cur.id, { data: { ...(cur.data ?? {}), pri: +k === 4 ? undefined : +k } } as any); return } if (isTask && cur && (k === 'x' || k === 'X') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); void repos.items.update(cur.id, { status: cur.status === 'done' ? 'open' : 'done' } as any); return } if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'j' && k !== 'k') return; e.preventDefault(); const order = isTask ? [...groups.flatMap(([, l]) => l), ...done] : list; const n = order.findIndex(x => x.id === cur?.id); const nx = order[Math.max(0, Math.min(order.length - 1, n + (k === 'ArrowDown' || k === 'j' ? 1 : -1)))]; if (nx) { useUI.setState({ sel: nx.id }); setTimeout(() => (document.querySelector('.lst .row.on') as HTMLElement | null)?.focus(), 0) } }}>
            {isTask ? <>{groups.map(([g, l]) => <div key={g}><div className={"group" + (tv === "priority" ? " gp" + (g.startsWith("P1") ? 1 : g.startsWith("P2") ? 2 : g.startsWith("P3") ? 3 : 4) : "")}>{g} <b>{l.length}</b></div>{l.map(i => <Row key={i.id} i={i} />)}</div>)}{done.length > 0 && <div><div className="group">Completed <b>{done.length}</b></div>{done.map(i => <Row key={i.id} i={i} />)}</div>}</> : list.map(i => <Row key={i.id} i={i} />)}
            {!list.length && <Empty icon={isTask ? <CheckSquare size={24} /> : <FileText size={24} />} title={q ? 'No matches' : isTask && all.length && flt !== 'all' ? (flt === 'today' ? 'Nothing due today' : flt === 'overdue' ? 'Nothing overdue' : 'No priority 1 tasks') : isTask ? 'Nothing to do' : 'No notes yet'} hint={q ? 'Try a different word.' : isTask && all.length && flt !== 'all' ? 'Switch the filter to see everything.' : isTask ? 'Add your first task above.' : 'Type a title above to start your first note.'} />}
          </div>
        </section>
        <section className="pane glass" aria-label="Editor"><button className="btn sm mback" onClick={() => setDet(false)}>&larr; {isTask ? 'Tasks' : 'Notes'}</button>
          {cur ? <Editor key={cur.id} item={cur} /> : <Empty icon={isTask ? <CheckSquare size={24} /> : <FileText size={24} />} title={isTask ? 'Select a task' : 'Select a note'} hint="Pick one on the left, or press Ctrl N to capture something new." />}
        </section>
      </div>
    </div>
  )
}
