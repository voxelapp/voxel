import { useSyncExternalStore } from 'react'
import { WELCOME_KEY } from './onboard'
import { touchSettings } from '../sync/settingkeys'

/** Optional parts of the app. Off by default for new profiles, all on for profiles that existed before spaces. */
export type FeatureId = 'goals' | 'tests' | 'cards' | 'focus' | 'rooms'
export const FEATURES: { id: FeatureId; label: string; hint: string }[] = [
  { id: 'goals', label: 'Goals', hint: 'Lists of topics or milestones with progress rings' },
  { id: 'tests', label: 'Tests', hint: 'Log scores and past papers, see trends' },
  { id: 'cards', label: 'Flashcards', hint: 'Decks with spaced repetition' },
  { id: 'focus', label: 'Focus timer', hint: 'Pomodoro sessions and weekly hours' },
  { id: 'rooms', label: 'Study rooms', hint: 'Study live with friends using a room code. Needs the Focus timer' },
]
export type Features = Record<FeatureId, boolean>
const KEY = 'voxel.features'
const all = (v: boolean): Features => ({ goals: v, tests: v, cards: v, focus: v, rooms: v })
const subs = new Set<() => void>()
let cache: Features | null = null

function load(): Features {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const j = JSON.parse(raw); return { ...all(false), rooms: j.rooms === undefined && j.focus === true && localStorage.getItem(WELCOME_KEY) === '1', ...j } }
    // A profile that finished the welcome before this version keeps everything.
    if (localStorage.getItem(WELCOME_KEY) === '1') { const f = all(true); localStorage.setItem(KEY, JSON.stringify(f)); return f }
  } catch { /* ignore */ }
  return all(false)
}
export const getFeatures = (): Features => (cache ??= load())
export function setFeatures(p: Partial<Features>) {
  cache = { ...getFeatures(), ...p }
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* ignore */ }
  touchSettings(); subs.forEach(f => f())
}
/** Re-reads after sync wrote new values, and tells subscribed views. */
export function reloadFeatures() { cache = null; subs.forEach(f => f()) }
export const useFeatures = (): Features => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, getFeatures)
export const viewFeature = (v: string): FeatureId | null => (v === 'syllabus' ? 'goals' : v === 'tests' ? 'tests' : v === 'cards' ? 'cards' : v === 'focus' ? 'focus' : null)
/** Space templates: which extras to switch on and which space names to suggest. */
export const TEMPLATES: { id: string; label: string; hint: string; features: Partial<Features>; spaces: string[] }[] = [
  { id: 'student', label: 'Student', hint: 'Subjects, syllabus, tests, flashcards, focus timer', features: { goals: true, tests: true, cards: true, focus: true }, spaces: ['Physics', 'Chemistry', 'Maths', 'Biology', 'English', 'History', 'Computer Science', 'Economics'] },
  { id: 'work', label: 'Work', hint: 'Projects with goals and a focus timer', features: { goals: true, focus: true }, spaces: ['Product', 'Design', 'Research', 'Writing', 'Admin', 'Clients'] },
  { id: 'personal', label: 'Personal', hint: 'Notes, tasks and a calendar. Nothing extra', features: {}, spaces: ['Home', 'Health', 'Money', 'Family', 'Hobbies', 'Travel'] },
]
