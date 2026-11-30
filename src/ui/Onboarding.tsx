import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, X, Plus } from 'lucide-react'
import { Mark } from './Mark'
import { THEMES, getTheme, setTheme, ThemeId } from '../data/theme'
import { WELCOME_KEY, applyPrefs, userName } from '../data/onboard'
import { FEATURES, TEMPLATES, setFeatures, type Features } from '../data/features'
import PRESETS from '../data/presets.json'
import type { Repos } from '../data/repo'

const Bar = ({ w, on }: { w: number; on?: boolean }) => <i className={'ob-bar' + (on ? ' on' : '')} style={{ width: w + '%' }} />
const Key = ({ k }: { k: string }) => <kbd className="ob-kbd">{k}</kbd>
const SLIDES: { eyebrow: string; title: string; body: string; art: () => JSX.Element }[] = [
  { eyebrow: 'Welcome', title: 'One calm place for everything you have to know and do.', body: 'Notes, tasks, calendar, planner and a PDF reader that work together. Free and offline first. Your data stays on this device unless you sign in and sync it.',
    art: () => <div className="ob-hero"><Mark size={84} /></div> },
  { eyebrow: 'Capture', title: 'Write it down the moment it comes to you.', body: 'Press Ctrl+N anywhere to capture a note or a task. Type "tomorrow" or "friday 5pm" in a task and Voxel sets the date. Drop PDFs and images straight into a note.',
    art: () => <div className="ob-art one"><div className="ob-card wide"><span className="ob-eye">Quick capture <Key k="Ctrl N" /></span><b className="ob-h">Submit problem set tomorrow 5pm</b><div className="ob-row"><span className="ob-pill">Due tomorrow 5:00 PM</span><span className="ob-pill">homework</span></div><span className="ob-line" style={{ width: '70%' }} /></div></div> },
  { eyebrow: 'Plan', title: 'See the week, then plan it.', body: 'Month, week, day and agenda views. Drag tasks from your backlog onto the calendar, and let the planner fit the day. Exams get their own countdown on Home.',
    art: () => <div className="ob-art"><div className="ob-card"><span className="ob-eye">Exams</span>{[['Physics', '12 days'], ['Chemistry', '14 days'], ['Mathematics', '18 days']].map(([a, b]) => <div className="ob-row" key={a}><b>{a}</b><span className="muted">{b}</span></div>)}</div>
      <div className="ob-card"><span className="ob-eye">Today</span>{['Solve 20 rotation problems', 'Revise reagents', 'Past paper, timed'].map((t, i) => <div className="ob-row" key={t}><span className={'ob-chk' + (i === 0 ? ' on' : '')} /><span>{t}</span></div>)}</div></div> },
  { eyebrow: 'Read', title: 'A PDF reader that lives next to your notes.', body: 'Open textbooks and papers, highlight, draw and add text, then export a marked-up copy. Your original file is never changed. Search finds text inside your PDFs.',
    art: () => <div className="ob-art one"><div className="ob-card wide"><span className="ob-eye">Determinants.pdf</span><b className="ob-h ob-hl">Transpose, swaps and proportional rows</b><span className="ob-line" style={{ width: '92%' }} /><span className="ob-line hl" style={{ width: '78%' }} /><span className="ob-line hl" style={{ width: '64%' }} /><span className="ob-line" style={{ width: '85%' }} /></div></div> },
  { eyebrow: 'Jump', title: 'Everything is one shortcut away.', body: 'Ctrl+K opens search and commands: find any note, task or PDF, switch views, start a timer. Ctrl+1 to 9 jump between sections, Alt+Left and Right go back and forward.',
    art: () => <div className="ob-art one"><div className="ob-card wide"><span className="ob-eye">Search <Key k="Ctrl K" /></span><b className="ob-h">mock</b>{['Mock test 5', 'Mock test 4', 'Physics mock test'].map((t, i) => <div className="ob-row" key={t}><span style={{ fontWeight: i ? 500 : 650 }}>{t}</span><span className="muted">{i === 2 ? 'Task' : 'Note'}</span></div>)}</div></div> },
  { eyebrow: 'Study', title: 'Built for exam season, useful all year.', body: 'Load an official syllabus and tick topics off, log test marks and see the trend, run a focus timer that tracks your hours, and review flashcards with spaced repetition.',
    art: () => <div className="ob-art"><div className="ob-card"><span className="ob-eye">Syllabus</span><div className="ob-row"><b>Mechanics</b><span className="muted">3 of 5</span></div><div className="ob-track"><Bar w={60} on /></div></div>
      <div className="ob-card ctr"><span className="ob-eye">Focus</span><div className="ob-clock">25:00</div><span className="ob-pill">Physics</span></div></div> },
]

export function Onboarding({ repos, onDone }: { repos: Repos; onDone: (wingId: string | null) => void }) {
  const total = SLIDES.length + 2
  const [i, setI] = useState(0), [name, setName] = useState(userName()), [spaces, setSpaces] = useState<string[]>([]), [custom, setCustom] = useState('')
  const [pre, setPre] = useState<string[]>([]), [sample, setSample] = useState(false), [tpl, setTpl] = useState<string[]>([]), [ft, setFt] = useState<Features>({ goals: false, tests: false, cards: false, focus: false, rooms: false }), [theme, setT] = useState<ThemeId>(getTheme()), [busy, setBusy] = useState(false)
  const finish = async (go: boolean) => { setBusy(true); const w = await applyPrefs(repos, { name, spaces, presetIds: ft.goals ? pre : [], sample }); setFeatures(ft); localStorage.setItem(WELCOME_KEY, '1'); if (!go) localStorage.setItem('voxel.tour', '1'); onDone(w) }
  // Skipping setup keeps everything on: hiding the core tools behind a skip punishes the impatient.
  const skip = () => { setFeatures({ goals: true, tests: true, cards: true, focus: true, rooms: true }); localStorage.setItem(WELCOME_KEY, '1'); localStorage.setItem('voxel.tour', '1'); onDone(null) }
  const next = () => setI(x => Math.min(total - 1, x + 1)), back = () => setI(x => Math.max(0, x - 1))
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; if (e.key === 'ArrowRight' || e.key === 'Enter') { if (i < SLIDES.length) next() } else if (e.key === 'ArrowLeft') back() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [i])
  const tog = (arr: string[], v: string, set: (a: string[]) => void) => set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])
  const pickTpl = (id: string) => { const on = tpl.includes(id) ? tpl.filter(x => x !== id) : [...tpl, id]; setTpl(on); const f: Features = { goals: false, tests: false, cards: false, focus: false, rooms: false }; for (const t of TEMPLATES) if (on.includes(t.id)) Object.assign(f, t.features); setFt(f) }
  const suggested = [...new Set(TEMPLATES.filter(t => tpl.includes(t.id)).flatMap(t => t.spaces))]; const sugg = suggested.length ? suggested : TEMPLATES[1].spaces.slice(0, 3).concat(TEMPLATES[2].spaces.slice(0, 3))
  const addCustom = () => { const v = custom.trim(); if (v && !spaces.includes(v)) setSpaces([...spaces, v]); setCustom('') }
  const slide = SLIDES[i], prefs = i === SLIDES.length, last = i === SLIDES.length + 1
  return (
    <div className="onb" role="dialog" aria-label="Welcome to Voxel">
      <div className="onb-top"><span className="ob-step">{i + 1} of {total}</span>{!last && <button className="ob-skip" onClick={skip}>Skip</button>}</div>
      <div className="onb-body" key={i}>
        {slide && <><div className="ob-stage">{slide.art()}</div><div className="ob-copy"><span className="ob-eyebrow">{slide.eyebrow}</span><h1>{slide.title}</h1><p>{slide.body}</p></div></>}
        {prefs && <div className="ob-prefs"><span className="ob-eyebrow">Make it yours</span><h1>A few quick choices.</h1><p className="ob-sub">You can change all of this later.</p>
          <label className="ob-f"><span>What should we call you?</span><input value={name} maxLength={40} placeholder="Your first name (optional)" onChange={e => setName(e.target.value)} /></label>
          <div className="ob-f"><span>Theme</span><div className="themes ob-themes" role="radiogroup" aria-label="Theme">{THEMES.map(t => <button key={t.id} role="radio" aria-checked={theme === t.id} className={'tsw ' + t.id + (theme === t.id ? ' on' : '')} onClick={() => { setTheme(t.id); setT(t.id) }}><i />{t.label}</button>)}</div></div>
          <div className="ob-f"><span>What will you use it for?</span><div className="ob-chips">{TEMPLATES.map(t => <button key={t.id} title={t.hint} className={'chip' + (tpl.includes(t.id) ? ' on' : '')} onClick={() => pickTpl(t.id)}>{tpl.includes(t.id) && <Check size={12} />}{t.label}</button>)}</div><small className="ob-note">{tpl.length ? TEMPLATES.filter(t => tpl.includes(t.id)).map(t => t.hint).join('. ') : 'Pick any. You can switch parts on or off later in About.'}</small></div>
          <div className="ob-f"><span>Extras</span><div className="ob-chips">{FEATURES.map(f => <button key={f.id} title={f.hint} className={'chip' + (ft[f.id] ? ' on' : '')} onClick={() => setFt({ ...ft, [f.id]: !ft[f.id] })}>{ft[f.id] && <Check size={12} />}{f.label}</button>)}</div></div>
          <div className="ob-f"><span>Your spaces</span><div className="ob-chips">{[...sugg, ...spaces.filter(s => !sugg.includes(s))].map(s => <button key={s} className={'chip' + (spaces.includes(s) ? ' on' : '')} onClick={() => tog(spaces, s, setSpaces)}>{spaces.includes(s) && <Check size={12} />}{s}</button>)}
            <span className="ob-add"><input value={custom} placeholder="Add another" onChange={e => setCustom(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCustom()} /><button className="iconbtn" aria-label="Add space" onClick={addCustom}><Plus size={14} /></button></span></div></div>
          {ft.goals && <div className="ob-f"><span>Start with an official syllabus</span><div className="ob-chips">{PRESETS.map(p => <button key={p.id} className={'chip' + (pre.includes(p.id) ? ' on' : '')} onClick={() => tog(pre, p.id, setPre)}>{pre.includes(p.id) && <Check size={12} />}{p.name}</button>)}</div></div>}
          <label className="rs-row ob-sw"><span><b>Show sample content</b><small>A few made-up notes and tasks so the tour has something to point at. Clear it in one click.</small></span><input type="checkbox" className="sw" role="switch" checked={sample} onChange={e => setSample(e.target.checked)} /></label></div>}
        {last && <div className="ob-done"><div className="ob-hero sm"><Mark size={56} /></div><h1>{name.trim() ? `You're set, ${name.trim()}.` : "You're all set."}</h1><p>Take a 1 minute tour of the places that matter, or jump straight in. The tour is always in the About dialog.</p>
          <div className="ob-cta"><button className="btn primary big" disabled={busy} onClick={() => finish(true)}>Show me around</button><button className="btn big" disabled={busy} onClick={() => finish(false)}>Skip the tour</button></div></div>}
      </div>
      {!last && <div className="onb-foot"><button className="btn" onClick={back} style={{ visibility: i ? 'visible' : 'hidden' }}><ArrowLeft size={14} />Back</button>
        <div className="ob-dots">{Array.from({ length: total }).map((_, k) => <button key={k} aria-label={'Step ' + (k + 1)} className={k === i ? 'on' : ''} onClick={() => setI(k)} />)}</div>
        <button className="btn primary" onClick={next}>{prefs ? 'Continue' : 'Next'}<ArrowRight size={14} /></button></div>}
    </div>
  )
}
