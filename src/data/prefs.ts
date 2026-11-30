import { touchSettings, isSettingKey } from '../sync/settingkeys'
/** Small, device-local preferences. Applied to the document on start and whenever one changes. */
export const ACCENTS = [
  { id: '', label: 'Graphite', c: '#2a2d36' }, { id: '#4F6BFF', label: 'Cobalt', c: '#4F6BFF' }, { id: '#7C5CFF', label: 'Violet', c: '#7C5CFF' },
  { id: '#0E9F8E', label: 'Teal', c: '#0E9F8E' }, { id: '#2FA36B', label: 'Green', c: '#2FA36B' }, { id: '#E8743B', label: 'Orange', c: '#E8743B' }, { id: '#E0507A', label: 'Rose', c: '#E0507A' },
]
export const get = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d } catch { return d } }
export const put = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* ignore */ } if (isSettingKey(k)) touchSettings(); applyPrefs(); window.dispatchEvent(new Event('vx-prefs')) }
export const weekStart = () => (get('voxel-weekstart', '0') === '1' ? 1 : 0)
export const workHours = (): [number, number] => [+get('voxel-wh-a', '9'), +get('voxel-wh-b', '18')]
export const palmReject = () => get('voxel-palm', '1') === '1'
const hexRgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')
const shade = (h: string, f: number) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('')
export function applyPrefs() {
  const d = document.documentElement, a = get('voxel-accent', '')
  for (const p of ['--accent', '--accent-rgb', '--accent-2', '--accent-ink', '--on-accent']) d.style.removeProperty(p)
  if (a) { d.style.setProperty('--accent', a); d.style.setProperty('--accent-rgb', hexRgb(a)); d.style.setProperty('--accent-2', shade(a, .88)); d.style.setProperty('--accent-ink', shade(a, .78)); d.style.setProperty('--on-accent', '#fff') }
  else if (localStorage.getItem('voxel-accent') !== null) {
    // Graphite was picked on purpose: neutral monochrome, not the Cobalt fallback.
    const dark = d.dataset.theme === 'dark', g = dark ? '#9AA3B2' : '#2A2D36'
    d.style.setProperty('--accent', g); d.style.setProperty('--accent-rgb', hexRgb(g)); d.style.setProperty('--accent-2', g); d.style.setProperty('--accent-ink', shade(g, .82)); d.style.setProperty('--on-accent', dark ? '#10131A' : '#fff')
  }
  d.dataset.density = get('voxel-density', 'comfortable')
  const fs = get('voxel-fs', 'default')
  document.body.dataset.fs = fs
  ;(document.body.style as any).zoom = ({ small: '.94', default: '1', large: '1.08' } as Record<string, string>)[fs] ?? '1'
}
