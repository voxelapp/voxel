/** Reads an .ics calendar file (Google Calendar, Apple Calendar, Outlook all export it). */
export interface IcsEvent { uid: string; title: string; start: number; end: number; allDay: boolean }

const unfold = (t: string) => t.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)
const unesc = (s: string) => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim()
/** Epoch ms of a wall clock time in a named time zone. */
function inZone(y: number, mo: number, d: number, h: number, mi: number, s: number, tz: string): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s)
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    const at = (t: number) => { const p = Object.fromEntries(f.formatToParts(new Date(t)).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) }
    let t = guess - (at(guess) - guess); t = t - (at(t) - guess); return t
  } catch { return new Date(y, mo - 1, d, h, mi, s).getTime() }
}
function when(val: string, params: string): { t: number; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(val.trim()); if (!m) return null
  const [y, mo, d] = [+m[1], +m[2], +m[3]]
  if (m[4] === undefined) return { t: new Date(y, mo - 1, d).getTime(), allDay: true }
  const [h, mi, s] = [+m[4], +m[5], +(m[6] ?? 0)]
  if (m[7]) return { t: Date.UTC(y, mo - 1, d, h, mi, s), allDay: false }
  const tz = /TZID=([^;:]+)/i.exec(params)?.[1]
  return { t: tz ? inZone(y, mo, d, h, mi, s, tz.replace(/^"|"$/g, '')) : new Date(y, mo - 1, d, h, mi, s).getTime(), allDay: false }
}
const addDay = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime() }
const addMonth = (t: number, n: number) => { const d = new Date(t); d.setMonth(d.getMonth() + n); return d.getTime() }

/** Parses events. Simple repeats (daily, weekly, monthly, yearly with COUNT, UNTIL or a one year cap) are expanded. */
export function parseIcs(text: string, now = Date.now()): IcsEvent[] {
  const out: IcsEvent[] = []; let cur: Record<string, { v: string; p: string }[]> | null = null
  for (const line of unfold(text)) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue }
    if (line === 'END:VEVENT') {
      const c = cur; cur = null; if (!c || c.STATUS?.[0]?.v.toUpperCase() === 'CANCELLED' || c['RECURRENCE-ID']) continue
      const s = c.DTSTART?.[0] && when(c.DTSTART[0].v, c.DTSTART[0].p); if (!s) continue
      const e = c.DTEND?.[0] ? when(c.DTEND[0].v, c.DTEND[0].p) : null
      const dur = e ? Math.max(0, e.t - s.t) : s.allDay ? 86400000 : 3600000
      const title = unesc(c.SUMMARY?.[0]?.v ?? '') || 'Untitled'; const uid = c.UID?.[0]?.v ?? title + s.t
      const rr = c.RRULE?.[0]?.v; const r = rr ? Object.fromEntries(rr.split(';').map(x => x.split('='))) as Record<string, string> : null
      const ex = new Set((c.EXDATE ?? []).flatMap(x => x.v.split(',')).map(v => when(v, '')?.t).filter((x): x is number => x != null))
      if (!r || !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(r.FREQ)) { out.push({ uid, title, start: s.t, end: s.t + dur, allDay: s.allDay }); continue }
      const n = Math.max(1, +(r.INTERVAL ?? 1)); const until = r.UNTIL ? when(r.UNTIL, '')?.t ?? Infinity : Infinity; const cap = Math.min(until, addMonth(Math.max(now, s.t), 12)); const count = r.COUNT ? +r.COUNT : 400
      const days = r.FREQ === 'WEEKLY' && r.BYDAY ? r.BYDAY.split(',').map(x => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].indexOf(x.slice(-2))).filter(x => x >= 0) : null
      let made = 0
      for (let k = 0; made < count && k < 2000; k++) {
        const base = r.FREQ === 'DAILY' ? addDay(s.t, k * n) : r.FREQ === 'WEEKLY' ? addDay(s.t, k * 7 * n) : r.FREQ === 'MONTHLY' ? addMonth(s.t, k * n) : addMonth(s.t, k * 12 * n)
        const starts = days ? days.map(wd => addDay(base, wd - new Date(base).getDay())).filter(t => t >= s.t).sort((a, b) => a - b) : [base]
        for (const t of starts) { if (made >= count) break; if (t > cap) { k = 99999; break } made++; if (!ex.has(t)) out.push({ uid: uid + '@' + t, title, start: t, end: t + dur, allDay: s.allDay }) }
      }
      continue
    }
    if (!cur) continue
    const i = line.indexOf(':'); if (i < 0) continue
    const head = line.slice(0, i), v = line.slice(i + 1); const sc = head.indexOf(';'); const name = (sc < 0 ? head : head.slice(0, sc)).toUpperCase()
    ;(cur[name] ??= []).push({ v, p: sc < 0 ? '' : head.slice(sc + 1) })
  }
  return out
}
