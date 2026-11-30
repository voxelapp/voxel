import { useEffect, useMemo, useState } from 'react'
import { ClipboardCheck, Trash2 } from 'lucide-react'
import { inScope, useData } from '../ctx'
import { askConfirm } from '../ui/Ask'
import { Empty } from '../ui/Empty'
import { Select, NumberField, Combo } from '../ui/Controls'
import { Papers } from './Papers'
import { pairedIds } from '../data/papers'
import { isTest, score, TestRun } from '../data/tests'
import { Sitting, startSitting, leftSec, elapsedSec, pauseSitting, resumeSitting, clock, sittingPaper, SITTING_PRESETS } from '../data/sitting'

const SKEY = 'voxel.sitting'
const loadS = (): Sitting | null => { try { return JSON.parse(localStorage.getItem(SKEY) || 'null') } catch { return null } }

export function TestsView() {
  const [tab, setTab] = useState<'track' | 'practice'>(() => loadS() ? 'practice' : 'track')
  if (tab === 'practice') return <Practice back={() => setTab('track')} />
  return <div className="view"><header className="head"><div><h1>Tests</h1><div className="sub">Upcoming, past, marks by subject and trends</div></div><div className="act"><div className="seg"><button className="on">Tracker</button><button onClick={() => setTab('practice')}>Timed practice</button></div></div></header><Papers /></div>
}

function Practice({ back }: { back: (() => void) | null }) {
  const { items, wing, wings, repos } = useData()
  const [live, setLive] = useState<Sitting | null>(loadS)
  const [ended, setEnded] = useState<{ s: Sitting; used: number } | null>(null)
  const old = useMemo(() => items.filter(i => isTest(i) && inScope(i.wingId, wing.id)).sort((a, b) => (b.data as TestRun).startedAt - (a.data as TestRun).startedAt), [items])
  const save = (l: Sitting | null) => { setLive(l); if (l) localStorage.setItem(SKEY, JSON.stringify(l)); else localStorage.removeItem(SKEY) }
  return (
    <div className="view">
      <header className="head"><div><h1>Timed practice</h1><div className="sub">A countdown for a paper. Log the score after, if you want.</div></div>{back && <div className="act"><div className="seg"><button onClick={back}>Tracker</button><button className="on">Timed practice</button></div></div>}</header>
      <div className="scroll"><div className="syl">
        {live && !ended && <Countdown s={live} save={save} end={(used) => { setEnded({ s: live, used }); save(null) }} />}
        {ended && <LogResult e={ended} wings={wings} onDone={async (subject, score, max) => { if (score !== null || subject) await repos.items.create({ type: 'goal', title: ended.s.title, wingId: wing.id || null, data: sittingPaper(ended.s, subject, score, max ?? 0, ended.used) as any }); setEnded(null) }} />}
        {!live && !ended && <Pick onStart={(t, m) => save(startSitting(t, m))} />}
        {!live && !ended && old.length > 0 && <section className="card syc"><h2>Earlier runs</h2>
          {old.map(i => { const r = i.data as TestRun, sc = score(r); return <div className="th" key={i.id}>
            <div><b>{i.title}</b><div className="muted small">{new Date(r.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {sc.attempted} of {r.total} attempted</div></div>
            <div className="thr"><b>{sc.marks}</b><span className="muted small">of {sc.max}</span><button className="iconbtn" aria-label="Delete" onClick={async () => { if (await askConfirm('Delete this test result?', 'Delete')) { repos.items.remove(i.id); pairedIds(items, i).forEach(id => repos.items.remove(id)) } }}><Trash2 size={14} /></button></div></div> })}</section>}
      </div></div>
    </div>
  )
}

function Pick({ onStart }: { onStart: (title: string, min: number) => void }) {
  const [min, setMin] = useState(180), [custom, setCustom] = useState(''), [title, setTitle] = useState('')
  const m = custom ? Math.max(1, Math.round(+custom || 0)) : min
  return <section className="card syc trun pick">
    <div className="tclock idle">{clock(m * 60)}</div>
    <div className="pk-presets">{SITTING_PRESETS.map(p => <button key={p.min} className={'pk' + (!custom && min === p.min ? ' on' : '')} onClick={() => { setCustom(''); setMin(p.min) }}>{p.label}</button>)}
      <label className="pk pk-c"><input inputMode="numeric" placeholder="Custom" value={custom} onChange={e => setCustom(e.target.value.replace(/\D/g, '').slice(0, 3))} aria-label="Custom minutes" /><span>min</span></label></div>
    <input className="sy-in pk-t" placeholder="Name (optional), for example Full mock 3" value={title} onChange={e => setTitle(e.target.value)} />
    <button className="btn primary pk-go" disabled={!m} onClick={() => onStart(title.trim() || 'Timed practice', m)}>Start</button>
  </section>
}

function Countdown({ s, save, end }: { s: Sitting; save: (l: Sitting | null) => void; end: (usedSec: number) => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  const left = leftSec(s, now)
  useEffect(() => { if (left <= 0) end(s.plannedSec) }, [left <= 0])
  useEffect(() => { document.title = `${clock(left)} · Voxel`; return () => { document.title = 'Voxel' } }, [left])
  const toggle = () => save(s.pausedAt ? resumeSitting(s, Date.now()) : pauseSitting(s, Date.now()))
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === ' ' && !['INPUT', 'BUTTON', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) { e.preventDefault(); toggle() } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  const pct = 1 - left / s.plannedSec
  return <section className="card syc trun">
    <div className="muted small">{s.title}{s.pausedAt ? ' · paused' : ''}</div>
    <div className={'tclock' + (left < 300 ? ' low' : '') + (s.pausedAt ? ' dim' : '')}>{clock(left)}</div>
    <div className="tbar" aria-hidden="true"><i style={{ width: pct * 100 + '%' }} /></div>
    <div className="tbtns"><button className="btn" onClick={toggle}>{s.pausedAt ? 'Resume' : 'Pause'}</button>
      <button className="btn" onClick={async () => { if (await askConfirm('End this sitting now?', 'End')) end(elapsedSec(s, Date.now())) }}>End</button></div>
  </section>
}

function LogResult({ e, wings, onDone }: { e: { s: Sitting; used: number }; wings: { id: string; name: string }[]; onDone: (subject: string, score: number | null, max: number | null) => void }) {
  const [subject, setSubject] = useState(''), [score, setScore] = useState(''), [max, setMax] = useState('')
  const sc = score.trim() === '' ? null : Number(score), mx = max.trim() === '' ? null : Number(max)
  return <section className="card syc"><h2>{e.s.title}</h2><div className="muted small">{clock(e.used)} used of {clock(e.s.plannedSec)}. Add a score to keep it in your tracker, or skip.</div>
    <div className="tgrid" style={{ marginTop: 12 }}>
      <label>Subject<Combo label="Subject" options={[...new Set(wings.map(w => w.name))]} value={subject} onChange={setSubject} placeholder="Optional" /></label>
      <label>Score<NumberField min={0} value={score} onChange={setScore} placeholder="Optional" /></label>
      <label>Out of<NumberField min={0} value={max} onChange={setMax} placeholder="Optional" /></label>
    </div>
    <div className="sy-foot"><button className="btn" onClick={() => onDone('', null, null)}>Skip</button><button className="btn primary" disabled={(sc !== null && Number.isNaN(sc)) || (mx !== null && Number.isNaN(mx)) || (sc !== null && !(mx && mx > 0))} title={sc !== null && !(mx && mx > 0) ? 'Add an Out of value for the score' : ''} onClick={() => onDone(subject, sc, mx)}>Save to tracker</button></div></section>
}
