import { listSnapshots, takeSnapshot, restoreSnapshot } from '../data/autobackup'
import { deletedItems, restoreItem } from '../data/trash'
import { askConfirm, askText } from '../ui/Ask'
import { clearCounts, clearData, type ClearKind } from '../data/repo'
import type { Item } from '../shared/types'
import { useState, useRef, useEffect, type ReactNode } from 'react'
import { Settings2, Palette, GraduationCap, CalendarDays, Paperclip, Cloud, Bot, Keyboard, Download, Database, Info, Shield } from 'lucide-react'
import { DriveImport } from '../ui/DriveImport'
import { diagRows, diagClear } from '../data/diag'
import { BRAND } from '../brand'
import { useUI } from '../store'
import { Mark } from '../ui/Mark'
import { aiCfg, saveAiCfg, aiModels, aiChat, AI_PROVIDERS, type AiCfg } from '../data/ai'
import { Select } from '../ui/Controls'
import { THEMES, getTheme, setTheme } from '../data/theme'
import { getRem, setRem, notify } from '../data/reminders'
import { FEATURES, setFeatures, useFeatures } from '../data/features'
import { canUpdate, checkUpdate, installUpdate, useUpdate } from '../data/updater'
import { useSync, syncNow, connectDrive, disconnectDrive } from '../sync/service'
import { exportBackup, importBackup } from '../data/backup'
import { ACCENTS, get, put } from '../data/prefs'
import { ago, useData } from '../ctx'
import { SyncPanel } from '../ui/SyncPanel'
import { embedPref, setEmbedPref, embedState, onEmbedState, indexVectors, clearVectors, resolveTier, type Tier } from '../data/embed'
import { isAdmin } from '../web/account'
import { AdminPanel } from '../ui/AdminPanel'

declare const __APP_VERSION__: string
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : ''
const TIERS: { id: Tier; label: string }[] = [{ id: 'auto', label: 'Auto' }, { id: 'large', label: 'Qwen' }, { id: 'small', label: 'Small' }, { id: 'off', label: 'Off' }]
function SemanticRow() {
  const [, tick] = useState(0)
  useEffect(() => onEmbedState(() => tick(n => n + 1)), [])
  const st = embedState
  const t = embedPref()
  const model = st.active === 'large' ? 'Qwen3 0.6B (540 MB) plus a reranker (950 MB), on the GPU' : 'MiniLM (23 MB)'
  const hint = t === 'off' ? 'Find PDF passages by meaning, not just matching words. Models download once and run fully on this device.'
    : st.status === 'downloading' ? `Downloading ${model}… ${Math.round(st.progress * 100)}%`
    : st.status === 'loading' ? `Starting ${model}…`
    : st.status === 'ready' ? `Ready with ${model}. ${st.rr === 'downloading' ? 'Reranker downloading… ' : st.rr === 'ready' ? 'Reranker ready. ' : ''}${st.vectors ? st.vectors + ' passages indexed. ' : ''}Search from the command palette as usual.`
    : st.status === 'error' ? 'Could not load the model. Keyword search still works.' : ''
  return <>
    <Row label="Semantic search" hint={hint}><div className="seg">{TIERS.map(x => <button key={x.id} className={t === x.id ? 'on' : ''} onClick={() => { setEmbedPref(x.id); if (resolveTier(x.id) !== 'off') setTimeout(() => void indexVectors().catch(() => {}), 2500) }}>{x.label}</button>)}</div></Row>
    {t !== 'off' && st.vectors > 0 && <Row label="Search index" hint="Rebuilt automatically when you change model."><button className="btn sm" onClick={() => void clearVectors()}>Clear vectors</button></Row>}
  </>
}
const SECTIONS = [
  { id: 'general', label: 'General', icon: Settings2 }, { id: 'appearance', label: 'Appearance', icon: Palette }, { id: 'study', label: 'Study', icon: GraduationCap },
  { id: 'calendar', label: 'Calendar & Planner', icon: CalendarDays }, { id: 'files', label: 'Files & PDF', icon: Paperclip }, { id: 'sync', label: 'Sync', icon: Cloud },
  { id: 'agents', label: 'AI agents', icon: Bot }, { id: 'keys', label: 'Shortcuts', icon: Keyboard }, { id: 'updates', label: 'Updates', icon: Download },
  { id: 'data', label: 'Data', icon: Database }, ...(isAdmin() ? [{ id: 'admin', label: 'Admin', icon: Shield }] : []), { id: 'about', label: 'About', icon: Info },
] as const
const KEYS = [['Ctrl K', 'Search and commands'], ['Ctrl N', 'Capture a note'], ['Ctrl \\', 'Split view'], ['Ctrl 1 to 9', 'Switch section'], ['C', 'New event (Calendar, Planner)'], ['T', 'Jump to today'], ['Left / Right', 'Previous or next day, week, month'], ['Space', 'Quick look at a file'], ['Esc', 'Close a panel or dialog']]

const Row = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <div className="sx-row"><div className="sx-l"><b>{label}</b>{hint && <span>{hint}</span>}</div><div className="sx-c">{children}</div></div>
const Group = ({ title, children }: { title?: string; children: ReactNode }) => <section className="sx-g">{title && <h3>{title}</h3>}<div className="sx-card">{children}</div></section>
const Tog = ({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) => <input type="checkbox" className="sw" role="switch" aria-label={label} checked={on} onChange={e => set(e.target.checked)} />
const Seg = ({ value, set, opts }: { value: string; set: (v: string) => void; opts: [string, string][] }) => <div className="sx-seg" role="radiogroup">{opts.map(([v, l]) => <button key={v} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => set(v)}>{l}</button>)}</div>

const agoS = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }
function Snapshots() {
  const [l, setL] = useState<Awaited<ReturnType<typeof listSnapshots>>>([]); const [m, setM] = useState('')
  const load = () => { void listSnapshots().then(setL) }; useEffect(load, [])
  return <>
    <Row label="Snapshot now" hint="A copy is also taken about once a day and the last 14 are kept on this device"><button className="btn sm" onClick={async () => { await takeSnapshot('manual'); setM('Saved'); load() }}>Take snapshot</button></Row>
    {l.slice(0, 6).map(s => <Row key={s.id} label={agoS(s.at)} hint={`${s.rows} records${s.reason === 'auto' ? '' : ' (' + s.reason + ')'}`}><button className="btn sm" onClick={async () => { if (!(await askConfirm('Put this snapshot back? Newer edits to the same items are replaced. A snapshot of now is taken first.', 'Restore'))) return; const r = await restoreSnapshot(s.id); setM(`Restored ${r.restored} records`); load() }}>Restore</button></Row>)}
    {!l.length && <Row label="No snapshots yet" hint="The first one is taken shortly after the app opens"><span /></Row>}
    {m && <Row label="Result"><span className="muted">{m}</span></Row>}
  </>
}
function Trash() {
  const [l, setL] = useState<Item[]>([]); const load = () => { void deletedItems().then(setL) }; useEffect(() => { load(); window.addEventListener('palace-synced', load); return () => window.removeEventListener('palace-synced', load) }, [])
  return <>
    {l.slice(0, 30).map(i => <Row key={i.id} label={i.title || 'Untitled'} hint={`${i.type} · deleted ${agoS(i.deletedAt ?? 0)}`}><button className="btn sm" onClick={async () => { await restoreItem(i.id); load() }}>Restore</button></Row>)}
    {!l.length && <Row label="Nothing here" hint="Deleted notes and tasks wait here until you restore them"><span /></Row>}
  </>
}

function ClearData() {
  const { repos } = useData()
  const [counts, setCounts] = useState<Record<ClearKind, number> | null>(null)
  const [on, setOn] = useState<Record<ClearKind, boolean>>({ events: false, tasks: false, notes: false, goals: false, tests: false })
  const [msg, setMsg] = useState('')
  const load = () => { clearCounts(repos).then(setCounts) }
  useEffect(load, [])
  const labels: [ClearKind, string][] = [['events', 'Calendar events'], ['tasks', 'Tasks'], ['notes', 'Notes'], ['goals', 'Goals'], ['tests', 'Logged tests']]
  const picked = labels.filter(([k]) => on[k]).map(([k]) => k)
  const total = counts ? picked.reduce((n, k) => n + counts[k], 0) : 0
  const go = async () => {
    if (!picked.length || !total) return
    if (await askConfirm('Export a backup first? Everything stays in Recently deleted for 30 days either way.', 'Export first')) await exportBackup()
    const t = await askText(`This removes ${total} item${total === 1 ? '' : 's'}. Files, PDFs and settings are not touched. Type CLEAR to continue.`, '', 'Clear')
    if (t !== 'CLEAR') { setMsg('Nothing was removed'); return }
    await clearData(repos, picked)
    setMsg(`Removed ${total}. You can restore them from Recently deleted.`); setOn({ events: false, tasks: false, notes: false, goals: false, tests: false }); load()
  }
  return <>{labels.map(([k, l]) => <Row key={k} label={l} hint={counts ? `${counts[k]} now` : ''}><input type="checkbox" checked={on[k]} onChange={e => setOn({ ...on, [k]: e.target.checked })} /></Row>)}
    <Row label="Clear selected" hint={picked.length ? `${total} will be removed` : 'Pick what to clear'}><button className="btn sm danger" disabled={!total} onClick={go}>Clear data</button></Row>
    {msg && <Row label="Result"><span className="muted">{msg}</span></Row>}</>
}

export function SettingsView() {
  const [sec, setSec] = useState<string>(() => get('voxel-settings-sec', 'general'))
  useEffect(() => { const f = () => setSec(get('voxel-settings-sec', 'general')); window.addEventListener('vx-settings-sec', f); return () => window.removeEventListener('vx-settings-sec', f) }, [])
  const go = (id: string) => { setSec(id); try { localStorage.setItem('voxel-settings-sec', id) } catch { /* ignore */ } }
  const [, bump] = useState(0); const re = () => bump(n => n + 1); const P = (k: string, v: string) => { put(k, v); re() }
  const ft = useFeatures(); const up = useUpdate(); const sy = useSync(); const [th, setTh] = useState(getTheme()); const [rem, setR] = useState(getRem())
  const upd = (p: Partial<typeof rem>) => { setRem(p); setR(getRem()) }
  const file = useRef<HTMLInputElement>(null); const [msg, setMsg] = useState('')
  const hours = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i).map(h => ({ value: String(h), label: new Date(2000, 0, 1, h).toLocaleTimeString('en-US', { hour: 'numeric' }) }))
  const S: Record<string, ReactNode> = {
    general: <>
      <Group title="Reminders">
        <Row label="Reminders" hint="Desktop notifications for events and due tasks"><Tog on={rem.on} set={v => upd({ on: v })} label="Reminders" /></Row>
        {rem.on && <>
          <Row label="Events"><Select value={String(rem.eventLead)} onChange={v => upd({ eventLead: +v })} options={[0, 5, 10, 15, 30, 60].map(n => ({ value: String(n), label: n ? n + ' min before' : 'At start' }))} label="Event reminder" /></Row>
          <Row label="Tasks"><Select value={String(rem.taskLead)} onChange={v => upd({ taskLead: +v })} options={[0, 5, 15, 30, 60].map(n => ({ value: String(n), label: n ? n + ' min before' : 'At due time' }))} label="Task reminder" /></Row>
          <Row label="Date-only tasks" hint="When a task has a day but no time"><Select value={String(rem.allDayHour)} onChange={v => upd({ allDayHour: +v })} options={[7, 8, 9, 10, 12, 18].map(h => ({ value: String(h), label: new Date(2000, 0, 1, h).toLocaleTimeString('en-US', { hour: 'numeric' }) }))} label="Date-only task time" /></Row>
          <Row label="Try it"><button className="btn sm" onClick={() => notify('Voxel reminders', 'This is how a reminder looks')}>Send a test reminder</button></Row></>}
      </Group>
      <Group title="Motion"><Row label="Calm mode" hint="Skip completion and transition animations"><Tog on={get('voxel.calm', '0') === '1'} set={v => P('voxel.calm', v ? '1' : '0')} label="Calm mode" /></Row></Group>
      <Group title="Layout"><Row label="Sidebar" hint="Hide it for more room. Toggle any time from the title bar."><Tog on={get('voxel.nosb', '0') !== '1'} set={v => { P('voxel.nosb', v ? '0' : '1'); location.reload() }} label="Show sidebar" /></Row></Group></>,
    appearance: <>
      <Group title="Theme"><div className="sx-themes" role="radiogroup" aria-label="Theme">{THEMES.map(t => <button key={t.id} role="radio" aria-checked={th === t.id} className={'tsw ' + t.id + (th === t.id ? ' on' : '')} onClick={() => { setTheme(t.id); setTh(t.id) }}><i />{t.label}</button>)}</div></Group>
      <Group>
        <Row label="Accent" hint="Buttons, selection and focus rings"><div className="sx-acc" role="radiogroup" aria-label="Accent">{ACCENTS.map(a => <button key={a.label} role="radio" aria-checked={get('voxel-accent', '') === a.id} title={a.label} aria-label={a.label} className={get('voxel-accent', '') === a.id ? 'on' : ''} style={{ ['--c' as any]: a.c }} onClick={() => P('voxel-accent', a.id)} />)}</div></Row>
        <Row label="Density" hint="Row and list spacing"><Seg value={get('voxel-density', 'comfortable')} set={v => P('voxel-density', v)} opts={[['comfortable', 'Comfortable'], ['compact', 'Compact']]} /></Row>
        <Row label="Text size"><Seg value={get('voxel-fs', 'default')} set={v => P('voxel-fs', v)} opts={[['small', 'Small'], ['default', 'Default'], ['large', 'Large']]} /></Row>
      </Group></>,
    study: <>
      <Group title="Parts of Voxel" >{FEATURES.map(f => <Row key={f.id} label={f.label} hint={f.hint}><Tog on={!!ft[f.id]} set={v => setFeatures({ [f.id]: v })} label={f.label} /></Row>)}</Group>
      <Group title="Exam presets"><Row label="Presets" hint="Syllabus templates built from official sources. Pick them when you add a goal."><button className="btn sm" onClick={() => useUI.getState().go('syllabus')}>Open Goals</button></Row></Group></>,
    calendar: <>
      <Group title="Planner">
        <Row label="Day capacity" hint="How much planned time makes a full day"><Select value={get('voxel-cap', '360')} onChange={v => P('voxel-cap', v)} options={[180, 240, 300, 360, 420, 480, 540, 600].map(m => ({ value: String(m), label: m / 60 + ' hours' }))} label="Day capacity" /></Row>
        <Row label="Working hours" hint="Where Plan my day starts placing tasks"><div className="sx-pair"><Select value={get('voxel-wh-a', '9')} onChange={v => P('voxel-wh-a', v)} options={hours(5, 14)} label="Start" /><span>to</span><Select value={get('voxel-wh-b', '18')} onChange={v => P('voxel-wh-b', v)} options={hours(15, 23)} label="End" /></div></Row></Group>
      <Group title="Calendar">
        <Row label="Week starts on"><Seg value={get('voxel-weekstart', '0')} set={v => P('voxel-weekstart', v)} opts={[['0', 'Sunday'], ['1', 'Monday']]} /></Row>
        <Row label="Backlog panel" hint="Show the task backlog beside the Calendar grid"><Tog on={get('voxel-backlog', window.innerWidth >= 1500 ? '1' : '0') === '1'} set={v => P('voxel-backlog', v ? '1' : '0')} label="Backlog panel" /></Row></Group></>,
    files: <>
      <Group title="Search"><SemanticRow /></Group>
      <Group title="PDF">
      <Row label="Ignore touch while using a pen" hint="Palm rejection. A pen stroke makes the screen ignore your hand for a few seconds."><Tog on={get('voxel-palm', '1') === '1'} set={v => P('voxel-palm', v ? '1' : '0')} label="Palm rejection" /></Row>
      <Row label="PDF pages" hint="Dark page rendering is a per-file toggle in the viewer bar."><span className="sx-soon">Per file</span></Row></Group></>,
    sync: <SyncPanel />,
    agents: <><AiSettings /><Group title="AI agents (MCP)">
      <Row label="Agent tokens" hint="Let an assistant read and edit Voxel through your sync server. Each token has its own access level and can be revoked."><button className="btn sm" onClick={() => useUI.getState().setAgentsOpen(true)}>Manage</button></Row>
      <Row label="Endpoint" hint={sy.server ? sy.server.url.replace(/\/+$/, '') + '/mcp' : 'Connect a sync server first.'}><span /></Row></Group></>,
    keys: <Group title="Keyboard">{KEYS.map(([k, t]) => <Row key={k} label={t}><kbd className="sx-k">{k}</kbd></Row>)}</Group>,
    updates: <Group title="Voxel updates">
      <Row label="Version" hint={VERSION ? 'Voxel ' + VERSION : ''}><span className="muted">{up.phase === 'checking' ? 'Checking…' : up.phase === 'ready' ? `${up.version} ready` : up.phase === 'current' ? 'Up to date' : up.phase === 'error' ? 'Could not check' : ''}</span></Row>
      {canUpdate ? <Row label="Check for updates" hint="Updates also download in the background">{up.phase === 'ready' || up.phase === 'installing' ? <button className="btn sm primary" disabled={up.phase === 'installing'} onClick={installUpdate}>{up.phase === 'installing' ? 'Restarting…' : 'Restart to update'}</button> : <button className="btn sm" disabled={up.phase === 'checking'} onClick={() => checkUpdate()}>Check now</button>}</Row> : <Row label="Desktop app" hint="Updates are built into the installed desktop app."><span /></Row>}
      <Row label="Release notes"><a className="lnk" href={`https://github.com/${BRAND.repo}/releases`} target="_blank" rel="noreferrer">GitHub releases</a></Row></Group>,
    data: <>
      <Group title="Automatic snapshots"><Snapshots /></Group>
      <Group title="Recently deleted"><Trash /></Group>
      <Group title="Clear data"><ClearData /></Group>
      <Group title="Backup"><Row label="Export" hint="Everything as one file you can keep"><button className="btn sm" onClick={async () => { const r = await exportBackup(); setMsg(`Exported ${r.count} items`) }}>Export</button></Row>
        <Row label="Import" hint="Merge a backup into this device"><button className="btn sm" onClick={() => file.current?.click()}>Choose file</button></Row>
        {msg && <Row label="Result"><span className="muted">{msg}</span></Row>}</Group>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { const r = await importBackup(f); setMsg(`Added ${r.added}, updated ${r.updated}`) } catch { setMsg('That file could not be read') } e.target.value = '' }} /></>,
    admin: <AdminPanel />,
  about: <Group><div className="sx-about"><Mark size={40} /><div><b>{BRAND.name}</b><span>Version {VERSION}</span></div></div>
      <Row label="Tour" hint="A quick walk through the app"><button className="btn sm" onClick={() => { useUI.getState().go('home'); window.dispatchEvent(new Event('vx-tour')) }}>Take the tour</button></Row>
      <Row label="Source code" hint="Free software under the GNU AGPLv3"><a className="lnk" href={`https://github.com/${BRAND.repo}`} target="_blank" rel="noreferrer">GitHub</a></Row>
      <Row label="Privacy" hint="Your data stays on this device unless you turn on sync."><span /></Row>
      <Diagnostics /></Group>,
  }
  const cur = SECTIONS.find(s => s.id === sec) ?? SECTIONS[0]
  return <div className="view settings">
    <nav className="sx-nav" aria-label="Settings sections"><h1>Settings</h1>{SECTIONS.map(s => <button key={s.id} className={s.id === cur.id ? 'on' : ''} onClick={() => go(s.id)}><s.icon size={15} />{s.label}</button>)}</nav>
    <div className="sx-body"><div className="sx-in"><h2>{cur.label}</h2>{S[cur.id]}</div></div>
  </div>
}

function Diagnostics() {
  const [rows, setRows] = useState(diagRows())
  useEffect(() => { const f = () => setRows(diagRows()); window.addEventListener('vx-diag', f); return () => window.removeEventListener('vx-diag', f) }, [])
  const text = rows.map(r => new Date(r.t).toLocaleTimeString() + ' ' + r.k + ' ' + r.m).reverse().join('\n')
  return <>
    <Row label="Diagnostics" hint="Errors and file opens are logged here, on this device only."><span style={{ display: 'flex', gap: 6 }}><button className="btn sm" disabled={!rows.length} onClick={() => navigator.clipboard?.writeText(text)}>Copy</button><button className="btn quiet sm" disabled={!rows.length} onClick={diagClear}>Clear</button></span></Row>
    <div className="sx-diag">{rows.length ? text : 'Nothing logged.'}</div></>
}

function AiSettings() {
  const [c, setC] = useState<AiCfg>(aiCfg)
  const [hdr, setHdr] = useState(() => { const x = aiCfg(); return Object.entries(x.headers).map(([k, v]) => k + ': ' + v).join('\n') })
  const [test, setTest] = useState(''); const [models, setModels] = useState<string[]>([]); const [busy, setBusy] = useState(false)
  const save = (p: Partial<AiCfg>) => { saveAiCfg(p); setC(aiCfg()); setTest('') }
  const saveHdr = (t: string) => { setHdr(t); const h: Record<string, string> = {}; for (const line of t.split('\n')) { const i = line.indexOf(':'); if (i > 0) h[line.slice(0, i).trim()] = line.slice(i + 1).trim() } save({ headers: h }) }
  const refresh = async () => { setBusy(true); setTest(''); try { setModels(await aiModels()) } catch (e) { setTest('Model list failed: ' + (e instanceof Error ? e.message : '')) } setBusy(false) }
  const check = async () => { setBusy(true); setTest(''); try { await aiChat([{ role: 'user', content: 'Say ok' }], 8); setTest('Connected. The key works.') } catch (e) { setTest(e instanceof Error ? e.message : 'Failed') } setBusy(false) }
  return <Group title="Ask Voxel">
    <Row label="Provider" hint={AI_PROVIDERS[c.provider].hint}><span className="pvwrap">{(Object.keys(AI_PROVIDERS) as (keyof typeof AI_PROVIDERS)[]).map(p => <button key={String(p)} className={'pv' + (c.provider === p ? ' sel' : '')} onClick={() => save({ provider: p })}>{AI_PROVIDERS[p].label}</button>)}</span></Row>
    {c.provider === 'custom' && <Row label="Base URL" hint="Ends before /chat/completions, e.g. http://localhost:11434/v1"><input className="sx-field" value={c.baseUrl} placeholder="https://" onChange={e => save({ baseUrl: e.target.value })} /></Row>}
    <Row label="Model" hint={c.provider === 'opencode' ? 'Chat models like kimi-k3 or glm-5.3. Refresh lists what your key can see.' : 'The model name your endpoint expects.'}><span className="pvwrap"><input className="sx-field" list="ai-models" value={c.model} placeholder="kimi-k3" onChange={e => save({ model: e.target.value })} /><datalist id="ai-models">{models.map(m => <option key={m} value={m} />)}</datalist><button className="btn sm" disabled={busy || !c.key} onClick={() => void refresh()}>Refresh</button></span></Row>
    <Row label="API key" hint="Stored on this device only. It never syncs and never appears in logs."><input className="sx-field" type="password" value={c.key} placeholder="Paste your key" autoComplete="off" onChange={e => save({ key: e.target.value })} /></Row>
    <Row label="Custom headers" hint="Optional. One per line as Name: value, sent with every request."><textarea className="sx-field" rows={2} value={hdr} placeholder={'X-Title: Voxel'} onChange={e => saveHdr(e.target.value)} /></Row>
    <Row label="Connection" hint={test}><button className="btn sm" disabled={busy || !c.key} onClick={() => void check()}>{busy ? 'Testing…' : 'Test'}</button></Row></Group>
}
