import { useEffect, useMemo, useState } from 'react'
import { ClipboardCheck, Trash2 } from 'lucide-react'
import { inScope, useData } from '../ctx'
import { askConfirm } from '../ui/Ask'
import { Empty } from '../ui/Empty'
import { Select, NumberField } from '../ui/Controls'
import { Papers } from './Papers'
import { isTest, newRun, newPaperRun, sectionScores, sectionIndex, toPaperData, Section, score, cycleMark, slowest, remaining, mmss, TestRun } from '../data/tests'

const KEY = 'voxel.test.run'
const load = (): { run: TestRun; q: number; qAt: number; wingId: string | null } | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } }

export function TestsView() {
  const [tab, setTab] = useState<'track' | 'practice'>(() => load() ? 'practice' : 'track')
  if (tab === 'practice') return <Practice back={() => setTab('track')} />
  return <div className="view"><header className="head"><div><h1>Tests</h1><div className="sub">Upcoming, past, marks by subject and trends</div></div><div className="act"><div className="seg"><button className="on">Tracker</button><button onClick={() => setTab('practice')}>Timed practice</button></div></div></header><Papers /></div>
}

function Practice({ back }: { back: (() => void) | null }) {
  const { items, wing, wings, repos } = useData()
  const [live, setLive] = useState(load)
  const [done, setDone] = useState<TestRun | null>(null)
  const past = useMemo(() => items.filter(i => isTest(i) && inScope(i.wingId, wing.id)).sort((a, b) => (b.data as TestRun).startedAt - (a.data as TestRun).startedAt), [items])
  const save = (l: typeof live) => { setLive(l); if (l) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY) }
  const finish = async (l: NonNullable<typeof live>) => {
    const run = { ...l.run, endedAt: Date.now() }; run.secs = [...run.secs]; run.secs[l.q] += Math.round((Date.now() - l.qAt) / 1000)
    await repos.items.create({ type: 'goal', title: run.title, wingId: l.wingId, data: run as any }); if (run.sections?.length) await repos.items.create({ type: 'goal', title: run.title, wingId: null, data: toPaperData(run) as any }); save(null); setDone(run)
  }
  if (live) return <Running l={live} save={save} finish={finish} />
  return (
    <div className="view">
      <header className="head"><div><h1>Timed practice</h1><div className="sub">Run a paper against the clock. Results appear in your tracker.</div></div>{back && <div className="act"><div className="seg"><button onClick={back}>Tracker</button><button className="on">Timed practice</button></div></div>}</header>
      <div className="scroll"><div className="syl">
        {done && <Result run={done} onClose={() => setDone(null)} />}
        {!done && <Setup wings={wings} onStart={(run, w) => save({ run, q: 0, qAt: Date.now(), wingId: w })} />}
        <section className="card syc"><h2>History</h2>
          {past.map(i => { const r = i.data as TestRun, s = score(r); return <div className="th" key={i.id}>
            <div><b>{i.title}</b><div className="muted small">{new Date(r.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {r.sections?.length ? r.sections.map(x => x.name).join(', ') : (wings.find(w => w.id === i.wingId)?.name ?? 'General')} · {s.attempted} of {r.total} attempted</div></div>
            <div className="thr"><b>{s.marks}</b><span className="muted small">of {s.max}</span><button className="iconbtn" aria-label="Delete" onClick={async () => { if (await askConfirm('Delete this test result?', 'Delete')) repos.items.update(i.id, { deletedAt: Date.now() }) }}><Trash2 size={14} /></button></div></div> })}
          {!past.length && <Empty icon={<ClipboardCheck size={18} />} title="No tests yet" hint="Run a timed paper above and it will show up here." />}</section>
      </div></div>
    </div>
  )
}

const PRESETS: { label: string; names: string[] }[] = [{ label: 'Physics, Chemistry, Maths', names: ['Physics', 'Chemistry', 'Maths'] }, { label: 'Physics, Chemistry, Biology', names: ['Physics', 'Chemistry', 'Biology'] }]
function Setup({ wings, onStart }: { wings: { id: string; name: string }[]; onStart: (r: TestRun, w: string | null) => void }) {
  const [title, setTitle] = useState('')
  const [multi, setMulti] = useState(false)
  const [dur, setDur] = useState(60), [n, setN] = useState(30), [plus, setPlus] = useState(1), [minus, setMinus] = useState(0), [w, setW] = useState<string | null>(null)
  const [secs, setSecs] = useState<(Section & { min: number })[]>(() => ['Physics', 'Chemistry', 'Maths'].map(name => ({ name, total: 25, plus: 4, minus: 1, min: 60 })))
  const num = (v: string, set: (n: number) => void, min: number) => set(Math.max(min, Math.floor(+v || 0)))
  const upd = (i: number, k: keyof Section | 'min', v: string) => setSecs(a => a.map((x, j) => j === i ? { ...x, [k]: k === 'name' ? v : Math.max(k === 'minus' ? 0 : 1, Math.floor(+v || 0)) } : x))
  const known = [...new Set(wings.map(x => x.name))]
  const totalMin = secs.reduce((a, x) => a + x.min, 0), totalQ = secs.reduce((a, x) => a + x.total, 0), totalMax = secs.reduce((a, x) => a + x.total * x.plus, 0)
  const valid = secs.length > 0 && secs.every(x => x.name.trim() && x.total > 0)
  const start = () => multi
    ? onStart(newPaperRun(title.trim() || 'Practice test', totalMin, secs.map(x => ({ name: x.name.trim(), total: x.total, plus: x.plus, minus: x.minus }))), null)
    : onStart(newRun(title.trim() || 'Practice test', dur, n, plus, minus), w)
  return <section className="card syc"><h2>New test</h2>
    <input className="sy-in" placeholder="Paper name, for example Full mock 3" value={title} onChange={e => setTitle(e.target.value)} />
    <div className="seg" style={{ margin: '10px 0' }}><button className={multi ? '' : 'on'} onClick={() => setMulti(false)}>One subject</button><button className={multi ? 'on' : ''} onClick={() => setMulti(true)}>Several subjects</button></div>
    {!multi && <div className="tgrid">
      <label>Subject<Select label="Subject" value={w ?? ''} onChange={v => setW(v || null)} options={[{ value: '', label: 'Any' }, ...wings.map(x => ({ value: x.id, label: x.name }))]} /></label>
      <label>Minutes<NumberField min={1} value={dur} onChange={v => num(v, setDur, 1)} /></label>
      <label>Questions<NumberField min={1} value={n} onChange={v => num(v, setN, 1)} /></label>
      <label>Marks per correct<NumberField min={1} value={plus} onChange={v => num(v, setPlus, 1)} /></label>
      <label>Lost per wrong<NumberField min={0} value={minus} onChange={v => num(v, setMinus, 0)} /></label>
    </div>}
    {multi && <div className="secs">
      <div className="secrow head"><span>Subject</span><span>Questions</span><span>Minutes</span><span>Marks per correct</span><span>Lost per wrong</span><span /></div>
      {secs.map((x, i) => <div className="secrow" key={i}>
        <input list="subj-names" className="sy-in" value={x.name} onChange={e => upd(i, 'name', e.target.value)} placeholder="Subject" />
        <NumberField min={1} value={x.total} onChange={v => upd(i, 'total', v)} label="Questions" />
        <NumberField min={1} value={x.min} onChange={v => upd(i, 'min', v)} label="Minutes" />
        <NumberField min={1} value={x.plus} onChange={v => upd(i, 'plus', v)} label="Marks per correct" />
        <NumberField min={0} value={x.minus} onChange={v => upd(i, 'minus', v)} label="Lost per wrong" />
        <button className="iconbtn" aria-label="Remove subject" disabled={secs.length < 2} onClick={() => setSecs(a => a.filter((_, j) => j !== i))}><Trash2 size={14} /></button></div>)}
      <datalist id="subj-names">{known.map(k => <option key={k} value={k} />)}</datalist>
      <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}><button className="btn sm" onClick={() => setSecs(a => [...a, { name: '', total: 20, plus: 4, minus: 1, min: 40 }])}>Add subject</button>{PRESETS.map(p => <button key={p.label} className="btn sm" onClick={() => setSecs(p.names.map(name => ({ name, total: 25, plus: 4, minus: 1, min: 60 })))}>{p.label}</button>)}</div>
    </div>}
    <div className="sy-foot"><span className="muted small">{multi ? `${totalQ} questions, ${totalMax} marks, ${totalMin} minutes in one sitting` : `${Math.round(dur / n * 60)} s per question on average`}</span><button className="btn primary" disabled={multi ? !valid : n < 1 || dur < 1} onClick={start}>Start test</button></div></section>
}

function Running({ l, save, finish }: { l: NonNullable<ReturnType<typeof load>>; save: (l: ReturnType<typeof load>) => void; finish: (l: NonNullable<ReturnType<typeof load>>) => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  const left = remaining(l.run, now)
  useEffect(() => { if (left <= 0) finish(l) }, [left <= 0])
  const r = l.run, s = score(r)
  const go = (q: number) => { const secs = [...r.secs]; secs[l.q] += Math.round((Date.now() - l.qAt) / 1000); save({ ...l, run: { ...r, secs }, q, qAt: Date.now() }) }
  const mark = (m: 'c' | 'w' | 's') => { const marks = [...r.marks]; marks[l.q] = marks[l.q] === m ? null : m; const secs = [...r.secs]; secs[l.q] += Math.round((Date.now() - l.qAt) / 1000)
    const q = Math.min(r.total - 1, l.q + 1); save({ ...l, run: { ...r, marks, secs }, q: m && l.q < r.total - 1 ? q : l.q, qAt: Date.now() }) }
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; if (e.key === 'c') mark('c'); else if (e.key === 'w') mark('w'); else if (e.key === 's') mark('s'); else if (e.key === 'ArrowRight' && l.q < r.total - 1) go(l.q + 1); else if (e.key === 'ArrowLeft' && l.q > 0) go(l.q - 1) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  return (
    <div className="view"><header className="head"><div><h1>{r.title}</h1><div className="sub">Question {l.q + 1} of {r.total}{r.sections?.length ? ' · ' + r.sections[sectionIndex(r, l.q)].name : ''} · keys C correct, W wrong, S skip, arrows to move</div></div>
      <div className="act"><button className="btn" onClick={async () => { if (await askConfirm('Finish now and see your score?', 'Finish')) finish(l) }}>Finish</button></div></header>
      <div className="scroll"><div className="syl">
        <section className="card syc trun"><div className={'tclock' + (left < 300 ? ' low' : '')}>{mmss(left)}</div>
          <div className="muted small">{s.c} correct · {s.w} wrong · {s.s} skipped · {s.left} left</div>
          {r.sections?.length ? <div className="muted small" style={{ marginTop: 8 }}>{r.sections[sectionIndex(r, l.q)].name}</div> : null}<div className="tq">Q{l.q + 1}</div>
          <div className="tbtns"><button className={'btn tc' + (r.marks[l.q] === 'c' ? ' on' : '')} onClick={() => mark('c')}>Correct</button><button className={'btn tw' + (r.marks[l.q] === 'w' ? ' on' : '')} onClick={() => mark('w')}>Wrong</button><button className={'btn ts' + (r.marks[l.q] === 's' ? ' on' : '')} onClick={() => mark('s')}>Skip</button></div>
          <div className="tdots">{r.marks.map((m, i) => <button key={i} className={'td ' + (m ?? 'n') + (i === l.q ? ' cur' : '')} onClick={() => go(i)} aria-label={`Question ${i + 1}`}>{i + 1}</button>)}</div></section>
      </div></div></div>
  )
}

function Result({ run, onClose }: { run: TestRun; onClose: () => void }) {
  const s = score(run), spent = run.secs.reduce((a, b) => a + b, 0)
  return <section className="card syc"><div className="syh"><div><h2>{run.title}: result</h2><div className="muted small">{s.attempted} of {run.total} attempted · {s.accuracy}% accuracy on attempted · {mmss(spent)} used of {run.durationMin}:00</div></div><div className="syr"><b>{s.marks}</b><span className="muted">/ {s.max}</span></div></div>
    <div className="tres"><div><b>{s.c}</b><span>Correct</span></div><div><b>{s.w}</b><span>Wrong</span></div><div><b>{s.s}</b><span>Skipped</span></div><div><b>{s.left}</b><span>Not reached</span></div></div>
    {run.sections?.length ? <div className="secres">{sectionScores(run).map(x => <div key={x.name}><div className="stw" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} style={{ animationDelay: k * 50 + 'ms' }} className={k < Math.round(Math.max(0, x.marks) / Math.max(1, x.max) * 10) ? 'f' : ''} />)}</div><b>{x.name}</b><span>{x.marks} / {x.max}</span><span className="muted small">{x.c} right, {x.w} wrong, {x.s} skipped</span></div>)}</div> : null}
    {slowest(run).length > 0 && <div className="muted small" style={{ marginTop: 12 }}>Slowest: {slowest(run).map(x => `Q${x.q} (${mmss(x.t)})`).join(', ')}. Review these first.</div>}
    <div className="sy-foot"><span /><button className="btn primary" onClick={onClose}>Done</button></div></section>
}
