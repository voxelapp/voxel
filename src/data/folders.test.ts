import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { sharedDb } from './repo'
import { addFiles, ensureDir, makeDir, renameDir, removeDir, moveTo, DIR } from './files'

const live = async () => (await sharedDb.files.toArray()).filter(x => !x.deletedAt)
describe('folders', () => {
  it('keeps structure on import, renames, moves and deletes', async () => {
    const f = new File(['x'], 'ch1.pdf', { type: 'application/pdf' }); (f as any)._rel = 'Phys/Mech/ch1.pdf'
    await addFiles([f], null, 'Science')
    let all = await live()
    expect(all.filter(x => x.mime === DIR).map(x => (x.path ? x.path + '/' : '') + x.name).sort()).toEqual(['Science', 'Science/Phys', 'Science/Phys/Mech'])
    expect(all.find(x => x.name === 'ch1.pdf')!.path).toBe('Science/Phys/Mech')
    const phys = all.find(x => x.name === 'Phys')!
    await renameDir(phys, 'Physics')
    expect((await live()).find(x => x.name === 'ch1.pdf')!.path).toBe('Science/Physics/Mech')
    await ensureDir('Other'); await makeDir('', 'Other')
    expect((await live()).filter(x => x.name === 'Other')).toHaveLength(1)
    const mech = (await live()).find(x => x.name === 'Mech')!
    await moveTo(mech.id, 'Other')
    expect((await live()).find(x => x.name === 'ch1.pdf')!.path).toBe('Other/Mech')
    await moveTo((await live()).find(x => x.name === 'Science')!.id, 'Science/Physics') // into itself: ignored
    expect((await live()).find(x => x.name === 'Science')!.path ?? '').toBe('')
    await removeDir((await live()).find(x => x.name === 'Other')!)
    expect((await live()).find(x => x.name === 'ch1.pdf')).toBeUndefined()
  })
})
