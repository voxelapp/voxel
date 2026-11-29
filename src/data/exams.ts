import type { CalEvent, Item } from '../shared/types'

/** Words that make a calendar event look like an exam. An explicit category on the event always wins. */
export const EXAM_RE = /\b(final|finals|midterm|mid-term|exam|exams|examination|mock|quiz|test|viva|practical|half-yearly|half yearly|quarterly|annual|pre-board|unit test|periodic|jee|neet|clat|uceed|bitsat|cuet|nata|entrance)\b/i
const NOT_EXAM = /\b(results?|revision|review|prep|study|tuition|form|correction|registration|admit card|open house|interview|counselling|counseling|application|apply|deadline|merit list)\b/i
const ENTRANCE_RE = /\b(jee|neet|clat|uceed|bitsat|cuet|nata|entrance|admissions?)\b/i
const COACH_RE = /\b(dmt|dpt|mock|mocks|test series|part test|major test|grand test|weekly test|practice test|sectional|cumulative test|cycle test)\b|\b(jee|neet|clat|cuet)\b.*\btest\b/i
const SCHOOL_RE = /\b(half-yearly|half yearly|quarterly|annual|pre-board|board|unit test|periodic|terminal|midterm|mid-term|final|finals|class)\b/i

export interface TestCat { id: string; name: string; color: string; builtin?: boolean }
export const BUILTIN_CATS: TestCat[] = [{ id: 'entrance', name: 'College entrance', color: '#4F6BFF', builtin: true }, { id: 'coaching', name: 'Coaching tests', color: '#E08A2E', builtin: true }, { id: 'school', name: 'School exam', color: '#2FA36B', builtin: true }]
export const OTHER_CAT: TestCat = { id: 'other', name: 'Other tests', color: '#8b8f99', builtin: true }
export const isCatItem = (i: Item) => i.type === 'goal' && i.data?.kind === 'testcat' && !i.deletedAt
export const catsOf = (items: Item[]): TestCat[] => [...BUILTIN_CATS, ...items.filter(isCatItem).map(i => ({ id: i.id, name: i.title, color: String(i.data?.color || '#8b8f99') }))]

export interface Exam { id: string; title: string; start: number; days: number; allDay: boolean; cat: string }

const day0 = (t: number) => new Date(t).setHours(0, 0, 0, 0)
export const daysLeft = (start: number, now: number) => Math.round((day0(start) - day0(now)) / 86400000)
export const isTestEvent = (e: Pick<CalEvent, 'title' | 'testCat'>) => e.testCat ? e.testCat !== 'none' : EXAM_RE.test(e.title) && !NOT_EXAM.test(e.title)
export const catOf = (e: Pick<CalEvent, 'title' | 'testCat'>, valid?: Set<string>): string => {
  if (e.testCat && e.testCat !== 'none' && (!valid || valid.has(e.testCat))) return e.testCat
  return COACH_RE.test(e.title) ? 'coaching' : ENTRANCE_RE.test(e.title) ? 'entrance' : SCHOOL_RE.test(e.title) ? 'school' : 'other'
}

/** Upcoming exam events, soonest first. Still shown on the day itself until it ends. */
export function upcomingExams(events: CalEvent[], now: number, limit = 6, cats?: TestCat[]): Exam[] {
  const valid = cats ? new Set(cats.map(c => c.id)) : undefined
  return events
    .filter(e => !e.deletedAt && isTestEvent(e) && (e.allDay ? day0(e.start) >= day0(now) : e.end > now))
    .sort((a, b) => a.start - b.start).slice(0, limit)
    .map(e => ({ id: e.id, title: e.title, start: e.start, days: daysLeft(e.start, now), allDay: e.allDay, cat: catOf(e, valid) }))
}

export const daysText = (d: number) => d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d} days`
