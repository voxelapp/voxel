import { useEffect, useState, type ReactNode } from 'react'
import { Download, Upload, Check, CircleAlert, ArrowUpRight, Lock } from 'lucide-react'
import { BRAND } from '../brand'
import { DriveImport } from './DriveImport'
import { useSync, saveServer, clearServer, testServer, syncNow, connectDrive, disconnectDrive } from '../sync/service'
import { ago } from '../ctx'
import { exportBackup, importBackup } from '../data/backup'

const Row = ({ label, hint, children }: { label: string; hint?: ReactNode; children?: ReactNode }) => <div className="sx-row"><div className="sx-l"><b>{label}</b>{hint && <span>{hint}</span>}</div><div className="sx-c">{children}</div></div>
const Group = ({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) => <section className="sx-g"><h3>{title}</h3>{note && <p className="sx-note">{note}</p>}<div className="sx-card">{children}</div></section>

/** The one place for everything about syncing, backing up and moving data. */
export function SyncPanel() {
  const sy = useSync()
  const [url, setUrl] = useState(''); const [token, setToken] = useState(''); const [pass, setPass] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false)
  useEffect(() => { setUrl(sy.server?.url ?? 'https://voxel-sync.cdn-sync.workers.dev'); setToken(sy.server?.token ?? ''); setPass(sy.server?.passphrase ?? '') }, [sy.server?.url])
  const cfg = { url, token, passphrase: pass || undefined }
  const test = async () => { setBusy(true); const r = await testServer(cfg); setMsg({ ok: r.ok, t: r.ok ? 'Connected. Token accepted.' : r.error ?? 'Failed' }); setBusy(false); return r.ok }
  const save = async () => { if (await test()) { await saveServer(cfg); setMsg({ ok: true, t: 'Saved. Syncing now.' }) } }
  const state = sy.phase === 'off' ? 'Off' : sy.phase === 'syncing' ? 'Syncing' : sy.phase === 'error' ? 'Problem' : 'On'
  return <>
    <Group title="Status">
      <Row label="Sync" hint={sy.server ? sy.server.url.replace(/^https?:\/\//, '') : 'Everything stays on this device until you connect a server.'}><span className={'sx-pill ' + sy.phase}>{state}</span></Row>
      <Row label="Last synced" hint={sy.error ? 'Error: ' + sy.error : undefined}><span className="muted">{sy.last ? ago(sy.last) : sy.phase === 'off' ? 'Not syncing' : 'Pending'}</span><button className="btn sm" disabled={!sy.server || sy.phase === 'syncing'} onClick={() => syncNow()}>Sync now</button></Row>
    </Group>
    <Group title={BRAND.name + ' server'} note={<>Your own small server. Syncs notes, tasks, calendar, files and focus across devices. <a className="lnk" href={`https://github.com/${BRAND.repo}/tree/main/server`} target="_blank" rel="noreferrer">Deploy guide<ArrowUpRight size={12} /></a></>}>
      <div className="sx-form">
        <label className="fld"><span>Server URL</span><input value={url} placeholder={`https://${BRAND.exampleHost}`} onChange={e => setUrl(e.target.value)} spellCheck={false} /></label>
        <label className="fld"><span>Token</span><input type="password" value={token} placeholder="Paste your token" onChange={e => setToken(e.target.value)} /></label>
        <label className="fld"><span><Lock size={12} /> Encryption passphrase <i>optional</i></span><input type="password" value={pass} placeholder="End-to-end encrypt with a passphrase" onChange={e => setPass(e.target.value)} /></label>
        <p className="muted">With a passphrase the server only stores encrypted data. Use the same passphrase on every device. If you lose it, the synced data cannot be recovered.</p>
        {msg && <div className={'dlg-msg ' + (msg.ok ? 'ok' : 'bad')}>{msg.ok ? <Check size={14} /> : <CircleAlert size={14} />}{msg.t}</div>}
        <div className="sx-fa">
          {sy.server && <button className="btn quiet" onClick={() => { clearServer(); setMsg({ ok: true, t: 'Disconnected. Local data is untouched.' }) }}>Disconnect</button>}
          <span style={{ flex: 1 }} />
          <button className="btn" disabled={!url || !token || busy} onClick={test}>Test</button>
          <button className="btn primary" disabled={!url || !token || busy} onClick={save}>Save</button></div>
      </div>
    </Group>
    <Group title="Google Drive backup">
      <Row label={sy.drive === 'connected' ? 'Connected' : 'Back up to your Drive'} hint={sy.reconnect ? 'Google asked you to sign in again. Nothing was lost: your notes, tasks and files on this device are untouched. Connect to resume.' : sy.drive === 'unavailable' ? 'Available in the desktop app.' : sy.drive === 'needs-setup' ? 'Needs a Google client ID in this build. See the README.' : `Stores a copy in a ${BRAND.name} folder only this app can see.`}>
        {sy.drive === 'connected' ? <button className="btn quiet" onClick={() => disconnectDrive()}>Disconnect</button> : sy.drive === 'signed-out' ? <button className="btn" onClick={() => connectDrive()}>{sy.reconnect ? 'Reconnect Google Drive' : 'Connect Google Drive'}</button> : null}</Row>
      {sy.drive === 'connected' && <div className="sx-di"><DriveImport /></div>}
    </Group>
    <Group title="Backup file">
      <Row label="Export everything" hint="One JSON file with notes, tasks, calendar, files, cards and settings. Use it to move to a new install."><button className="btn" disabled={busy} onClick={async () => { setBusy(true); try { const r = await exportBackup(); setMsg({ ok: true, t: `Exported ${r.count} items.` }) } catch (e: any) { setMsg({ ok: false, t: String(e.message ?? e) }) } setBusy(false) }}><Download size={14} />Export</button></Row>
      <Row label="Import a backup" hint="Merges into this device. The newer edit of each item wins."><label className="btn"><Upload size={14} />Import<input type="file" accept="application/json,.json" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setBusy(true); try { const r = await importBackup(f); setMsg({ ok: true, t: `Imported: ${r.added} new, ${r.updated} updated.` }) } catch (err: any) { setMsg({ ok: false, t: String(err.message ?? err) }) } setBusy(false) }} /></label></Row>
    </Group>
  </>
}
