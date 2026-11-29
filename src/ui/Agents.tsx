import { useEffect, useState, useCallback } from 'react'
import { X, Copy, Check, RotateCw, Trash2, Undo2, Bot } from 'lucide-react'
import { useUI } from '../store'
import { useSync } from '../sync/service'
import { ago } from '../ctx'

type Tok = { id: string; label: string; scope: 'ro' | 'rw' | 'rwd'; created: number; lastUsed: number; revoked: boolean }
type Row = { id: number; ts: number; agent: string; tool: string; kind: string; title: string; created: boolean; undone: boolean }
const SCOPES: { v: Tok['scope']; name: string; hint: string }[] = [
  { v: 'ro', name: 'Read', hint: 'Look things up only' }, { v: 'rw', name: 'Read and write', hint: 'Create and edit, never delete' }, { v: 'rwd', name: 'Read, write, delete', hint: 'Deletes go to trash for 30 days' },
]
const verb = (t: string) => t.replace('voxel_', '').replace(/_/g, ' ')

export function AgentsDialog() {
  const { agentsOpen, setAgentsOpen } = useUI(); const sy = useSync()
  const [toks, setToks] = useState<Tok[]>([]); const [log, setLog] = useState<Row[]>([]); const [err, setErr] = useState('')
  const [label, setLabel] = useState('Claude'); const [scope, setScope] = useState<Tok['scope']>('rw'); const [fresh, setFresh] = useState<{ token: string; label: string } | null>(null); const [copied, setCopied] = useState('')
  const cfg = sy.server
  const api = useCallback(async (path: string, init?: RequestInit) => {
    const r = await fetch(cfg!.url + path, { ...init, headers: { Authorization: 'Bearer ' + cfg!.token, 'Content-Type': 'application/json' } })
    if (!r.ok) throw new Error('Server said ' + r.status); return r.json()
  }, [cfg?.url, cfg?.token])
  const load = useCallback(async () => { if (!cfg) return; try { setToks((await api('/v1/mcp/tokens')).tokens.filter((t: Tok) => !t.revoked)); setLog((await api('/v1/mcp/log')).log); setErr('') } catch (e: any) { setErr(e.message) } }, [api, cfg])
  useEffect(() => { if (agentsOpen) { setFresh(null); load() } }, [agentsOpen, load])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && agentsOpen) setAgentsOpen(false) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [agentsOpen])
  if (!agentsOpen) return null
  const copy = (k: string, t: string) => { navigator.clipboard?.writeText(t); setCopied(k); setTimeout(() => setCopied(''), 1400) }
  const create = async () => { try { const r = await api('/v1/mcp/tokens', { method: 'POST', body: JSON.stringify({ label: label.trim() || 'Agent', scope }) }); setFresh({ token: r.token, label: label.trim() || 'Agent' }); load() } catch (e: any) { setErr(e.message) } }
  const rotate = async (t: Tok) => { try { const r = await api(`/v1/mcp/tokens/${t.id}/rotate`, { method: 'POST' }); setFresh({ token: r.token, label: t.label }); load() } catch (e: any) { setErr(e.message) } }
  const revoke = async (t: Tok) => { try { await api(`/v1/mcp/tokens/${t.id}`, { method: 'DELETE' }); load() } catch (e: any) { setErr(e.message) } }
  const undo = async (r: Row) => { try { await api(`/v1/mcp/log/${r.id}/undo`, { method: 'POST' }); load() } catch (e: any) { setErr(e.message) } }
  const endpoint = cfg ? cfg.url + '/mcp' : ''
  const snippet = fresh ? JSON.stringify({ mcpServers: { voxel: { type: 'http', url: endpoint, headers: { Authorization: 'Bearer ' + fresh.token } } } }, null, 2) : ''
  return <div className="dlg-bg" onMouseDown={e => e.target === e.currentTarget && setAgentsOpen(false)}>
    <div className="dlg ag-dlg" role="dialog" aria-label="Agents">
      <div className="dlg-h"><b>Agents</b><span className="muted">Let an AI assistant read and edit your Voxel over MCP.</span><button className="iconbtn" aria-label="Close" onClick={() => setAgentsOpen(false)}><X size={16} /></button></div>
      {!cfg ? <section className="dlg-s"><p className="muted">Connect a sync server first (Sync settings). Agents reach your data through it.</p></section> : <>
        {fresh && <section className="dlg-s ag-new">
          <div className="dlg-t"><Check size={15} /><b>{fresh.label} token</b></div>
          <p className="muted small">Copy it now. It is shown once and cannot be viewed again; rotate it if you lose it.</p>
          <div className="ag-key"><code>{fresh.token}</code><button className="btn sm" onClick={() => copy('t', fresh.token)}>{copied === 't' ? <Check size={13} /> : <Copy size={13} />}{copied === 't' ? 'Copied' : 'Copy'}</button></div>
          <div className="ag-key"><code>{endpoint}</code><button className="btn sm" onClick={() => copy('u', endpoint)}>{copied === 'u' ? <Check size={13} /> : <Copy size={13} />}URL</button></div>
          <details className="ag-cfg"><summary>MCP config for a client</summary><pre>{snippet}</pre><button className="btn sm" onClick={() => copy('c', snippet)}>{copied === 'c' ? 'Copied' : 'Copy config'}</button></details>
        </section>}
        <section className="dlg-s">
          <div className="dlg-t"><Bot size={15} /><b>New agent token</b></div>
          <label className="fld"><span>Name</span><input value={label} onChange={e => setLabel(e.target.value)} placeholder="Claude, Cursor, a script" /></label>
          <div className="ag-sc">{SCOPES.map(s => <button key={s.v} className={scope === s.v ? 'on' : ''} onClick={() => setScope(s.v)}><b>{s.name}</b><span>{s.hint}</span></button>)}</div>
          <div className="dlg-a"><span style={{ flex: 1 }} /><button className="btn primary sm" onClick={create}>Create token</button></div>
        </section>
        <section className="dlg-s">
          <div className="dlg-t"><b>Active tokens</b></div>
          {!toks.length && <p className="muted small">No agents connected.</p>}
          {toks.map(t => <div className="ag-row2" key={t.id}><div><b>{t.label}</b><span className="muted small">{SCOPES.find(s => s.v === t.scope)?.name} · {t.lastUsed ? 'used ' + ago(t.lastUsed).toLowerCase() : 'never used'} · created {ago(t.created).toLowerCase()}</span></div>
            <button className="btn quiet sm" onClick={() => rotate(t)} title="Issue a new token; the old one stops working"><RotateCw size={13} />Rotate</button>
            <button className="btn quiet sm" onClick={() => revoke(t)}><Trash2 size={13} />Revoke</button></div>)}
        </section>
        <section className="dlg-s">
          <div className="dlg-t"><b>Activity</b><span className="muted small">What agents changed. Undo puts it back.</span></div>
          {!log.length && <p className="muted small">Nothing yet.</p>}
          {log.slice(0, 30).map(r => <div className={'ag-row2' + (r.undone ? ' undone' : '')} key={r.id}><div><b>{r.title || r.kind}</b><span className="muted small">{r.agent} · {verb(r.tool)} · {ago(r.ts).toLowerCase()}</span></div>
            {r.undone ? <span className="muted small">Undone</span> : <button className="btn quiet sm" onClick={() => undo(r)}><Undo2 size={13} />Undo</button>}</div>)}
        </section></>}
      {err && <div className="dlg-msg bad">{err}</div>}
    </div></div>
}
