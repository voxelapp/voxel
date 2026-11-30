// Account session for the hosted web app. Only used when the app is built with VITE_WEB=1.
import { saveServer, clearServer } from '../sync/service'
export const IS_WEB = (import.meta as any).env?.VITE_WEB === '1'
export const API: string = (import.meta as any).env?.VITE_API || 'https://voxel-sync.cdn-sync.workers.dev'
const K = 'voxel.session'
export interface Session { user: string; token: string }
export const getSession = (): Session | null => { try { return JSON.parse(localStorage.getItem(K) || 'null') } catch { return null } }
const MSG: Record<string, string> = {
  'bad-login': 'Wrong username or password.', 'too-many-attempts': 'Too many tries. Wait about 15 minutes and try again.', 'bad-invite': 'That invite code is not right.',
  taken: 'That username is taken.', 'bad-username': 'Use 3 to 32 letters, numbers, dots, dashes or underscores.', 'weak-password': 'Use a password of at least 10 characters.', 'signup-closed': 'Sign-up is closed right now.',
  'account-disabled': 'This account is disabled.', 'not-admin': 'Admin only.', 'cannot-change-admin': 'The admin account cannot be changed here.', 'confirm-delete': 'Type DELETE to confirm.',
}
async function call(path: string, body: unknown, token?: string): Promise<{ ok: boolean; error?: string; data?: any }> {
  try {
    const res = await fetch(API + path, { method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {}, body: JSON.stringify(body || {}) })
    const data = await res.json().catch(() => ({}))
    return res.ok ? { ok: true, data } : { ok: false, error: MSG[data.error] || 'Something went wrong. Try again.' }
  } catch { return { ok: false, error: 'Could not reach the server. Check your connection.' } }
}
async function start(user: string, data: any) {
  // Switching accounts (or upgrading from a pasted sync token) changes the remote namespace:
  // drop the old sync baseline so stale versions cannot cause false conflict copies.
  try { const prev = JSON.parse(localStorage.getItem('slate.sync.server') || 'null'); if (prev?.token && prev.token !== data.token) localStorage.removeItem('voxel.syncbase.server') } catch { /* ignore */ }
  localStorage.setItem(K, JSON.stringify({ user, token: data.token })); await saveServer({ url: API, token: data.token })
}
export async function signIn(user: string, password: string) { const r = await call('/v1/auth/login', { user, password }); if (r.ok) await start(user.trim().toLowerCase(), r.data); return r }
export async function signUp(user: string, password: string, invite: string) { const r = await call('/v1/auth/signup', { user, password, invite }); if (r.ok) await start(user.trim().toLowerCase(), r.data); return r }
export async function recover(user: string, recovery: string, next: string) { const r = await call('/v1/auth/recover', { user, recovery, next }); if (r.ok) await start(user.trim().toLowerCase(), r.data); return r }
export async function changePassword(password: string, next: string) { const s = getSession(); return call('/v1/auth/password', { password, next }, s?.token) }
/** True when the stored session is still good. A network failure keeps you in so the app works offline. */
export async function checkSession(): Promise<boolean> {
  const s = getSession(); if (!s) return false
  try { const res = await fetch(API + '/v1/auth/me', { headers: { Authorization: 'Bearer ' + s.token } }); return res.status !== 401 } catch { return true }
}
/** Sign out and remove this device's copy of the data so the next person on this browser starts clean. Data stays in the account. */
export async function signOut(everywhere = false, wipe = IS_WEB) {
  const s = getSession()
  if (s) await call(everywhere ? '/v1/auth/logout-all' : '/v1/auth/logout', {}, s.token)
  clearServer()
  if (!wipe) { localStorage.removeItem(K); location.reload(); return }
  try { const { sharedDb } = await import('../data/repo'); sharedDb.close() } catch { /* ignore */ }
  try {
    const dbs = await (indexedDB as any).databases?.()
    for (const d of dbs || []) if (d.name) await new Promise<void>(res => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = () => res() })
  } catch { /* ignore */ }
  const keep = ['slate-theme', 'voxel-variant']; const k: Record<string, string> = {}; keep.forEach(x => { const v = localStorage.getItem(x); if (v) k[x] = v })
  localStorage.clear(); Object.entries(k).forEach(([a, b]) => localStorage.setItem(a, b)); location.reload()
}

/* ---------- admin (the hareesh account only; the server enforces it) ---------- */
export const isAdmin = () => getSession()?.user === 'hareesh'
async function acall(path: string, body?: unknown): Promise<{ ok: boolean; error?: string; data?: any }> {
  const s = getSession(); if (!s) return { ok: false, error: 'Not signed in' }
  try {
    const res = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + s.token }, body: body ? JSON.stringify(body) : undefined })
    const data = await res.json().catch(() => ({}))
    return res.ok ? { ok: true, data } : { ok: false, error: MSG[data.error] || 'Something went wrong. Try again.' }
  } catch { return { ok: false, error: 'Could not reach the server. Check your connection.' } }
}
export interface AdminAccount { user: string; created: number; disabled: number; last: number | null }
export const adminAccounts = () => acall('/v1/admin/accounts')
export const adminDisable = (user: string, disabled: boolean) => acall('/v1/admin/disable', { user, disabled })
export const adminSignupGet = () => acall('/v1/admin/signup')
export const adminSignupSet = (body: { mode?: 'invite' | 'open'; code?: string }) => acall('/v1/admin/signup', body)
export const adminDelete = (user: string) => acall('/v1/admin/delete', { user, confirm: 'DELETE' })
