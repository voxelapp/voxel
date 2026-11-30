/* Same-device tab propagation: localStorage is shared across tabs, but live stores
   only read it at module load. The native storage event fires in every OTHER tab,
   so re-apply the relevant slice when a synced key changes there. */
import { isSettingKey } from './settingkeys'
import { reloadFeatures } from '../data/features'
import { applyStoredTheme } from '../data/theme'
import { applyPrefs } from '../data/prefs'
import { reloadPomo } from '../data/pomo'

let installed = false
export function installTabSync() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('storage', (e) => {
    if (!e.key || !isSettingKey(e.key)) return
    if (e.key === 'voxel.features') reloadFeatures()
    else if (e.key === 'slate-theme' || e.key === 'voxel-variant') applyStoredTheme()
    else if (e.key === 'voxel.pomo') reloadPomo()
    applyPrefs()
    window.dispatchEvent(new Event('vx-prefs'))
  })
}
