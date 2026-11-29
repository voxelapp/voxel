import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { createRepos, AppDB, seedIfEmpty, mergeDuplicateSpaces, DEFAULT_WING_ID } from './repo'
describe('default space', () => {
  it('uses one deterministic General id on every device', async () => {
    const a = createRepos(new AppDB('sp1')), b = createRepos(new AppDB('sp2'))
    await seedIfEmpty(a); await seedIfEmpty(b)
    expect((await a.wings.list())[0].id).toBe(DEFAULT_WING_ID)
    expect((await b.wings.list())[0].id).toBe(DEFAULT_WING_ID)
    await seedIfEmpty(a); expect(await a.wings.list()).toHaveLength(1)
  })
  it('merges empty and used duplicate General spaces without losing items', async () => {
    const r = createRepos(new AppDB('sp3'))
    const now = Date.now()
    const mk = (id: string, createdAt: number) => ({ id, name: 'General', color: '#5b5bd6', seed: 1, sort: 0, createdAt, updatedAt: now, deletedAt: null })
    await r.db.wings.bulkPut([mk('g1', 5), mk('g2', 1), mk('g3', 9), { ...mk('p', 2), name: 'Physics' }])
    const n = await r.items.create({ type: 'note', title: 'keep me', wingId: 'g3' } as any)
    expect(await mergeDuplicateSpaces(r)).toBe(2)
    const live = await r.wings.list()
    expect(live.map(w => w.name).sort()).toEqual(['General', 'Physics'])
    expect(live.find(w => w.name === 'General')!.id).toBe('g3')
    expect((await r.items.get(n.id))!.wingId).toBe('g3')
    expect(await mergeDuplicateSpaces(r)).toBe(0)
  })
})
