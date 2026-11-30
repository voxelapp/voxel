import { z } from 'zod'
export const ITEM_TYPES = ['note','task','project','event','habit','link','journal','goal'] as const
export type ItemType = typeof ITEM_TYPES[number]
export const ItemSchema = z.object({
  id: z.string(), wingId: z.string().nullable(), type: z.enum(ITEM_TYPES),
  title: z.string(), body: z.string().default(''),
  data: z.record(z.string(), z.any()).default({}), tags: z.array(z.string()).default([]),
  status: z.string().default('open'), pinned: z.boolean().default(false),
  dueAt: z.number().nullable().default(null), parentId: z.string().nullable().default(null),
  createdAt: z.number(), updatedAt: z.number(), deletedAt: z.number().nullable().default(null),
})
export type Item = z.infer<typeof ItemSchema>
export type NewItem = Pick<Item,'type'|'title'> & Partial<Omit<Item,'id'|'createdAt'|'updatedAt'|'deletedAt'|'type'|'title'>>
export interface Wing { id: string; name: string; color: string; seed: number; sort: number; createdAt: number; updatedAt: number; deletedAt: number|null }
export interface ItemQuery { type?: ItemType; wingId?: string; text?: string; tag?: string; parentId?: string; includeDeleted?: boolean }
export interface ItemRepo {
  list(q?: ItemQuery): Promise<Item[]>
  get(id: string): Promise<Item|null>
  create(input: NewItem): Promise<Item>
  update(id: string, patch: Partial<Item>): Promise<Item>
  remove(id: string): Promise<void>
  subscribe(q: ItemQuery, cb: (items: Item[]) => void): () => void
}
export interface WingRepo { list(): Promise<Wing[]>; create(name: string, color: string, id?: string): Promise<Wing>; update(id: string, patch: Partial<Pick<Wing, 'name' | 'color'>>): Promise<void>; remove(id: string): Promise<void> }
export interface OutboxEntry { seq?: number; table: 'items'|'wings'; rowId: string; op: 'upsert'; at: number }
export const uid = () => (crypto as Crypto).randomUUID()

export interface TimeEntry { id: string; itemId: string | null; label: string; start: number; end: number; updatedAt: number; wingId?: string | null; notes?: string }

export interface FileRec { id: string; itemId: string | null; name: string; mime: string; size: number; blob: Blob; createdAt: number; updatedAt: number; deletedAt: number | null; path?: string; ann?: import('../data/ann').AnnDoc }
export interface TrackRec { id: string; name: string; mime: string; size: number; blob: Blob; createdAt: number }

export interface Cal { id: string; name: string; color: string; updatedAt: number; deletedAt: number | null }
export interface CalEvent { id: string; title: string; start: number; end: number; allDay: boolean; calId: string; gcalId?: string; itemId?: string | null; wingId?: string | null; testCat?: string | null; updatedAt: number; deletedAt: number | null }
