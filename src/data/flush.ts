/** Pending-save registry: editors register a function that writes their unsaved edit now. */
const pending = new Map<string, () => Promise<void> | void>()
export const setPending = (key: string, fn: (() => Promise<void> | void) | null) => { fn ? pending.set(key, fn) : pending.delete(key) }
export async function flushAll() { const fns = [...pending.values()]; pending.clear(); await Promise.allSettled(fns.map(f => f())) }
export function installFlush() {
  if (typeof window === 'undefined') return
  const go = () => { void flushAll() }
  window.addEventListener('pagehide', go); window.addEventListener('beforeunload', go); window.addEventListener('blur', go)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') go() })
  try { void navigator.storage?.persist?.() } catch { /* ignore */ }
}
