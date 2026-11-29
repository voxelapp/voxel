import type { Item, CalEvent, TimeEntry } from '../shared/types'
import { counts, isSyllabus, sectionsOf, type Section, type SyllabusData } from './syllabus'
import { isTestEvent } from './exams'
import PRESETS from './presets.json'

/** An exam goal is one object: a date, a list of subjects, and a title match for its tests. Each subject is a syllabus item that points back with examId. */
export interface ExamData { kind: 'exam'; date?: number | null; match?: string; subjects: { id: string; target?: number | null; wingId?: string | null }[]; source?: string }
export const isExam = (i: Item) => i.type === 'goal' && i.data?.kind === 'exam' && !i.deletedAt
export const examData = (i: Item): ExamData => ({ kind: 'exam', subjects: [], ...(i.data as any) })
export const isStandalone = (i: Item) => isSyllabus(i) && !(i.data as SyllabusData).examId

type PresetSec = { name: string; topics: string[] }
export interface ExamPreset { id: string; name: string; blurb: string; match: string; subjects: { name: string; sections: PresetSec[]; source?: SyllabusData['source'] }[] }
const P = PRESETS as unknown as { id: string; name: string; sections: PresetSec[]; source: SyllabusData['source'] }[]
const byId = (id: string) => P.find(p => p.id === id)!
const cbse = (id: string, name: string) => ({ name, sections: byId(id).sections, source: byId(id).source })
export const EXAM_PRESETS: ExamPreset[] = [
  { id: 'cbse12', name: 'CBSE Class 12 Boards 2027', blurb: 'Physics, Chemistry, Mathematics. Add your other subjects inside.', match: 'cbse|board|half-yearly|pre-board',
    subjects: [cbse('cbse-12-physics', 'Physics'), cbse('cbse-12-chemistry', 'Chemistry'), cbse('cbse-12-maths', 'Mathematics')] },
  { id: 'jee-main', name: 'JEE Main 2027', blurb: 'Physics, Chemistry, Mathematics from the NTA syllabus.', match: 'jee',
    subjects: ['Physics', 'Chemistry', 'Mathematics'].map(n => ({ name: n, sections: [{ name: n, topics: byId('jee-main').sections.find(s => s.name === n)?.topics ?? [] }], source: byId('jee-main').source })) },
  { id: 'clat', name: 'CLAT UG 2027', blurb: 'The five CLAT sections. Add chapters by pasting your own list.', match: 'clat',
    subjects: ['English Language', 'Current Affairs and GK', 'Legal Reasoning', 'Logical Reasoning', 'Quantitative Techniques'].map(name => ({ name, sections: [] })) },
]

export const subjectsOf = (exam: Item, items: Item[]) => examData(exam).subjects.map(s => ({ ref: s, item: items.find(i => i.id === s.id && isSyllabus(i)) })).filter((x): x is { ref: ExamData['subjects'][number]; item: Item } => !!x.item)
export const examCounts = (exam: Item, items: Item[]) => counts(subjectsOf(exam, items).flatMap(s => sectionsOf(s.item) as Section[]))
export const daysTo = (t: number, now = Date.now()) => { const a = new Date(t), b = new Date(now); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((a.getTime() - b.getTime()) / 86400000) }

/** Tests from the calendar that belong to this exam (title matches), soonest first. */
export function linkedTests(exam: Item, events: CalEvent[], now = Date.now()): CalEvent[] {
  const m = (examData(exam).match || '').trim(); if (!m) return []
  let re: RegExp; try { re = new RegExp(m, 'i') } catch { return [] }
  return events.filter(e => !e.deletedAt && e.end >= now - 86400000 && isTestEvent(e) && re.test(e.title)).sort((a, b) => a.start - b.start)
}
/** The date shown as the exam date: the one set on the goal, else the first linked test. */
export const examDate = (exam: Item, events: CalEvent[], now = Date.now()) => examData(exam).date ?? linkedTests(exam, events, now).find(e => !/mock|half-yearly|pre-board|practice|unit test/i.test(e.title))?.start ?? null

export const focusMs = (entries: TimeEntry[], wingId: string | null | undefined, since = 0) => wingId ? entries.filter(e => e.wingId === wingId && e.end > since).reduce((a, e) => a + (e.end - Math.max(e.start, since)), 0) : 0
/** Topics still to master per week to hit a target date. */
export const pace = (remaining: number, target: number, now = Date.now()) => { const d = daysTo(target, now); return d <= 0 ? null : Math.ceil(remaining / Math.max(1, d / 7)) }

/** Existing separate CBSE and JEE syllabi become one exam each. Nothing in the topic data changes, so progress stays. */
export function planMigration(items: Item[]): { preset: string; subjectIds: string[] }[] {
  const out: { preset: string; subjectIds: string[] }[] = []
  const free = items.filter(isStandalone)
  const cb = free.filter(i => /^CBSE Class XII (Physics|Chemistry|Mathematics)/.test(i.title))
  const ord = ['Physics', 'Chemistry', 'Mathematics']; cb.sort((a, b) => ord.findIndex(o => a.title.includes(o)) - ord.findIndex(o => b.title.includes(o)))
  if (cb.length) out.push({ preset: 'cbse12', subjectIds: cb.map(i => i.id) })
  const jee = free.find(i => /^JEE Main Paper 1/.test(i.title))
  if (jee) out.push({ preset: 'jee-main-legacy', subjectIds: [jee.id] })
  return out
}
