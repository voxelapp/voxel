export type ThemeId = 'notion' | 'oled' | 'ebony' | 'forest' | 'plum' | 'affine' | 'affinemono' | 'light'
export const THEMES: { id: ThemeId; label: string }[] = [{ id: 'notion', label: 'Midnight' }, { id: 'oled', label: 'Pure Black' }, { id: 'ebony', label: 'Ebony' }, { id: 'forest', label: 'Forest' }, { id: 'plum', label: 'Plum' }, { id: 'affine', label: 'Graphite' }, { id: 'affinemono', label: 'Graphite Mono' }, { id: 'light', label: 'Light' }]
const VARIANTS = ['oled', 'ebony', 'forest', 'plum', 'affine', 'affinemono']
export function getTheme(): ThemeId {
  const d = document.documentElement
  if (d.dataset.theme !== 'dark') return 'light'
  return (VARIANTS.includes(d.dataset.variant || '') ? d.dataset.variant : 'notion') as ThemeId
}
export function setTheme(t: ThemeId) {
  const d = document.documentElement
  if (t === 'light') delete d.dataset.theme; else d.dataset.theme = 'dark'
  if (VARIANTS.includes(t)) d.dataset.variant = t; else delete d.dataset.variant
  localStorage.setItem('slate-theme', t === 'light' ? 'light' : 'dark'); localStorage.setItem('voxel-variant', VARIANTS.includes(t) ? t : 'notion')
  window.dispatchEvent(new Event('vx-theme'))
}
