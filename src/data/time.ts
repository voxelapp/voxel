import { create } from 'zustand'
import { useEffect, useState } from 'react'
import { TimeEntry, uid } from '../shared/types'
import { sharedDb } from './repo'

const KEY = 'palace.timer'
interface Active { itemId: string | null; label: string; start: number; wingId?: string | null }
const load = (): Active | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } }
interface Pending { a: Active; end: number }
interface T { active: Active | null; pending: Pending | null; start(itemId: string | null, label: string, wingId?: string | null): Promise<void>; stop(o?: { quiet?: boolean }): Promise<void>; commit(e?: { label?: string; wingId?: string | null; notes?: string } | null): Promise<void> }
export const useTimer = create<T>((set, get) => ({
  active: load(), pending: null,
  async start(itemId, label, wingId) {
    if (get().active) await get().stop({ quiet: true })
    const a = { itemId, label, start: Date.now(), wingId: wingId ?? null }; localStorage.setItem(KEY, JSON.stringify(a)); set({ active: a })
  },
  async stop(o) {
    const a = get().active; if (!a) return
    const end = Date.now(); localStorage.removeItem(KEY); set({ active: null })
    if (end - a.start < 5000) { window.dispatchEvent(new Event('palace-time')); return }
    if (o?.quiet) { set({ pending: { a, end } }); await get().commit(); return }
    set({ pending: { a, end } })
  },
  async commit(e) {
    const p = get().pending; if (!p) return
    set({ pending: null })
    if (e === null) { window.dispatchEvent(new Event('palace-time')); return }
    const label = (e?.label ?? p.a.label).trim() || p.a.label
    await sharedDb.time.add({ id: uid(), itemId: p.a.itemId, label, wingId: e?.wingId !== undefined ? e.wingId : p.a.wingId ?? null, start: p.a.start, end: p.end, updatedAt: p.end, ...(e?.notes?.trim() ? { notes: e.notes.trim() } : {}) })
    window.dispatchEvent(new Event('palace-time'))
  },
}))
export const fmt = (ms: number) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0') }
export const fmtH = (ms: number) => { const m = Math.round(ms / 60000); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm' }
export function useNow(on: boolean) { const [n, setN] = useState(Date.now()); useEffect(() => { if (!on) return; const t = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(t) }, [on]); return n }
export function useEntries(): TimeEntry[] {
  const [e, setE] = useState<TimeEntry[]>([])
  useEffect(() => { const f = () => sharedDb.time.toArray().then(setE); f(); window.addEventListener('palace-time', f); return () => window.removeEventListener('palace-time', f) }, [])
  return e
}
export const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
export function useWeek() {
  const { active } = useTimer(); const now = useNow(!!active); const entries = useEntries(); const today = dayStart(Date.now())
  const sum = (a: number, b: number) => entries.filter(e => e.start >= a && e.start < b).reduce((s, e) => s + (e.end - e.start), 0) + (active && active.start >= a && active.start < b ? now - active.start : 0)
  const days = Array.from({ length: 7 }, (_, i) => { const a = today - (6 - i) * 86400000; return { a, v: sum(a, a + 86400000) } })
  let streak = 0; for (let i = 6; i >= 0; i--) { if (days[i].v > 0) streak++; else if (i !== 6) break }
  return { today: days[6].v, week: days.reduce((s, d) => s + d.v, 0), days, streak, todayStart: today, entries }
}
