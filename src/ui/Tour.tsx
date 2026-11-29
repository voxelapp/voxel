import { getFeatures, viewFeature } from '../data/features'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { useUI, View } from '../store'
import { clearSample } from '../data/repo'
import type { Repos } from '../data/repo'

const byText = (sel: string, re: RegExp) => () => [...document.querySelectorAll<HTMLElement>(sel)].find(e => re.test(e.textContent || '')) ?? null
const q = (sel: string) => () => document.querySelector<HTMLElement>(sel)
interface Step { view: View; find: () => HTMLElement | null; title: string; body: string; side?: 'right' | 'bottom' | 'left' }
const ALL: Step[] = [
  { view: 'home', find: q('.nav'), title: 'Everything lives here', body: 'Home, Notes, Tasks, Calendar, Files, Focus, Cards, Syllabus and Tests. Ctrl 1 to 9 jumps between them, and Ctrl B hides the sidebar.', side: 'right' },
  { view: 'home', find: q('.search-btn'), title: 'Find or do anything', body: 'Ctrl K opens the command palette. Search notes, jump to a view, start a timer or create something without touching the mouse.', side: 'right' },
  { view: 'home', find: byText('.head button', /^\s*Capture/), title: 'Capture in a second', body: 'Ctrl N saves a thought, task or link from anywhere. Sort it out later.', side: 'bottom' },
  { view: 'home', find: byText('.side-card', /^\s*Exams/), title: 'Exam countdowns', body: 'Add an exam, final or mock to the calendar and it counts down here automatically.', side: 'left' },
  { view: 'syllabus', find: q('.syc'), title: 'Track every topic', body: 'Start from an official syllabus or paste your own. Tap the dot beside a topic to move it from not started to learning to confident.', side: 'bottom' },
  { view: 'tests', find: q('.pp-top'), title: 'Log tests, see the trend', body: 'Add upcoming tests, enter marks per subject, attach the question paper and watch your weakest subject in Insights. Timed practice lives in the other tab.', side: 'bottom' },
  { view: 'focus', find: q('.view'), title: 'Focus timer', body: 'Pick a task or subject and start a session. Your hours show up here and on Home.', side: 'bottom' },
  { view: 'home', find: q('.spaces'), title: 'One place, filter by space', body: 'Everything lives together and carries a subject. Pick a subject here or in the bar on top to see just that one, and All subjects to see it all.', side: 'right' },
]
const stepOn = (s: Step) => { const f = getFeatures(); const k = viewFeature(s.view); if (k && !f[k]) return false; if (s.title === 'Exam countdowns' && !f.tests) return false; return true }
export function Tour({ repos, hasSample, onClose }: { repos: Repos; hasSample: boolean; onClose: () => void }) {
  const [i, setI] = useState(0), [rect, setRect] = useState<DOMRect | null>(null), [vw, setVw] = useState({ w: window.innerWidth, h: window.innerHeight })
  const STEPS = useMemo(() => ALL.filter(stepOn), [])
  const end = i >= STEPS.length, step = STEPS[i]
  const close = () => { localStorage.setItem('voxel.tour', '1'); useUI.getState().go('home'); onClose() }
  useEffect(() => { if (step) useUI.getState().go(step.view) }, [i])
  useLayoutEffect(() => {
    if (!step) { setRect(null); return }
    let tries = 0, t: any
    const measure = () => { const el = step.find(); if (el && el.getBoundingClientRect().width > 0) { el.scrollIntoView({ block: 'nearest' }); setRect(el.getBoundingClientRect()) } else if (tries++ < 12) t = setTimeout(measure, 120); else setRect(null) }
    setRect(null); t = setTimeout(measure, 160)
    const r = () => { setVw({ w: innerWidth, h: innerHeight }); measure() }
    window.addEventListener('resize', r); return () => { clearTimeout(t); window.removeEventListener('resize', r) }
  }, [i])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === 'Enter') setI(x => Math.min(STEPS.length, x + 1)); else if (e.key === 'ArrowLeft') setI(x => Math.max(0, x - 1)) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  const W = 340, pad = 8
  let pos: { left: number; top: number } = { left: vw.w / 2 - W / 2, top: vw.h / 2 - 110 }
  if (rect && !end) {
    const s = step.side ?? 'bottom'
    if (s === 'right' && rect.right + W + 24 < vw.w) pos = { left: rect.right + 18, top: Math.min(vw.h - 220, Math.max(50, rect.top)) }
    else if (s === 'left' && rect.left - W - 24 > 0) pos = { left: rect.left - W - 18, top: Math.min(vw.h - 220, Math.max(50, rect.top)) }
    else pos = { left: Math.min(vw.w - W - 16, Math.max(16, rect.left)), top: Math.min(vw.h - 220, rect.bottom + 14) }
  }
  return (
    <div className="tour" role="dialog" aria-label="Guided tour">
      <div className="tour-block" onClick={e => e.stopPropagation()} />
      {rect && !end && <div className="tour-hole" style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />}
      {!rect && <div className="tour-dim" />}
      <div className="tour-tip" style={{ left: pos.left, top: pos.top, width: W }}>
        {!end ? <>
          <div className="tt-h"><span className="muted small">{i + 1} of {STEPS.length}</span><button className="iconbtn" aria-label="Close tour" onClick={close}><X size={14} /></button></div>
          <b>{step.title}</b><p>{step.body}</p>
          <div className="tt-f"><button className="btn sm" onClick={close}>Skip</button><span className="tt-sp" />{i > 0 && <button className="btn sm" onClick={() => setI(i - 1)}>Back</button>}<button className="btn sm primary" onClick={() => setI(i + 1)}>Next</button></div>
        </> : <>
          <b>That is the tour</b>
          <p>{hasSample ? 'The notes, tasks and exams you have seen are sample content. Read around, then clear it when you are ready to start with your own.' : 'You are ready to add your own notes, tasks and syllabi.'} You can replay this tour any time from the About dialog.</p>
          <div className="tt-f">{hasSample && <button className="btn sm" onClick={async () => { await clearSample(repos); close() }}>Clear sample content</button>}<span className="tt-sp" /><button className="btn sm primary" onClick={close}>{hasSample ? 'Keep exploring' : 'Start using Voxel'}</button></div>
        </>}
      </div>
    </div>
  )
}
