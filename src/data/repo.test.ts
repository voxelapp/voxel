import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { createRepos, AppDB } from './repo'
describe('repo', () => {
  it('creates, updates, soft-deletes, queues outbox', async () => {
    const r = createRepos(new AppDB('t1'))
    const a = await r.items.create({ type: 'note', title: 'hi' })
    await r.items.update(a.id, { title: 'yo' })
    expect((await r.items.list({ type: 'note' }))[0].title).toBe('yo')
    await r.items.remove(a.id)
    expect(await r.items.list()).toHaveLength(0)
    expect(await r.items.list({ includeDeleted: true })).toHaveLength(1)
    expect(await r.db.outbox.count()).toBe(3)
  })
})
