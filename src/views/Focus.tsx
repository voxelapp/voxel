import { useFeatures } from '../data/features'
import { Rings } from '../ui/Rings'
import { Together } from './Together'
import { FocusStats } from './FocusStats'
import { askText } from '../ui/Ask'
import { useState, useRef, useEffect } from 'react'
import { Play, Pause, Square, SkipForward, RotateCcw, Waves, Music2, VolumeX, Plus, X, Minus, Bell, BellOff, ChevronDown } from 'lucide-react'
import { usePomo, PRESETS, minutesOf, type Mode } from '../data/pomo'
import { usePlayer, AMBIENT, SOUND_KEY } from '../data/player'
import { useTimer, useNow, useWeek, fmt, fmtH, dayStart } from '../data/time'
import { useData } from '../ctx'
import { useUI } from '../store'
import { touchSettings } from '../sync/settingkeys'

type Tab = 'timer' | 'rooms' | 'stats'
const TABS: { id: Tab; label: string }[] = [{ id: 'timer', label: 'Timer' }, { id: 'rooms', label: 'Rooms' }, { id: 'stats', label: 'Analytics' }]
const GOAL_KEY = 'palace-goal-min'
const clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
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
  useEffect(() => { const p = useUI.getState().focusPre; if (p) { setIntent(p.intent); if (p.wingId) setSubj(p.wingId); useUI.getState().setFocusPre(null) } }, [])
  const go = () => { if (po.status === 'running') void po.pause(); else { po.setSubject(intent.trim() || 'Study session', subj); void po.start() } }
  const [goal, setGoal] = useState(() => +(localStorage.getItem(GOAL_KEY) || 180))
  const setG = async () => { const v = await askText('Daily goal in minutes', String(goal)); const n = v ? parseInt(v, 10) : 0; if (n > 0) { localStorage.setItem(GOAL_KEY, String(n)); touchSettings(); setGoal(n) } }
  return (
    <div className="view">
      <div className="scroll"><div className="fx">
        <header className="head fx-head"><div><h1>Focus</h1><div className="sub">Where your study time goes</div></div></header>
        <nav className="fx-tabs" role="tablist" aria-label="Focus sections">{TABS.filter(t => t.id !== 'rooms' || rooms).map(t => <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}</nav>
        {tab !== 'timer' && <MiniTimer onOpen={() => setTab('timer')} />}
        {tab === 'timer' && active && po.status === 'idle' && <NowRunning active={active} now={Math.max(now, Date.now())} stop={stop} wings={wings} />}
        {tab === 'timer' && (!active || po.status !== 'idle') && <section className={'pomo ' + po.mode}>
          <div className="pomo-l">
            <div className="seg pomo-modes">{(['focus', 'short', 'long'] as Mode[]).map(m => <button key={m} className={po.mode === m ? 'on' : ''} disabled={po.status === 'running'} onClick={() => po.setMode(m)}><span>{m === 'focus' ? 'Focus' : m === 'short' ? 'Short break' : 'Long break'}</span><small>{po.cfg[m]} min</small></button>)}</div>
            {po.status === 'idle' && <div className="pomo-hint">{po.mode === 'focus' ? `Focus ${po.cfg.focus} min, rest ${po.cfg.short} min. After ${po.cfg.rounds} rounds, a ${po.cfg.long} min long break. Only focus time counts.` : po.mode === 'short' ? `A ${po.cfg.short} min rest between focus rounds. Breaks never count toward your totals.` : `A ${po.cfg.long} min rest after ${po.cfg.rounds} focus rounds.`}</div>}
            <div className="pomo-today"><b>{fmtH(wk.today) === '0m' ? 'No time' : fmtH(wk.today)}</b> focused today{wk.streak > 1 ? ` · ${wk.streak}-day streak` : ''}</div>
            <Ring />
            <input className="fx-intent fx-main" value={po.status === 'idle' ? intent : po.label} disabled={po.status !== 'idle'} placeholder="What will you work on?" onChange={e => setIntent(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} />
            <div className="pomo-subj" role="group" aria-label="Subject">{(po.status === 'idle' ? wings : wings.filter(x => x.id === po.wingId)).map(x => <button key={x.id} className={'sj' + ((po.status === 'idle' ? subj : po.wingId) === x.id ? ' on' : '')} disabled={po.status !== 'idle'} onClick={() => setSubj(subj === x.id ? null : x.id)}><i style={{ background: x.color }} />{x.name}</button>)}</div>
            {<div className={'pomo-pre' + (po.status === 'idle' && po.mode === 'focus' ? '' : ' off')} aria-hidden={!(po.status === 'idle' && po.mode === 'focus')} role="group" aria-label="Session length">{PRESETS.map(x => <button key={x.id} className={po.cfg.focus === x.cfg.focus && po.cfg.short === x.cfg.short ? 'on' : ''} onClick={() => po.setCfg(x.cfg)}>{x.label.replace(' / ', ' · ')}<small>min</small></button>)}</div>}
            <div className="pomo-dots" aria-label={'Round ' + po.round + ' of ' + po.cfg.rounds}>{Array.from({ length: po.cfg.rounds }, (_, i) => <i key={i} className={i + 1 < po.round || (po.mode === 'long' && i + 1 === po.round) ? 'on' : i + 1 === po.round && po.mode === 'focus' ? 'cur' : ''} />)}<span>Round {po.round} of {po.cfg.rounds}</span></div>
            <div className="pomo-ctl">
              <button className="pomo-sec" aria-label="Reset" title="Reset the timer" onClick={() => void po.reset()}><RotateCcw size={15} />Reset</button>
              <button className="pomo-go" onClick={go}>{po.status === 'running' ? <><Pause size={16} />Pause</> : <><Play size={16} />{po.status === 'paused' ? 'Resume' : 'Start'}</>}</button>
              <button className="pomo-sec" aria-label="Skip" title="Skip to the next phase" onClick={() => void po.skip()}>Skip<SkipForward size={15} /></button>
            </div>
            <div className="pomo-next">{po.mode === 'focus' ? `Next: ${po.round >= po.cfg.rounds ? 'long' : 'short'} break · ${po.round >= po.cfg.rounds ? po.cfg.long : po.cfg.short} min` : `Next: focus round ${po.mode === 'long' ? 1 : po.round + 1} · ${po.cfg.focus} min`}</div>
          </div>
          <div className="pomo-more"><button className={'pomo-tg' + (setOpen ? ' open' : '')} aria-expanded={setOpen} onClick={() => setSetOpen(v => !v)}>Settings<ChevronDown size={14} /></button>
          {setOpen && <div className="pomo-r">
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
        </section>}
        {tab === 'rooms' && <Together />}
        {tab === 'stats' && <FocusStats goal={goal} onGoal={setG} onStart={() => setTab('timer')} />}
      </div></div>
    </div>
  )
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
    <svg viewBox="0 0 240 240"><circle cx="120" cy="120" r={R} className="rt" /><circle cx="120" cy="120" r={R} className={"rf" + (po.status === "idle" ? " idle" : "")} strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform="rotate(-90 120 120)" /></svg>
    <div className="rc"><b>{mm}:{ss}</b><span>{po.mode === 'focus' ? (po.status === 'running' ? 'Focusing' : po.status === 'paused' ? 'Paused' : 'Ready') : po.mode === 'short' ? 'Short break' : 'Long break'}</span></div></div>
}
