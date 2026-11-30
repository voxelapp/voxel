import { useEffect, useState, type ReactNode } from 'react'
import { IS_WEB, getSession, checkSession, signIn, signUp, recover } from './account'
import { Wordmark } from '../ui/Mark'

type Mode = 'in' | 'up' | 'rec'
export function AccountForm({ onDone, inline }: { onDone: () => void; inline?: boolean }) {
  const [mode, setMode] = useState<Mode>('in'); const [user, setUser] = useState(''), [pw, setPw] = useState(''), [invite, setInvite] = useState(''), [code, setCode] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [recovery, setRecovery] = useState(''), [saved, setSaved] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    const r = mode === 'in' ? await signIn(user, pw) : mode === 'up' ? await signUp(user, pw, invite) : await recover(user, code, pw)
    setBusy(false)
    if (!r.ok) return setErr(r.error || 'Something went wrong.')
    if (r.data?.recovery) setRecovery(r.data.recovery); else onDone()
  }
  const wrap = (c: ReactNode) => inline ? <div className="wg-i">{c}</div> : <div className="wg">{c}</div>
  if (recovery) return wrap(<div className="wg-c">
    {!inline && <Wordmark size={28} />}<h1>Save your recovery code</h1>
    <p className="muted">This is the only way back in if you forget your password. It is shown once. Keep it somewhere safe.</p>
    <div className="wg-code selectable">{recovery}</div>
    <label className="wg-chk"><input type="checkbox" checked={saved} onChange={e => setSaved(e.target.checked)} />I saved it</label>
    <button className="btn primary wg-b" disabled={!saved} onClick={onDone}>Continue</button></div>)
  return wrap(<form className="wg-c" onSubmit={submit}>
    {!inline && <Wordmark size={28} />}
    <h1>{mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create your account' : 'Reset your password'}</h1>
    <p className="muted">{mode === 'in' ? 'Your notes, tasks and plans, synced across your devices.' : mode === 'up' ? 'You need an invite code to sign up.' : 'Enter your recovery code and a new password.'}</p>
    <label>Username<input className="field" autoComplete="username" autoCapitalize="none" value={user} onChange={e => setUser(e.target.value)} required /></label>
    {mode === 'up' && <label>Invite code<input className="field" autoComplete="off" value={invite} onChange={e => setInvite(e.target.value)} required /></label>}
    {mode === 'rec' && <label>Recovery code<input className="field" autoComplete="off" autoCapitalize="characters" value={code} onChange={e => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" required /></label>}
    <label>{mode === 'rec' ? 'New password' : 'Password'}<input className="field" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} minLength={mode === 'in' ? 1 : 10} required />{mode !== 'in' && <small className="muted">At least 10 characters.</small>}</label>
    {err && <div className="wg-err" role="alert">{err}</div>}
    <button className="btn primary wg-b" type="submit" disabled={busy}>{busy ? 'Please wait' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Reset password'}</button>
    <div className="wg-alt">{mode === 'in' ? <><button type="button" onClick={() => { setMode('up'); setErr(''); setUser(''); setPw(''); setInvite(''); setCode('') }}>Create an account</button><button type="button" onClick={() => { setMode('rec'); setErr(''); setUser(''); setPw(''); setInvite(''); setCode('') }}>Forgot password</button></> : <button type="button" onClick={() => { setMode('in'); setErr(''); setUser(''); setPw(''); setInvite(''); setCode('') }}>Back to sign in</button>}</div>
  </form>)
}
const Auth = AccountForm

/** On the hosted web build, nothing loads until you are signed in. Desktop builds skip this entirely. */
export function WebGate({ children }: { children: ReactNode }) {
  const [ok, setOk] = useState<null | boolean>(IS_WEB ? (getSession() ? null : false) : true)
  useEffect(() => { if (IS_WEB && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => {}) }, [])
  useEffect(() => { if (IS_WEB && ok === null) void checkSession().then(setOk) }, [ok])
  if (ok === null) return <div className="wg" />
  if (!ok) return <Auth onDone={() => setOk(true)} />
  return <>{children}</>
}
