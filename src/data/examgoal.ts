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

/** Goals that are not exams. Same shape: a goal holds sections (phases) and each has milestones to tick off. No test matching. */
export interface GoalTemplate { id: string; name: string; blurb: string; group: string; subjects: { name: string; sections: PresetSec[] }[] }
const ph = (name: string, ...topics: string[]) => ({ name, sections: [{ name, topics }] })
export const GOAL_TEMPLATES: GoalTemplate[] = [
  { id: 'fitness', group: 'Health', name: 'Fitness plan', blurb: 'Build a base, add load, then test it.', subjects: [ph('Foundation', 'Pick 3 fixed training days', 'Baseline test: record your numbers', 'Four weeks without a missed session'), ph('Build', 'Raise the main lift or distance by 10 percent', 'Add one longer session each week', 'Deload week done'), ph('Test', 'Repeat the baseline test', 'Write down what worked', 'Set the next target')] },
  { id: 'run', group: 'Health', name: 'First 10K run', blurb: 'From short easy runs to race day.', subjects: [ph('Base', 'Run 3 times a week for 3 weeks', 'Reach 30 minutes without stopping'), ph('Distance', 'Long run of 5 km', 'Long run of 8 km', 'One full 10 km run'), ph('Race', 'Pick the race and register', 'Easy week before race day', 'Race day')] },
  { id: 'habit', group: 'Health', name: 'Habit streak', blurb: 'Build a daily habit in four steps.', subjects: [ph('Set up', 'Write the habit as one small action', 'Pick a fixed time and place', 'Remove the biggest obstacle'), ph('Streaks', '7 days in a row', '21 days in a row', '45 days in a row', '66 days in a row')] },
  { id: 'reading', group: 'Learning', name: 'Reading list', blurb: 'A shelf of books with a finish line.', subjects: [ph('To read', 'Book 1', 'Book 2', 'Book 3', 'Book 4', 'Book 5'), ph('Notes', 'Write one page of notes per book', 'Share one idea from each book')] },
  { id: 'language', group: 'Learning', name: 'Learn a language', blurb: 'From first words to a real conversation.', subjects: [ph('Basics', 'Alphabet and sounds', 'First 100 words', 'Greetings and numbers'), ph('Speaking', 'Introduce yourself for 1 minute', 'First 15 minute conversation', 'Order food or ask directions'), ph('Reading and listening', 'Read a short article', 'Follow a podcast episode', 'Watch a show with local subtitles')] },
  { id: 'certification', group: 'Learning', name: 'Certification', blurb: 'Study, practise, sit the exam.', subjects: [ph('Study', 'Read the official exam guide', 'Finish every module', 'Make a one page summary'), ph('Practise', 'First practice exam', 'Review every wrong answer', 'Score above the pass mark twice'), ph('Exam', 'Book the exam date', 'Light review the day before', 'Sit the exam')] },
  { id: 'coding', group: 'Build', name: 'Coding project', blurb: 'Idea to something people can use.', subjects: [ph('Plan', 'Write what it does in two sentences', 'List the must have features', 'Choose the tools'), ph('Build', 'First working version', 'Main feature done', 'Tests for the main feature'), ph('Ship', 'Write the README', 'Deploy it', 'Show it to three people')] },
  { id: 'side', group: 'Build', name: 'Side project', blurb: 'Make progress on something of your own.', subjects: [ph('Start', 'Define the finish line', 'Block regular time each week'), ph('Make', 'First rough version', 'Get feedback from one person', 'Second version'), ph('Finish', 'Final polish', 'Share it', 'Look back on what you learned')] },
  { id: 'thesis', group: 'Learning', name: 'Thesis or long paper', blurb: 'Research, draft, revise, submit.', subjects: [ph('Research', 'Pick the question', 'Collect 20 sources', 'Read and note each source'), ph('Draft', 'Outline approved', 'First chapter', 'Full first draft'), ph('Revise', 'Feedback round', 'Edit and cite', 'Submit')] },
  { id: 'job', group: 'Career', name: 'Job search', blurb: 'From CV to offer.', subjects: [ph('Prepare', 'Update CV', 'Update profile and portfolio', 'List 30 target companies'), ph('Apply', '10 applications sent', '25 applications sent', 'Ask 3 people for a referral'), ph('Interview', 'Practise common questions', 'First interview', 'Offer decision')] },
  { id: 'savings', group: 'Money', name: 'Savings goal', blurb: 'Reach a number by a date.', subjects: [ph('Plan', 'Set the target amount and date', 'Open a separate account', 'Set an automatic transfer'), ph('Milestones', '25 percent saved', '50 percent saved', '75 percent saved', 'Target reached')] },
  { id: 'launch', group: 'Career', name: 'Launch something', blurb: 'A product, a page or a small business.', subjects: [ph('Prepare', 'Name and one line pitch', 'Landing page up', 'First 10 people to try it'), ph('Launch', 'Launch day plan', 'Announce in three places', 'Collect first feedback'), ph('After', 'Fix the top 3 problems', 'Decide what comes next')] },
]
