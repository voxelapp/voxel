import { useEffect, useState } from 'react'
import { Cal, CalEvent, uid } from '../shared/types'
import { sharedDb } from './repo'

const bump = () => window.dispatchEvent(new Event('palace-events'))
export function useEvents(): { events: CalEvent[]; cals: Cal[] } {
  const [s, set] = useState<{ events: CalEvent[]; cals: Cal[] }>({ events: [], cals: [] })
  useEffect(() => {
    const run = async () => set({ events: (await sharedDb.events.toArray()).filter(e => !e.deletedAt), cals: (await sharedDb.cals.toArray()).filter(c => !c.deletedAt) })
    run(); window.addEventListener('palace-events', run); return () => window.removeEventListener('palace-events', run)
  }, [])
  return s
}
export async function addEvent(e: Partial<CalEvent> & { start: number; end: number; title: string; calId: string }) {
  const now = Date.now(); const rec: CalEvent = { id: uid(), allDay: false, updatedAt: now, deletedAt: null, ...e }
  await sharedDb.events.add(rec); bump(); return rec
}
export async function patchEvent(id: string, p: Partial<CalEvent>) { await sharedDb.events.update(id, { ...p, updatedAt: Date.now() }); bump() }
export const deleteEvent = (id: string) => patchEvent(id, { deletedAt: Date.now() })

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const DAY = 86400000
// "maths tuition tuesday 6pm for 2h" -> { title, start, end }. Needs a day or a time to count as an event.
export function parseQuick(text: string, now = Date.now()): { title: string; start: number; end: number } | null {
  let t = ' ' + text.trim() + ' '; let day: number | null = null, mins: number | null = null, dur = 60
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0)
  const cut = (re: RegExp) => { const m = re.exec(t); if (m) t = t.replace(m[0], ' '); return m }
  let m = cut(/\s(?:for\s+)?(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minutes)\b/i)
  if (m) dur = Math.round(parseFloat(m[1]) * (/^h/i.test(m[2]) ? 60 : 1))
  m = cut(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i)
  if (m) { let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; mins = h * 60 + +(m[2] ?? 0) }
  else { m = cut(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/); if (m) mins = +m[1] * 60 + +m[2] }
  if (mins == null) { m = cut(/\sat\s+(\d{1,2})\b/i); if (m) { let h = +m[1]; if (h < 8) h += 12; mins = h * 60 } }
  if (cut(/\s(today|tonight)\b/i)) day = d0.getTime()
  else if (cut(/\stomorrow\b/i)) day = d0.getTime() + DAY
  else { m = cut(/\s(?:on\s+|next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*\b/i); if (m) { const k = DAYS.indexOf(m[1].slice(0, 3).toLowerCase()); let diff = (k - d0.getDay() + 7) % 7; if (diff === 0 && /next/i.test(m[0])) diff = 7; day = d0.getTime() + diff * DAY } }
  if (day == null && mins == null) return null
  if (day == null) { day = d0.getTime(); if (day + mins! * 60000 < now) day += DAY }
  if (mins == null) mins = 9 * 60
  const title = t.replace(/\s+/g, ' ').replace(/\b(at|on|for)\s*$/i, '').trim()
  if (!title) return null
  const start = day + mins * 60000
  return { title: title[0].toUpperCase() + title.slice(1), start, end: start + dur * 60000 }
}

// Todoist-style task input: "pay fees tomorrow p1 #finance" -> title, due date, priority, tag.
export function parseTaskInput(text: string, now = Date.now()): { title: string; dueAt: number | null; pri: number; tags: string[] } {
  let t = text; let pri = 4; const tags: string[] = []
  t = t.replace(/(^|\s)(?:p|!)([1-3])(?=\s|$)/i, (_m, a, n) => { pri = +n; return a })
  t = t.replace(/(^|\s)#([\w-]+)/g, (_m, a, g) => { tags.push(g); return a })
  const q = parseQuick(t.trim() + ' ', now)
  if (q) { const d = new Date(q.start); const timeGiven = /\d\s*(am|pm)|\d:\d\d|\bat \d{1,2}\b/i.test(t); if (!timeGiven) d.setHours(0, 0, 0, 0); return { title: q.title, dueAt: d.getTime(), pri, tags } }
  return { title: t.replace(/\s+/g, ' ').trim(), dueAt: null, pri, tags }
}

/** Adds the events of an .ics file. Events already imported from the same file entries (same uid) are skipped, so importing twice is safe. */
export async function importIcsText(text: string, calId: string): Promise<{ added: number; skipped: number }> {
  const { parseIcs } = await import('./ics')
  const evs = parseIcs(text); const have = new Set((await sharedDb.events.toArray()).filter(e => !e.deletedAt && e.gcalId?.startsWith('ics:')).map(e => e.gcalId!))
  const now = Date.now(); const rows: CalEvent[] = []; let skipped = 0
  for (const e of evs.slice(0, 5000)) { const k = 'ics:' + e.uid; if (have.has(k)) { skipped++; continue } have.add(k); rows.push({ id: uid(), title: e.title, start: e.start, end: Math.max(e.end, e.start), allDay: e.allDay, calId, gcalId: k, updatedAt: now, deletedAt: null }) }
  if (rows.length) await sharedDb.events.bulkAdd(rows)
  bump(); return { added: rows.length, skipped }
}
