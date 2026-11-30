import { useEffect, useState } from 'react'
import { sharedDb } from '../data/repo'
import { syncOnce } from './engine'
import { driveRemote } from './drive'
import { serverRemote, testServer, ServerCfg } from './server'

interface DriveApi { status(): Promise<{ configured: boolean; connected: boolean }>; connect(): Promise<{ ok: boolean; error?: string }>; token(): Promise<string>; disconnect(): Promise<boolean> }
const api = (): DriveApi | null => (window as any).slate?.drive ?? null
export type SyncState = { phase: 'off' | 'idle' | 'syncing' | 'error'; last?: number; error?: string; drive: 'unavailable' | 'needs-setup' | 'signed-out' | 'connected'; reconnect?: boolean; server: ServerCfg | null }
const CFG = 'slate.sync.server'
const loadCfg = (): ServerCfg | null => { try { return JSON.parse(localStorage.getItem(CFG) || 'null') } catch { return null } }
let state: SyncState = { phase: 'off', drive: 'unavailable', server: loadCfg() }; const subs = new Set<() => void>()
const set = (s: Partial<SyncState>) => { state = { ...state, ...s }; subs.forEach(f => f()) }
let timer: any = null
const active = () => !!state.server || state.drive === 'connected'
const arm = () => { if (active() && !timer) { timer = setInterval(() => syncNow(), 120000); syncNow() } if (!active()) { clearInterval(timer); timer = null; set({ phase: 'off' }) } }

export async function refreshStatus() {
  const a = api(); if (!a) { set({ drive: 'unavailable' }); return arm() }
  const s = await a.status(); set({ drive: !s.configured ? 'needs-setup' : !s.connected ? 'signed-out' : 'connected', ...(s.connected ? { reconnect: false } : {}) }); arm()
}
export async function connectDrive() { const a = api(); if (!a) return; const r = await a.connect(); r.ok ? await refreshStatus() : set({ drive: r.error === 'not-configured' ? 'needs-setup' : state.drive, error: r.error, phase: r.error === 'not-configured' ? state.phase : 'error' }) }
export async function disconnectDrive() { await api()?.disconnect(); await refreshStatus() }
export async function saveServer(cfg: ServerCfg) { const c = { ...cfg, url: cfg.url.trim().replace(/\/+$/, '') }; localStorage.setItem(CFG, JSON.stringify(c)); set({ server: c, error: undefined }); arm(); await syncNow() }
export function clearServer() { localStorage.removeItem(CFG); set({ server: null }); arm() }
export { testServer }
export async function syncNow() {
  if (state.phase === 'syncing' || !navigator.onLine || !active()) return
  set({ phase: 'syncing' })
  const changed = () => ['palace-files', 'palace-time', 'palace-events', 'palace-tracks', 'palace-synced'].forEach(n => window.dispatchEvent(new Event(n)))
  try {
    if (state.server) await syncOnce(sharedDb, serverRemote(state.server), changed, 'server')
    const a = api(); if (a && state.drive === 'connected') await syncOnce(sharedDb, driveRemote(() => a.token()), changed, 'drive')
    set({ phase: 'idle', last: Date.now(), error: undefined })
  } catch (e: any) { const m = String(e?.message ?? e); if (m.includes('reconnect')) { set({ phase: 'idle', drive: 'signed-out', reconnect: true, error: undefined }); arm() } else { set({ phase: 'error', error: m.slice(0, 120) }); setTimeout(() => { if (state.phase === 'error') void syncNow() }, 30000) } }
}
export function useSync(): SyncState { const [, n] = useState(0); useEffect(() => { const f = () => n(x => x + 1); subs.add(f); refreshStatus(); return () => { subs.delete(f) } }, []); return state }
