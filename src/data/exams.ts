import type { CalEvent } from '../shared/types'

export const EXAM_RE = /\b(final|finals|midterm|mid-term|exam|examination|mock|quiz|test|viva|practical)\b/i
const NOT_EXAM = /\b(results?|revision|review|prep|study|tuition)\b/i

export interface Exam { id: string; title: string; start: number; days: number; allDay: boolean }

const day0 = (t: number) => new Date(t).setHours(0, 0, 0, 0)
/** Whole calendar days from `now` to the exam day (0 = today). */
export const daysLeft = (start: number, now: number) => Math.round((day0(start) - day0(now)) / 86400000)

/** Upcoming exam-like calendar events, soonest first. Still shown on the day itself until it ends. */
export function upcomingExams(events: CalEvent[], now: number, limit = 6): Exam[] {
  return events
    .filter(e => !e.deletedAt && EXAM_RE.test(e.title) && !NOT_EXAM.test(e.title) && (e.allDay ? day0(e.start) >= day0(now) : e.end > now))
    .sort((a, b) => a.start - b.start).slice(0, limit)
    .map(e => ({ id: e.id, title: e.title, start: e.start, days: daysLeft(e.start, now), allDay: e.allDay }))
}

export const daysText = (d: number) => d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d} days`
