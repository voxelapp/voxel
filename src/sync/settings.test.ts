import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { createRepos, AppDB } from '../data/repo'
import { syncOnce, Remote } from './engine'

class LS {
  m = new Map<string, string>()
  getItem = (k: string) => this.m.get(k) ?? null
  setItem = (k: string, v: string) => void this.m.set(k, String(v))
  removeItem = (k: string) => void this.m.delete(k)
  clear = () => this.m.clear()
}
const use = (ls: LS) => { (globalThis as any).localStorage = ls }
const mem = (): Remote => { const m = new Map<string, { b: Blob; u: number }>(); return { async list() { return [...m].map(([name, v]) => ({ name, u: v.u })) }, async read(n) { return m.get(n)!.b }, async write(n, b, u) { m.set(n, { b, u }) } } }
const OFF = { goals: false, tests: false, cards: false, focus: false, rooms: false }

describe('settings sync', () => {
  it('legacy devices converge, and a module switched on anywhere stays on', async () => {
    const remote = mem(); const lsA = new LS(), lsB = new LS()
    const A = createRepos(new AppDB('sa')), B = createRepos(new AppDB('sb'))
    // A is a desktop profile from before settings sync: Focus and Goals on, cobalt accent
    lsA.setItem('voxel.features', JSON.stringify({ ...OFF, goals: true, focus: true }))
    lsA.setItem('voxel-accent', '#4F6BFF')
    // B is a fresh web profile: everything off, no accent picked
    lsB.setItem('voxel.features', JSON.stringify(OFF))
    use(lsA); expect((await syncOnce(A.db, remote, undefined, 'ka')).pushed).toBe(1)
    use(lsB); expect((await syncOnce(B.db, remote, undefined, 'kb')).pulled).toBe(1)
    const fb = JSON.parse(lsB.getItem('voxel.features')!)
    expect([fb.goals, fb.focus, fb.tests]).toEqual([true, true, false])
    expect(lsB.getItem('voxel-accent')).toBe('#4F6BFF')
    // B pushes the merged doc back so A settles on the same values, then all quiet
    expect((await syncOnce(B.db, remote, undefined, 'kb')).pushed).toBe(1)
    use(lsA); await syncOnce(A.db, remote, undefined, 'ka')
    expect(JSON.parse(lsA.getItem('voxel.features')!).goals).toBe(true)
    use(lsB); expect(await syncOnce(B.db, remote, undefined, 'kb')).toEqual({ pushed: 0, pulled: 0 })
    use(lsA); expect(await syncOnce(A.db, remote, undefined, 'ka')).toEqual({ pushed: 0, pulled: 0 })
  })

  it('the newest settings edit wins', async () => {
    const remote = mem(); const lsA = new LS(), lsB = new LS()
    const A = createRepos(new AppDB('sa2')), B = createRepos(new AppDB('sb2'))
    lsA.setItem('voxel-accent', '#4F6BFF'); lsA.setItem('voxel.settings.ts', String(Date.now()))
    use(lsA); await syncOnce(A.db, remote, undefined, 'ka')
    use(lsB); await syncOnce(B.db, remote, undefined, 'kb')
    expect(lsB.getItem('voxel-accent')).toBe('#4F6BFF')
    await new Promise(r => setTimeout(r, 5))
    lsB.setItem('voxel-accent', '#E8743B'); lsB.setItem('voxel.settings.ts', String(Date.now()))
    await syncOnce(B.db, remote, undefined, 'kb')
    use(lsA); await syncOnce(A.db, remote, undefined, 'ka')
    expect(lsA.getItem('voxel-accent')).toBe('#E8743B')
  })

  it('a fresh device adopts the account settings without pushing over them', async () => {
    const remote = mem(); const lsA = new LS(), lsB = new LS()
    const A = createRepos(new AppDB('sa3')), B = createRepos(new AppDB('sb3'))
    lsA.setItem('voxel.features', JSON.stringify({ ...OFF, cards: true }))
    lsA.setItem('voxel.settings.ts', String(Date.now()))
    use(lsA); await syncOnce(A.db, remote, undefined, 'ka')
    use(lsB)
    expect(await syncOnce(B.db, remote, undefined, 'kb')).toEqual({ pushed: 0, pulled: 1 })
    expect(JSON.parse(lsB.getItem('voxel.features')!).cards).toBe(true)
    expect(await syncOnce(B.db, remote, undefined, 'kb')).toEqual({ pushed: 0, pulled: 0 })
  })
})

it('remote pomodoro state applies to the live store', async () => {
  const { sset } = await import('./settingkeys')
  const { usePomo } = await import('../data/pomo')
  const endAt = Date.now() + 25 * 60000
  const doc = { v: { 'voxel.pomo': JSON.stringify({ cfg: { focus: 25, short: 5, long: 15, rounds: 4, auto: true, sound: true }, mode: 'focus', status: 'running', endAt, left: 25 * 60000, round: 1, label: 'Physics', wingId: null, done: 0, day: new Date().toDateString() }) }, ts: Date.now() }
  const { applySettings } = await import('./settings')
  applySettings(doc as any)
  const s = usePomo.getState()
  expect(s.status).toBe('running'); expect(s.label).toBe('Physics'); expect(s.endAt).toBe(endAt)
  sset('voxel.pomo', JSON.stringify({ status: 'idle' }))
})
