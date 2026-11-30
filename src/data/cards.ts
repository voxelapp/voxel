import { useEffect, useState } from 'react'
import { uid } from '../shared/types'
import { sharedDb } from './repo'
import { DEFAULT_CONF, DeckConf, Grade, Sched, clozeNums, newSched, schedule, DAY, MIN } from './srs'

export type CardKind = 'basic' | 'reversed' | 'cloze'
export interface Deck { id: string; wingId: string | null; name: string; conf: DeckConf; createdAt: number; updatedAt: number; deletedAt: number | null }
export interface Card extends Sched { id: string; deckId: string; noteId: string; kind: CardKind; ord: number; front: string; back: string; createdAt: number; updatedAt: number; deletedAt: number | null; suspended?: boolean }
export interface Review { id: string; cardId: string; deckId: string; t: number; grade: Grade; prev: Sched['state']; ivl: number }
const bump = () => window.dispatchEvent(new Event('palace-cards'))
export const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }

export async function createDeck(name: string, wingId: string | null) { const now = Date.now(); const d: Deck = { id: uid(), wingId, name: name.trim() || 'Untitled deck', conf: { ...DEFAULT_CONF }, createdAt: now, updatedAt: now, deletedAt: null }; await sharedDb.decks.add(d); bump(); return d }
export async function updateDeck(id: string, p: Partial<Deck>) { await sharedDb.decks.update(id, { ...p, updatedAt: Date.now() }); bump() }
export async function deleteDeck(id: string) { const now = Date.now(); await sharedDb.decks.update(id, { deletedAt: now, updatedAt: now }); await sharedDb.cards.where('deckId').equals(id).modify({ deletedAt: now, updatedAt: now }); bump() }

export async function addNote(deckId: string, kind: CardKind, front: string, back: string) {
  const now = Date.now(), noteId = uid(); const base = { deckId, noteId, kind, front, back, createdAt: now, updatedAt: now, deletedAt: null }
  const ords = kind === 'basic' ? [0] : kind === 'reversed' ? [0, 1] : clozeNums(front); const list = ords.length ? ords : [1]
  const cards: Card[] = list.map(o => ({ ...base, id: uid(), ord: kind === 'cloze' ? o : o, ...newSched(now) }))
  await sharedDb.cards.bulkAdd(cards); bump(); return cards
}
export async function editNote(noteId: string, kind: CardKind, front: string, back: string) {
  const now = Date.now(); const cs: Card[] = (await sharedDb.cards.where('noteId').equals(noteId).toArray()).filter(c => !c.deletedAt); if (!cs.length) return
  // Any type change keeps only the cards the new type needs; extras are retired, missing ones created.
  const w = kind === 'cloze' ? clozeNums(front) : kind === 'reversed' ? [0, 1] : [0]
  const want = w.length ? w : [1]
  for (const c of cs) { if (!want.includes(c.ord)) await sharedDb.cards.update(c.id, { deletedAt: now, updatedAt: now }); else await sharedDb.cards.update(c.id, { front, back, kind, updatedAt: now }) }
  for (const o of want) if (!cs.some(c => c.ord === o)) await sharedDb.cards.add({ ...cs[0], id: uid(), ord: o, front, back, kind, ...newSched(now), createdAt: now, updatedAt: now, deletedAt: null })
  bump()
}
export async function deleteNote(noteId: string) { const now = Date.now(); await sharedDb.cards.where('noteId').equals(noteId).modify({ deletedAt: now, updatedAt: now }); bump() }

export async function gradeCard(c: Card, g: Grade, conf: DeckConf, now = Date.now()) {
  const n = schedule(c, g, now, conf)
  await sharedDb.cards.update(c.id, { ...n, updatedAt: now })
  await sharedDb.reviews.add({ id: uid(), cardId: c.id, deckId: c.deckId, t: now, grade: g, prev: c.state, ivl: n.ivl }); bump(); return { ...c, ...n }
}
export async function undoGrade(before: Card) {
  await sharedDb.cards.put({ ...before, updatedAt: Date.now() })
  // Undo also removes the review it logged, or daily caps and retention stats drift.
  const last = (await sharedDb.reviews.where('cardId').equals(before.id).toArray()).sort((a, b) => b.t - a.t)[0]
  if (last) await sharedDb.reviews.delete(last.id)
  bump()
}

export interface Counts { new: number; learn: number; due: number }
export function buildQueue(cards: Card[], reviews: Review[], conf: DeckConf, now = Date.now()): { queue: Card[]; counts: Counts } {
  const live = cards.filter(c => !c.deletedAt && !c.suspended); const t0 = dayStart(now), end = t0 + DAY
  const newDone = reviews.filter(r => r.t >= t0 && r.prev === 'new').length, revDone = reviews.filter(r => r.t >= t0 && r.prev === 'review').length
  const learn = live.filter(c => (c.state === 'learn' || c.state === 'relearn') && c.due <= now + 20 * MIN).sort((a, b) => a.due - b.due)
  const due = live.filter(c => c.state === 'review' && c.due < end).sort((a, b) => a.due - b.due).slice(0, Math.max(0, conf.reviewCap - revDone))
  const fresh = live.filter(c => c.state === 'new').sort((a, b) => a.createdAt - b.createdAt || a.ord - b.ord).slice(0, Math.max(0, conf.newPerDay - newDone))
  return { queue: [...learn, ...due, ...fresh], counts: { new: fresh.length, learn: learn.length, due: due.length } }
}
export function stats(cards: Card[], reviews: Review[], now = Date.now()) {
  const live = cards.filter(c => !c.deletedAt); const t0 = dayStart(now)
  const recent = reviews.filter(r => r.t > now - 30 * DAY && r.prev === 'review'); const ok = recent.filter(r => r.grade > 1).length
  const forecast = Array.from({ length: 7 }, (_, i) => live.filter(c => c.state === 'review' && c.due >= t0 + i * DAY && c.due < t0 + (i + 1) * DAY).length)
  forecast[0] += live.filter(c => c.state === 'review' && c.due < t0).length
  return { total: live.length, newCards: live.filter(c => c.state === 'new').length, mature: live.filter(c => c.state === 'review' && c.ivl >= 21).length,
    retention: recent.length ? Math.round(ok / recent.length * 100) : null, today: reviews.filter(r => r.t >= t0).length, forecast }
}

function useTable<T>(tbl: 'decks' | 'cards' | 'reviews'): T[] {
  const [v, setV] = useState<T[]>([])
  useEffect(() => { const run = () => (sharedDb as any)[tbl].toArray().then(setV); run(); window.addEventListener('palace-cards', run); window.addEventListener('palace-synced', run); return () => { window.removeEventListener('palace-cards', run); window.removeEventListener('palace-synced', run) } }, [tbl])
  return v
}
export const useDecks = () => useTable<Deck>('decks').filter(d => !d.deletedAt)
export const useCards = () => useTable<Card>('cards').filter(c => !c.deletedAt)
export const useReviews = () => useTable<Review>('reviews')
