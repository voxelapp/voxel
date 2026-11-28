import { askText } from '../ui/Ask'
import { useState, useRef, useEffect } from 'react'
import { Play, Square, Waves, Music2, VolumeX, Plus, X } from 'lucide-react'
import { useCycle, PRESETS } from '../data/cycle'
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
  const cy = useCycle(); const [range, setRange] = useState<'week' | 'month'>('week'); const inBreak = cy.phase === 'break'
  useEffect(() => { const p = useUI.getState().focusPre; if (p) { setIntent(p.intent); if (p.wingId) setSubj(p.wingId); useUI.getState().setFocusPre(null) } }, [])
  const go = () => { if (active || inBreak) { void cy.end(); return } void cy.begin(intent.trim() || 'Study session', subj) }
  const left = Math.max(0, cy.phaseEnd - now); const nowT = useNow(cy.phase !== 'idle')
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
      <header className="head"><div><h1>Focus</h1><div className="sub">Where your study time goes</div></div>
        <div className="act"><button className={'btn ' + (active ? '' : 'primary')} onClick={go}>{active || inBreak ? <><Square size={13} />{inBreak ? 'End session' : 'Stop ' + fmt(now - active!.start)}</> : <><Play size={13} />Start session</>}</button></div></header>
      <div className="scroll"><div className="fx">
        {(active || inBreak) && cy.phase !== 'idle' && <section className={'fx-cycle' + (inBreak ? ' brk' : '')}>
          <span className="eyebrow">{inBreak ? 'Break' : 'Focus'} · round {cy.round}</span><b>{fmt(Math.max(0, cy.phaseEnd - nowT))}</b>
          <div className="dots">{[1, 2, 3, 4].map(i => <i key={i} className={i < ((cy.round - 1) % 4) + 1 || (i === ((cy.round - 1) % 4) + 1 && !inBreak && false) ? 'on' : i === ((cy.round - 1) % 4) + 1 ? 'cur' : ''} />)}</div>
          {inBreak && <button className="btn sm" onClick={cy.skipBreak}>Skip break</button>}</section>}
        {!active && !inBreak && <section className="fx-launch">
          <input className="fx-intent" value={intent} placeholder="What will you work on?" onChange={e => setIntent(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} />
          <div className="fx-row"><span className="eyebrow">Subject</span><div className="chips">{wings.map(w => <button key={w.id} className={'chip' + (subj === w.id ? ' on' : '')} onClick={() => setSubj(w.id)}><i style={{ background: w.color }} />{w.name}</button>)}</div></div>
          <div className="fx-row"><span className="eyebrow">Cycle</span><div className="chips">{PRESETS.map(x => <button key={x.id} className={'chip' + (cy.preset === x.id ? ' on' : '')} onClick={() => cy.setPreset(x.id)}>{x.label}</button>)}<span className="muted" style={{ alignSelf: 'center', fontSize: 12 }}>{cy.preset === 'free' ? 'No breaks' : 'Focus / break minutes, long break every 4th'}</span></div></div>
          <div className="fx-row"><span className="eyebrow">Sound</span><div className="chips">
            <button className={'chip' + (sound === 'none' ? ' on' : '')} onClick={() => setSound('none')}><VolumeX size={13} />Silence</button>
            {AMBIENT.map(a => <button key={a.id} className={'chip' + (sound === a.id ? ' on' : '')} onClick={() => setSound(a.id)}><Waves size={13} />{a.name}</button>)}
            {pl.tracks.map(t => <span key={t.id} className={'chip' + (sound === t.id ? ' on' : '')} onClick={() => setSound(t.id)}><Music2 size={13} />{t.name}<button className="x" aria-label="Remove" onClick={e => { e.stopPropagation(); if (sound === t.id) setSound('none'); void pl.removeTrack(t.id) }}><X size={11} /></button></span>)}
            <button className="chip add" onClick={() => fileRef.current?.click()}><Plus size={13} />Audio file</button>
            <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={async e => { await pl.addTracks([...(e.target.files ?? [])]); e.target.value = '' }} /></div></div>
        </section>}
        <section className="fx-top">
          <div className="fx-stat"><span className="eyebrow">Today</span><b>{fmtH(w.today)}</b>
            <div className="goal"><i style={{ width: pct + '%' }} /></div><button className="linkbtn" onClick={setG}>{Math.round(pct)}% of {fmtH(goal * 60000)} goal</button></div>
          <div className="fx-stat"><span className="eyebrow">This week</span><b>{fmtH(w.week)}</b><span className="muted">{fmtH(avg)} a day on average</span></div>
          <div className="fx-stat"><span className="eyebrow">Streak</span><b>{w.streak} days</b><span className="muted">Best day {fmtH(best)}</span></div>
        </section>
        <div className="fx-grid">
          <section><header className="sh"><span className="eyebrow">{range === 'week' ? 'Last 7 days' : new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span><div className="seg sm2"><button className={range === 'week' ? 'on' : ''} onClick={() => setRange('week')}>Week</button><button className={range === 'month' ? 'on' : ''} onClick={() => setRange('month')}>Month</button></div></header>
            {range === 'month' ? <MonthHeat entries={w.entries} today={w.todayStart} /> : <>
            <div className="bars2">{w.days.map((d, i) => <div key={i} className={'c' + (d.a === w.todayStart ? ' now' : '')}><em>{d.v ? fmtH(d.v) : ''}</em><i style={{ height: Math.max(3, (d.v / max) * 100) + '%' }} /><span>{new Date(d.a).toLocaleDateString('en-US', { weekday: 'short' })}</span></div>)}</div></>}</section>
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
