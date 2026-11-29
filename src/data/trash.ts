import { sharedDb } from './repo'
import type { Item } from '../shared/types'

const note = () => window.dispatchEvent(new Event('palace-synced'))
const out = (t: string, undo?: () => void) => window.dispatchEvent(new CustomEvent('vx-toast', { detail: undo ? { t, undo } : t }))

async function setDeleted(id: string, deletedAt: number | null) {
  const cur = await sharedDb.items.get(id); if (!cur) return
  const at = Date.now()
  await sharedDb.transaction('rw', sharedDb.items, sharedDb.outbox, async () => { await sharedDb.items.put({ ...cur, deletedAt, updatedAt: at }); await sharedDb.outbox.add({ table: 'items', rowId: id, op: 'upsert', at }) })
  note()
}
/** Soft delete with a 6 second Undo. The item stays in Recently deleted until it is removed there. */
export async function deleteWithUndo(id: string, label = 'Moved to Recently deleted') { await setDeleted(id, Date.now()); out(label, () => { void setDeleted(id, null) }) }
export const restoreItem = (id: string) => setDeleted(id, null)
export async function deletedItems(): Promise<Item[]> { return (await sharedDb.items.toArray()).filter(i => i.deletedAt && !i.data?.sample && i.type !== 'goal').sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0)) }
