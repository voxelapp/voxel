import { SETTING_KEYS, SETTINGS_TS, LEGACY_TS, sget, sset, settingsTs } from './settingkeys'
import { applyPrefs } from '../data/prefs'
import { applyStoredTheme } from '../data/theme'
import { reloadFeatures } from '../data/features'
import { reloadPomo } from '../data/pomo'

export interface SettingsDoc { v: Record<string, string>; ts: number }

/** The settings worth uploading, or null on a device that has none yet. Legacy (pre-sync) settings count as age 1 so any explicit edit anywhere outranks them. */
export function snapshotSettings(): SettingsDoc | null {
  const v: Record<string, string> = {}
  for (const k of SETTING_KEYS) { const s = sget(k); if (s !== null) v[k] = s }
  if (!Object.keys(v).length) return null
  return { v, ts: settingsTs() || LEGACY_TS }
}

export function readSettingsDoc(text: string): SettingsDoc | null {
  try { const d = JSON.parse(text); if (d && d.v && typeof d.v === 'object' && typeof d.ts === 'number') return d } catch { /* ignore */ }
  return null
}

/** Two pre-sync profiles meet: a module switched on anywhere stays on; everything else follows the remote doc. */
const orFeatures = (remote: string, local: string | null): string => {
  if (!local) return remote
  try {
    const a = JSON.parse(remote), b = JSON.parse(local)
    const o: Record<string, boolean> = { ...a }
    for (const k of Object.keys(b)) o[k] = !!(a[k] || b[k])
    return JSON.stringify(o)
  } catch { return remote }
}

/** Applies a remote doc. Returns true when local values changed, so a legacy merge gets pushed back and both sides converge. */
export function applySettings(d: SettingsDoc): boolean {
  const legacy = d.ts <= LEGACY_TS && settingsTs() <= LEGACY_TS
  let changed = false
  for (const k of SETTING_KEYS) {
    if (!(k in d.v)) continue
    let val = String(d.v[k])
    if (legacy && k === 'voxel.features') val = orFeatures(val, sget(k))
    if (sget(k) !== val) changed = true
    if (val !== String(d.v[k])) changed = true
    sset(k, val)
  }
  sset(SETTINGS_TS, String(d.ts > LEGACY_TS ? d.ts : changed ? Date.now() : LEGACY_TS))
  if ('voxel.pomo' in d.v) reloadPomo()
  if (typeof window === 'undefined') return changed
  reloadFeatures(); applyStoredTheme(); applyPrefs()
  window.dispatchEvent(new Event('vx-prefs'))
  return changed
}
