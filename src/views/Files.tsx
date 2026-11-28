import { useEffect, useMemo, useRef, useState } from 'react'
import { Select } from '../ui/Controls'
import { Columns2, Paperclip, Search, Upload, Trash2, Download, Link2, Music2, LayoutGrid, List as ListIc, X } from 'lucide-react'
import { FileThumb } from './FileThumb'
import { addFiles, removeFile, linkFile, useFiles, kind, size } from '../data/files'
import { useUI } from '../store'
import { useData, ago } from '../ctx'
import { Empty } from '../ui/Empty'
import { FileRec } from '../shared/types'
import { FileIcon } from './Attachments'
import { PdfViewer } from './PdfViewer'
import { sharedDb } from '../data/repo'
import { uid } from '../shared/types'

export function Preview({ f }: { f: FileRec }) {
  const k = kind(f.mime); const [text, setText] = useState(''); const url = useMemo(() => URL.createObjectURL(f.blob), [f.id])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  useEffect(() => { if (k === 'text') f.blob.text().then(t => setText(t.slice(0, 200000))) }, [f.id])
  if (k === 'pdf') return <PdfViewer blob={f.blob} />
  if (k === 'image') return <div className="img-prev"><img src={url} alt={f.name} /></div>
  if (k === 'text') return <pre className="txt-prev selectable">{text}</pre>
  if (k === 'audio') return <div className="empty"><div className="ic"><Music2 size={24} /></div><b>{f.name}</b><audio controls src={url} style={{ marginTop: 12 }} /><button className="btn" style={{ marginTop: 10 }} onClick={() => sharedDb.tracks.add({ id: uid(), name: f.name.replace(/\.[^.]+$/, ''), mime: f.mime, size: f.size, blob: f.blob, createdAt: Date.now() }).then(() => window.dispatchEvent(new Event('palace-tracks')))}>Add to Music library</button></div>
  return <Empty icon={<FileIcon mime={f.mime} s={24} />} title="No preview for this type" hint="You can still keep it here and save a copy out." />
}

export function Files() {
  const files = useFiles(); const { items } = useData(); const { fileSel } = useUI()
  const [cm, setCm] = useState<{ x: number; y: number; id: string } | null>(null)
  const [q, setQ] = useState(''); const [f, setF] = useState<'all' | 'pdf' | 'image' | 'other'>('all'); const input = useRef<HTMLInputElement>(null)
  const list = files.filter(x => (!q || x.name.toLowerCase().includes(q.toLowerCase())) && (f === 'all' || (f === 'other' ? !['pdf', 'image'].includes(kind(x.mime)) : kind(x.mime) === f)))
  const [view, setView] = useState<'list' | 'grid'>(() => (localStorage.getItem('slate.files-view') as any) || 'list'); const [look, setLook] = useState(false)
  const setV = (v: 'list' | 'grid') => { localStorage.setItem('slate.files-view', v); setView(v) }
  const cur = files.find(x => x.id === fileSel) ?? null
  useEffect(() => { if (!cur && files[0]) useUI.setState({ fileSel: files[0].id }) }, [cur, files.length])
  const linked = cur?.itemId ? items.find(i => i.id === cur.itemId) : null
  const notes = items.filter(i => !i.deletedAt && (i.type === 'note' || i.type === 'task'))
  const save = () => { if (!cur) return; const a = document.createElement('a'); a.href = URL.createObjectURL(cur.blob); a.download = cur.name; a.click() }
  return (
    <div className="view">
      <header className="head"><div><h1>Files</h1><div className="sub">{files.length} file{files.length === 1 ? '' : 's'} · stored on this device</div></div>
        <div className="act"><div className="seg vw"><button className={view === 'list' ? 'on' : ''} aria-label="List view" title="List" onClick={() => setV('list')}><ListIc size={14} /></button><button className={view === 'grid' ? 'on' : ''} aria-label="Grid view" title="Grid" onClick={() => setV('grid')}><LayoutGrid size={14} /></button></div><button className="btn primary" onClick={() => input.current?.click()}><Upload size={16} />Add files</button>
          <input ref={input} type="file" multiple hidden onChange={async e => { const r = await addFiles([...(e.target.files ?? [])], null); if (r[0]) useUI.setState({ fileSel: r[0].id }); e.target.value = '' }} /></div></header>
      <div className={'split' + (view === 'grid' ? ' gridmode' : '')} onKeyDown={e => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return; if (e.key === ' ' && cur) { e.preventDefault(); setLook(l => !l) } else if (e.key === 'Escape') setLook(false) }}>
        <section className="pane glass" aria-label="File list">
          <div className="pane-h">
            <div style={{ position: 'relative' }}><Search size={14} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--ink-3)' }} /><input className="field" style={{ paddingLeft: 34 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Search files" aria-label="Search files" /></div>
            <div className="seg">{(['all', 'pdf', 'image', 'other'] as const).map(k => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{k === 'all' ? 'All' : k === 'pdf' ? 'PDFs' : k === 'image' ? 'Images' : 'Other'}</button>)}</div>
          </div>
          {view === 'grid' ? <div className="fgrid">{list.map(x => <div key={x.id} onContextMenu={e => { e.preventDefault(); setCm({ x: e.clientX, y: e.clientY, id: x.id }) }} className={'fcard' + (cur?.id === x.id ? ' on' : '')} tabIndex={0} onClick={() => useUI.setState({ fileSel: x.id })} onDoubleClick={() => setLook(true)} onKeyDown={e => { if (e.key === 'Enter') setLook(true) }}><div className="fthumb"><FileThumb f={x} /></div><div className="fname">{x.name}</div><div className="fmeta">{size(x.size)} · {ago(x.createdAt)}</div></div>)}
            {!list.length && <Empty icon={<Paperclip size={24} />} title={files.length ? 'No matches' : 'No files yet'} hint="Add PDFs, slides and images, or drop them anywhere in the window." />}</div> : <div className="lst" onKeyDown={e => { if (e.target instanceof HTMLInputElement) return; const k = e.key; if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'j' && k !== 'k') return; e.preventDefault(); const n = list.findIndex(x => x.id === cur?.id); const nx = list[Math.max(0, Math.min(list.length - 1, n + (k === 'ArrowDown' || k === 'j' ? 1 : -1)))]; if (nx) { useUI.setState({ fileSel: nx.id }); setTimeout(() => (document.querySelector('.lst .row.on') as HTMLElement | null)?.focus(), 0) } }}>
            {list.map(x => <div key={x.id} onContextMenu={e => { e.preventDefault(); setCm({ x: e.clientX, y: e.clientY, id: x.id }) }} className={'row' + (cur?.id === x.id ? ' on' : '')} onClick={() => useUI.setState({ fileSel: x.id })} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && useUI.setState({ fileSel: x.id })}>
              <span className="ai"><FileIcon mime={x.mime} /></span><div className="tx"><div className="tt">{x.name}</div><div className="ex">{size(x.size)} · {ago(x.createdAt)}{x.itemId ? ' · linked' : ''}</div></div></div>)}
            {!list.length && <Empty icon={<Paperclip size={24} />} title={files.length ? 'No matches' : 'No files yet'} hint={files.length ? 'Try another filter.' : 'Add PDFs, slides and images. Drop them anywhere in the window, or attach them to a note.'} />}
          </div>}
        </section>
        <section className="pane glass vwr" aria-label="Viewer">
          {cur ? <>
            <div className="viewer-h"><div className="tx" style={{ minWidth: 0 }}><b className="vt">{cur.name}</b><span className="meta-s">{size(cur.size)} · added {ago(cur.createdAt)}</span></div>
              <span className="sp" style={{ flex: 1 }} />
              <label className="link-pick"><Link2 size={14} /><Select value={cur.itemId ?? ''} onChange={v => linkFile(cur.id, v || null)} options={[{ value: '', label: 'Not linked' }, ...notes.map(n => ({ value: n.id, label: (n.type === 'task' ? 'Task: ' : 'Note: ') + (n.title || 'Untitled') }))]} label="Linked to" /></label>
              {linked && <button className="btn sm" onClick={() => useUI.getState().open(linked.id)}>Open {linked.type}</button>}
              <button className="iconbtn" aria-label="Open in split view" title="Open in split view" onClick={() => useUI.getState().setSplit({ kind: 'note' })}><Columns2 size={16} /></button>
              <button className="iconbtn" aria-label="Save a copy" title="Save a copy" onClick={save}><Download size={16} /></button>
              <button className="iconbtn" aria-label="Delete file" title="Delete" onClick={() => removeFile(cur.id)}><Trash2 size={16} /></button></div>
            <Preview key={cur.id} f={cur} />
          </> : <Empty icon={<Paperclip size={24} />} title="Select a file" hint="Choose one on the left to read it here." />}
        </section>
      </div>
      {cm && <div className="ctxm-bg" onClick={() => setCm(null)} onContextMenu={e => { e.preventDefault(); setCm(null) }}><div className="ctxm" style={{ left: cm.x, top: cm.y }}><button onClick={() => { useUI.getState().setSplit({ kind: 'file', id: cm.id }); setCm(null) }}><Columns2 size={14} />Open in split view</button><button onClick={() => { useUI.setState({ fileSel: cm.id }); setLook(true); setCm(null) }}>Quick look</button></div></div>}
      {look && cur && <div className="ql" onClick={() => setLook(false)}><div className="ql-card" onClick={e => e.stopPropagation()} tabIndex={-1} ref={el => el?.focus()} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape' || e.key === ' ') { e.preventDefault(); setLook(false) } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = list.findIndex(x => x.id === cur.id); const nx = list[(n + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length]; if (nx) useUI.setState({ fileSel: nx.id }) } }}>
        <div className="viewer-h"><div className="tx" style={{ minWidth: 0 }}><b className="vt">{cur.name}</b><span className="meta-s">{size(cur.size)} · Space or Esc to close, arrows to browse</span></div><span style={{ flex: 1 }} />
          <button className="iconbtn" aria-label="Save a copy" onClick={save}><Download size={16} /></button><button className="iconbtn" aria-label="Close" onClick={() => setLook(false)}><X size={16} /></button></div>
        <Preview key={cur.id} f={cur} /></div></div>}
    </div>
  )
}
