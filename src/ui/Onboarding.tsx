import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, X, Plus } from 'lucide-react'
import { Mark } from './Mark'
import { THEMES, getTheme, setTheme, ThemeId } from '../data/theme'
import { WELCOME_KEY, applyPrefs, userName } from '../data/onboard'
import { FEATURES, TEMPLATES, setFeatures, type Features } from '../data/features'
import PRESETS from '../data/presets.json'
import type { Repos } from '../data/repo'

const Bar = ({ w, on }: { w: number; on?: boolean }) => <i className={'ob-bar' + (on ? ' on' : '')} style={{ width: w + '%' }} />
const SLIDES: { eyebrow: string; title: string; body: string; art: () => JSX.Element }[] = [
  { eyebrow: 'Welcome', title: 'One quiet place for everything you study.', body: 'Notes, tasks, calendar, files and a focus timer, built around how you prepare for exams. Your data stays on this device.',
    art: () => <div className="ob-hero"><Mark size={84} /></div> },
  { eyebrow: 'Plan', title: 'See the whole stretch, not just today.', body: 'Countdowns for every exam, tasks with due times, reminders that fire when they should, and a daily note to set one main goal.',
    art: () => <div className="ob-art"><div className="ob-card"><span className="ob-eye">Exams</span>{[['Physics', '12 days'], ['Chemistry', '14 days'], ['Mathematics', '18 days']].map(([a, b]) => <div className="ob-row" key={a}><b>{a}</b><span className="ob-pill">{b}</span></div>)}</div>
      <div className="ob-card"><span className="ob-eye">Today</span>{['Solve 20 rotation problems', 'Revise reagents', 'Past paper, timed'].map((t, i) => <div className="ob-row" key={t}><span className={'ob-chk' + (i === 0 ? ' on' : '')} /><span>{t}</span></div>)}</div></div> },
  { eyebrow: 'Track', title: 'Know exactly what you have covered.', body: 'Load an official syllabus or paste your own. Tap each topic from not started to learning to confident, and watch the progress add up.',
    art: () => <div className="ob-art one"><div className="ob-card wide"><span className="ob-eye">Syllabus</span><div className="ob-row"><b>Mechanics</b><span className="muted">3 of 5</span></div><div className="ob-track"><Bar w={62} on /></div>
      {[2, 2, 1, 0, 0].map((s, i) => <div className="ob-row" key={i}><span className={'ob-dot s' + s} /><span className="ob-line" style={{ width: 120 + (i * 37) % 90 }} /></div>)}</div></div> },
  { eyebrow: 'Measure', title: 'Log every test and see the trend.', body: 'Plan upcoming tests, enter marks per subject, attach the question paper, and let Voxel point at your weakest subject.',
    art: () => <div className="ob-art one"><div className="ob-card wide"><span className="ob-eye">Insights</span>
      <svg viewBox="0 0 220 60" className="ob-spark"><polyline points="6,48 52,40 98,24 144,34 190,14" /><circle cx="190" cy="14" r="4" /></svg>
      {[['Maths', 58], ['Physics', 66], ['Chemistry', 72]].map(([n, v]) => <div className="ob-row" key={n as string}><span style={{ width: 78 }}>{n}</span><div className="ob-track"><Bar w={v as number} /></div><b>{v}%</b></div>)}</div></div> },
  { eyebrow: 'Focus', title: 'Write, collect and concentrate.', body: 'Markdown notes that link to each other, files and papers in one library, flashcards with spaced repetition, and a timer that shows where your hours go.',
    art: () => <div className="ob-art"><div className="ob-card"><span className="ob-eye">Note</span><b className="ob-h">Exam revision plan</b><span className="ob-line" style={{ width: '90%' }} /><span className="ob-line" style={{ width: '72%' }} /><span className="ob-line" style={{ width: '82%' }} /></div>
      <div className="ob-card ctr"><span className="ob-eye">Focus</span><div className="ob-clock">25:00</div><span className="ob-pill">Physics</span></div></div> },
]

export function Onboarding({ repos, onDone }: { repos: Repos; onDone: (wingId: string | null) => void }) {
  const total = SLIDES.length + 2
  const [i, setI] = useState(0), [name, setName] = useState(userName()), [spaces, setSpaces] = useState<string[]>([]), [custom, setCustom] = useState('')
  const [pre, setPre] = useState<string[]>([]), [sample, setSample] = useState(false), [tpl, setTpl] = useState<string[]>([]), [ft, setFt] = useState<Features>({ goals: false, tests: false, cards: false, focus: false }), [theme, setT] = useState<ThemeId>(getTheme()), [busy, setBusy] = useState(false)
  const finish = async (go: boolean) => { setBusy(true); const w = await applyPrefs(repos, { name, spaces, presetIds: ft.goals ? pre : [], sample }); setFeatures(ft); localStorage.setItem(WELCOME_KEY, '1'); if (!go) localStorage.setItem('voxel.tour', '1'); onDone(w) }
  const skip = () => { setFeatures({ goals: false, tests: false, cards: false, focus: false }); localStorage.setItem(WELCOME_KEY, '1'); localStorage.setItem('voxel.tour', '1'); onDone(null) }
  const next = () => setI(x => Math.min(total - 1, x + 1)), back = () => setI(x => Math.max(0, x - 1))
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; if (e.key === 'ArrowRight' || e.key === 'Enter') { if (i < SLIDES.length) next() } else if (e.key === 'ArrowLeft') back() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [i])
  const tog = (arr: string[], v: string, set: (a: string[]) => void) => set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])
  const pickTpl = (id: string) => { const on = tpl.includes(id) ? tpl.filter(x => x !== id) : [...tpl, id]; setTpl(on); const f: Features = { goals: false, tests: false, cards: false, focus: false }; for (const t of TEMPLATES) if (on.includes(t.id)) Object.assign(f, t.features); setFt(f) }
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
