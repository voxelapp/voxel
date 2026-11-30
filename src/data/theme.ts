import { touchSettings } from '../sync/settingkeys'
export type ThemeId = 'notion' | 'oled' | 'light'
export const THEMES: { id: ThemeId; label: string }[] = [{ id: 'notion', label: 'Dark' }, { id: 'oled', label: 'Black' }, { id: 'light', label: 'Light' }]
export function getTheme(): ThemeId {
  const d = document.documentElement
  return d.dataset.theme !== 'dark' ? 'light' : d.dataset.variant === 'oled' ? 'oled' : 'notion'
}
const CHROME: Record<ThemeId, [string, string]> = { notion: ['#0D0E10', '#b4b4b4'], oled: ['#000000', '#b4b4b4'], light: ['#ffffff', '#44474f'] }
/** Keeps the native window buttons and background in step with the theme. */
export function syncChrome() { try { const [c, s] = CHROME[getTheme()]; (window as any).slate?.chrome?.(c, s) } catch {} }
export function applyStoredTheme() {
  const d = document.documentElement, t: ThemeId = localStorage.getItem('slate-theme') !== 'dark' ? 'light' : localStorage.getItem('voxel-variant') === 'oled' ? 'oled' : 'notion'
  if (t === 'light') delete d.dataset.theme; else d.dataset.theme = 'dark'
  if (t === 'oled') d.dataset.variant = 'oled'; else delete d.dataset.variant
  window.dispatchEvent(new Event('vx-theme')); syncChrome()
}
export function setTheme(t: ThemeId) {
  const d = document.documentElement
  if (t === 'light') delete d.dataset.theme; else d.dataset.theme = 'dark'
  if (t === 'oled') d.dataset.variant = 'oled'; else delete d.dataset.variant
  localStorage.setItem('slate-theme', t === 'light' ? 'light' : 'dark'); localStorage.setItem('voxel-variant', t === 'oled' ? 'oled' : 'notion')
  touchSettings(); window.dispatchEvent(new Event('vx-theme')); syncChrome()
}
