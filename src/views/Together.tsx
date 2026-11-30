import { useState, useRef, useEffect } from 'react'
import { Pencil, Users, Copy, LogOut, Plus, LogIn, Crown, ArrowUp } from 'lucide-react'
import { useRoom, makeCode, cleanCode, setMyGoal, myGoal, setRoomGoal, type Member } from '../data/room'
import { useNow, fmt, fmtH } from '../data/time'

const COLORS = ['#4F6BFF', '#E5534B', '#2FA37A', '#E39B2B', '#8A5CF6', '#1F9CB5', '#C65DA1', '#8C9B3A']
/* Each member gets a distinct color, assigned in sorted-id order so every client in
   the room sees the same assignment and it stays stable while the roster is stable. */
export const palette = (members: Member[]) => {
  const map = new Map<string, string>()
  ;[...members].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).forEach((m, i) => map.set(m.id, COLORS[i % COLORS.length]))
  return map
}
const LABEL = { studying: 'Focusing', break: 'On a break', idle: 'Not studying' } as const

const hm = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
function Chat() {
  const r = useRoom(); const [t, setT] = useState(''); const [err, setErr] = useState(''); const box = useRef<HTMLDivElement>(null)
  useEffect(() => { const e = box.current; if (e) e.scrollTop = e.scrollHeight }, [r.msgs.length])
  const go = async () => { const x = t.trim(); if (!x) return; setT(''); const e = await r.send(x); setErr(e); if (e) setT(x) }
  return <div className="tg-chat">
    <div className="tg-msgs" ref={box} aria-live="polite">{r.msgs.length ? r.msgs.map((m, i) => <div key={m.id} className={'tg-m' + (m.uid === r.id ? ' me' : '')}>{(i === 0 || r.msgs[i - 1].uid !== m.uid) && <small>{m.uid === r.id ? 'You' : m.nick} · {hm(m.ts)}</small>}<span>{m.text}</span></div>) : <div className="muted tg-none">No messages yet. Messages stay for 7 days and anyone with the room code can read them.</div>}</div>
    {err && <div className="tg-err">{err}</div>}
    <form className="tg-compose" onSubmit={e => { e.preventDefault(); void go() }}><input className="tg-in" value={t} maxLength={500} placeholder="Message the room" aria-label="Message" onChange={e => setT(e.target.value)} /><button className="tg-send" type="submit" aria-label="Send" disabled={!t.trim()}><ArrowUp size={16} /></button></form>
  </div>
}

function GoalEdit({ members, me, onClose, shared }: { members: Member[]; me: string; onClose: () => void; shared?: number }) {
  const mine = shared !== undefined ? shared : members.find(m => m.id === me)?.goal ?? myGoal(); const [h, setH] = useState(Math.floor(mine / 60)); const [m, setM] = useState(mine % 60)
  const apply = (min: number) => { if (shared !== undefined) void setRoomGoal(min); else setMyGoal(min); setH(Math.floor(min / 60)); setM(min % 60) }
  const cl = (v: string, mx: number) => Math.max(0, Math.min(mx, parseInt(v || '0', 10) || 0))
  return <div className="tg-ge">
    <div className="tg-ge-r"><label>{shared !== undefined ? 'Room goal' : 'Your daily goal'}</label><span className="tg-ge-in"><input aria-label="Hours" inputMode="numeric" value={h} onChange={e => setH(cl(e.target.value, 24))} onBlur={() => apply(h * 60 + m)} /><small>h</small><input aria-label="Minutes" inputMode="numeric" value={m} onChange={e => setM(cl(e.target.value, 59))} onBlur={() => apply(h * 60 + m)} /><small>m</small></span></div>
    <div className="tg-ge-p">{[60, 120, 180, 240, 360].map(v => <button key={v} className={mine === v ? 'on' : ''} onClick={() => apply(v)}>{v / 60}h</button>)}</div>
    <div className="tg-ge-l">{members.map(x => <div key={x.id}><span>{x.nick}{x.id === me ? ' (you)' : ''}</span><span>{shared !== undefined ? fmtH(x.today) + ' today' : fmtH(x.today) + ' of ' + (x.goal ? fmtH(x.goal * 60000) : 'no goal')}</span></div>)}</div>
    <p className="muted small">{shared !== undefined ? 'One goal for the whole room. Anyone in the room can change it. Everyone adds their study time to it.' : 'Each person sets their own goal. The room goal is the total of all of them.'}</p>
    <div className="tg-ge-a"><button className="btn sm" onClick={onClose}>Done</button></div></div>
}

export function Together() {
  const r = useRoom(); const [codeIn, setCodeIn] = useState(''); const [open, setOpen] = useState(false); const [copied, setCopied] = useState(false); const [by, setBy] = useState<'today' | 'week'>('today'); const [ge, setGe] = useState(false)
  const now = useNow(!!r.code)
  const nickOk = r.nick.trim().length > 0
  const go = (c: string) => { if (nickOk) r.join(c) }
  if (!r.code) return (
    <section className="tg">
      <header className="sh"><span className="eyebrow">Study together</span></header>
      <div className="tg-card">
        <div className="tg-intro"><Users size={18} /><div><b>Study with friends</b><span className="muted">Share a code. Everyone sees who is studying and for how long. No accounts. Only your nickname, status and time are shared.</span></div></div>
        <div className="tg-form">
          <input className="tg-in" value={r.nick} maxLength={20} placeholder="Your nickname" aria-label="Nickname" onChange={e => r.setNick(e.target.value)} />
          <button className="tg-btn" disabled={!nickOk} onClick={() => go(makeCode())}><Plus size={14} />Create room</button>
          <input className="tg-in tg-code" value={codeIn} placeholder="Room code" aria-label="Room code" onChange={e => setCodeIn(cleanCode(e.target.value))} onKeyDown={e => { if (e.key === 'Enter' && codeIn.length === 6) go(codeIn) }} />
          <button className="tg-btn ghost" disabled={!nickOk || codeIn.length !== 6} onClick={() => go(codeIn)}><LogIn size={14} />Join</button>
        </div>
        <button className="tg-more" onClick={() => setOpen(v => !v)}>{open ? 'Hide server' : 'Server'}</button>
        {open && <div className="tg-srv"><span className="muted">Rooms run on your Voxel server (the same Worker as sync). Self-hosting? Paste its address.</span><input className="tg-in" value={r.url} aria-label="Server address" onChange={e => r.setUrl(e.target.value)} /></div>}
      </div>
    </section>)
  const since = (m: Member) => m.el + (now - r.at > 0 && m.status !== 'idle' && m.online ? now - r.at : 0)
  const list = [...r.members].sort((a, b) => b[by] - a[by])
  const colors = palette(r.members)
  const top = list[0]?.[by] >= 60000 ? list[0].id : ''
  const together = r.members.reduce((s, m) => s + m.today, 0)
  const shared = r.roomGoal ? r.roomGoal.min : undefined
  const roomGoal = shared !== undefined ? shared * 60000 : r.members.reduce((s, m) => s + (m.goal ?? 0) * 60000, 0)
  const studying = list.filter(m => m.status === 'studying' && m.online).length
  return (
    <section className="tg">
      <header className="sh"><span className="eyebrow">Study together</span>
        <span className="tg-act"><button className="tg-code-b" title="Copy room code" onClick={() => { void navigator.clipboard?.writeText(r.code); setCopied(true); setTimeout(() => setCopied(false), 1400) }}><b>{r.code}</b><Copy size={12} />{copied ? 'Copied' : ''}</button>
          <button className="iconbtn" aria-label="Leave room" title="Leave room" onClick={() => r.leave()}><LogOut size={15} /></button></span></header>
      {r.error && <div className="tg-err">{r.error}</div>}
      <div className="tg-grid"><div className="tg-side">
      <div className="tg-rg"><button className="tg-rgh" aria-expanded={ge} aria-label="Edit the room goal" onClick={() => setGe(v => !v)}><span>Room goal today<small>{shared === undefined ? "sum of everyone's daily goals" : shared > 0 ? (r.roomGoal?.by ? `set by ${r.roomGoal.by}` : 'one goal everyone adds to') : 'one goal everyone adds to'}</small></span><b>{fmtH(together)} <em>of {roomGoal ? fmtH(roomGoal) : shared === 0 ? 'no goal yet. Set one' : 'no goals set'}</em></b><Pencil size={13} /></button>
        <div className="gb" title={r.members.map(m => `${m.nick}: ${fmtH(m.today)}`).join('\n')}>{shared !== undefined && roomGoal ? <span className="gb-seg">{r.members.filter(m => m.today > 0).map(m => <i key={m.id} className={together >= roomGoal ? 'ok' : ''} style={{ width: Math.min(100, (m.today / roomGoal) * 100) + '%', background: colors.get(m.id) }} />)}</span> : <i className={roomGoal && together >= roomGoal ? 'ok' : ''} style={{ width: roomGoal ? Math.min(100, (together / roomGoal) * 100) + '%' : '0%' }} />}</div>
        {ge && <GoalEdit members={r.members} me={r.id} shared={shared} onClose={() => setGe(false)} />}</div>
      <div className="tg-sum"><span><b>{fmtH(together)}</b> together today{studying ? ` · ${studying} focusing now` : ''}</span><div className="seg sm2"><button className={by === 'today' ? 'on' : ''} onClick={() => setBy('today')}>Today</button><button className={by === 'week' ? 'on' : ''} onClick={() => setBy('week')}>Week</button></div></div>
      <div className="tg-list">{list.map(m => {
        const on = m.online, st = on ? m.status : 'idle'
        return <div key={m.id} className={'tg-row ' + st + (m.id === r.id ? ' me' : '')}>
          <span className="tg-av" style={{ background: colors.get(m.id) }}>{m.nick.slice(0, 1).toUpperCase()}<i className="tg-dot" /></span>
          <span className="tg-n"><b>{m.nick}{m.id === r.id ? ' (you)' : ''}</b><small>{on ? (st === 'studying' && m.label ? m.label : LABEL[st]) : 'Offline'}</small></span>
          <span className="tg-t">{st !== 'idle' ? fmt(since(m)) : ''}</span>
          <span className="tg-s"><b>{top === m.id && <Crown size={12} />}{fmtH(m[by])}</b><small>{by === 'today' ? 'today' : 'this week'}{m.streak > 1 ? ` · ${m.streak} day streak` : ''}</small></span>
          {by === 'today' && m.goal && shared === undefined ? <span className="tg-bar" title={`Daily goal ${fmtH(m.goal * 60000)}`}><i style={{ width: Math.min(100, (m.today / 60000 / m.goal) * 100) + '%', background: colors.get(m.id) }} /></span> : null}
        </div>
      })}{!list.length && <div className="muted" style={{ padding: '14px 0' }}>Connecting...</div>}</div>
      </div>
      <div className="tg-chatcol"><div className="tg-ch-h"><span className="eyebrow">Room chat</span><small>Messages stay for 7 days</small></div><Chat /></div></div>
      <div className="tg-foot"><label className="tg-chk"><input type="checkbox" checked={r.shareLabel} onChange={e => r.setShareLabel(e.target.checked)} />Show what I am working on</label><span className="muted">Share the code <b>{r.code}</b> with friends.</span></div>
    </section>)
}
