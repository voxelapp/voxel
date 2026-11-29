import { DriveImport } from './DriveImport'
import { BRAND } from '../brand'
import { useEffect, useState } from 'react'
import { X, Bot, Download, Upload, Cloud, Server, Lock, Check, CircleAlert, ArrowUpRight } from 'lucide-react'
import { useUI } from '../store'
import { useSync, saveServer, clearServer, testServer, syncNow, connectDrive, disconnectDrive } from '../sync/service'
import { ago } from '../ctx'
import { exportBackup, importBackup } from '../data/backup'

export function SyncDialog() {
  const { syncOpen, setSyncOpen } = useUI(); const sy = useSync()
  const [url, setUrl] = useState(''); const [token, setToken] = useState(''); const [pass, setPass] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false)
  useEffect(() => { if (syncOpen) { setUrl(sy.server?.url ?? 'https://voxel-sync.cdn-sync.workers.dev'); setToken(sy.server?.token ?? ''); setPass(sy.server?.passphrase ?? ''); setMsg(null) } }, [syncOpen])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && syncOpen) setSyncOpen(false) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [syncOpen])
  if (!syncOpen) return null
  const cfg = { url, token, passphrase: pass || undefined }
  const test = async () => { setBusy(true); const r = await testServer(cfg); setMsg({ ok: r.ok, t: r.ok ? 'Connected. Token accepted.' : r.error ?? 'Failed' }); setBusy(false); return r.ok }
  const save = async () => { if (await test()) { await saveServer(cfg); setMsg({ ok: true, t: 'Saved. Syncing now.' }) } }
  return <div className="dlg-bg" onMouseDown={e => e.target === e.currentTarget && setSyncOpen(false)}>
    <div className="dlg" role="dialog" aria-label="Sync settings">
      <div className="dlg-h"><b>Sync</b><span className="muted">Local-first. Everything works offline; sync is optional.</span><button className="iconbtn" aria-label="Close" onClick={() => setSyncOpen(false)}><X size={16} /></button></div>
      <section className="dlg-s">
        <div className="dlg-t"><Server size={15} /><b>{BRAND.name} server</b>{sy.server && <em className="on">On</em>}</div>
        <p className="muted">Your own small server. Syncs notes, tasks, calendar, files and focus across devices. <a className="lnk" href={`https://github.com/${BRAND.repo}/tree/main/server`} target="_blank" rel="noreferrer">Deploy guide<ArrowUpRight size={12} /></a></p>
        <label className="fld"><span>Server URL</span><input value={url} placeholder={`https://${BRAND.exampleHost}`} onChange={e => setUrl(e.target.value)} spellCheck={false} /></label>
        <label className="fld"><span>Token</span><input type="password" value={token} placeholder="Paste your token" onChange={e => setToken(e.target.value)} /></label>
        <label className="fld"><span><Lock size={11} /> Encryption passphrase <i>optional</i></span><input type="password" value={pass} placeholder="End-to-end encrypt with a passphrase" onChange={e => setPass(e.target.value)} /></label>
        <p className="muted small">With a passphrase the server only stores encrypted data. Use the same passphrase on every device. If you lose it, the synced data cannot be recovered.</p>
        {msg && <div className={'dlg-msg ' + (msg.ok ? 'ok' : 'bad')}>{msg.ok ? <Check size={13} /> : <CircleAlert size={13} />}{msg.t}</div>}
        <div className="dlg-a">
          {sy.server && <button className="btn quiet sm" onClick={() => { clearServer(); setMsg({ ok: true, t: 'Disconnected. Local data is untouched.' }) }}>Disconnect</button>}
          <span style={{ flex: 1 }} />
          <button className="btn sm" disabled={!url || !token || busy} onClick={test}>Test</button>
          <button className="btn primary sm" disabled={!url || !token || busy} onClick={save}>Save</button></div>
      </section>
      <section className="dlg-s">
        <div className="dlg-t"><Cloud size={15} /><b>Google Drive backup</b>{sy.drive === 'connected' && <em className="on">On</em>}</div>
        <p className="muted">{sy.reconnect ? 'Google asked you to sign in again. Nothing was lost: your notes, tasks and files on this device are untouched. Connect to resume.' : sy.drive === 'unavailable' ? 'Available in the desktop app.' : sy.drive === 'needs-setup' ? 'Needs a Google client ID in this build. See the README.' : 'Stores a copy in a {BRAND.name} folder only this app can see.'}</p>
        {sy.drive !== 'unavailable' && sy.drive !== 'needs-setup' && <div className="dlg-a"><span style={{ flex: 1 }} />{sy.drive === 'connected' ? <button className="btn quiet sm" onClick={disconnectDrive}>Disconnect</button> : <button className="btn sm" onClick={connectDrive}>{sy.reconnect ? 'Reconnect Google Drive' : 'Connect Google Drive'}</button>}</div>}
      {sy.drive === 'connected' && <DriveImport />}
      </section>
      <section className="dlg-s">
        <div className="dlg-t"><Bot size={15} /><b>AI agents (MCP)</b></div>
        <p className="muted">Give an assistant like Claude scoped, revocable access to your notes, tasks, calendar, goals, focus and files. Every change it makes is logged and can be undone.</p>
        <div className="dlg-a"><span style={{ flex: 1 }} /><button className="btn sm" disabled={!sy.server} onClick={() => { setSyncOpen(false); useUI.getState().setAgentsOpen(true) }}>Manage agents</button></div>
      </section>
      <section className="dlg-s">
        <div className="dlg-t"><Download size={15} /><b>Backup file</b></div>
        <p className="muted">One JSON file with everything: notes, tasks, calendar, files, cards and settings. Use it to move to a new install, for example from the Electron build to the Tauri build. Import merges, and the newer edit of each item wins.</p>
        <div className="dlg-a"><span style={{ flex: 1 }} />
          <button className="btn sm" disabled={busy} onClick={async () => { setBusy(true); try { const r = await exportBackup(); setMsg({ ok: true, t: `Exported ${r.count} items.` }) } catch (e: any) { setMsg({ ok: false, t: String(e.message ?? e) }) } setBusy(false) }}><Download size={13} />Export</button>
          <label className="btn sm"><Upload size={13} />Import<input type="file" accept="application/json,.json" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setBusy(true); try { const r = await importBackup(f); setMsg({ ok: true, t: `Imported: ${r.added} new, ${r.updated} updated.` }) } catch (err: any) { setMsg({ ok: false, t: String(err.message ?? err) }) } setBusy(false) }} /></label></div>
      </section>
      <div className="dlg-f"><span className="muted">{sy.phase === 'off' ? 'Not syncing' : sy.phase === 'syncing' ? 'Syncing…' : sy.phase === 'error' ? 'Error: ' + sy.error : 'Last sync ' + (sy.last ? ago(sy.last).toLowerCase() : 'pending')}</span><button className="btn quiet sm" disabled={sy.phase === 'off' || sy.phase === 'syncing'} onClick={syncNow}>Sync now</button></div>
    </div></div>
}
