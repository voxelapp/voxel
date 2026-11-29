import { describe, it, expect } from 'vitest'
import { planMigration, examDate, linkedTests, pace, EXAM_PRESETS, isExam, daysTo } from './examgoal'
const it0 = (id: string, title: string, data: any = { kind: 'syllabus', sections: [] }) => ({ id, type: 'goal', title, data, wingId: null, deletedAt: null, createdAt: 0, updatedAt: 0 }) as any
const ev = (id: string, title: string, start: number) => ({ id, title, start, end: start + 3600000, allDay: false, calId: 'c', updatedAt: 0, deletedAt: null }) as any
const DAY = 86400000, now = Date.UTC(2026, 10, 29, 6)
describe('exam goals', () => {
  it('groups old separate CBSE syllabi into one exam in subject order and keeps JEE separate', () => {
    const plan = planMigration([it0('m', 'CBSE Class XII Mathematics (Code 041)'), it0('p', 'CBSE Class XII Physics (Code 042)'), it0('c', 'CBSE Class XII Chemistry (Code 043)'), it0('j', 'JEE Main Paper 1 (B.E./B.Tech.)'), it0('x', 'My own notes')])
    expect(plan).toEqual([{ preset: 'cbse12', subjectIds: ['p', 'c', 'm'] }, { preset: 'jee-main-legacy', subjectIds: ['j'] }])
  })
  it('does not migrate syllabi that already belong to an exam', () => {
    expect(planMigration([it0('p', 'CBSE Class XII Physics (Code 042)', { kind: 'syllabus', sections: [], examId: 'e' })])).toEqual([])
  })
  it('presets are whole exams with subjects', () => {
    const cbse = EXAM_PRESETS.find(p => p.id === 'cbse12')!
    expect(cbse.subjects.map(s => s.name)).toEqual(['Physics', 'Chemistry', 'Mathematics'])
    expect(EXAM_PRESETS.find(p => p.id === 'jee-main')!.subjects.every(s => s.sections[0].topics.length > 0)).toBe(true)
  })
  it('date: set date wins, mock tests do not set the countdown, real linked test does', () => {
    const exam = it0('e', 'JEE', { kind: 'exam', match: 'jee', subjects: [] })
    const evs = [ev('1', 'JEE mock 3', now + 3 * DAY), ev('2', 'JEE Main Session 1', now + 50 * DAY)]
    expect(isExam(exam)).toBe(true)
    expect(linkedTests(exam, evs, now).map(e => e.id)).toEqual(['1', '2'])
    expect(examDate(exam, evs, now)).toBe(now + 50 * DAY)
    expect(examDate({ ...exam, data: { ...exam.data, date: now + 9 * DAY } }, evs, now)).toBe(now + 9 * DAY)
  })
  it('pace and countdown', () => { expect(pace(14, now + 14 * DAY, now)).toBe(7); expect(pace(3, now - DAY, now)).toBeNull(); expect(daysTo(now + 2 * DAY, now)).toBe(2) })
})
