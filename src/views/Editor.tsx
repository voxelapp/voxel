import { deleteWithUndo } from '../data/trash'
import { setPending, flushAll } from '../data/flush'
import { useEffect, useRef, useState } from 'react'
import { Timer, Play, Square, Eye, Pencil, Link2, Trash2, Check, Calendar, Tag, X, LayoutDashboard, Plus, ChevronDown, Info, Table2, MoreHorizontal, Flag, FileDown, Maximize2, Minimize2, Clock } from 'lucide-react'
import { Item } from '../shared/types'
import { useData, ago, dueLabel, isOverdue } from '../ctx'
import { useUI } from '../store'
import { useTimer, useNow, useEntries, useWeek, fmt, fmtH } from '../data/time'
import { renderMd, backlinks, findByTitle, setCell, toggleTask, TABLE_SNIPPET, CALLOUT_SNIPPET } from '../panels/md'
import { Attachments } from './Attachments'
import { Canvas, emptyCanvas } from './Canvas'
import { notesHtml, exportPdf } from '../data/pdf'

const STATUS: Record<string, string> = { open: 'Open', doing: 'In progress', done: 'Done' }
export function Editor({ item }: { item: Item }) {
  const { repos, items, wing } = useData()
  const isTask = item.type === 'task'
  const wk = useWeek(); const daily = !!item.data?.daily
  const dueToday = daily ? items.filter(t => t.type === 'task' && !t.deletedAt && t.dueAt != null && new Date(t.dueAt).toDateString() === new Date(item.data.daily + 'T00:00').toDateString()) : []
  const [preview, setPreview] = useState(!isTask && !!item.body)
  const [title, setTitle] = useState(item.title), [body, setBody] = useState(item.body), [tags, setTags] = useState(item.tags), [tagText, setTagText] = useState('')
  const canvasOn = !!item.data?.canvasOn
  const toggleCanvas = () => repos.items.update(item.id, { data: { ...item.data, canvasOn: !canvasOn, canvas: item.data?.canvas ?? emptyCanvas() } })
  const mdRef = useRef<HTMLDivElement>(null)
  useEffect(() => { mdRef.current?.querySelectorAll('td,th').forEach(c => c.setAttribute('contenteditable', 'plaintext-only')) }, [preview, body])
  const cellEdit = (e: React.FocusEvent) => {
    const c = e.target as HTMLElement; if (!/^(TD|TH)$/.test(c.tagName)) return
    const tb = c.closest('table')!, root = mdRef.current!; const ti = [...root.querySelectorAll('table')].indexOf(tb)
    const tr = c.parentElement as HTMLTableRowElement; const ri = c.tagName === 'TH' ? 0 : 1 + [...tb.querySelectorAll('tbody tr')].indexOf(tr)
    const ci = [...tr.children].indexOf(c); const next = setCell(body, ti, ri, ci, c.textContent ?? ''); if (next !== body) setBody(next)
  }
  const dueRef = useRef<HTMLInputElement>(null); const [menu, setMenu] = useState(false); const [more, setMore] = useState(false)
  const titleRef = useRef<HTMLTextAreaElement | null>(null)
  useEffect(() => {
    const el = titleRef.current; if (!el) return
    const fit = () => { if (!el.isConnected) return; el.style.height = 'auto'; if (el.scrollHeight > 0) el.style.height = el.scrollHeight + 'px' }
    fit()
    const t = setTimeout(fit, 300)
    document.fonts?.ready?.then(() => fit()).catch(() => {})
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    window.addEventListener('resize', fit)
    return () => { clearTimeout(t); ro.disconnect(); window.removeEventListener('resize', fit) }
  }, [title, canvasOn])
  const [saving, setSaving] = useState(false); const zenOn = useUI(u => u.zen)
  const dirty = title !== item.title || body !== item.body || tags.join() !== item.tags.join()
  useEffect(() => {
    if (!dirty) return
    setSaving(true)
    const key = 'note:' + item.id
    const write = async () => { setPending(key, null); await repos.items.update(item.id, { title, body, tags }); setSaving(false) }
    setPending(key, write)
    const t = setTimeout(write, 400)
    return () => clearTimeout(t)
  }, [title, body, tags])
  useEffect(() => () => { void flushAll() }, [item.id])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e' && !isTask) { e.preventDefault(); setPreview(p => !p) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [isTask])
  const timer = useTimer(); const running = timer.active?.itemId === item.id; const tnow = useNow(running)
  const ents = useEntries().filter(e => e.itemId === item.id)
  const total = ents.reduce((s, e) => s + e.end - e.start, 0) + (running ? tnow - timer.active!.start : 0)
  const addTag = () => { const t = tagText.trim().replace(/^#/, ''); if (t && !tags.includes(t)) setTags([...tags, t]); setTagText('') }
  const bl = isTask ? [] : backlinks(items, item)
  const wl = async (e: React.MouseEvent) => {
    const ck = (e.target as HTMLElement).closest('input[data-ck]') as HTMLInputElement | null; if (ck) { e.preventDefault(); setBody(toggleTask(body, +ck.dataset.ck!)); return }
    const a = (e.target as HTMLElement).closest('a[data-wl]') as HTMLElement | null; if (!a) return; e.preventDefault()
    const t = a.dataset.wl!; const hit = findByTitle(items, t)
    if (hit) useUI.getState().open(hit.id); else { const n = await repos.items.create({ type: 'note', title: t, wingId: wing.id || null }); useUI.getState().open(n.id) }
  }
  const created = new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  const wname = useData().wings.find(w => w.id === item.wingId)?.name
  return (
    <div className="ed">
      <div className="ed-bar"><span className="crumb">{wname && <><b>{wname}</b> / </>}{isTask ? 'Tasks' : 'Notes'} / {title || 'Untitled'}</span><span className="sp" />
        <button className="iconbtn" title={zenOn ? 'Leave focus mode (Esc)' : 'Focus mode (Ctrl Shift F)'} aria-label={zenOn ? 'Leave focus mode' : 'Focus mode'} onClick={() => useUI.getState().setZen(!zenOn)}>{zenOn ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
        <span className={'savestate' + (saving ? '' : ' ok')} title={saving ? 'Saving' : 'Saved'}>{saving ? 'Saving…' : <Check size={13} />}</span>
        {!isTask && !canvasOn && <button className="iconbtn" title={preview ? 'Edit (Ctrl E)' : 'Preview (Ctrl E)'} aria-label={preview ? 'Edit' : 'Preview'} onClick={() => setPreview(!preview)}>{preview ? <Pencil size={15} /> : <Eye size={15} />}</button>}
        {!isTask && <button className={'iconbtn' + (canvasOn ? ' on' : '')} onClick={toggleCanvas} title={canvasOn ? 'Back to page' : 'Open as canvas'} aria-label="Toggle canvas"><LayoutDashboard size={15} /></button>}
        <div className="more">
          <button className="iconbtn" title="More" aria-label="More actions" aria-expanded={more} onClick={() => setMore(m => !m)}><MoreHorizontal size={16} /></button>
          {more && <><div className="more-bg" onClick={() => setMore(false)} /><div className="more-menu" role="menu">
            {!isTask && !canvasOn && <button role="menuitem" onClick={() => { setMore(false); setBody(b => b.replace(/\n*$/, '\n') + CALLOUT_SNIPPET); setPreview(false) }}><Info size={14} />Insert callout</button>}
            {!isTask && !canvasOn && <button role="menuitem" onClick={() => { setMore(false); setBody(b => b.replace(/\n*$/, '\n') + TABLE_SNIPPET); setPreview(false) }}><Table2 size={14} />Insert table</button>}
            {!isTask && !canvasOn && <button role="menuitem" onClick={async () => { setMore(false); const r = await exportPdf(notesHtml([{ ...item, title, body }], items), title || 'Note'); window.dispatchEvent(new CustomEvent('vx-toast', { detail: r.ok ? (r.path ? 'Saved PDF' : 'Opened print view') : r.error === 'cancelled' ? 'Export cancelled' : 'Export failed' })) }}><FileDown size={14} />Export as PDF</button>}
            <button role="menuitem" className="danger" onClick={() => deleteWithUndo(item.id)}><Trash2 size={14} />Delete</button>
          </div></>}
        </div></div>
      {canvasOn && !isTask ? <Canvas key={item.id} item={item} /> : <>
      <div className="doc">
        <textarea className="ed-title" rows={1} value={title} onChange={e => setTitle(e.target.value.replace(/\n/g, ' '))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLElement).blur() } }} ref={titleRef} placeholder="Untitled" aria-label="Title" autoFocus={!item.title} />
        <div className="props">
          {daily && <div className="prop"><span><Calendar size={14} />Today</span><div className="chips">{dueToday.map(t => <span key={t.id} className="chip" style={{ cursor: 'pointer', textDecoration: t.status === 'done' ? 'line-through' : 'none' }} onClick={() => { useUI.setState({ sel: t.id, view: 'tasks' }) }}>{t.title}</span>)}{!dueToday.length && <span style={{ color: 'var(--ink-3)' }}>No tasks due</span>}<span style={{ color: 'var(--ink-2)' }}>{wk.today ? fmtH(wk.today) + ' focused' : 'No focus yet'}</span></div></div>}
          <div className="prop"><span><Tag size={14} />Tags</span><div className="chips">{tags.map(t => <span className="chip tok" key={t}>{t}<button aria-label={'Remove ' + t} onClick={() => setTags(tags.filter(x => x !== t))}><X size={10} /></button></span>)}
            <label className="pv add"><Plus size={12} /><input className="tag-in" value={tagText} placeholder="Add tag" onChange={e => setTagText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} onBlur={addTag} /></label></div></div>
          {isTask && <div className="prop"><span><Calendar size={14} />Due</span><span className="pvwrap"><button className={'pv' + (item.dueAt && isOverdue(item.dueAt, item.status === 'done') ? ' red' : '')} onClick={() => (dueRef.current as any)?.showPicker?.()}><Calendar size={13} />{item.dueAt ? dueLabel(item.dueAt) : 'Set date'}</button>
            <input ref={dueRef} type="date" className="date-hid" aria-label="Due date" value={item.dueAt ? new Date(item.dueAt - new Date(item.dueAt).getTimezoneOffset() * 60000).toISOString().slice(0, 10) : ''} onChange={e => repos.items.update(item.id, { dueAt: e.target.value ? new Date(e.target.value + 'T00:00').getTime() : null })} />
            {item.dueAt && <button className="iconbtn sm" aria-label="Clear date" onClick={() => repos.items.update(item.id, { dueAt: null })}><X size={12} /></button>}</span></div>}
          {isTask && <div className="prop"><span><Flag size={14} />Priority</span><span className="pvwrap">{[1, 2, 3, 4].map(n => <button key={n} className={'pv pri' + n + ((item.data?.pri ?? 4) === n ? ' sel' : '')} onClick={() => repos.items.update(item.id, { data: { ...item.data, pri: n } })}><Flag size={12} />{n === 4 ? 'None' : 'P' + n}</button>)}</span></div>}
          {isTask && <div className="prop"><span><Clock size={14} />Estimate</span><span className="pvwrap">{[15, 30, 45, 60, 120].map(n => <button key={n} className={'pv' + ((item.data?.est ?? 45) === n ? ' sel' : '')} onClick={() => repos.items.update(item.id, { data: { ...item.data, est: n } })}>{n < 60 ? n + 'm' : n / 60 + 'h'}</button>)}</span></div>}
          {isTask && <div className="prop"><span><Check size={14} />Status</span><span className="pvwrap" style={{ position: 'relative' }}><button className={'pv st-' + item.status} onClick={() => setMenu(m => !m)}><i className="sd" />{STATUS[item.status] ?? 'Open'}<ChevronDown size={12} /></button>
            {menu && <><div className="pm-scrim" onClick={() => setMenu(false)} /><div className="pm">{Object.entries(STATUS).map(([k, v]) => <button key={k} className={item.status === k ? 'on' : ''} onClick={() => { repos.items.update(item.id, { status: k }); setMenu(false) }}><i className={'sd st-' + k} />{v}{item.status === k && <Check size={12} />}</button>)}</div></>}</span></div>}
          <div className="prop"><span><Timer size={14} />Time</span><span className="pvwrap"><button className={'pv primary' + (running ? ' live' : '')} onClick={() => running ? timer.stop() : timer.start(item.id, item.title || 'Untitled')}>{running ? <><Square size={11} />Stop<b className="mono">{fmt(tnow - timer.active!.start)}</b></> : <><Play size={11} />Start timer</>}</button><span className="muted">{total ? fmtH(total) + ' tracked' : 'None yet'}</span></span></div>
          <div className="prop faint"><span><Link2 size={14} />Created</span><span>{created} · edited {ago(item.updatedAt).toLowerCase()}</span></div>
        </div>
        {preview
          ? <div className="md" ref={mdRef} onBlur={cellEdit} onClick={wl} dangerouslySetInnerHTML={{ __html: renderMd(body, items) }} />
          : <textarea className="ed-body" style={isTask ? { minHeight: 140, flex: 'none' } : undefined} value={body} onChange={e => setBody(e.target.value)} aria-label="Body"
              placeholder={isTask ? 'Add details…' : 'Write in Markdown. Link notes with [[Note title]].'} autoFocus={!!item.title && !isTask && !item.body} />}
      </div>
      <div className="ed-foot">
        {bl.length > 0 && <div className="backs"><Link2 size={13} />Linked from{bl.map(b => <button key={b.id} className="bl" onClick={() => useUI.getState().open(b.id)}>{b.title || 'Untitled'}</button>)}</div>}
        <Attachments itemId={item.id} hint={isTask ? 'Drop PDFs, images or files anywhere on this task to attach them.' : undefined} />
      </div></>}
    </div>
  )
}
