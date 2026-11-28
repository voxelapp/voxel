import { create } from 'zustand'
import { useEffect } from 'react'
import { useTimer } from './time'

/* Pomodoro-style cycles on top of the session timer. Break time is not recorded: the timer stops for the break and restarts after. */
export interface Preset { id: string; label: string; focus: number; brk: number; long: number }
export const PRESETS: Preset[] = [
  { id: 'free', label: 'Free', focus: 0, brk: 0, long: 0 },
  { id: 'p25', label: '25 / 5', focus: 25, brk: 5, long: 15 },
  { id: 'p50', label: '50 / 10', focus: 50, brk: 10, long: 20 },
]
interface C { preset: string; phase: 'idle' | 'focus' | 'break'; phaseEnd: number; round: number; label: string; wingId: string | null
  begin(label: string, wingId: string | null): Promise<void>; end(): Promise<void>; skipBreak(): void; setPreset(id: string): void }
const KEY = 'slate.cycle-preset'
let ctx: AudioContext | null = null
function chime(up: boolean) { try { ctx ??= new AudioContext(); const c = ctx; for (const [i, f] of (up ? [660, 880] : [880, 600]).entries()) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, c.currentTime + i * .18); g.gain.linearRampToValueAtTime(.12, c.currentTime + i * .18 + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + i * .18 + .5); o.connect(g); g.connect(c.destination); o.start(c.currentTime + i * .18); o.stop(c.currentTime + i * .18 + .55) } } catch {} }
export const useCycle = create<C>((set, get) => ({
  preset: localStorage.getItem(KEY) || 'free', phase: 'idle', phaseEnd: 0, round: 0, label: 'Study session', wingId: null,
  setPreset(id) { localStorage.setItem(KEY, id); set({ preset: id }) },
  async begin(label, wingId) {
    const p = PRESETS.find(x => x.id === get().preset)!; set({ label, wingId, round: 1 })
    await useTimer.getState().start(null, label, wingId)
    set({ phase: p.focus ? 'focus' : 'idle', phaseEnd: p.focus ? Date.now() + p.focus * 60000 : 0 })
  },
  async end() { set({ phase: 'idle', phaseEnd: 0, round: 0 }); await useTimer.getState().stop() },
  skipBreak() { void resume() },
}))
async function resume() {
  const s = useCycle.getState(); const p = PRESETS.find(x => x.id === s.preset)!
  chime(true); useCycle.setState({ phase: 'focus', phaseEnd: Date.now() + p.focus * 60000, round: s.round + 1 })
  await useTimer.getState().start(null, s.label, s.wingId)
}
export function useCycleDriver() {
  useEffect(() => {
    const t = setInterval(async () => {
      const s = useCycle.getState(); if (s.phase === 'idle' || Date.now() < s.phaseEnd) return
      const p = PRESETS.find(x => x.id === s.preset)!
      if (s.phase === 'focus') { chime(false); useCycle.setState({ phase: 'break', phaseEnd: Date.now() + (s.round % 4 === 0 ? p.long : p.brk) * 60000 }); await useTimer.getState().stop({ quiet: true }) }
      else await resume()
    }, 500)
    return () => clearInterval(t)
  }, [])
}
