import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { createRepos, AppDB } from '../data/repo'
import { syncOnce, Remote } from './engine'
const mem = (): Remote => { const m = new Map<string, { b: Blob; u: number }>(); return { async list() { return [...m].map(([name, v]) => ({ name, u: v.u })) }, async read(n) { return m.get(n)!.b }, async write(n, b, u) { m.set(n, { b, u }) } } }
describe('sync', () => {
  it('pushes, pulls to a second device, merges newer edits and deletes', async () => {
    const remote = mem(); const A = createRepos(new AppDB('sa')), B = createRepos(new AppDB('sb'))
    const n = await A.items.create({ type: 'note', title: 'one', body: 'x' })
    await A.db.files.add({ id: 'f1', itemId: n.id, name: 'a.txt', mime: 'text/plain', size: 2, blob: new Blob(['hi']), createdAt: 1, updatedAt: 1, deletedAt: null })
    expect((await syncOnce(A.db, remote)).pushed).toBe(2)
    expect((await syncOnce(B.db, remote)).pulled).toBe(2)
    expect((await B.items.get(n.id))!.title).toBe('one')
    expect(await (await B.db.files.get('f1'))!.blob.text()).toBe('hi')
    await new Promise(r => setTimeout(r, 5)); await B.items.update(n.id, { title: 'two' })
    await syncOnce(B.db, remote); await syncOnce(A.db, remote)
    expect((await A.items.get(n.id))!.title).toBe('two')
    await new Promise(r => setTimeout(r, 5)); await A.items.remove(n.id)
    await syncOnce(A.db, remote); await syncOnce(B.db, remote)
    expect((await B.items.list()).length).toBe(0)
    expect((await syncOnce(B.db, remote))).toEqual({ pushed: 0, pulled: 0 })
  })
})
