import { useMemo, useRef, useState } from 'react'
import { Plus, Trash2, Pencil, Paperclip, TrendingUp, TrendingDown, Minus, CalendarClock, ClipboardCheck, X } from 'lucide-react'
import { inScope, useData } from '../ctx'
import { askConfirm } from '../ui/Ask'
import { Empty } from '../ui/Empty'
import { Select, NumberField, DateField } from '../ui/Controls'
import { UpcomingTests } from './UpcomingTests'
import { Attachments } from './Attachments'
import { addFiles } from '../data/files'
import { showMenu } from '../ui/ContextMenu'
import { pairedIds, PAPER_TYPES, PaperData, SubjectMark, isPaper, dataOf, phase, daysUntil, totalOf, paperPct, hasMarks, insights, pct } from '../data/papers'
import { isTest, score, TestRun } from '../data/tests'
import type { Item } from '../shared/types'

const fmt = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const iso = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1, 9).getTime() }
const QUICK = ['Physics', 'Chemistry', 'Maths', 'Biology', 'English']
const num = (v: string) => v.trim() === '' ? null : Math.max(0, Number(v) || 0)
const daysText = (d: number) => d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : `in ${d} days`

interface Draft { id: string | null; title: string; wingId: string | null; date: string; type: string; subjects: { name: string; score: string; max: string }[]; durationMin: string; rank: string; notes: string; mistakes: string }

export function Papers() {
  const { items, wing, wings, repos } = useData()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const now = Date.now()
  const papers = useMemo(() => items.filter(i => isPaper(i) && inScope(i.wingId, wing.id)), [items, wing.id])
  const timed = useMemo(() => items.filter(i => isTest(i) && inScope(i.wingId, wing.id)), [items, wing.id])
  const up = papers.filter(i => phase(dataOf(i), now) !== 'done').sort((a, b) => dataOf(a).date - dataOf(b).date)
  const upcoming = up.filter(i => phase(dataOf(i), now) === 'upcoming'), awaiting = up.filter(i => phase(dataOf(i), now) === 'awaiting')
  const past = papers.filter(i => phase(dataOf(i), now) === 'done').sort((a, b) => dataOf(b).date - dataOf(a).date)
  const ins = useMemo(() => insights(papers.map(i => ({ title: i.title, p: dataOf(i) }))), [papers])
  const known = useMemo(() => [...new Set([...QUICK, ...papers.flatMap(i => dataOf(i).subjects.map(s => s.name))])].filter(Boolean), [papers])
  const lastMax = (name: string) => { const p = [...papers].filter(i => hasMarks(dataOf(i))).sort((a, b) => dataOf(b).date - dataOf(a).date).flatMap(i => dataOf(i).subjects).find(s => s.name === name); return p ? String(p.max) : '100' }

  const blank = (): Draft => ({ id: null, title: '', wingId: wing.id || null, date: iso(Date.now() + 86400000), type: PAPER_TYPES[0], subjects: [], durationMin: '', rank: '', notes: '', mistakes: '' })
  const edit = (i: Item, marks = false) => { const p = dataOf(i); setFiles([]); setDraft({ id: i.id, title: i.title, wingId: i.wingId ?? null, date: iso(p.date), type: p.type, subjects: p.subjects.map(s => ({ name: s.name, score: s.score === null ? '' : String(s.score), max: String(s.max) })), durationMin: p.durationMin ? String(p.durationMin) : '', rank: p.rank ?? '', notes: p.notes ?? '', mistakes: p.mistakes ?? '' }); if (marks) window.scrollTo?.(0, 0) }
  const save = async () => {
    if (!draft) return
    // A scored row with no subject name becomes "Total" instead of vanishing on save.
    const subjects: SubjectMark[] = draft.subjects.map(s => ({ ...s, name: s.name.trim() || (s.score !== '' && Number(s.max) > 0 ? 'Total' : '') })).filter(s => s.name && Number(s.max) > 0).map(s => ({ name: s.name, score: num(s.score) === null ? null : Math.min(num(s.score)!, Number(s.max)), max: Number(s.max) }))
    const data: PaperData = { kind: 'paper', date: fromIso(draft.date), type: draft.type, subjects, durationMin: Number(draft.durationMin) || undefined, rank: draft.rank.trim() || undefined, notes: draft.notes.trim() || undefined, mistakes: draft.mistakes.trim() || undefined }
    const title = draft.title.trim() || draft.type
    let id = draft.id
    if (id) await repos.items.update(id, { title, wingId: draft.wingId, data: data as any })
    else { const it = await repos.items.create({ type: 'goal', title, wingId: draft.wingId, data: data as any }); id = it.id }
    if (files.length && id) await addFiles(files, id)
    setDraft(null); setFiles([])
  }
  const del = async (i: Item) => { if (await askConfirm('Delete this test and its marks?', 'Delete')) { await repos.items.remove(i.id); for (const id of pairedIds(items, i)) await repos.items.remove(id); if (draft?.id === i.id) setDraft(null) } }
  const set = (p: Partial<Draft>) => setDraft(d => d && { ...d, ...p })
  const setSub = (k: number, p: Partial<Draft['subjects'][0]>) => setDraft(d => d && { ...d, subjects: d.subjects.map((s, j) => j === k ? { ...s, ...p } : s) })
  const fileIn = useRef<HTMLInputElement>(null)

  return (
    <div className="scroll"><div className="syl">
      <div className="pp-top">
        <div className="muted small">{papers.length ? `${upcoming.length} planned · ${past.length} scored${awaiting.length ? ` · ${awaiting.length} awaiting marks` : ''}` : 'Plan tests, enter marks per subject and watch the trend.'}</div>
        <button className="btn primary" onClick={() => { setFiles([]); setDraft(blank()) }}><Plus size={14} />Add test</button>
      </div>

      {draft && <section className="card syc pp-form">
        <div className="syh"><h2>{draft.id ? 'Edit test' : 'Add test'}</h2><button className="iconbtn" aria-label="Close" onClick={() => setDraft(null)}><X size={15} /></button></div>
        <input className="sy-in" autoFocus placeholder="Name, for example Mock test 4 or Unit test: Thermodynamics" value={draft.title} onChange={e => set({ title: e.target.value })} />
        <div className="tgrid">
          <label>Date<DateField label="Date" value={draft.date} onChange={v => set({ date: v })} /></label>
          <label>Type<Select label="Type" value={draft.type} onChange={v => set({ type: v })} options={PAPER_TYPES.map(t => ({ value: t, label: t }))} /></label>
          <label>Subject<Select label="Subject" value={draft.wingId ?? ''} onChange={v => set({ wingId: v || null })} options={wings.map(x => ({ value: x.id, label: x.name }))} /></label>
          <label>Minutes (optional)<NumberField min={0} value={draft.durationMin} onChange={v => set({ durationMin: v })} /></label>
        </div>
        <div className="pp-sub-h"><b>Subjects</b><span className="muted small">Leave marks empty for a test that has not happened yet</span></div>
        {draft.subjects.map((s, k) => <div className="pp-row" key={k}>
          <input placeholder="Subject" value={s.name} onChange={e => setSub(k, { name: e.target.value })} />
          <NumberField min={0} placeholder="Marks" label="Marks scored" value={s.score} onChange={v => setSub(k, { score: v })} />
          <span className="muted">/</span>
          <NumberField min={1} placeholder="Out of" label="Maximum marks" value={s.max} onChange={v => setSub(k, { max: v })} />
          <button className="iconbtn" aria-label="Remove subject" onClick={() => setDraft(d => d && { ...d, subjects: d.subjects.filter((_, j) => j !== k) })}><X size={14} /></button></div>)}
        <div className="pp-chips">{known.filter(n => !draft.subjects.some(s => s.name === n)).slice(0, 8).map(n => <button key={n} className="chip" onClick={() => setDraft(d => d && { ...d, subjects: [...d.subjects, { name: n, score: '', max: lastMax(n) }] })}>+ {n}</button>)}
          <button className="chip" onClick={() => setDraft(d => d && { ...d, subjects: [...d.subjects, { name: '', score: '', max: '100' }] })}>+ Other</button></div>
        <div className="tgrid">
          <label>Rank or percentile (optional)<input value={draft.rank} onChange={e => set({ rank: e.target.value })} placeholder="e.g. 12 of 240" /></label>
        </div>
        <textarea className="sy-in pp-ta" rows={2} placeholder="Notes: what went well, how the paper felt" value={draft.notes} onChange={e => set({ notes: e.target.value })} />
        <textarea className="sy-in pp-ta" rows={2} placeholder="Mistakes to fix: topics or question numbers to revisit" value={draft.mistakes} onChange={e => set({ mistakes: e.target.value })} />
        {draft.id ? <Attachments itemId={draft.id} hint="Attach the question paper or your answer sheet here." /> : <div className="pp-att"><button className="btn sm" onClick={() => fileIn.current?.click()}><Paperclip size={13} />Attach question paper</button>
          <input ref={fileIn} type="file" multiple hidden accept=".pdf,image/*,.doc,.docx,.txt" onChange={e => { const add = [...(e.target.files ?? [])]; setFiles(f => [...f, ...add]); e.target.value = '' }} />
          {files.map((f, k) => <span className="chip" key={k}>{f.name}<button className="iconbtn" aria-label="Remove file" onClick={() => setFiles(files.filter((_, j) => j !== k))}><X size={11} /></button></span>)}</div>}
        <div className="sy-foot"><span className="muted small">{(() => { const s = draft.subjects.filter(x => x.score !== '' && Number(x.max) > 0); const a = s.reduce((n, x) => n + Number(x.score), 0), b = s.reduce((n, x) => n + Number(x.max), 0); return b ? `Total ${a} of ${b} (${pct(a, b)}%)` : '' })()}</span>
          <button className="btn primary" onClick={save}>{draft.id ? 'Save' : 'Add test'}</button></div>
      </section>}

      {awaiting.length > 0 && <section className="card syc"><h2>Awaiting marks</h2><div className="muted small">These have happened. Enter the marks to add them to your trend.</div>
        {awaiting.map(i => <Row key={i.id} i={i} wings={wings} now={now} onEdit={() => edit(i, true)} onDel={() => del(i)} cta="Enter marks" open={open === i.id} toggle={() => setOpen(open === i.id ? null : i.id)} />)}</section>}

      <UpcomingTests />
      {upcoming.length > 0 && <section className="card syc"><h2>Logged tests</h2>
        {upcoming.map(i => <Row key={i.id} i={i} wings={wings} now={now} onEdit={() => edit(i)} onDel={() => del(i)} open={open === i.id} toggle={() => setOpen(open === i.id ? null : i.id)} />)}
        {!upcoming.length && <Empty icon={<CalendarClock size={18} />} title="Nothing scheduled" hint="Add a test with a date and it will count down here." />}</section>}

      {ins.count > 0 && <Insights ins={ins} />}

      <section className="card syc"><h2>Past tests</h2>
        {past.map(i => <Row key={i.id} i={i} wings={wings} now={now} onEdit={() => edit(i)} onDel={() => del(i)} open={open === i.id} toggle={() => setOpen(open === i.id ? null : i.id)} />)}
        {timed.sort((a, b) => (b.data as TestRun).startedAt - (a.data as TestRun).startedAt).map(i => { const r = i.data as TestRun, s = score(r); return <div className="th" key={i.id}>
          <div><b>{i.title}</b><div className="muted small">{fmt(r.startedAt)} · Timed practice · {s.attempted} of {r.total} attempted · {s.accuracy}% accuracy</div></div>
          <div className="thr"><b>{s.marks}</b><span className="muted small">of {s.max}</span><button className="iconbtn" aria-label="Delete" onClick={async () => { if (await askConfirm('Delete this result?', 'Delete')) { repos.items.remove(i.id); pairedIds(items, i).forEach(id => repos.items.remove(id)) } }}><Trash2 size={14} /></button></div></div> })}
        {!past.length && !timed.length && <Empty icon={<ClipboardCheck size={18} />} title="No scored tests yet" hint="Enter marks for a test, or run a timed practice paper." />}</section>
    </div></div>
  )
}

function Row({ i, wings, now, onEdit, onDel, cta, open, toggle }: { i: Item; wings: { id: string; name: string }[]; now: number; onEdit: () => void; onDel: () => void; cta?: string; open: boolean; toggle: () => void }) {
  const p = dataOf(i), ph = phase(p, now), d = daysUntil(p, now), t = totalOf(p), done = hasMarks(p)
  return <div className="pp-item" onContextMenu={e => showMenu(e, [{ label: open ? 'Collapse' : 'Open', run: toggle }, { label: cta || 'Edit', run: onEdit }, { label: '', sep: true }, { label: 'Delete', danger: true, run: onDel }])}>
    <div className="th pp-head" role="button" tabIndex={0} onClick={toggle} onKeyDown={e => e.key === 'Enter' && toggle()}>
      <div><b>{i.title}</b><div className="muted small">{fmt(p.date)} · {p.type} · {wings.find(w => w.id === i.wingId)?.name ?? 'General'}{p.rank ? ` · Rank ${p.rank}` : ''}</div>
        {done && <div className="pp-chips ro">{p.subjects.map(s => <span key={s.name} className="chip ro">{s.name} <b>{s.score}</b>/{s.max}</span>)}</div>}</div>
      <div className="thr">
        {done ? <><b>{t.score}</b><span className="muted small">of {t.max} · {paperPct(p)}%</span></>
          : ph === 'upcoming' ? <span className={'pp-days' + (d <= 3 ? ' soon' : '')}>{daysText(d)}</span>
          : <button className="btn sm" onClick={e => { e.stopPropagation(); onEdit() }}>{cta ?? 'Enter marks'}</button>}
      </div></div>
    {open && <div className="pp-more">
      {p.subjects.length > 0 && done && <div className="pp-bars">{p.subjects.map(s => <div key={s.name} className="pp-bar"><span>{s.name}</span><div className="track"><i style={{ width: pct(s.score ?? 0, s.max) + '%' }} /></div><b>{pct(s.score ?? 0, s.max)}%</b></div>)}</div>}
      {p.notes && <div className="pp-note"><span className="muted small">Notes</span><div>{p.notes}</div></div>}
      {p.mistakes && <div className="pp-note"><span className="muted small">Mistakes to fix</span><div>{p.mistakes}</div></div>}
      <Attachments itemId={i.id} hint="Attach the question paper or your answer sheet here." />
      <div className="pp-acts"><button className="btn sm" onClick={onEdit}><Pencil size={12} />{done ? 'Edit' : 'Edit or add marks'}</button><button className="btn sm" onClick={onDel}><Trash2 size={12} />Delete</button></div>
    </div>}
  </div>
}

function Spark({ pts }: { pts: number[] }) {
  const W = 720, H = 96, P = 10, n = pts.length
  const lo = Math.max(0, Math.floor(Math.min(...pts) / 10) * 10 - 5), hi = Math.min(100, Math.ceil(Math.max(...pts) / 10) * 10 + 5), span = Math.max(10, hi - lo)
  const x = (k: number) => n === 1 ? W / 2 : P + k * (W - 2 * P) / (n - 1), y = (v: number) => H - P - ((v - lo) / span) * (H - 2 * P)
  return <svg viewBox={`0 0 ${W} ${H}`} className="pp-spark" role="img" aria-label="Score trend">
    {lo < 50 && hi > 50 && <line x1={P} x2={W - P} y1={y(50)} y2={y(50)} className="g" />}
    {n > 1 && <polyline points={pts.map((v, k) => `${x(k)},${y(v)}`).join(' ')} className="l" />}
    {pts.map((v, k) => <circle key={k} cx={x(k)} cy={y(v)} r={k === n - 1 ? 3.5 : 2.5} className={k === n - 1 ? 'c on' : 'c'} />)}</svg>
}
const Trend = ({ v }: { v: number }) => v > 1 ? <span className="pp-tr up"><TrendingUp size={13} />+{v}</span> : v < -1 ? <span className="pp-tr dn"><TrendingDown size={13} />{v}</span> : <span className="pp-tr"><Minus size={13} />steady</span>

function Insights({ ins }: { ins: ReturnType<typeof insights> }) {
  return <section className="card syc"><h2>Insights</h2>
    <div className="tres pp-kpi"><div><b>{ins.avg}%</b><span>Average</span></div><div><b>{ins.best?.pct ?? 0}%</b><span>Best</span></div><div><b>{ins.series[ins.series.length - 1].pct}%</b><span>Latest</span></div><div><b>{ins.delta > 0 ? '+' : ''}{ins.delta}</b><span>Recent change</span></div></div>
    <div className="pp-sp"><Spark pts={ins.series.map(s => s.pct)} /><div className="muted small">Total score per test, oldest to latest, scaled to your range ({ins.count} {ins.count === 1 ? 'test' : 'tests'})</div></div>
    {ins.subjects.length > 0 && <div className="pp-bars big">{ins.subjects.map(s => <div key={s.name} className="pp-bar"><span>{s.name}</span><div className="track"><i style={{ width: s.avg + '%' }} /></div><b>{s.avg}%</b><Trend v={s.trend} /></div>)}</div>}
    {ins.weakest && <div className="pp-weak">Weakest subject: <b>{ins.weakest.name}</b> at {ins.weakest.avg}% average{ins.weakest.trend > 1 ? ', and improving' : ins.weakest.trend < -1 ? ', and slipping' : ''}. Start your next revision block there.</div>}
  </section>
}
