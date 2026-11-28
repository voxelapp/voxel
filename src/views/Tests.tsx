import { useEffect, useMemo, useState } from 'react'
import { ClipboardCheck, Trash2 } from 'lucide-react'
import { useData } from '../ctx'
import { askConfirm } from '../ui/Ask'
import { Empty } from '../ui/Empty'
import { Papers } from './Papers'
import { isTest, newRun, score, cycleMark, slowest, remaining, mmss, TestRun } from '../data/tests'

const KEY = 'voxel.test.run'
const load = (): { run: TestRun; q: number; qAt: number; wingId: string | null } | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } }

export function TestsView() {
  const [tab, setTab] = useState<'track' | 'practice'>('track')
  if (tab === 'practice' || load()) return <Practice back={load() ? null : () => setTab('track')} />
  return <div className="view"><header className="head"><div><h1>Tests</h1><div className="sub">Upcoming, past, marks by subject and trends</div></div><div className="act"><div className="seg"><button className="on">Tracker</button><button onClick={() => setTab('practice')}>Timed practice</button></div></div></header><Papers /></div>
}

function Practice({ back }: { back: (() => void) | null }) {
  const { items, wing, wings, repos } = useData()
  const [live, setLive] = useState(load)
  const [done, setDone] = useState<TestRun | null>(null)
  const past = useMemo(() => items.filter(isTest).sort((a, b) => (b.data as TestRun).startedAt - (a.data as TestRun).startedAt), [items])
  const save = (l: typeof live) => { setLive(l); if (l) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY) }
  const finish = async (l: NonNullable<typeof live>) => {
    const run = { ...l.run, endedAt: Date.now() }; run.secs = [...run.secs]; run.secs[l.q] += Math.round((Date.now() - l.qAt) / 1000)
    await repos.items.create({ type: 'goal', title: run.title, wingId: l.wingId, data: run as any }); save(null); setDone(run)
  }
  if (live) return <Running l={live} save={save} finish={finish} />
  return (
    <div className="view">
      <header className="head"><div><h1>Timed practice</h1><div className="sub">Run a paper against the clock. Results appear in your tracker.</div></div>{back && <div className="act"><div className="seg"><button onClick={back}>Tracker</button><button className="on">Timed practice</button></div></div>}</header>
      <div className="scroll"><div className="syl">
        {done && <Result run={done} onClose={() => setDone(null)} />}
        {!done && <Setup wing={wing.id} wings={wings} onStart={(t, d, n, p, m, w) => save({ run: newRun(t, d, n, p, m), q: 0, qAt: Date.now(), wingId: w })} />}
        <section className="card syc"><h2>History</h2>
          {past.map(i => { const r = i.data as TestRun, s = score(r); return <div className="th" key={i.id}>
            <div><b>{i.title}</b><div className="muted small">{new Date(r.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {wings.find(w => w.id === i.wingId)?.name ?? 'General'} · {s.attempted} of {r.total} attempted</div></div>
            <div className="thr"><b>{s.marks}</b><span className="muted small">of {s.max}</span><button className="iconbtn" aria-label="Delete" onClick={async () => { if (await askConfirm('Delete this test result?', 'Delete')) repos.items.update(i.id, { deletedAt: Date.now() }) }}><Trash2 size={14} /></button></div></div> })}
          {!past.length && <Empty icon={<ClipboardCheck size={18} />} title="No tests yet" hint="Run a timed paper above and it will show up here." />}</section>
      </div></div>
    </div>
  )
}

function Setup({ wing, wings, onStart }: { wing: string; wings: { id: string; name: string }[]; onStart: (t: string, d: number, n: number, p: number, m: number, w: string | null) => void }) {
  const [title, setTitle] = useState(''), [dur, setDur] = useState(60), [n, setN] = useState(30), [plus, setPlus] = useState(1), [minus, setMinus] = useState(0), [w, setW] = useState<string | null>(wing)
  const num = (v: string, set: (n: number) => void, min: number) => set(Math.max(min, Math.floor(+v || 0)))
  return <section className="card syc"><h2>New test</h2>
    <input className="sy-in" placeholder="Paper name, for example Mechanics past paper" value={title} onChange={e => setTitle(e.target.value)} />
    <div className="tgrid">
      <label>Space<select value={w ?? ''} onChange={e => setW(e.target.value || null)}>{wings.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label>Minutes<input type="number" min={1} value={dur} onChange={e => num(e.target.value, setDur, 1)} /></label>
      <label>Questions<input type="number" min={1} value={n} onChange={e => num(e.target.value, setN, 1)} /></label>
      <label>Marks per correct<input type="number" min={1} value={plus} onChange={e => num(e.target.value, setPlus, 1)} /></label>
      <label>Lost per wrong<input type="number" min={0} value={minus} onChange={e => num(e.target.value, setMinus, 0)} /></label>
    </div>
    <div className="sy-foot"><span className="muted small">{Math.round(dur / n * 60)} s per question on average</span><button className="btn primary" disabled={n < 1 || dur < 1} onClick={() => onStart(title.trim() || 'Practice test', dur, n, plus, minus, w)}>Start test</button></div></section>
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
    <div className="view"><header className="head"><div><h1>{r.title}</h1><div className="sub">Question {l.q + 1} of {r.total} · keys C correct, W wrong, S skip, arrows to move</div></div>
      <div className="act"><button className="btn" onClick={async () => { if (await askConfirm('Finish now and see your score?', 'Finish')) finish(l) }}>Finish</button></div></header>
      <div className="scroll"><div className="syl">
        <section className="card syc trun"><div className={'tclock' + (left < 300 ? ' low' : '')}>{mmss(left)}</div>
          <div className="muted small">{s.c} correct · {s.w} wrong · {s.s} skipped · {s.left} left</div>
          <div className="tq">Q{l.q + 1}</div>
          <div className="tbtns"><button className={'btn tc' + (r.marks[l.q] === 'c' ? ' on' : '')} onClick={() => mark('c')}>Correct</button><button className={'btn tw' + (r.marks[l.q] === 'w' ? ' on' : '')} onClick={() => mark('w')}>Wrong</button><button className={'btn ts' + (r.marks[l.q] === 's' ? ' on' : '')} onClick={() => mark('s')}>Skip</button></div>
          <div className="tdots">{r.marks.map((m, i) => <button key={i} className={'td ' + (m ?? 'n') + (i === l.q ? ' cur' : '')} onClick={() => go(i)} aria-label={`Question ${i + 1}`}>{i + 1}</button>)}</div></section>
      </div></div></div>
  )
}

function Result({ run, onClose }: { run: TestRun; onClose: () => void }) {
  const s = score(run), spent = run.secs.reduce((a, b) => a + b, 0)
  return <section className="card syc"><div className="syh"><div><h2>{run.title}: result</h2><div className="muted small">{s.attempted} of {run.total} attempted · {s.accuracy}% accuracy on attempted · {mmss(spent)} used of {run.durationMin}:00</div></div><div className="syr"><b>{s.marks}</b><span className="muted">/ {s.max}</span></div></div>
    <div className="tres"><div><b>{s.c}</b><span>Correct</span></div><div><b>{s.w}</b><span>Wrong</span></div><div><b>{s.s}</b><span>Skipped</span></div><div><b>{s.left}</b><span>Not reached</span></div></div>
    {slowest(run).length > 0 && <div className="muted small" style={{ marginTop: 12 }}>Slowest: {slowest(run).map(x => `Q${x.q} (${mmss(x.t)})`).join(', ')}. Review these first.</div>}
    <div className="sy-foot"><span /><button className="btn primary" onClick={onClose}>Done</button></div></section>
}
