import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, ChevronLeft, Trash2, CalendarDays, Target, X } from 'lucide-react'
import { useData } from '../ctx'
import { useEvents } from '../data/events'
import { useEntries, fmtH } from '../data/time'
import { useUI } from '../store'
import { askConfirm } from '../ui/Ask'
import { counts, sectionsOf, newSyllabusData, parseOutline, newId, type Section } from '../data/syllabus'
import { EXAM_PRESETS, GOAL_TEMPLATES, isExam, examData, subjectsOf, examCounts, examDate, linkedTests, focusMs, pace, daysTo, planMigration, type ExamData } from '../data/examgoal'
import { SyllabusCard } from './Syllabus'
import type { Item, Wing } from '../shared/types'

const iso = (t?: number | null) => { if (!t) return ''; const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
const fromIso = (v: string) => { if (!v) return null; const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime() }
const nice = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const wingFor = (name: string, wings: Wing[]) => wings.find(w => w.name.toLowerCase() === name.toLowerCase() || (name === 'Mathematics' && /^math/i.test(w.name)))?.id ?? null
const left = (d: number | null) => d == null ? 'No date set' : d < 0 ? 'Done' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d + ' days'

/** Turns the old separate CBSE and JEE syllabi into one exam each. Topic data is moved, never rewritten, so progress stays. Runs once per device and only when something needs it. */
export function useExamMigration() {
  const { items, repos, wings } = useData(); const busy = useRef(false)
  useEffect(() => {
    if (busy.current) return
    const plan = planMigration(items); if (!plan.length) return
    busy.current = true
    void (async () => {
      for (const p of plan) {
        const preset = EXAM_PRESETS.find(x => x.id === (p.preset === 'jee-main-legacy' ? 'jee-main' : p.preset))!
        const subs: ExamData['subjects'] = []
        const exam = await repos.items.create({ type: 'goal', title: preset.name, wingId: null, data: { kind: 'exam', date: null, match: preset.match, subjects: [] } as any })
        if (p.preset === 'jee-main-legacy') {
          const old = items.find(i => i.id === p.subjectIds[0])!
          for (const sec of sectionsOf(old)) { const it = await repos.items.create({ type: 'goal', title: sec.name, wingId: null, data: { ...(old.data as any), examId: exam.id, sections: [sec] } as any }); subs.push({ id: it.id, wingId: wingFor(sec.name, wings) }) }
          await repos.items.update(old.id, { deletedAt: Date.now() } as any)
        } else for (const id of p.subjectIds) {
          const it = items.find(i => i.id === id)!; const name = it.title.replace(/^CBSE Class XII (\w+).*$/, '$1').replace('Mathematics', 'Mathematics')
          await repos.items.update(id, { title: name, data: { ...(it.data as any), examId: exam.id } } as any); subs.push({ id, wingId: it.wingId ?? wingFor(name, wings) })
        }
        await repos.items.update(exam.id, { data: { ...(exam.data as any), subjects: subs } } as any)
      }
    })()
  }, [items.length])
}

function Bar({ c, thin }: { c: ReturnType<typeof counts>; thin?: boolean }) {
  return <div className={'ex-bar' + (thin ? ' thin' : '')}><i className="d" style={{ width: c.pct + '%' }} /><i className="l" style={{ width: Math.max(0, c.started - c.pct) + '%' }} /></div>
}

export function ExamOverview({ onOpen, onAdd, slim }: { onOpen: (id: string) => void; onAdd: () => void; slim?: boolean }) {
  const { items } = useData(); const { events } = useEvents()
  const exams = items.filter(isExam).sort((a, b) => a.createdAt - b.createdAt)
  if (!exams.length) return <div className={slim ? "ex-empty slim" : "ex-empty"}><Target size={20} /><div><b>No goals yet</b><span>A goal holds its date, its parts and steps, linked tests and your focus time in one place. Start from an exam or a ready-made plan.</span></div><button className="btn primary" onClick={onAdd}><Plus size={14} />Add goal</button></div>
  return <div className="ex-list">{exams.map(e => {
    const subs = subjectsOf(e, items), c = examCounts(e, items), d = examDate(e, events), dl = d ? daysTo(d) : null
    return <button key={e.id} className="ex-card" onClick={() => onOpen(e.id)}>
      <div className="ex-ch"><div><h2>{e.title}</h2><span>{subs.length} {subs.length === 1 ? 'part' : 'parts'} · {c.n} steps · {c.done} done</span></div>
        <div className="ex-cd"><b>{dl == null ? '' : dl < 0 ? 'Done' : dl}</b><small>{dl == null ? 'No date set' : dl < 0 ? nice(d!) : dl === 1 ? 'day left' : 'days left'}</small></div></div>
      <Bar c={c} />
      <div className="ex-subs">{subs.map(s => { const sc = counts(sectionsOf(s.item)); return <div key={s.item.id}><span>{s.item.title}</span><Bar c={sc} thin /><em>{sc.pct}%</em></div> })}</div>
    </button>
  })}</div>
}

export function ExamDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const { items, repos, wings } = useData(); const { events } = useEvents(); const entries = useEntries()
  const exam = items.find(i => i.id === id && isExam(i)); const [sel, setSel] = useState<string | null>(null)
  const [newName, setNewName] = useState(''); const [paste, setPaste] = useState(false), [text, setText] = useState('')
  const subs = exam ? subjectsOf(exam, items) : []
  const cur = subs.find(s => s.item.id === sel) ?? subs[0]
  useEffect(() => { if (!exam) onBack() }, [exam])
  if (!exam) return null
  const data = examData(exam), c = examCounts(exam, items), d = examDate(exam, events), dl = d ? daysTo(d) : null, tests = linkedTests(exam, events)
  const wk = Date.now() - 7 * 86400000
  const patch = (p: Partial<ExamData>) => repos.items.update(exam.id, { data: { ...data, ...p } } as any)
  const patchSub = (sid: string, p: Partial<ExamData['subjects'][number]>) => patch({ subjects: data.subjects.map(s => s.id === sid ? { ...s, ...p } : s) })
  const addSubject = async (name: string, secs: Section[] = []) => { const it = await repos.items.create({ type: 'goal', title: name, wingId: null, data: { ...newSyllabusData(secs), examId: exam.id } as any }); await patch({ subjects: [...data.subjects, { id: it.id, wingId: wingFor(name, wings) }] }); setSel(it.id) }
  const del = async () => { if (await askConfirm(`Delete "${exam.title}" and all its subjects?`, 'Delete')) { subs.forEach(s => repos.items.update(s.item.id, { deletedAt: Date.now() } as any)); repos.items.update(exam.id, { deletedAt: Date.now() } as any) } }
  const rm = async (sid: string) => { const it = items.find(i => i.id === sid); if (it && await askConfirm(`Remove ${it.title} from this exam?`, 'Remove')) { await patch({ subjects: data.subjects.filter(s => s.id !== sid) }); repos.items.update(sid, { deletedAt: Date.now() } as any); setSel(null) } }
  const totalFocus = subs.reduce((a, s) => a + focusMs(entries, s.ref.wingId), 0), weekFocus = subs.reduce((a, s) => a + focusMs(entries, s.ref.wingId, wk), 0)
  return <div className="ex">
    <button className="linkbtn ex-back" onClick={onBack}><ChevronLeft size={14} />All goals</button>
    <header className="ex-h"><div><h2>{exam.title}</h2><span className="muted small">{subs.length} {subs.length === 1 ? 'part' : 'parts'} · {c.n} steps · {c.done} done{c.learning ? ` · ${c.learning} in progress` : ''}</span></div>
      <button className="iconbtn" aria-label="Delete goal" onClick={del}><Trash2 size={15} /></button></header>
    <div className="ex-stats">
      <div><small>Countdown</small><b>{dl == null ? '-' : dl < 0 ? 'Done' : dl}</b><span>{dl == null ? 'Set a date below' : dl < 0 ? nice(d!) : (dl === 1 ? 'day' : 'days') + ' · ' + nice(d!)}</span></div>
      <div><small>Progress</small><b>{c.pct}%</b><span>{c.done} of {c.n} done</span></div>
      <div><small>Focus this week</small><b>{fmtH(weekFocus)}</b><span>{fmtH(totalFocus)} in total</span></div>
      <div><small>Next test</small><b>{tests[0] ? left(daysTo(tests[0].start)) : '-'}</b><span>{tests[0] ? tests[0].title : 'No linked tests'}</span></div></div>
    <Bar c={c} />
    <div className="ex-set"><label>Goal date<input type="date" value={iso(data.date)} onChange={e => patch({ date: fromIso(e.target.value) })} /></label>
      <label>Calendar events whose title has<input value={data.match ?? ''} placeholder="e.g. mock|final" onChange={e => patch({ match: e.target.value })} /></label>
      {data.date == null && d != null && <span className="muted small">Using the first linked test, {nice(d)}.</span>}</div>
    <div className="ex-sep"><span>Parts</span></div>
    <div className="ex-tabs" role="tablist">{subs.map(s => { const sc = counts(sectionsOf(s.item)); return <button key={s.item.id} role="tab" aria-selected={cur?.item.id === s.item.id} className={cur?.item.id === s.item.id ? 'on' : ''} onClick={() => setSel(s.item.id)}><span>{s.item.title}</span><em>{sc.pct}%</em></button> })}
      <span className="ex-add"><input placeholder="Add part" value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && newName.trim()) { void addSubject(newName.trim()); setNewName('') } }} /><button className="iconbtn" aria-label="Add part" disabled={!newName.trim()} onClick={() => { void addSubject(newName.trim()); setNewName('') }}><Plus size={14} /></button></span></div>
    {cur && <SubjectBody key={cur.item.id} item={cur.item} ref_={cur.ref} wings={wings} focusWeek={focusMs(entries, cur.ref.wingId, wk)} focusAll={focusMs(entries, cur.ref.wingId)} onPatch={p => patchSub(cur.item.id, p)} onRemove={() => rm(cur.item.id)} />}
    {!subs.length && <div className="muted small">Add a part above, then its steps.</div>}
    {tests.length > 0 && <><div className="ex-sep"><span>Linked tests</span></div><div className="ex-tests">{tests.slice(0, 8).map(t => <button key={t.id} onClick={() => useUI.setState({ calFocus: { id: t.id, start: t.start }, view: 'calendar' })}><b>{t.title}</b><span>{nice(t.start)}</span><em>{left(daysTo(t.start))}</em><CalendarDays size={13} /></button>)}</div></>}
    <span hidden>{String(paste)}{text}</span>
  </div>
}

function SubjectBody({ item, ref_, wings, focusWeek, focusAll, onPatch, onRemove }: { item: Item; ref_: ExamData['subjects'][number]; wings: Wing[]; focusWeek: number; focusAll: number; onPatch: (p: Partial<ExamData['subjects'][number]>) => void; onRemove: () => void }) {
  const { repos } = useData(); const c = counts(sectionsOf(item)); const remaining = c.n - c.done
  const pc = ref_.target ? pace(remaining, ref_.target) : null; const [paste, setPaste] = useState(false), [text, setText] = useState('')
  const merge = async () => { const add = parseOutline(text); if (!add.length) return; await repos.items.update(item.id, { data: { ...(item.data as any), sections: [...sectionsOf(item), ...add.map(s => ({ ...s, id: newId() }))] } } as any); setText(''); setPaste(false) }
  return <div className="ex-sub">
    <div className="ex-sm"><label>Target date<input type="date" value={iso(ref_.target)} onChange={e => onPatch({ target: fromIso(e.target.value) })} /></label>
      <label>Focus time from space<select value={ref_.wingId ?? ''} onChange={e => onPatch({ wingId: e.target.value || null })}><option value="">None</option>{wings.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
      <span className="ex-sf"><b>{fmtH(focusWeek)}</b><small>this week</small></span><span className="ex-sf"><b>{fmtH(focusAll)}</b><small>all time</small></span>
      <button className="iconbtn" aria-label="Remove part" title="Remove part" onClick={onRemove}><X size={14} /></button></div>
    {ref_.target ? <div className="muted small">{pc == null ? 'Target date has passed.' : remaining ? `${remaining} steps left, about ${pc} a week to finish by ${nice(ref_.target)}.` : 'All steps done.'}</div> : null}
    {!c.n && !paste && <div className="ex-nochap"><span>No steps yet.</span><button className="btn sm" onClick={() => setPaste(true)}>Paste outline</button></div>}
    {paste && <div className="ex-paste"><textarea placeholder={'# Unit name\n- Chapter\n- Chapter'} value={text} onChange={e => setText(e.target.value)} /><div><button className="btn sm" onClick={() => setPaste(false)}>Cancel</button> <button className="btn sm primary" onClick={merge}>Add</button></div></div>}
    {c.n > 0 && <SyllabusCard item={item} bare />}
  </div>
}

export function AddExam({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const { repos, wings } = useData(); const [name, setName] = useState('')
  const mk = async (title: string, match: string, subjects: { name: string; sections: Section[]; source?: any }[]) => {
    const exam = await repos.items.create({ type: 'goal', title, wingId: null, data: { kind: 'exam', date: null, match, subjects: [] } as any })
    const subs: ExamData['subjects'] = []
    for (const s of subjects) { const secs = s.sections.map(x => ({ id: newId(), name: x.name, topics: x.topics.map((t: any) => ({ id: newId(), t: typeof t === 'string' ? t : t.t, s: 0 as const })) })); const it = await repos.items.create({ type: 'goal', title: s.name, wingId: null, data: { ...newSyllabusData(secs, s.source), examId: exam.id } as any }); subs.push({ id: it.id, wingId: wingFor(s.name, wings) }) }
    await repos.items.update(exam.id, { data: { ...(exam.data as any), subjects: subs } } as any); onDone(exam.id)
  }
  return <section className="card syc ex-new"><div className="syh"><h2>Add a goal</h2><button className="iconbtn" aria-label="Close" onClick={onClose}><X size={15} /></button></div>
    <div className="muted small">Pick an exam or a ready-made goal. Its parts and steps come with it, and you can change any of them.</div>
    <div className="ex-pre">{EXAM_PRESETS.map(p => <button key={p.id} onClick={() => mk(p.name, p.match, p.subjects as any)}><b>{p.name}</b><span>{p.blurb}</span></button>)}</div>
    {[...new Set(GOAL_TEMPLATES.map(t => t.group))].map(g => <div key={g} className="ex-grp"><div className="ex-gh">{g}</div><div className="ex-pre">{GOAL_TEMPLATES.filter(t => t.group === g).map(t => <button key={t.id} onClick={() => mk(t.name, '', t.subjects as any)}><b>{t.name}</b><span>{t.blurb}</span></button>)}</div></div>)}
    <div className="ex-cust"><input className="sy-in" placeholder="Or name your own goal, for example BITS Law 2027" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && name.trim() && mk(name.trim(), '', [])} />
      <button className="btn primary" disabled={!name.trim()} onClick={() => mk(name.trim(), '', [])}>Create</button></div></section>
}
