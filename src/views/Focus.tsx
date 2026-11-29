import { Rings } from '../ui/Rings'
import { Together } from './Together'
import { askText } from '../ui/Ask'
import { useState, useRef, useEffect } from 'react'
import { Play, Pause, Square, SkipForward, RotateCcw, Waves, Music2, VolumeX, Plus, X, Minus, Bell, BellOff, ChevronDown } from 'lucide-react'
import { usePomo, PRESETS, minutesOf, type Mode } from '../data/pomo'
import { usePlayer, AMBIENT, SOUND_KEY } from '../data/player'
import { useTimer, useNow, useWeek, fmt, fmtH, dayStart } from '../data/time'
import { useData } from '../ctx'
import { useUI } from '../store'

const GOAL_KEY = 'palace-goal-min'
const clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export function Focus() {
  const { active, start, stop } = useTimer(); const now = useNow(!!active); const w = useWeek(); const { items, wings } = useData(); const wingId = useUI(s => s.wingId)
  const pl = usePlayer(); const fileRef = useRef<HTMLInputElement>(null)
  const [intent, setIntent] = useState(''); const [subj, setSubj] = useState<string | null>(wingId)
  const [sound, setSoundS] = useState(() => localStorage.getItem(SOUND_KEY) || 'none')
  const setSound = (v: string) => { localStorage.setItem(SOUND_KEY, v); setSoundS(v); if (active) { if (v === 'none') pl.stop(); else if (v.startsWith('amb-')) pl.playAmbient(v as any); else void pl.playTrack(v) } }
  const [setOpen, setSetOpen] = useState(false)
  const po = usePomo(); const [range, setRange] = useState<'week' | 'month'>('week')
  useEffect(() => { const p = useUI.getState().focusPre; if (p) { setIntent(p.intent); if (p.wingId) setSubj(p.wingId); useUI.getState().setFocusPre(null) } }, [])
  const go = () => { if (po.status === 'running') void po.pause(); else { po.setSubject(intent.trim() || 'Study session', subj); void po.start() } }
  const [goal, setGoal] = useState(() => +(localStorage.getItem(GOAL_KEY) || 180))
  const max = Math.max(1, ...w.days.map(d => d.v))
  const wingOf = (e: { wingId?: string | null; itemId: string | null }) => e.wingId ?? items.find(i => i.id === e.itemId)?.wingId ?? null
  const win = w.days[0].a, ents = w.entries.filter(e => e.start >= win)
  const bySub = new Map<string, number>(); for (const e of ents) { const k = wingOf(e) ?? ''; bySub.set(k, (bySub.get(k) ?? 0) + e.end - e.start) }
  const total = [...bySub.values()].reduce((a, b) => a + b, 0) || 1
  const subs = [...bySub.entries()].sort((a, b) => b[1] - a[1]).map(([id, ms]) => ({ id, ms, name: wings.find(x => x.id === id)?.name ?? 'General', color: wings.find(x => x.id === id)?.color ?? 'var(--ink-3)' }))
  const recent = [...w.entries].sort((a, b) => b.start - a.start).slice(0, 12)
  const days = [...new Set(recent.map(e => dayStart(e.start)))]
  const dayLabel = (d: number) => d === w.todayStart ? 'Today' : d === w.todayStart - 86400000 ? 'Yesterday' : new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
  const dayTotal = (d: number) => w.entries.filter(e => dayStart(e.start) === d).reduce((s, e) => s + e.end - e.start, 0)
  const pct = Math.min(100, (w.today / 60000 / goal) * 100)
  const best = Math.max(...w.days.map(d => d.v)), avg = w.week / 7
  const setG = async () => { const v = await askText('Daily goal in minutes', String(goal)); const n = v ? parseInt(v, 10) : 0; if (n > 0) { localStorage.setItem(GOAL_KEY, String(n)); setGoal(n) } }
  return (
    <div className="view">
      <header className="head"><div><h1>Focus</h1><div className="sub">Where your study time goes</div></div></header>
      <div className="scroll"><div className="fx">
        <section className={'pomo ' + po.mode}>
          <div className="pomo-l">
            <div className="seg pomo-modes">{(['focus', 'short', 'long'] as Mode[]).map(m => <button key={m} className={po.mode === m ? 'on' : ''} disabled={po.status === 'running'} onClick={() => po.setMode(m)}>{m === 'focus' ? 'Focus' : m === 'short' ? 'Short break' : 'Long break'}</button>)}</div>
            <Ring />
            <input className="fx-intent fx-main" value={po.status === 'idle' ? intent : po.label} disabled={po.status !== 'idle'} placeholder="What will you work on?" onChange={e => setIntent(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} />
            <div className="pomo-dots" aria-label={'Round ' + po.round + ' of ' + po.cfg.rounds}>{Array.from({ length: po.cfg.rounds }, (_, i) => <i key={i} className={i + 1 < po.round || (po.mode === 'long' && i + 1 === po.round) ? 'on' : i + 1 === po.round && po.mode === 'focus' ? 'cur' : ''} />)}<span>Round {po.round} of {po.cfg.rounds}</span></div>
            <div className="pomo-ctl">
              <button className="iconbtn" aria-label="Reset" title="Reset" onClick={() => void po.reset()}><RotateCcw size={16} /></button>
              <button className="pomo-go" onClick={go}>{po.status === 'running' ? <><Pause size={16} />Pause</> : <><Play size={16} />{po.status === 'paused' ? 'Resume' : 'Start'}</>}</button>
              <button className="iconbtn" aria-label="Skip" title="Skip to next" onClick={() => void po.skip()}><SkipForward size={16} /></button>
            </div>
          </div>
          <div className="pomo-more"><button className={'pomo-tg' + (setOpen ? ' open' : '')} aria-expanded={setOpen} onClick={() => setSetOpen(v => !v)}>Settings<ChevronDown size={14} /></button>
          {setOpen && <div className="pomo-r">
            <div className="fx-row"><span className="eyebrow">Subject</span><div className="chips">{wings.map(w => <button key={w.id} className={'chip' + ((po.status === 'idle' ? subj : po.wingId) === w.id ? ' on' : '')} disabled={po.status !== 'idle'} onClick={() => setSubj(w.id)}><i style={{ background: w.color }} />{w.name}</button>)}</div></div>
            <div className="fx-row"><span className="eyebrow">Cycle</span><div className="chips">{PRESETS.map(x => <button key={x.id} className={'chip' + (po.cfg.focus === x.cfg.focus && po.cfg.short === x.cfg.short ? ' on' : '')} onClick={() => po.setCfg(x.cfg)}>{x.label}</button>)}</div></div>
            <div className="pomo-steps">
              <Step label="Focus" unit="min" v={po.cfg.focus} on={v => po.setCfg({ focus: v })} />
              <Step label="Short" unit="min" v={po.cfg.short} on={v => po.setCfg({ short: v })} />
              <Step label="Long" unit="min" v={po.cfg.long} on={v => po.setCfg({ long: v })} />
              <Step label="Rounds" unit="" v={po.cfg.rounds} on={v => po.setCfg({ rounds: v })} />
            </div>
            <div className="fx-row"><span className="eyebrow">Options</span><div className="chips">
              <button className={'chip' + (po.cfg.auto ? ' on' : '')} onClick={() => po.setCfg({ auto: !po.cfg.auto })}>Auto-start next</button>
              <button className={'chip' + (po.cfg.sound ? ' on' : '')} onClick={() => po.setCfg({ sound: !po.cfg.sound })}>{po.cfg.sound ? <Bell size={13} /> : <BellOff size={13} />}Chime</button></div></div>
            <div className="fx-row"><span className="eyebrow">Sound</span><div className="chips">
              <button className={'chip' + (sound === 'none' ? ' on' : '')} onClick={() => setSound('none')}><VolumeX size={13} />Silence</button>
              {AMBIENT.map(a => <button key={a.id} className={'chip' + (sound === a.id ? ' on' : '')} onClick={() => setSound(a.id)}><Waves size={13} />{a.name}</button>)}
              {pl.tracks.map(t => <span key={t.id} className={'chip' + (sound === t.id ? ' on' : '')} onClick={() => setSound(t.id)}><Music2 size={13} />{t.name}<button className="x" aria-label="Remove" onClick={e => { e.stopPropagation(); if (sound === t.id) setSound('none'); void pl.removeTrack(t.id) }}><X size={11} /></button></span>)}
              <button className="chip add" onClick={() => fileRef.current?.click()}><Plus size={13} />Audio file</button>
              <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={async e => { await pl.addTracks([...(e.target.files ?? [])]); e.target.value = '' }} /></div></div>
          </div>}</div>
        </section>
        <Together />
        <section className="fx-top">
          <div className="fx-stat fx-ringstat"><Rings size={84} rings={[{ f: pct / 100, color: '#4F6BFF', label: 'Today' }, { f: w.week / 60000 / (goal * 7), color: '#8FA0FF', label: 'Week' }]} center={<b>{Math.round(pct)}%</b>} /><div><span className="eyebrow">Today</span><b>{fmtH(w.today)}</b><button className="linkbtn" onClick={setG}>of {fmtH(goal * 60000)} goal</button></div></div>
          <div className="fx-stat"><span className="eyebrow">This week</span><b>{fmtH(w.week)}</b><span className="muted">{fmtH(avg)} a day on average</span></div>
          <div className="fx-stat"><span className="eyebrow">Streak</span><b>{w.streak} {w.streak === 1 ? 'day' : 'days'}</b><span className="muted">Best day {fmtH(best)}</span></div>
        </section>
        <div className="fx-grid">
          <section><header className="sh"><span className="eyebrow">{range === 'week' ? 'Last 7 days' : new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span><div className="seg sm2"><button className={range === 'week' ? 'on' : ''} onClick={() => setRange('week')}>Week</button><button className={range === 'month' ? 'on' : ''} onClick={() => setRange('month')}>Month</button></div></header>
            {range === 'month' ? <MonthHeat entries={w.entries} today={w.todayStart} /> : <>
            <div className="bars2">{w.days.map((d, i) => <div key={i} className={'c' + (d.a === w.todayStart ? ' now' : '') + (d.v ? '' : ' z')}><em>{d.v ? fmtH(d.v) : ''}</em><i style={{ height: Math.max(3, (d.v / max) * 100) + '%' }} /><span>{new Date(d.a).toLocaleDateString('en-US', { weekday: 'short' })}</span></div>)}</div></>}</section>
          <section><header className="sh"><span className="eyebrow">By subject · 14 days</span></header>
            {subs.map(s => <div className="subj" key={s.id}><span className="sd" style={{ background: s.color }} /><span className="sn">{s.name}</span><div className="sb"><i style={{ width: (s.ms / total) * 100 + '%', background: s.color }} /></div><span className="sp2">{Math.round((s.ms / total) * 100)}%</span><b>{fmtH(s.ms)}</b></div>)}
            {!subs.length && <div className="muted" style={{ padding: '14px 0' }}>No sessions yet.</div>}</section>
        </div>
        <section><header className="sh"><span className="eyebrow">Recent sessions</span></header>
          {days.map(d => <div key={d}><div className="dh"><span>{dayLabel(d)}</span><span>{fmtH(dayTotal(d))}</span></div>
            {recent.filter(e => dayStart(e.start) === d).map(e => { const sp = wings.find(x => x.id === wingOf(e)); return <div className="ses" key={e.id}><span className="sd" style={{ background: sp?.color ?? 'var(--ink-3)' }} /><span className="st">{e.label}</span><span className="muted">{sp?.name ?? 'General'}</span><span className="tr">{clock(e.start)} to {clock(e.end)}</span><b>{fmtH(e.end - e.start)}</b></div> })}</div>)}
          {!days.length && <div className="muted" style={{ padding: '14px 0' }}>Start a session to see it here.</div>}</section>
      </div></div>
    </div>
  )
}

function Step({ label, unit, v, on }: { label: string; unit: string; v: number; on: (n: number) => void }) {
  return <div className="step"><span>{label}</span><div><button aria-label={'Less ' + label} onClick={() => on(v - (v > 30 && unit ? 5 : 1))}><Minus size={12} /></button><b>{v}{unit && <small>{unit}</small>}</b><button aria-label={'More ' + label} onClick={() => on(v + (v >= 30 && unit ? 5 : 1))}><Plus size={12} /></button></div></div>
}

function Ring() {
  const po = usePomo(); const now = useNow(po.status === 'running'); const total = minutesOf(po.cfg, po.mode) * 60000
  const left = po.status === 'running' ? Math.max(0, po.endAt - Math.max(now, Date.now())) : po.left
  const f = total ? Math.min(1, Math.max(0, left / total)) : 0, R = 104, C = 2 * Math.PI * R
  const sec = Math.ceil(left / 1000), mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0')
  useEffect(() => { const b = document.title.replace(/^[\d:]+ · /, ''); document.title = po.status === 'running' ? `${mm}:${ss} · ${b}` : b; return () => { document.title = b } }, [mm, ss, po.status])
  return <div className="ring" role="timer" aria-label={`${mm}:${ss} left`}>
    <svg viewBox="0 0 240 240"><circle cx="120" cy="120" r={R} className="rt" /><circle cx="120" cy="120" r={R} className="rf" strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform="rotate(-90 120 120)" /></svg>
    <div className="rc"><b>{mm}:{ss}</b><span>{po.mode === 'focus' ? (po.status === 'running' ? 'Focusing' : po.status === 'paused' ? 'Paused' : 'Ready') : po.mode === 'short' ? 'Short break' : 'Long break'}</span></div></div>
}

function MonthHeat({ entries, today }: { entries: { start: number; end: number }[]; today: number }) {
  const d0 = new Date(today); const first = new Date(d0.getFullYear(), d0.getMonth(), 1), dim = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate()
  const per = new Map<number, number>(); for (const e of entries) { const k = dayStart(e.start); per.set(k, (per.get(k) ?? 0) + e.end - e.start) }
  const days = Array.from({ length: dim }, (_, i) => { const t = new Date(first.getFullYear(), first.getMonth(), i + 1).getTime(); return { t, n: i + 1, v: per.get(t) ?? 0 } })
  const tot = days.reduce((a, b) => a + b.v, 0), act = days.filter(x => x.v > 0).length, best = Math.max(0, ...days.map(x => x.v)), mx = Math.max(1, best)
  const lead = first.getDay()
  return <div className="mh"><div className="mh-grid">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => <em key={i}>{x}</em>)}
    {Array.from({ length: lead }, (_, i) => <span key={'l' + i} />)}
    {days.map(x => <div key={x.n} className={'mh-d' + (x.t === today ? ' now' : '') + (x.t > today ? ' fut' : '')} title={x.v ? fmtH(x.v) : 'No focus'} style={{ ['--a' as any]: x.v ? .18 + .62 * (x.v / mx) : 0 }}><i>{x.n}</i>{x.v > 0 && <b>{fmtH(x.v)}</b>}</div>)}</div>
    <div className="mh-s"><span><b>{fmtH(tot)}</b> this month</span><span><b>{act}</b> active days</span><span><b>{fmtH(act ? tot / act : 0)}</b> per active day</span><span>Best <b>{fmtH(best)}</b></span></div></div>
}
