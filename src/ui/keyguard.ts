/** Browser shortcuts that make a desktop app feel like a web page. Voxel handles its own keys, so these are swallowed. */
type K = { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }
export function blockedAccel(e: K, prod: boolean): boolean {
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey
  if (e.altKey && !mod && (k === 'arrowleft' || k === 'arrowright' || k === 'home')) return true
  if (k === 'browserback' || k === 'browserforward' || k === 'browserrefresh' || k === 'browserfavorites' || k === 'browsersearch' || k === 'browserhome') return true
  if (k === 'f3' || k === 'f6' || k === 'f7') return true
  if (prod && (k === 'f5' || k === 'f12')) return true
  if (!mod) return false
  if (prod && (k === 'r' || (e.shiftKey && (k === 'i' || k === 'c' || k === 'j')))) return true
  if (e.shiftKey && (k === 'delete' || k === 'o' || k === 'b' || k === 'p' || k === 'q')) return true
  if (!e.shiftKey && !e.altKey && ['j', 'u', 's', 'p', 'f', 'l', 'd', 'g', 'h', 'o', 'e'].includes(k)) return true
  if (!e.shiftKey && (k === '[' || k === ']')) return true
  return false
}
export function installKeyGuard() {
  const prod = !!(import.meta as any).env?.PROD
  window.addEventListener('keydown', e => { if (blockedAccel(e, prod)) e.preventDefault() }, true)
  window.addEventListener('mouseup', e => { if (e.button === 3 || e.button === 4) e.preventDefault() }, true)
  window.addEventListener('auxclick', e => { if (e.button === 3 || e.button === 4) e.preventDefault() }, true)
}
