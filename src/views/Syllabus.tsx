import { useMemo, useState } from 'react'
import { Plus, ListChecks, Trash2, ChevronDown, ChevronRight, X } from 'lucide-react'
import { useData, inScope } from '../ctx'
import { askText, askConfirm } from '../ui/Ask'
import { Empty } from '../ui/Empty'
import { GoalRings } from '../ui/GoalRings'
import { isSyllabus, sectionsOf, counts, withLevel, parseOutline, newId, newSyllabusData, LEVELS, Section, SyllabusData } from '../data/syllabus'
import type { Item } from '../shared/types'
import PRESETS from '../data/presets.json'
import { ExamOverview, ExamDetail, AddExam, useExamMigration } from './Exams'
import { isStandalone } from '../data/examgoal'

export function SyllabusView() {
  const { items, wing, repos } = useData()
  const list = useMemo(() => items.filter(i => isStandalone(i) && inScope(i.wingId, wing.id)).sort((a, b) => a.createdAt - b.createdAt), [items, wing.id])
  const [adding, setAdding] = useState(false), [addEx, setAddEx] = useState(false), [open, setOpen] = useState<string | null>(() => localStorage.getItem('voxel-exam-open'))
  const go = (id: string | null) => { setOpen(id); if (id) localStorage.setItem('voxel-exam-open', id); else localStorage.removeItem('voxel-exam-open') }
  useExamMigration()
  return (
    <div className="view">
      <header className="head"><div><h1>Goals</h1><div className="sub">{open ? 'Goal overview' : 'Exams, projects, habits and plans. Each goal keeps its parts, steps, dates and focus time together'}</div></div>
        <div className="act">{!open && <button className="btn" onClick={() => setAdding(true)}><Plus size={14} />Custom syllabus</button>}<button className="btn primary" onClick={() => setAddEx(true)}><Plus size={14} />Add goal</button></div></header>
      <div className="scroll"><div className="syl">
        {addEx && <AddExam onClose={() => setAddEx(false)} onDone={id => { setAddEx(false); go(id) }} />}
        {open ? <ExamDetail id={open} onBack={() => go(null)} /> : <>
          <ExamOverview onOpen={go} onAdd={() => setAddEx(true)} slim={list.length > 0} />
          {(list.length > 0 || adding) && <div className="ex-sep"><span>Other syllabi</span></div>}
          {list.map(s => <SyllabusCard key={s.id} item={s} />)}
          {adding && <AddSyllabus onClose={() => setAdding(false)} onCreate={async (title, secs, source) => { await repos.items.create({ type: 'goal', title, wingId: wing.id || null, data: newSyllabusData(secs, source) as any }); setAdding(false) }} />}</>}
      </div></div>
    </div>
  )
}

export function SyllabusCard({ item, bare }: { item: Item; bare?: boolean }) {
  const { repos } = useData()
  const secs = sectionsOf(item), c = counts(secs)
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const save = (next: Section[]) => repos.items.update(item.id, { data: { ...(item.data as SyllabusData), sections: next } as any })
  const setLevel = (sid: string, tid: string) => save(secs.map(s => s.id !== sid ? s : { ...s, topics: s.topics.map(t => t.id === tid ? withLevel(t) : t) }))
  const addTopic = async (sid: string) => { const t = await askText('Topic name', '', 'Add'); if (t?.trim()) save(secs.map(s => s.id === sid ? { ...s, topics: [...s.topics, { id: newId(), t: t.trim(), s: 0 }] } : s)) }
  const delTopic = (sid: string, tid: string) => save(secs.map(s => s.id === sid ? { ...s, topics: s.topics.filter(t => t.id !== tid) } : s))
  const rename = async (sid: string, tid: string, cur: string) => { const t = await askText('Rename topic', cur); if (t?.trim()) save(secs.map(s => s.id === sid ? { ...s, topics: s.topics.map(x => x.id === tid ? { ...x, t: t.trim() } : x) } : s)) }
  const addSection = async () => { const n = await askText('Section name', '', 'Add'); if (n?.trim()) save([...secs, { id: newId(), name: n.trim(), topics: [] }]) }
  const del = async () => { if (await askConfirm(`Delete "${item.title}"?`, 'Delete')) repos.items.update(item.id, { deletedAt: Date.now() }) }
  const src = (item.data as SyllabusData).source
  return <section className={'card syc' + (bare ? ' bare' : '')}>
    {!bare && <><div className="syh"><div><h2>{item.title}</h2><div className="muted small">{c.done} of {c.n} confident{c.learning ? ` · ${c.learning} in progress` : ''}{src ? <> · Source: <a className="lnk" href={src.url} target="_blank" rel="noreferrer">{src.name}</a>, checked {src.date}</> : null}</div></div>
      <div className="syr"><b>{c.pct}%</b><button className="iconbtn" aria-label="Delete syllabus" onClick={del}><Trash2 size={15} /></button></div></div>
    <div className="sybar"><i className="d" style={{ width: c.pct + '%' }} /><i className="l" style={{ width: Math.max(0, c.started - c.pct) + '%' }} /></div></>}
    {secs.map(s => { const sc = counts([s]), shut = open[s.id] === false
      return <div className="sys" key={s.id}>
        <button className="sysh" onClick={() => setOpen(o => ({ ...o, [s.id]: shut }))}>{shut ? <ChevronRight size={14} /> : <ChevronDown size={14} />}<span>{s.name}</span><em>{sc.done}/{sc.n}</em></button>
        {!shut && <div className="syt">{s.topics.map(t => <div className="sytr" key={t.id}>
          <button className={'lv l' + t.s} title={LEVELS[t.s]} aria-label={`${t.t}: ${LEVELS[t.s]}`} onClick={() => setLevel(s.id, t.id)} />
          <span className={t.s === 2 ? 'dn' : ''} onDoubleClick={() => rename(s.id, t.id, t.t)}>{t.t}</span>
          <button className="iconbtn x" aria-label="Remove topic" onClick={() => delTopic(s.id, t.id)}><X size={13} /></button></div>)}
          <button className="linkbtn" onClick={() => addTopic(s.id)}>+ Add topic</button></div>}
      </div> })}
    <button className="linkbtn" onClick={addSection}>+ Add section</button>
  </section>
}

export function AddSyllabus({ onClose, onCreate }: { onClose: () => void; onCreate: (title: string, s: Section[], source?: SyllabusData['source']) => void }) {
  const [title, setTitle] = useState(''), [text, setText] = useState(''), [pre, setPre] = useState<(typeof PRESETS)[number] | null>(null)
  const secs = pre ? pre.sections.map(s => ({ id: newId(), name: s.name, topics: s.topics.map(t => ({ id: newId(), t, s: 0 as const })) })) : parseOutline(text), n = counts(secs).n
  const pick = (p: (typeof PRESETS)[number] | null) => { setPre(p); if (p) setTitle(p.name) }
  return <section className="card syc"><h2>New syllabus</h2>
    <div className="muted small" style={{ marginTop: 8 }}>Start from an official syllabus, or paste your own below</div>
    <div className="presets">{PRESETS.map(p => <button key={p.id} className={'chip pbtn' + (pre?.id === p.id ? ' on' : '')} onClick={() => pick(pre?.id === p.id ? null : p)}>{p.name}</button>)}</div>
    {pre && <div className="muted small">Source: <a className="lnk" href={pre.source.url} target="_blank" rel="noreferrer">{pre.source.name}</a>, checked {pre.source.date}. Check it against your own school or exam notice.</div>}
    <input className="sy-in" placeholder="Name, for example Biology Unit Plan" value={title} onChange={e => setTitle(e.target.value)} autoFocus />
    <textarea className="sy-ta" disabled={!!pre} placeholder={'Paste your outline. Lines starting with # are sections, other lines are topics:\n\n# Cell biology\n- Membranes\n- Respiration\n# Genetics\n- Inheritance'} value={text} onChange={e => setText(e.target.value)} />
    <div className="sy-foot"><span className="muted small">{n ? `${secs.length} sections, ${n} topics` : 'Nothing parsed yet'}</span>
      <div><button className="btn" onClick={onClose}>Cancel</button> <button className="btn primary" disabled={!title.trim() || !n} onClick={() => onCreate(title.trim(), secs, pre?.source)}>Create</button></div></div></section>
}
