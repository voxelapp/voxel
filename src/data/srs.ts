// SM-2 scheduler modelled on Anki's classic v2 behaviour.
// States: new -> learn (steps) -> review. Lapse: review -> relearn (steps) -> review.
export type Grade = 1 | 2 | 3 | 4 // again, hard, good, easy
export type CardState = 'new' | 'learn' | 'review' | 'relearn'
export interface Sched { state: CardState; step: number; due: number; ivl: number; ease: number; reps: number; lapses: number }
export interface DeckConf { newPerDay: number; reviewCap: number; steps: number[]; lapseSteps: number[]; gradIvl: number; easyIvl: number; startEase: number; easyBonus: number; hardMul: number; lapseMul: number; minIvl: number; maxIvl: number }
export const DEFAULT_CONF: DeckConf = { newPerDay: 20, reviewCap: 200, steps: [1, 10], lapseSteps: [10], gradIvl: 1, easyIvl: 4, startEase: 2.5, easyBonus: 1.3, hardMul: 1.2, lapseMul: 0, minIvl: 1, maxIvl: 36500 }
export const MIN = 60000, DAY = 86400000

export const newSched = (now: number, conf = DEFAULT_CONF): Sched => ({ state: 'new', step: 0, due: now, ivl: 0, ease: conf.startEase, reps: 0, lapses: 0 })

const clampIvl = (d: number, c: DeckConf) => Math.min(c.maxIvl, Math.max(c.minIvl, Math.round(d)))
const days = (n: number, now: number) => now + n * DAY

export function schedule(s: Sched, g: Grade, now: number, conf: DeckConf = DEFAULT_CONF): Sched {
  const n = { ...s, reps: s.reps + 1 }
  const learnStep = (steps: number[], onGrad: () => Sched): Sched => {
    if (g === 1) return { ...n, state: s.state === 'new' ? 'learn' : s.state, step: 0, due: now + steps[0] * MIN }
    if (g === 4) return onGrad()
    if (g === 2) { const cur = steps[Math.min(s.step, steps.length - 1)]; const nxt = steps[Math.min(s.step + 1, steps.length - 1)]; const wait = s.step === 0 && steps.length > 1 ? (cur + nxt) / 2 : cur; return { ...n, state: s.state === 'new' ? 'learn' : s.state, step: s.step, due: now + wait * MIN } }
    const ns = s.step + 1
    if (ns >= steps.length) return onGrad()
    return { ...n, state: s.state === 'new' ? 'learn' : s.state, step: ns, due: now + steps[ns] * MIN }
  }
  if (s.state === 'new' || s.state === 'learn') {
    return learnStep(conf.steps, () => g === 4
      ? { ...n, state: 'review', step: 0, ivl: conf.easyIvl, due: days(conf.easyIvl, now) }
      : { ...n, state: 'review', step: 0, ivl: conf.gradIvl, due: days(conf.gradIvl, now) })
  }
  if (s.state === 'relearn') {
    return learnStep(conf.lapseSteps, () => ({ ...n, state: 'review', step: 0, ivl: Math.max(s.ivl, conf.minIvl), due: days(Math.max(s.ivl, conf.minIvl), now) }))
  }
  // review
  const late = Math.max(0, (now - s.due) / DAY)
  if (g === 1) {
    const ivl = Math.max(conf.minIvl, Math.round(s.ivl * conf.lapseMul))
    return { ...n, state: 'relearn', step: 0, lapses: s.lapses + 1, ease: Math.max(1.3, s.ease - .2), ivl, due: now + conf.lapseSteps[0] * MIN }
  }
  let ease = s.ease, ivl: number
  if (g === 2) { ease = Math.max(1.3, ease - .15); ivl = clampIvl(Math.max(s.ivl + 1, s.ivl * conf.hardMul), conf) }
  else if (g === 3) { ivl = clampIvl(Math.max(s.ivl + 1, (s.ivl + late / 2) * ease), conf) }
  else { ivl = clampIvl(Math.max(s.ivl + 1, (s.ivl + late) * ease * conf.easyBonus), conf); ease += .15 }
  return { ...n, ease, ivl, due: days(ivl, now) }
}

export const fmtIn = (ms: number) => { const m = Math.round(ms / MIN); if (m < 1) return '<1m'; if (m < 60) return m + 'm'; const h = Math.round(m / 60); if (h < 24) return h + 'h'; const d = Math.round(ms / DAY); return d < 30 ? d + 'd' : d < 365 ? (d / 30).toFixed(d < 90 ? 1 : 0).replace('.0', '') + 'mo' : (d / 365).toFixed(1) + 'y' }
export const preview = (s: Sched, now: number, conf = DEFAULT_CONF) => ([1, 2, 3, 4] as Grade[]).map(g => fmtIn(schedule(s, g, now, conf).due - now))

// Cloze: {{c1::answer::hint}}. One card per distinct number.
const CLOZE = /\{\{c(\d+)::(.*?)(?:::(.*?))?\}\}/gs
export const clozeNums = (t: string) => [...new Set([...t.matchAll(CLOZE)].map(m => +m[1]))].sort((a, b) => a - b)
export function renderCloze(t: string, n: number, reveal: boolean): string {
  return t.replace(CLOZE, (_, num, ans, hint) => +num === n ? (reveal ? `<mark class="cz">${ans}</mark>` : `<mark class="cz q">[${hint || '...'}]</mark>`) : ans)
}
