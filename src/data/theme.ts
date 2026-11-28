export type ThemeId = 'notion' | 'oled' | 'light'
export const THEMES: { id: ThemeId; label: string }[] = [{ id: 'notion', label: 'Notion Dark' }, { id: 'oled', label: 'OLED Black' }, { id: 'light', label: 'Light' }]
export function getTheme(): ThemeId {
  const d = document.documentElement
  return d.dataset.theme !== 'dark' ? 'light' : d.dataset.variant === 'oled' ? 'oled' : 'notion'
}
export function setTheme(t: ThemeId) {
  const d = document.documentElement
  if (t === 'light') delete d.dataset.theme; else d.dataset.theme = 'dark'
  if (t === 'oled') d.dataset.variant = 'oled'; else delete d.dataset.variant
  localStorage.setItem('slate-theme', t === 'light' ? 'light' : 'dark'); localStorage.setItem('voxel-variant', t === 'oled' ? 'oled' : 'notion')
  window.dispatchEvent(new Event('vx-theme'))
}
