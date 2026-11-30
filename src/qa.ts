import type { Repos } from './data/repo'
import { applyPrefs, WELCOME_KEY, TOUR_KEY } from './data/onboard'
import { setFeatures } from './data/features'

/** True only in CI visual-QA builds (VITE_QA=1). Release builds never set it. */
export const QA = (import.meta as any).env?.VITE_QA === '1'
const SEEDED = 'voxel.qaSeeded'

/**
 * Visual-QA builds only: skip first-run setup, switch every optional feature on
 * and seed the app's generic sample content, so screenshot runs start from a
 * deterministic, data-filled profile. Inert in normal builds.
 */
export async function qaBoot(r: Repos) {
  if (!QA) return
  try { localStorage.setItem(WELCOME_KEY, '1'); localStorage.setItem(TOUR_KEY, '1') } catch { /* ignore */ }
  setFeatures({ goals: true, tests: true, cards: true, focus: true, rooms: true })
  try {
    if (localStorage.getItem(SEEDED) === '1') return
    localStorage.setItem(SEEDED, '1')
  } catch { /* ignore */ }
  await applyPrefs(r, { name: '', spaces: ['Physics', 'Chemistry'], presetIds: [], sample: true })
  window.dispatchEvent(new Event('palace-synced'))
}
