import { useState } from 'react'
import { ChevronRight, Folder, ArrowLeft } from 'lucide-react'
import { listFolders, importFolder, DFolder, Progress } from '../sync/driveimport'

const tok = () => (window as any).slate.drive.token() as Promise<string>
export function DriveImport() {
  const [open, setOpen] = useState(false)
  const [stack, setStack] = useState<DFolder[]>([])
  const [rows, setRows] = useState<DFolder[] | null>(null)
  const [err, setErr] = useState(''), [prog, setProg] = useState<Progress | null>(null), [busy, setBusy] = useState(false), [fin, setFin] = useState('')
  const load = async (st: DFolder[]) => { setRows(null); setErr(''); try { setRows(await listFolders(await tok(), st.length ? st[st.length - 1].id : 'root')); setStack(st) } catch (e: any) { setErr(/401|403/.test(String(e.message)) ? 'Google needs you to reconnect, with access to read your Drive.' : 'Could not load folders.'); setRows([]) } }
  const cur = stack[stack.length - 1]
  const run = async () => { if (!cur) return; setBusy(true); setFin(''); try { const p = await importFolder(tok, cur, setProg); setFin(`Imported ${p.done - p.skipped} files into Files${p.skipped ? `, skipped ${p.skipped} (already there, too large, or not a file)` : ''}.`) } catch { setFin('Import stopped. Anything already imported is kept.') } setBusy(false); setProg(null) }
  if (!open) return <div className="dlg-a"><span className="muted small" style={{ flex: 1 }}>Copy a folder from your Drive into Files. Drive is not changed.</span><button className="btn sm" onClick={() => { setOpen(true); load([]) }}>Import a folder</button></div>
  return <div className="di">
    <div className="di-h">{stack.length > 0 && <button className="iconbtn" aria-label="Up" disabled={busy} onClick={() => load(stack.slice(0, -1))}><ArrowLeft size={14} /></button>}<b>{cur ? cur.name : 'My Drive'}</b><span style={{ flex: 1 }} /><button className="btn quiet sm" disabled={busy} onClick={() => { setOpen(false); setFin('') }}>Close</button></div>
    <div className="di-l">{rows === null && <div className="muted small di-e">Loading…</div>}
      {rows?.map(f => <button key={f.id} className="di-r" disabled={busy} onClick={() => load([...stack, f])}><Folder size={15} /><span>{f.name}</span><ChevronRight size={14} /></button>)}
      {rows && !rows.length && !err && <div className="muted small di-e">No folders here.</div>}{err && <div className="muted small di-e">{err}</div>}</div>
    <div className="dlg-a"><span className="muted small" style={{ flex: 1 }}>{prog ? `${prog.done} of ${prog.total}: ${prog.current}` : fin}</span><button className="btn primary sm" disabled={!cur || busy} onClick={run}>{cur ? `Import "${cur.name.slice(0, 24)}"` : 'Pick a folder'}</button></div>
  </div>
}
