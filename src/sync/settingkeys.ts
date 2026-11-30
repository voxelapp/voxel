// Account-wide settings that sync between devices, as one small doc, newest edit wins.
// Device-only choices (text size, density, embedding tier, open panels) stay local on purpose.
export const SETTING_KEYS = [
  'voxel.features', // module toggles: goals, tests, cards, focus, rooms
  'slate-theme', 'voxel-variant', // theme
  'voxel-accent', 'voxel-weekstart', 'voxel-wh-a', 'voxel-wh-b', 'voxel-palm',
  'palace-goal-min', 'voxel.weekGoal', // focus and syllabus goals
  'voxel.rem', // reminder settings
  'voxel.nosb', // sidebar hidden
  'voxel-cap', // quick-capture box contents
  'voxel.pomo', // pomodoro preferences (durations, subject)
]
export const SETTINGS_TS = 'voxel.settings.ts'
export const SETTINGS_NAME = 'settings.json'
/** Settings written before sync existed carry this age, so any real edit anywhere beats them. */
export const LEGACY_TS = 1
const mem = new Map<string, string>()
export const sget = (k: string): string | null => (typeof localStorage !== 'undefined' ? localStorage.getItem(k) : mem.get(k) ?? null)
export const sset = (k: string, v: string) => { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); else mem.set(k, v) }
export const settingsTs = () => +(sget(SETTINGS_TS) || 0)
export const touchSettings = () => sset(SETTINGS_TS, String(Date.now()))
export const isSettingKey = (k: string) => SETTING_KEYS.includes(k)
