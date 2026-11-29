// A small on-device log so a silent failure can always be found in Settings > About.
const KEY = 'voxel-diag'
export interface DiagRow { t: number; k: string; m: string }
const read = (): DiagRow[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export function diag(k: string, m: string) {
  try { const r = read(); r.push({ t: Date.now(), k, m: String(m).slice(0, 300) }); localStorage.setItem(KEY, JSON.stringify(r.slice(-100))); window.dispatchEvent(new Event('vx-diag')) } catch { /* storage full or blocked */ }
}
export const diagRows = read
export const diagClear = () => { localStorage.removeItem(KEY); window.dispatchEvent(new Event('vx-diag')) }
/** Log it and tell the user. Never silent. */
export function fail(msg: string, err?: unknown) {
  diag('error', msg + (err ? ': ' + String((err as any)?.message ?? err) : ''))
  window.dispatchEvent(new CustomEvent('vx-toast', { detail: msg }))
}
export function installDiag() {
  window.addEventListener('error', e => diag('error', (e.message || 'error') + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')))
  window.addEventListener('unhandledrejection', e => diag('promise', String((e.reason as any)?.message ?? e.reason)))
}
