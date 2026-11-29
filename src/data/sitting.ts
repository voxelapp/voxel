/** A timed sitting: just a countdown with pause. Nothing is tracked per question. */
export interface Sitting { title: string; plannedSec: number; startedAt: number; pausedAt: number | null; pausedMs: number }
export const startSitting = (title: string, minutes: number, now = Date.now()): Sitting => ({ title, plannedSec: Math.max(60, Math.round(minutes * 60)), startedAt: now, pausedAt: null, pausedMs: 0 })
export const elapsedSec = (s: Sitting, now: number) => Math.max(0, Math.floor(((s.pausedAt ?? now) - s.startedAt - s.pausedMs) / 1000))
export const leftSec = (s: Sitting, now: number) => Math.max(0, s.plannedSec - elapsedSec(s, now))
export const pauseSitting = (s: Sitting, now: number): Sitting => s.pausedAt ? s : { ...s, pausedAt: now }
export const resumeSitting = (s: Sitting, now: number): Sitting => s.pausedAt ? { ...s, pausedAt: null, pausedMs: s.pausedMs + (now - s.pausedAt) } : s
export const clock = (sec: number) => { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; const p = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}` }
export const SITTING_PRESETS = [{ label: '3 hours', min: 180 }, { label: '2 hours', min: 120 }, { label: '90 min', min: 90 }, { label: '1 hour', min: 60 }, { label: '45 min', min: 45 }, { label: '30 min', min: 30 }]
export const sittingPaper = (s: Sitting, subject: string, score: number | null, max: number | null, usedSec: number) => ({
  kind: 'paper' as const, date: s.startedAt, type: 'Mock test', durationMin: Math.max(1, Math.round(usedSec / 60)),
  subjects: [{ name: subject.trim() || 'Total', score, max: max ?? 0 }], notes: '', mistakes: '', fromTimed: true })
