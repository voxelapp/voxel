import { touchSettings } from '../sync/settingkeys'
import type { Item } from '../shared/types'

export type Level = 0 | 1 | 2 // not started, learning, confident
export interface Topic { id: string; t: string; s: Level; at?: number }
export interface Section { id: string; name: string; topics: Topic[] }
export interface SyllabusData { kind: 'syllabus'; examId?: string; sections: Section[]; source?: { name: string; url: string; date: string } }

const uid = () => Math.random().toString(36).slice(2, 10)
export const isSyllabus = (i: Item) => i.type === 'goal' && i.data?.kind === 'syllabus' && !i.deletedAt
export const sectionsOf = (i: Item): Section[] => (i.data as SyllabusData).sections ?? []

/** Outline text to sections. A line starting with "#" (or ending in ":") starts a section; every other line is a topic.
 *  Bullets, numbering and indentation are stripped. Topics before any heading go in "Topics". */
export function parseOutline(text: string): Section[] {
  const out: Section[] = []; let cur: Section | null = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue
    const head = line.match(/^#{1,6}\s*(.+)$/) ?? (line.endsWith(':') && !/^[-*•\d]/.test(line) ? [line, line.slice(0, -1)] : null)
    if (head) { cur = { id: uid(), name: head[1].trim(), topics: [] }; out.push(cur); continue }
    const t = line.replace(/^([-*•]|\d+[.)])\s+/, '').trim(); if (!t) continue
    if (!cur) { cur = { id: uid(), name: 'Topics', topics: [] }; out.push(cur) }
    cur.topics.push({ id: uid(), t, s: 0 })
  }
  return out.filter(s => s.topics.length)
}

export const counts = (secs: Section[]) => {
  let n = 0, learning = 0, done = 0
  for (const s of secs) for (const t of s.topics) { n++; if (t.s === 1) learning++; if (t.s === 2) done++ }
  return { n, learning, done, pct: n ? Math.round((done / n) * 100) : 0, started: n ? Math.round(((done + learning * 0.5) / n) * 100) : 0 }
}
export const nextLevel = (l: Level): Level => ((l + 1) % 3) as Level
export const LEVELS = ['Not started', 'In progress', 'Done'] as const
export const newSyllabusData = (sections: Section[], source?: SyllabusData['source']): SyllabusData => ({ kind: 'syllabus', sections, ...(source ? { source } : {}) })
export const newId = uid

export const weekStart = (now: number) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime() }
export const blocksThisWeek = (secs: Section[], now: number) => { const w = weekStart(now); let n = 0; for (const s of secs) for (const t of s.topics) if (t.s === 2 && (t.at ?? 0) >= w) n++; return n }
export const withLevel = (t: Topic, now = Date.now()): Topic => { const s = nextLevel(t.s); const { at: _a, ...rest } = t; return s === 2 ? { ...rest, s, at: now } : { ...rest, s } }
const GOAL_KEY = 'voxel.weekGoal'
export const weekGoal = () => { try { const v = parseInt(localStorage.getItem(GOAL_KEY) || '', 10); return v > 0 ? v : 7 } catch { return 7 } }
export const setWeekGoal = (n: number) => { try { localStorage.setItem(GOAL_KEY, String(Math.max(1, Math.min(99, Math.round(n))))); touchSettings() } catch { /* ignore */ } }
