import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'

const store: Record<string, string> = {}
;(globalThis as any).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v }, get length() { return Object.keys(store).length }, key: (i: number) => Object.keys(store)[i] }
Object.defineProperty(globalThis.localStorage, 'ownKeys', { value: () => Object.keys(store) })

describe('backup import', () => {
  it('merges newer rows, keeps newer local rows, rejects other files', async () => {
    const { sharedDb } = await import('./repo')
    const { importBackup } = await import('./backup')
    await sharedDb.wings.put({ id: 'w1', name: 'Old', sort: 0, updatedAt: 5 } as any)
    const file = (o: any) => ({ text: async () => JSON.stringify(o) }) as unknown as File
    const r = await importBackup(file({ app: 'voxel-backup', v: 1, data: { wings: [{ id: 'w1', name: 'New', sort: 0, updatedAt: 9 }, { id: 'w2', name: 'Fresh', sort: 1, updatedAt: 1 }] }, settings: {} }))
    expect(r).toEqual({ added: 1, updated: 1 })
    expect((await sharedDb.wings.get('w1') as any).name).toBe('New')
    const r2 = await importBackup(file({ app: 'voxel-backup', v: 1, data: { wings: [{ id: 'w1', name: 'Stale', sort: 0, updatedAt: 2 }] } }))
    expect(r2).toEqual({ added: 0, updated: 0 })
    await expect(importBackup(file({ nope: 1 }))).rejects.toThrow('not a Voxel backup')
  })
})
