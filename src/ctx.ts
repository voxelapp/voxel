import { createContext, useContext } from 'react'
import { Item, Wing } from './shared/types'
import { Repos } from './data/repo'
export interface Data { repos: Repos; items: Item[]; wings: Wing[]; wing: Wing; reloadWings(): void; capture(): void; search(): void }
/** Stand-in for "all subjects": empty id means no subject filter. */
export const ALL_WING: Wing = { id: '', name: 'All subjects', color: '#8a8e99', seed: 0, sort: -1, createdAt: 0, updatedAt: 0, deletedAt: null }
export const inScope = (wingId: string | null | undefined, scope: string) => !scope || wingId === scope
export const DataCtx = createContext<Data>(null as any)
export const useData = () => useContext(DataCtx)
export const ago = (t: number) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'Just now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.floor(m / 60) + 'h ago' : m < 10080 ? Math.floor(m / 1440) + 'd ago' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }
export const excerpt = (b: string) => b.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.replace(/^\s*(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s*)?/, '')).join(' ').replace(/\[!(note|warn|accent)\]/g, '').replace(/==/g, '').replace(/[|>*`_\[\]]/g, '').replace(/-{3,}/g, '').replace(/\s+/g, ' ').trim().slice(0, 90)
export const dueLabel = (t: number) => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const n = Math.round((new Date(t).setHours(0, 0, 0, 0) - d0.getTime()) / 86400000)
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n < 0 ? Math.abs(n) + 'd overdue' : n < 7 ? new Date(t).toLocaleDateString(undefined, { weekday: 'long' }) : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }
export const isOverdue = (t: number, done: boolean) => !done && new Date(t).setHours(23, 59, 59, 999) < Date.now()
