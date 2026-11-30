import { create } from 'zustand'
import { useEffect } from 'react'
import { useTimer } from './time'
import { notify } from './reminders'
import { sget, sset, touchSettings } from '../sync/settingkeys'

/* Pomodoro: focus, short break and long break with a round counter. Only focus time is recorded in the session log. */
export type Mode = 'focus' | 'short' | 'long'
export interface Cfg { focus: number; short: number; long: number; rounds: number; auto: boolean; sound: boolean }
export const DEFAULT_CFG: Cfg = { focus: 25, short: 5, long: 15, rounds: 4, auto: true, sound: true }
export const PRESETS: { id: string; label: string; cfg: Partial<Cfg> }[] = [
  { id: 'classic', label: '25 / 5', cfg: { focus: 25, short: 5, long: 15, rounds: 4 } },
  { id: 'deep', label: '50 / 10', cfg: { focus: 50, short: 10, long: 20, rounds: 3 } },
  { id: 'short', label: '15 / 3', cfg: { focus: 15, short: 3, long: 10, rounds: 4 } },
]
export const minutesOf = (c: Cfg, m: Mode) => c[m]
export const clampCfg = (c: Cfg): Cfg => ({ ...c, focus: clamp(c.focus, 1, 180), short: clamp(c.short, 1, 60), long: clamp(c.long, 1, 90), rounds: clamp(c.rounds, 2, 8) })
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(Number.isFinite(n) ? n : a)))

/** What follows a finished or skipped phase. */
export function after(mode: Mode, round: number, c: Cfg): { mode: Mode; round: number } {
  if (mode === 'focus') return { mode: round >= c.rounds ? 'long' : 'short', round }
  return { mode: 'focus', round: mode === 'long' ? 1 : round + 1 }
}

export interface P { cfg: Cfg; mode: Mode; status: 'idle' | 'running' | 'paused'; endAt: number; left: number; round: number; label: string; wingId: string | null; done: number
  setCfg(c: Partial<Cfg>): void; setMode(m: Mode): void; setSubject(label: string, wingId: string | null): void
  start(): Promise<void>; pause(): Promise<void>; skip(): Promise<void>; reset(): Promise<void>; tick(): Promise<void> }
const KEY = 'voxel.pomo'
const load = (): Partial<P> => { try { return JSON.parse(sget(KEY) || '{}') } catch { return {} } }
const persist = () => { const s = usePomo.getState(); sset(KEY, JSON.stringify({ cfg: s.cfg, mode: s.mode, status: s.status, endAt: s.endAt, left: s.left, round: s.round, label: s.label, wingId: s.wingId, done: s.done, day: new Date().toDateString() })); touchSettings() }
/** Re-read the stored state after a sync pull changed it (e.g. a session started on another device). */
export function reloadPomo() {
  const s = load() as any; if (!s || !s.status) return
  const cfg = clampCfg({ ...DEFAULT_CFG, ...(s.cfg || {}) })
  usePomo.setState({ cfg, mode: s.mode || 'focus', status: s.status === 'running' && s.endAt && s.endAt < Date.now() ? 'paused' : s.status || 'idle', endAt: s.endAt || 0, left: s.left ?? cfg.focus * 60000, round: s.round || 1, label: s.label || '', wingId: s.wingId ?? null, done: s.day === new Date().toDateString() ? s.done || 0 : 0 })
}
const saved: any = load()
const cfg0 = clampCfg({ ...DEFAULT_CFG, ...(saved.cfg || {}) })
const fresh = saved.day === new Date().toDateString()
let ctx: AudioContext | null = null
export function chime(up: boolean) { try { ctx ??= new AudioContext(); const c = ctx; for (const [i, f] of (up ? [660, 880, 990] : [880, 660, 520]).entries()) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, c.currentTime + i * .2); g.gain.linearRampToValueAtTime(.14, c.currentTime + i * .2 + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + i * .2 + .6); o.connect(g); g.connect(c.destination); o.start(c.currentTime + i * .2); o.stop(c.currentTime + i * .2 + .65) } } catch {} }

const recording = () => !!useTimer.getState().active
async function openFocus() { const s = usePomo.getState(); if (!recording()) await useTimer.getState().start(null, s.label || 'Study session', s.wingId) }
async function closeFocus(quiet = true) { if (recording()) await useTimer.getState().stop({ quiet }) }

export const usePomo = create<P>((set, get) => ({
  cfg: cfg0, mode: saved.mode || 'focus', status: saved.status || 'idle', endAt: saved.endAt || 0, left: saved.left || cfg0.focus * 60000, round: saved.round || 1, label: saved.label || '', wingId: saved.wingId ?? null, done: fresh ? saved.done || 0 : 0,
  setCfg(c) { const cfg = clampCfg({ ...get().cfg, ...c }); const s = get(); set({ cfg, ...(s.status === 'idle' ? { left: minutesOf(cfg, s.mode) * 60000 } : {}) }); persist() },
  setMode(m) { const s = get(); if (s.status === 'running') return; void closeFocus(); set({ mode: m, status: 'idle', left: minutesOf(s.cfg, m) * 60000 }); persist() },
  setSubject(label, wingId) { set({ label, wingId }); persist() },
  async start() {
    const s = get(); if (s.status === 'running') return
    const left = s.left > 0 ? s.left : minutesOf(s.cfg, s.mode) * 60000
    set({ status: 'running', left, endAt: Date.now() + left }); persist()
    if (s.mode === 'focus') await openFocus()
  },
  async pause() { const s = get(); if (s.status !== 'running') return; set({ status: 'paused', left: Math.max(0, s.endAt - Date.now()), endAt: 0 }); persist(); await closeFocus() },
  async skip() { await finish(false) },
  async reset() { const s = get(); await closeFocus(); set({ status: 'idle', left: minutesOf(s.cfg, s.mode) * 60000, endAt: 0 }); persist() },
  async tick() { const s = get(); if (s.status === 'running' && Date.now() >= s.endAt) await finish(true) },
}))

async function finish(natural: boolean) {
  const s = usePomo.getState()
  /* A round that ran to its end opens the session summary when it has no subject yet, or when it closes a full cycle. Other rounds save quietly. */
  if (s.mode === 'focus') await closeFocus(!(natural && (!s.wingId || s.label === 'Study session' || !s.label || s.round >= s.cfg.rounds)))
  const n = after(s.mode, s.round, s.cfg)
  const done = s.mode === 'focus' && natural ? s.done + 1 : s.done
  const go = natural && s.cfg.auto
  usePomo.setState({ mode: n.mode, round: n.round, done, status: go ? 'running' : 'idle', left: minutesOf(s.cfg, n.mode) * 60000, endAt: go ? Date.now() + minutesOf(s.cfg, n.mode) * 60000 : 0 })
  persist()
  if (natural) {
    if (s.cfg.sound) chime(s.mode !== 'focus')
    notify(s.mode === 'focus' ? 'Focus round done' : 'Break over', n.mode === 'focus' ? `Round ${n.round} of ${s.cfg.rounds}. Back to it.` : n.mode === 'long' ? `Take a long break, ${s.cfg.long} minutes.` : `Take a short break, ${s.cfg.short} minutes.`)
  }
  if (go && n.mode === 'focus') await openFocus()
}

/** Mount once: ticks the timer, and restores the session log if the app restarts mid-focus. */
export function usePomoDriver() {
  useEffect(() => {
    const s = usePomo.getState(); if (s.status === 'running' && s.mode === 'focus') void openFocus()
    const t = setInterval(() => void usePomo.getState().tick(), 250)
    return () => clearInterval(t)
  }, [])
}
