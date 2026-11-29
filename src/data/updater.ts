import { useSyncExternalStore } from 'react'
import { inTauri } from './tauri'

export type UpdState = { phase: 'idle' | 'checking' | 'ready' | 'current' | 'error' | 'installing'; version?: string; notes?: string; error?: string; dismissed?: boolean }
let st: UpdState = { phase: 'idle' }
const subs = new Set<() => void>()
const set = (p: UpdState) => { st = p; subs.forEach(f => f()) }
const T = (window as any).__TAURI__
const inv = <R,>(c: string): Promise<R> => T.core.invoke(c)

export const canUpdate = inTauri && !!T?.core
export const useUpdate = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => st)

export async function checkUpdate(silent = false) {
  if (!canUpdate || st.phase === 'checking' || st.phase === 'installing') return
  const keep = st.phase === 'ready' ? st : null
  if (!silent) set({ phase: 'checking' })
  try {
    const r = await inv<{ version: string; notes?: string } | null>('update_check')
    if (r) set({ phase: 'ready', version: r.version, notes: r.notes ?? undefined, dismissed: keep?.dismissed && keep.version === r.version })
    else set({ phase: silent ? 'idle' : 'current' })
  } catch (e) { set(silent ? { phase: 'idle' } : { phase: 'error', error: String((e as any)?.message ?? e) }) }
}

export async function installUpdate() {
  if (st.phase !== 'ready') return
  const prev = st
  set({ ...prev, phase: 'installing' })
  try { await inv('update_install') } catch (e) { set({ ...prev, phase: 'error', error: String((e as any)?.message ?? e) }) }
}

export const dismissUpdate = () => set({ ...st, dismissed: true })

if (canUpdate) setTimeout(() => { checkUpdate(true) }, 9000)
