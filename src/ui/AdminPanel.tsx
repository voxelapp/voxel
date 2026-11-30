import { useEffect, useState } from 'react'
import { Shield, RefreshCw, Trash2 } from 'lucide-react'
import { adminAccounts, adminDisable, adminSignupGet, adminSignupSet, adminDelete, type AdminAccount } from '../web/account'
import { askText } from './Ask'

const Row = ({ label, hint, children }: { label: string; hint?: string; children?: React.ReactNode }) => <div className="sx-row"><div className="sx-l"><b>{label}</b>{hint && <span>{hint}</span>}</div><div className="sx-c">{children}</div></div>

/** Server administration for the one admin account. Account metadata and sign-up settings only -
 *  no note, task or file content is visible or touched here. */
export function AdminPanel() {
  const [rows, setRows] = useState<AdminAccount[] | null>(null)
  const [signup, setSignup] = useState<{ mode: string; code: string | null } | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const load = async () => {
    const a = await adminAccounts(); if (a.ok) setRows(a.data.accounts); else setMsg(a.error || 'Failed')
    const s = await adminSignupGet(); if (s.ok) setSignup(s.data)
  }
  useEffect(() => { void load() }, [])
  const run = async (f: () => Promise<{ ok: boolean; error?: string }>, ok: string) => {
    setBusy(true); const r = await f(); setMsg(r.ok ? ok : r.error || 'Failed'); setBusy(false); if (r.ok) void load()
  }
  const fmt = (t: number | null) => t ? new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'never'
  const rotate = async () => {
    const v = await askText('New invite code (8 to 64 characters). Everyone uses it to sign up from now on.', '')
    if (v && v.trim().length >= 8) await run(() => adminSignupSet({ code: v.trim() }), 'Invite code rotated.')
  }
  const del = async (user: string) => {
    const v = await askText(`Delete ${user} and all of their synced data? This cannot be undone. Type DELETE to confirm.`, '')
    if (v === 'DELETE') await run(() => adminDelete(user), `Deleted ${user}.`)
  }
  return <>
    <section className="sx-g"><h3><Shield size={15} /> Accounts</h3><p className="sx-note">Who has an account on the sync server. Names, dates and status only - never anyone's notes or files.</p><div className="sx-card">
      {!rows ? <Row label="Loading…" /> : rows.map(a => <Row key={a.user} label={a.user} hint={`joined ${fmt(a.created)} · last sign-in ${fmt(a.last)}`}>
        <span className={'sx-pill ' + (a.disabled ? 'error' : 'idle')}>{a.disabled ? 'Disabled' : 'Active'}</span>
        {a.user !== 'hareesh' && <>
          <button className="btn sm" disabled={busy} onClick={() => void run(() => adminDisable(a.user, !a.disabled), a.disabled ? 'Re-enabled.' : 'Disabled. Sign-in and sync are blocked.')}>{a.disabled ? 'Re-enable' : 'Disable'}</button>
          <button className="btn sm quiet" disabled={busy} title="Delete the account and its synced data" onClick={() => void del(a.user)}><Trash2 size={13} /></button>
        </>}
      </Row>)}
    </div></section>
    <section className="sx-g"><h3>Sign-up</h3><p className="sx-note">Who can create an account.</p><div className="sx-card">
      {signup && <>
        <Row label="Mode" hint={signup.mode === 'open' ? 'Anyone can create an account.' : 'New accounts need the invite code.'}>
          <div className="seg"><button className={signup.mode === 'invite' ? 'on' : ''} disabled={busy} onClick={() => void run(() => adminSignupSet({ mode: 'invite' }), 'Invite-only.')}>Invite-only</button><button className={signup.mode === 'open' ? 'on' : ''} disabled={busy} onClick={() => void run(() => adminSignupSet({ mode: 'open' }), 'Open sign-up.')}>Open</button></div>
        </Row>
        {signup.mode === 'invite' && <Row label="Invite code" hint={signup.code ?? 'none set'}>
          <button className="btn sm" disabled={busy} onClick={() => void rotate()}><RefreshCw size={13} />Rotate</button>
        </Row>}
      </>}
      {msg && <Row label=""><span className="muted">{msg}</span></Row>}
    </div></section>
  </>
}
