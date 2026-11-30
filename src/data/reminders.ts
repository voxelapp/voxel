import { useEffect } from 'react'
import { touchSettings } from '../sync/settingkeys'
import type { Item, CalEvent } from '../shared/types'

export interface RemCfg { on: boolean; eventLead: number; taskLead: number; allDayHour: number }
export const DEF: RemCfg = { on: true, eventLead: 10, taskLead: 0, allDayHour: 9 }
const KEY = 'voxel.rem', SEEN = 'voxel.rem.seen'

export const getRem = (): RemCfg => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return DEF } }
export const setRem = (p: Partial<RemCfg>) => { localStorage.setItem(KEY, JSON.stringify({ ...getRem(), ...p })); touchSettings() }

export interface Due { key: string; title: string; body: string; kind: 'task' | 'event' }
const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

// A task due at exactly midnight has no time of day: remind at allDayHour instead.
export const taskMoment = (dueAt: number, hour: number) => { const d = new Date(dueAt); return d.getHours() === 0 && d.getMinutes() === 0 ? d.setHours(hour, 0, 0, 0) : dueAt }

/** Reminders that should fire now. Anything that went stale (more than 6 h ago) is skipped. */
export function dueReminders(tasks: Item[], events: CalEvent[], now: number, c: RemCfg, seen: Set<string>): Due[] {
  if (!c.on) return []
  const out: Due[] = [], STALE = 6 * 3600e3
  for (const t of tasks) {
    if (t.type !== 'task' || t.status === 'done' || t.deletedAt || !t.dueAt || t.id.startsWith('sample-')) continue
    const at = taskMoment(t.dueAt, c.allDayHour), key = `t:${t.id}:${t.dueAt}`
    if (seen.has(key) || now < at - c.taskLead * 60e3 || now > at + STALE) continue
    out.push({ key, kind: 'task', title: t.title, body: at > now + 30e3 ? `Due at ${clock(at)}` : 'Due now' })
  }
  for (const e of events) {
    if (e.deletedAt || e.allDay || e.id.startsWith('sample-')) continue
    const key = `e:${e.id}:${e.start}`
    if (seen.has(key) || now < e.start - c.eventLead * 60e3 || now > e.start + 15 * 60e3) continue
    const m = Math.round((e.start - now) / 60e3)
    out.push({ key, kind: 'event', title: e.title, body: m > 0 ? `Starts in ${m} min, ${clock(e.start)}` : `Started at ${clock(e.start)}` })
  }
  return out
}

export function notify(title: string, body: string) {
  try { if ('Notification' in window) { if (Notification.permission === 'default') Notification.requestPermission(); if (Notification.permission === 'granted' || (window as any).slate?.frameless) { new Notification(title, { body, silent: false }); return } } } catch {}
  window.dispatchEvent(new CustomEvent('vx-toast', { detail: `${title}: ${body}` }))
}

export function useReminders(items: Item[], events: CalEvent[]) {
  useEffect(() => {
    const run = () => {
      let seen: Set<string>; try { seen = new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')) } catch { seen = new Set() }
      const due = dueReminders(items, events, Date.now(), getRem(), seen)
      if (!due.length) return
      due.slice(0, 3).forEach(d => notify(d.title, d.body))
      if (due.length > 3) notify(`${due.length - 3} more reminders`, 'Open Voxel to see them')
      due.forEach(d => seen.add(d.key))
      localStorage.setItem(SEEN, JSON.stringify([...seen].slice(-500)))
    }
    run(); const t = setInterval(run, 20000); return () => clearInterval(t)
  }, [items, events])
}
