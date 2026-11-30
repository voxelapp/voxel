import { useFeatures } from '../data/features'
import { Together } from './Together'
import { FocusStats } from './FocusStats'
import { askText } from '../ui/Ask'
import { useState, useRef, useEffect } from 'react'
import { Play, Pause, Square, ChevronDown, BarChart3, Activity, SlidersHorizontal, Waves, Music2, VolumeX, Plus, X, Minus, Bell, BellOff } from 'lucide-react'
import { usePomo, PRESETS, minutesOf } from '../data/pomo'
import { usePlayer, AMBIENT, SOUND_KEY } from '../data/player'
import { useTimer, useNow, useWeek, fmt, fmtH } from '../data/time'
import type { TimeEntry } from '../shared/types'
import { useData } from '../ctx'
import { useUI } from '../store'
import { touchSettings } from '../sync/settingkeys'

type Tab = 'timer' | 'rooms' | 'stats'
const TABS: { id: Tab; label: string }[] = [{ id: 'timer', label: 'Timer' }, { id: 'rooms', label: 'Rooms' }, { id: 'stats', label: 'Analytics' }]
const GOAL_KEY = 'palace-goal-min'
const clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const hm = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const MICRO = '#5f6da6'

export function Focus() {
  const { active, start, stop } = useTimer(); const now = useNow(!!active); const { items, wings } = useData(); const wingId = useUI(s => s.wingId)
  const pl = usePlayer(); const fileRef = useRef<HTMLInputElement>(null)
  const [intent, setIntent] = useState(''); const [subj, setSubj] = useState<string | null>(wingId)
  const [sound, setSoundS] = useState(() => localStorage.getItem(SOUND_KEY) || 'none')
  const setSound = (v: string) => { localStorage.setItem(SOUND_KEY, v); setSoundS(v); if (active) { if (v === 'none') pl.stop(); else if (v.startsWith('amb-')) pl.playAmbient(v as any); else void pl.playTrack(v) } }
  const [setOpen, setSetOpen] = useState(false)
  const rooms = useFeatures().rooms; const [tab0, setTabS] = useState<Tab>(() => { const v = localStorage.getItem('voxel-fx-tab'); return TABS.some(t => t.id === v) ? v as Tab : 'timer' }); const tab: Tab = tab0 === 'rooms' && !rooms ? 'timer' : tab0
  const setTab = (t: Tab) => { localStorage.setItem('voxel-fx-tab', t); setTabS(t) }
  const po = usePomo(); const wk = useWeek()
  const [subjOpen, setSubjOpen] = useState(false)
  useEffect(() => { const p = useUI.getState().focusPre; if (p) { setIntent(p.intent); if (p.wingId) setSubj(p.wingId); useUI.getState().setFocusPre(null) } }, [])
  const go = () => { if (po.status === 'running') void po.pause(); else { po.setSubject(intent.trim() || 'Study session', subj); void po.start() } }
  const [goal, setGoal] = useState(() => +(localStorage.getItem(GOAL_KEY) || 180))
  const setG = async () => { const v = await askText('Daily goal in minutes', String(goal)); const n = v ? parseInt(v, 10) : 0; if (n > 0) { localStorage.setItem(GOAL_KEY, String(n)); touchSettings(); setGoal(n) } }
  const idle = po.status === 'idle'
  const wing = wings.find(w => w.id === (idle ? subj : po.wingId))
  const running = po.status === 'running'
  return (
    <div className="view">
      <div className="scroll"><div className="fx">
        <header className="head fx-head"><div><h1>Focus</h1><div className="sub">Where your study time goes</div></div></header>
        <nav className="fx-tabs" role="tablist" aria-label="Focus sections">{TABS.filter(t => t.id !== 'rooms' || rooms).map(t => <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}</nav>
        {tab !== 'timer' && <MiniTimer onOpen={() => setTab('timer')} />}
        {tab === 'timer' && active && po.status === 'idle' && <NowRunning active={active} now={Math.max(now, Date.now())} stop={stop} wings={wings} />}
        {tab === 'timer' && (!active || po.status !== 'idle') && <section className="fxb">
          <div className="fxb-card">
            <div className="fxb-dots" aria-label={'Round ' + po.round + ' of ' + po.cfg.rounds}>{Array.from({ length: po.cfg.rounds }, (_, i) => <i key={i} className={i + 1 < po.round || (po.mode === 'long' && i + 1 === po.round) ? 'on' : i + 1 === po.round && po.mode === 'focus' && !idle ? 'cur' : ''} />)}</div>
            <h2 className="fxb-title">{idle ? "What's your focus?" : po.mode === 'focus' ? (po.label || 'Study session') : po.mode === 'short' ? 'Short break' : 'Long break'}</h2>
            <div className="fxb-pillrow">
              <button className="fxb-pill" disabled={!idle} onClick={() => setSubjOpen(v => !v)} aria-expanded={subjOpen}><i className="fxb-pdot" />{wing?.name || 'Session'}<ChevronDown size={11} /></button>
              {subjOpen && idle && <div className="fxb-menu" role="menu">
                <button onClick={() => { setSubj(null); setSubjOpen(false) }}>No subject</button>
                {wings.map(w => <button key={w.id} onClick={() => { setSubj(w.id); setSubjOpen(false) }}><i style={{ background: w.color }} />{w.name}</button>)}
              </div>}
            </div>
            {idle && <input className="fxb-intent" value={intent} placeholder="Intention" onChange={e => setIntent(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} />}
            <Dial />
            <button className={'fxb-go' + (idle ? '' : ' alt')} onClick={go}>{idle ? 'START SESSION' : running ? 'PAUSE' : 'RESUME'}</button>
            <div className="fxb-bar">
              <button aria-label="Analytics" title="Analytics" onClick={() => setTab('stats')}><BarChart3 size={15} /></button>
              {rooms && <button aria-label="Rooms" title="Rooms" onClick={() => setTab('rooms')}><Activity size={15} /></button>}
              {!idle && <button aria-label="Stop and reset" title="Stop and reset" onClick={() => void po.reset()}><Square size={13} /></button>}
              <button aria-label="Timer settings" title="Timer settings" className={setOpen ? 'on' : ''} onClick={() => setSetOpen(v => !v)}><SlidersHorizontal size={15} /></button>
            </div>
            {setOpen && <div className="fxb-set">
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
            </div>}
          </div>
          <Timeline entries={wk.entries} active={active} now={Math.max(now, Date.now())} todayStart={wk.todayStart} today={wk.today} streak={wk.streak} />
        </section>}
        {tab === 'rooms' && <Together />}
        {tab === 'stats' && <FocusStats goal={goal} onGoal={setG} onStart={() => setTab('timer')} />}
      </div></div>
    </div>
  )
}

/* Instrument dial: tick ring, filled wedge, hand with tail and hub. Bone wedge, cobalt micro marks. */
function Dial() {
  const po = usePomo(); const now = useNow(po.status === 'running')
  const total = minutesOf(po.cfg, po.mode) * 60000
  const left = po.status === 'running' ? Math.max(0, po.endAt - Math.max(now, Date.now())) : po.left
  const size = 232, cx = size / 2, cy = size / 2, R = size / 2 - 10
  const sec = Math.ceil(left / 1000), mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0')
  useEffect(() => { const b = document.title.replace(/^[\d:]+ · /, ''); document.title = po.status === 'running' ? `${mm}:${ss} · ${b}` : b; return () => { document.title = b } }, [mm, ss, po.status])
  const pol = (r: number, deg: number): [number, number] => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] }
  const degOf = (ms: number) => Math.min(359.99, ms / 60000 * 6)
  const totalDeg = degOf(total), leftDeg = Math.min(totalDeg, degOf(left))
  const wedge = (deg: number, cls: string) => { if (deg <= 0.01) return null; const [x1, y1] = pol(R - 20, 0), [x2, y2] = pol(R - 20, deg); return <path key={cls} className={cls} d={`M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R - 20} ${R - 20} 0 ${deg > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`} /> }
  const handDeg = po.status === 'idle' ? totalDeg : leftDeg
  const [hx, hy] = pol(R - 14, handDeg), [tx, ty] = pol(16, handDeg + 180)
  const ticks = []
  for (let i = 0; i < 120; i++) { const d = i * 3, card = i % 30 === 0, maj = i % 5 === 0, len = card ? 13 : maj ? 8 : 4.5; const [x1, y1] = pol(R, d), [x2, y2] = pol(R - len, d); ticks.push(<line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={card ? 'tk3' : maj ? 'tk2' : 'tk1'} />) }
  const startAt = Date.now(), endAt = po.status === 'running' ? po.endAt : startAt + left
  return <div className="fxb-dialwrap">
    <svg className="fxb-dial" viewBox={`0 0 ${size} ${size}`} role="timer" aria-label={`${mm}:${ss} left`}>
      <circle cx={cx} cy={cy} r={R - 19} className="fxb-face" />
      {ticks}
      {po.status === 'idle' ? wedge(totalDeg, 'fxb-wedge') : <>{wedge(totalDeg, 'fxb-elap')}{wedge(leftDeg, 'fxb-wedge')}</>}
      <line x1={tx} y1={ty} x2={hx} y2={hy} className="fxb-hand" />
      <circle cx={cx} cy={cy} r="8" className="fxb-hub" />
      <circle cx={cx} cy={cy} r="2.8" fill={MICRO} />
    </svg>
    <div className="fxb-time">{mm}:{ss}</div>
    <div className="fxb-range">{po.status === 'idle' ? <>{hm(startAt)} &rarr; {hm(endAt)}</> : po.mode === 'focus' ? <>Round {po.round} of {po.cfg.rounds} &middot; ends {hm(endAt)}</> : <>Break &middot; ends {hm(endAt)}</>}</div>
  </div>
}

/* Today: vertical session timeline from real time entries, Session-style. */
function Timeline({ entries, active, now, todayStart, today, streak }: { entries: TimeEntry[]; active: { label: string; start: number } | null; now: number; todayStart: number; today: number; streak: number }) {
  const todays = entries.filter(e => e.start >= todayStart && e.end > e.start).sort((a, b) => a.start - b.start)
  const t0 = Math.min(todayStart + 6 * 3600e3, todays.length ? Math.floor(todays[0].start / 3600e3) * 3600e3 : Infinity, active ? Math.floor(active.start / 3600e3) * 3600e3 : Infinity)
  const t1 = Math.max(now + 30 * 60e3, t0 + 6 * 3600e3)
  const H = 430, ppm = H / (t1 - t0)
  const hours: number[] = []; for (let t = Math.ceil(t0 / 3600e3) * 3600e3; t <= t1; t += 3600e3) hours.push(t)
  const dname = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  return <div className="fxb-tl">
    <div className="fxb-tlhead"><span className="fxb-tld">{dname}</span><span className="fxb-tlsum">{fmtH(today)} focus &middot; {streak} day streak</span></div>
    <div className="fxb-tlgrid" style={{ height: H }}>
      {hours.map(t => <div key={t} className="fxb-hr" style={{ top: (t - t0) * ppm }}><span>{hm(t)}</span></div>)}
      {todays.map(e => <div key={e.id} className="fxb-ev" style={{ top: (e.start - t0) * ppm, height: Math.max(20, (e.end - e.start) * ppm - 3) }}><b>{e.label || 'Session'}</b><small>{fmtH(e.end - e.start)}</small></div>)}
      {active && <div className="fxb-ev run" style={{ top: (active.start - t0) * ppm, height: Math.max(20, (now - active.start) * ppm - 3) }}><b>{active.label || 'Session'}</b><small>running</small></div>}
      {now >= t0 && now <= t1 && <div className="fxb-now" style={{ top: (now - t0) * ppm }} />}
      {!todays.length && !active && <div className="fxb-empty">No sessions yet today. Start one on the left.</div>}
    </div>
  </div>
}

function NowRunning({ active, now, stop, wings }: { active: { itemId: string | null; label: string; start: number; wingId?: string | null }; now: number; stop: () => Promise<void>; wings: { id: string; name: string; color: string }[] }) {
  const wing = wings.find(w => w.id === active.wingId)
  return <section className="fx-now" aria-live="off">
    <div className="eyebrow">Task timer running</div>
    <b className="fx-now-t mono">{fmt(Math.max(0, now - active.start))}</b>
    <div className="fx-now-l">{active.label}</div>
    {wing && <div className="fx-now-w"><i style={{ background: wing.color }} />{wing.name}</div>}
    <div className="muted">Started {clock(active.start)}. Times one task, separate from focus rounds.</div>
    <div className="pomo-ctl"><button className="pomo-go" onClick={() => void stop()}><Square size={16} />Stop</button></div>
  </section>
}

function MiniTimer({ onOpen }: { onOpen: () => void }) {
  const po = usePomo(); const now = useNow(po.status === 'running')
  const { active, stop } = useTimer(); const snow = useNow(!!active)
  if (active) {
    return <div className="fx-mini"><button className="fx-mini-o" onClick={onOpen} aria-label="Open the timer"><b>{fmt(Math.max(0, Math.max(snow, Date.now()) - active.start))}</b><span>{active.label || 'Session'} · running</span></button><button className="fx-mini-p" aria-label="Stop" onClick={() => void stop()}><Square size={14} /></button></div>
  }
  if (po.status === 'idle') return null
  const left = po.status === 'running' ? Math.max(0, po.endAt - Math.max(now, Date.now())) : po.left
  const sec = Math.ceil(left / 1000), t = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0')
  return <div className="fx-mini"><button className="fx-mini-o" onClick={onOpen} aria-label="Open the timer"><b>{t}</b><span>{po.status === 'paused' ? 'Paused' : po.mode === 'focus' ? 'Focusing' : 'Break'} · {po.label || 'Study session'}</span></button><button className="fx-mini-p" aria-label={po.status === 'running' ? 'Pause' : 'Resume'} onClick={() => void (po.status === 'running' ? po.pause() : po.start())}>{po.status === 'running' ? <Pause size={14} /> : <Play size={14} />}</button></div>
}

function Step({ label: label2, unit, v, on }: { label: string; unit: string; v: number; on: (n: number) => void }) {
  return <div className="step"><span>{label2}</span><div><button aria-label={'Less ' + label2} onClick={() => on(v - (v > 30 && unit ? 5 : 1))}><Minus size={12} /></button><b>{v}{unit && <small>{unit}</small>}</b><button aria-label={'More ' + label2} onClick={() => on(v + (v >= 30 && unit ? 5 : 1))}><Plus size={12} /></button></div></div>
}
