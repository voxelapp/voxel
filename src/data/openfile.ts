import type { FileRec } from '../shared/types'

export type OpenPlan = { ok: true; how: 'reader' | 'peek' } | { ok: false; why: string }
/** Decide how a file from search should open. PDFs go to the full reader; everything else to a quick look. */
export function planOpen(f: FileRec | undefined | null): OpenPlan {
  if (!f || f.deletedAt) return { ok: false, why: 'That file is no longer here.' }
  if (!f.blob || typeof (f.blob as any).size !== 'number' || (f.size > 0 && (f.blob as any).size === 0)) return { ok: false, why: "This file's data is missing on this device. Re-import it." }
  return { ok: true, how: f.mime === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'reader' : 'peek' }
}
