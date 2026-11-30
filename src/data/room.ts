import { touchSettings } from '../sync/settingkeys'
import { create } from 'zustand'
import { useEffect, useRef } from 'react'
import { usePomo, minutesOf } from './pomo'
import { useWeek, useTimer } from './time'

/* Study rooms: join by a 6 character code, no account. Only a nickname, a status, the session clock and
   three totals leave the device. Nothing about notes, tasks or titles is ever sent. */
export interface Member { id: string; nick: string; status: 'studying' | 'break' | 'idle'; el: number; label: string; today: number; week: number; streak: number; goal?: number; online: boolean }
export interface RoomGoal { min: number; by: string; at: number }
export interface Msg { id: number; uid: string; nick: string; text: string; ts: number }
interface R { msgs: Msg[]; lastId: number; send(text: string): Promise<string>; code: string; nick: string; id: string; url: string; members: Member[]; roomGoal: RoomGoal | null; at: number; error: string; shareLabel: boolean
  setNick(n: string): void; setUrl(u: string): void; setShareLabel(v: boolean): void; join(code: string): void; leave(): void; set(p: Partial<R>): void }
const K = 'voxel.room'
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('')
export const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => ALPHA[b % ALPHA.length]).join('')
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z2-9]/g, '').replace(/[IO01]/g, '').slice(0, 6)
export const DEFAULT_URL = 'https://voxel-sync.cdn-sync.workers.dev'
const saved = (() => { try { return JSON.parse(localStorage.getItem(K) || '{}') } catch { return {} } })()
const persist = () => { const s = useRoom.getState(); localStorage.setItem(K, JSON.stringify({ code: s.code, nick: s.nick, id: s.id, url: s.url, shareLabel: s.shareLabel })) }
export const useRoom = create<R>((set, get) => ({
  msgs: [], lastId: 0, code: saved.code || '', nick: saved.nick || '', id: saved.id || rid(), url: saved.url || DEFAULT_URL, shareLabel: !!saved.shareLabel, members: [], roomGoal: null, at: 0, error: '',
  setNick(nick) { set({ nick: nick.slice(0, 20) }); persist() }, setUrl(url) { set({ url: url.trim().replace(/\/+$/, '') }); persist() }, setShareLabel(shareLabel) { set({ shareLabel }); persist() },
  join(code) { set({ code, members: [], roomGoal: null, msgs: [], lastId: 0, error: '' }); persist() },
  async send(text) { const s = get(); try { const res = await fetch(`${s.url}/v1/room/${s.code}/say`, { method: 'POST', body: JSON.stringify({ id: s.id, nick: s.nick || 'Guest', text, since: s.lastId }) }); const j = await res.json().catch(() => ({})); if (res.ok) { mergeMsgs(j.msgs); return '' } return j.error === 'slow-down' ? 'Slow down a little.' : j.error === 'join-first' ? 'Reconnecting. Try again in a moment.' : 'Could not send.' } catch { return 'Offline. Not sent.' } },
  leave() { const s = get(); if (s.code) void fetch(`${s.url}/v1/room/${s.code}/leave`, { method: 'POST', body: JSON.stringify({ id: s.id }) }).catch(() => {}); set({ code: '', members: [], roomGoal: null, msgs: [], lastId: 0, error: '' }); persist() },
  set(p) { set(p) },
}))

function mergeMsgs(n?: Msg[]) { if (!n?.length) return; const s = useRoom.getState(); const seen = new Set(s.msgs.map(m => m.id)); const add = n.filter(m => !seen.has(m.id)); if (!add.length) return; const all = [...s.msgs, ...add].slice(-200); useRoom.setState({ msgs: all, lastId: all[all.length - 1].id }) }

/** Sends a heartbeat every few seconds while a room is joined and keeps the member list fresh. */
export function useRoomBeat() {
  const code = useRoom(s => s.code); const w = useWeek(); const po = usePomo(); const tm = useTimer(s => s.active)
  const ref = useRef({ w, po, tm }); ref.current = { w, po, tm }
  useEffect(() => {
    if (!code) return
    let stop = false, timer: ReturnType<typeof setTimeout>
    const beat = async () => {
      const { w, po, tm } = ref.current, r = useRoom.getState()
      const running = po.status === 'running', taskRunning = !!tm, status = running ? (po.mode === 'focus' ? 'studying' : 'break') : taskRunning ? 'studying' : 'idle'
      const el = running ? Math.max(0, minutesOf(po.cfg, po.mode) * 60000 - (po.endAt - Date.now())) : taskRunning ? Date.now() - tm!.start : 0
      try {
        const res = await fetch(`${r.url}/v1/room/${code}/hb`, { method: 'POST', body: JSON.stringify({ id: r.id, nick: r.nick || 'Guest', status, el, label: r.shareLabel && status === 'studying' ? (running ? po.label : tm?.label ?? '') : '', today: w.today, week: w.week, streak: w.streak, goal: +(localStorage.getItem('palace-goal-min') || 180), since: r.lastId }) })
        const j = await res.json().catch(() => ({}))
        if (res.ok) { useRoom.getState().set({ members: j.members, roomGoal: j.roomGoal && typeof j.roomGoal.min === 'number' ? j.roomGoal : null, at: Date.now(), error: '' }); mergeMsgs(j.msgs) }
        else useRoom.getState().set({ error: j.error === 'full' ? 'This room is full (12 people).' : res.status === 404 || res.status === 401 ? 'This server does not have study rooms yet. Update it, or paste another server address under Server.' : 'Could not reach the room.' })
      } catch { useRoom.getState().set({ error: 'Offline. Trying again.' }) }
      if (!stop) timer = setTimeout(beat, document.visibilityState === 'hidden' ? 20000 : 8000)
    }
    void beat()
    const wake = () => { if (document.visibilityState === 'visible') { clearTimeout(timer); void beat() } }
    document.addEventListener('visibilitychange', wake); window.addEventListener('online', wake); const now = () => { clearTimeout(timer); void beat() }; window.addEventListener('vx-beat', now)
    return () => { stop = true; clearTimeout(timer); window.removeEventListener('vx-beat', now); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake) }
  }, [code, po.status, po.mode])
}

export const GOAL_KEY = 'palace-goal-min'
export const myGoal = () => +(localStorage.getItem(GOAL_KEY) || 180)
/** Save your daily goal (minutes), show it in the room at once and push it to the server now. */
export function setMyGoal(min: number) {
  const n = Math.max(5, Math.min(1440, Math.round(min))); localStorage.setItem(GOAL_KEY, String(n)); touchSettings()
  const r = useRoom.getState(); r.set({ members: r.members.map(m => m.id === r.id ? { ...m, goal: n } : m) })
  window.dispatchEvent(new Event('vx-beat'))
}

/** Set the one goal the whole room adds up to (minutes). Needs a server that knows room goals; an old one keeps the sum of personal goals. */
export async function setRoomGoal(min: number) {
  const n = Math.max(0, Math.min(5940, Math.round(min))); const r = useRoom.getState()
  r.set({ roomGoal: { min: n, by: r.nick || 'Guest', at: Date.now() } })
  try { const res = await fetch(`${r.url}/v1/room/${r.code}/goal`, { method: 'POST', body: JSON.stringify({ id: r.id, min: n }) }); const j = await res.json().catch(() => ({})); if (res.ok && j.roomGoal) useRoom.getState().set({ roomGoal: j.roomGoal }) } catch { /* next heartbeat corrects it */ }
  window.dispatchEvent(new Event('vx-beat'))
}
