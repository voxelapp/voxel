import { annText } from '../data/ann'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Select } from '../ui/Controls'
import { Columns2, Folder, FolderPlus, FolderUp, ChevronRight, Paperclip, Search, Upload, Trash2, Download, Link2, Music2, LayoutGrid, List as ListIc, X, Maximize2, PanelLeft, ExternalLink } from 'lucide-react'
import { FileThumb } from './FileThumb'
import { addFiles, removeFile, linkFile, useFiles, useFolders, makeDir, renameDir, removeDir, moveTo, join, kind, size } from '../data/files'
import { FileRec as FR } from '../shared/types'
import { useUI } from '../store'
import { useData, ago } from '../ctx'
import { Empty } from '../ui/Empty'
import { FileRec } from '../shared/types'
import { FileIcon } from './Attachments'
import { PdfViewer } from './PdfViewer'
import { sharedDb } from '../data/repo'
import { askConfirm, askText } from '../ui/Ask'
import { uid } from '../shared/types'

export const emptyCopy = (filtering: boolean, anyFiles: boolean) => filtering ? { title: 'No matches', hint: 'Try another search or filter.' } : anyFiles ? { title: 'This folder is empty', hint: 'Add files here, or drag them in from another folder.' } : { title: 'No files yet', hint: 'Add PDFs, slides and images. Drop them anywhere in the window, or attach them to a note.' }
export function Preview({ f }: { f: FileRec }) {
  const k = kind(f.mime); const [text, setText] = useState(''); const url = useMemo(() => URL.createObjectURL(f.blob), [f.id])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  useEffect(() => { if (k === 'text') f.blob.text().then(t => setText(t.slice(0, 200000))) }, [f.id])
  if (k === 'pdf') return <PdfViewer file={f} />
  if (k === 'image') return <div className="img-prev"><img src={url} alt={f.name} /></div>
  if (k === 'text') return <pre className="txt-prev selectable">{text}</pre>
  if (k === 'audio') return <div className="empty"><div className="ic"><Music2 size={24} /></div><b>{f.name}</b><audio controls src={url} style={{ marginTop: 12 }} /><button className="btn" style={{ marginTop: 10 }} onClick={() => sharedDb.tracks.add({ id: uid(), name: f.name.replace(/\.[^.]+$/, ''), mime: f.mime, size: f.size, blob: f.blob, createdAt: Date.now() }).then(() => window.dispatchEvent(new Event('palace-tracks')))}>Add to Music library</button></div>
  return <Empty icon={<FileIcon mime={f.mime} s={24} />} title="No preview for this type" hint="You can still keep it here and save a copy out." />
}

async function readDrop(dt: DataTransfer, dir: string) {
  const out: File[] = []
  const walk = async (en: any, base: string): Promise<void> => {
    if (en.isFile) await new Promise<void>(r => en.file((f: File) => { (f as any)._rel = base + f.name; out.push(f); r() }, () => r()))
    else if (en.isDirectory) { const rd = en.createReader(); let all: any[] = []; for (;;) { const b: any[] = await new Promise(r => rd.readEntries(r, () => r([]))); if (!b.length) break; all = all.concat(b) } for (const c of all) await walk(c, base + en.name + '/') }
  }
  const ents = [...dt.items].map(i => (i as any).webkitGetAsEntry?.()).filter(Boolean)
  if (ents.length) for (const e of ents) await walk(e, ''); else out.push(...dt.files)
  await addFiles(out, null, dir)
}

export function Files() {
  const files = useFiles(); const { items } = useData(); const { fileSel } = useUI()
  const [cm, setCm] = useState<{ x: number; y: number; id: string } | null>(null); const [listOpen, setListOpen] = useState(false)
  const [q, setQ] = useState(''); const [f, setF] = useState<'all' | 'pdf' | 'image' | 'other'>('all'); const input = useRef<HTMLInputElement>(null)
  const folders = useFolders(); const [dir, setDir] = useState(''); const [nameEd, setNameEd] = useState<{ id: string | null; v: string } | null>(null); const [over, setOver] = useState<string | null>(null); const dirInput = useRef<HTMLInputElement>(null)
  const searching = !!q || f !== 'all'
  const subs = searching ? [] : folders.filter(d => (d.path ?? '') === dir)
  const inDir = (x: FR) => searching || (x.path ?? '') === dir
  const list = files.filter(x => inDir(x) && (!q || (x.name + ' ' + annText(x.ann)).toLowerCase().includes(q.toLowerCase())) && (f === 'all' || (f === 'other' ? !['pdf', 'image'].includes(kind(x.mime)) : kind(x.mime) === f)))
  const [view, setView] = useState<'list' | 'grid'>(() => (localStorage.getItem('slate.files-view') as any) || 'list'); const [look, setLook] = useState(false)
  const setV = (v: 'list' | 'grid') => { localStorage.setItem('slate.files-view', v); setView(v) }
  const cur = files.find(x => x.id === fileSel) ?? null
  const lookFor = useUI(s => s.lookFor)
  useEffect(() => { if (lookFor && files.some(x => x.id === lookFor)) { setLook(true); useUI.setState({ lookFor: null }) } }, [lookFor, files.length])
  useEffect(() => { if (cur && !q && f === 'all' && (cur.path ?? '') !== dir) setDir(cur.path ?? '') }, [fileSel])
  useEffect(() => { if (!cur && files[0]) useUI.setState({ fileSel: files[0].id }) }, [cur, files.length])
  const linked = cur?.itemId ? items.find(i => i.id === cur.itemId && !i.deletedAt) : null
  const notes = items.filter(i => !i.deletedAt && (i.type === 'note' || i.type === 'task'))
  const save = () => { if (!cur) return; const a = document.createElement('a'); a.href = URL.createObjectURL(cur.blob); a.download = cur.name; a.click() }
  const crumbs = dir ? dir.split('/') : []
  const dropOn = (target: string) => (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setOver(null); const id = e.dataTransfer.getData('text/voxel-file'); if (id) moveTo(id, target); else if (e.dataTransfer.files.length) readDrop(e.dataTransfer, target) }
  const dragOver = (key: string) => (e: React.DragEvent) => { if (e.dataTransfer.types.includes('text/voxel-file') || e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(key) } }
  const dragSrc = (id: string) => ({ draggable: true, onDragStart: (e: React.DragEvent) => { e.dataTransfer.setData('text/voxel-file', id); e.dataTransfer.effectAllowed = 'move' } })
  const commit = async () => { if (!nameEd) return; const d = nameEd.id ? folders.find(x => x.id === nameEd.id) : null; if (d) await renameDir(d, nameEd.v); else await makeDir(dir, nameEd.v); setNameEd(null) }
  const folderRow = (d: FR) => nameEd?.id === d.id
    ? <div key={d.id} className="row dirrow"><span className="ai"><Folder size={18} /></span><input className="field dir-in" autoFocus value={nameEd.v} onChange={e => setNameEd({ id: d.id, v: e.target.value })} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setNameEd(null) }} /></div>
    : <div key={d.id} className={'row dirrow' + (over === d.id ? ' dropping' : '')} role="button" tabIndex={0} {...dragSrc(d.id)} onClick={() => setDir(join(d.path ?? '', d.name))} onKeyDown={e => e.key === 'Enter' && setDir(join(d.path ?? '', d.name))} onDragOver={dragOver(d.id)} onDragLeave={() => setOver(null)} onDrop={dropOn(join(d.path ?? '', d.name))} onContextMenu={e => { e.preventDefault(); setCm({ x: e.clientX, y: e.clientY, id: d.id }) }}>
        <span className="ai"><Folder size={18} /></span><div className="tx"><div className="tt">{d.name}</div><div className="ex">{(() => { const n = files.filter(x => (x.path ?? '') === join(d.path ?? '', d.name)).length + folders.filter(x => (x.path ?? '') === join(d.path ?? '', d.name)).length; return `${n} item${n === 1 ? '' : 's'}` })()}</div></div></div>
  return (
    <div className="view">
      <header className="head"><div><h1>Files</h1><div className="sub">{files.length} file{files.length === 1 ? '' : 's'}{folders.length ? ` · ${folders.length} folder${folders.length === 1 ? '' : 's'}` : ''} · stored on this device</div></div>
        <div className="act"><div className="seg vw"><button className={view === 'list' ? 'on' : ''} aria-label="List view" title="List" onClick={() => setV('list')}><ListIc size={14} /></button><button className={view === 'grid' ? 'on' : ''} aria-label="Grid view" title="Grid" onClick={() => setV('grid')}><LayoutGrid size={14} /></button></div><button className="btn" title="New folder" onClick={() => setNameEd({ id: null, v: '' })}><FolderPlus size={16} /><span className="lbl">New folder</span></button><button className="btn" title="Import folder" onClick={() => dirInput.current?.click()}><FolderUp size={16} /><span className="lbl">Import folder</span></button><button className="btn primary" title="Add files" onClick={() => input.current?.click()}><Upload size={16} /><span className="lbl">Add files</span></button>
          <input ref={dirInput} type="file" hidden {...({ webkitdirectory: '', directory: '' } as any)} onChange={async e => { await addFiles([...(e.target.files ?? [])], null, dir); e.target.value = '' }} />
          <input ref={input} type="file" multiple hidden onChange={async e => { const r = await addFiles([...(e.target.files ?? [])], null, dir); if (r[0]) useUI.setState({ fileSel: r[0].id }); e.target.value = '' }} /></div></header>
      <div className={'split' + (view === 'grid' ? ' gridmode' : '') + (listOpen ? ' lo' : '')} onKeyDown={e => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return; if (e.key === ' ' && cur) { e.preventDefault(); setLook(l => !l) } else if (e.key === 'Escape') setLook(false) }}>
        <section className="pane glass" aria-label="File list">
          <div className="pane-h">
            <div style={{ position: 'relative' }}><Search size={14} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--ink-3)' }} /><input className="field" style={{ paddingLeft: 34 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Search files" aria-label="Search files" /></div>
            {!searching && <nav className="crumbs" aria-label="Folder path"><button className={over === '' ? 'dropping' : ''} onClick={() => setDir('')} onDragOver={dragOver('')} onDragLeave={() => setOver(null)} onDrop={dropOn('')}>All files</button>{crumbs.map((c, i) => { const to = crumbs.slice(0, i + 1).join('/'); return <span key={to}><ChevronRight size={12} /><button className={over === to ? 'dropping' : ''} onClick={() => setDir(to)} onDragOver={dragOver(to)} onDragLeave={() => setOver(to)} onDrop={dropOn(to)}>{c}</button></span> })}</nav>}
            <div className="seg">{(['all', 'pdf', 'image', 'other'] as const).map(k => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{k === 'all' ? 'All' : k === 'pdf' ? 'PDFs' : k === 'image' ? 'Images' : 'Other'}</button>)}</div>
          </div>
          {view === 'grid' ? <div className="fgrid">{subs.map(d => <div key={d.id} className={'fcard dircard' + (over === d.id ? ' dropping' : '')} tabIndex={0} {...dragSrc(d.id)} onClick={() => setDir(join(d.path ?? '', d.name))} onKeyDown={e => e.key === 'Enter' && setDir(join(d.path ?? '', d.name))} onDragOver={dragOver(d.id)} onDragLeave={() => setOver(null)} onDrop={dropOn(join(d.path ?? '', d.name))} onContextMenu={e => { e.preventDefault(); setCm({ x: e.clientX, y: e.clientY, id: d.id }) }}><div className="fthumb"><Folder size={42} /></div><div className="fname">{d.name}</div></div>)}{list.map(x => <div key={x.id} onContextMenu={e => { e.preventDefault(); setCm({ x: e.clientX, y: e.clientY, id: x.id }) }} className={'fcard' + (cur?.id === x.id ? ' on' : '')} tabIndex={0} {...dragSrc(x.id)} onClick={() => useUI.setState({ fileSel: x.id })} onDoubleClick={() => kind(x.mime) === 'pdf' ? useUI.getState().openReader(x.id) : setLook(true)} onKeyDown={e => { if (e.key === 'Enter') kind(x.mime) === 'pdf' ? useUI.getState().openReader(x.id) : setLook(true) }}><div className="fthumb"><FileThumb f={x} /></div><div className="fname">{x.name}</div><div className="fmeta">{size(x.size)} · {ago(x.createdAt)}</div></div>)}
            {!list.length && !subs.length && <Empty icon={<Paperclip size={24} />} {...emptyCopy(!!q || f !== 'all', files.length > 0)} />}</div> : <div className="lst" onKeyDown={e => { if (e.target instanceof HTMLInputElement) return; const k = e.key; if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'j' && k !== 'k') return; e.preventDefault(); const n = list.findIndex(x => x.id === cur?.id); const nx = list[Math.max(0, Math.min(list.length - 1, n + (k === 'ArrowDown' || k === 'j' ? 1 : -1)))]; if (nx) { useUI.setState({ fileSel: nx.id }); setTimeout(() => (document.querySelector('.lst .row.on') as HTMLElement | null)?.focus(), 0) } }}>
            {nameEd && !nameEd.id && <div className="row dirrow"><span className="ai"><Folder size={18} /></span><input className="field dir-in" autoFocus placeholder="Folder name" value={nameEd.v} onChange={e => setNameEd({ id: null, v: e.target.value })} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setNameEd(null) }} /></div>}
            {subs.map(folderRow)}
            {list.map(x => <div key={x.id} {...dragSrc(x.id)} onContextMenu={e => { e.preventDefault(); setCm({ x: e.clientX, y: e.clientY, id: x.id }) }} className={'row' + (cur?.id === x.id ? ' on' : '')} onClick={() => { useUI.setState({ fileSel: x.id }); if (window.innerWidth <= 760) setLook(true) }} onDoubleClick={() => kind(x.mime) === 'pdf' && useUI.getState().openReader(x.id)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') { useUI.setState({ fileSel: x.id }); if (kind(x.mime) === 'pdf') useUI.getState().openReader(x.id) } }}>
              <span className="ai"><FileIcon mime={x.mime} /></span><div className="tx"><div className="tt">{x.name}</div><div className="ex">{size(x.size)} · {ago(x.createdAt)}{x.itemId && items.some(i => i.id === x.itemId && !i.deletedAt) ? ' · linked' : ''}</div></div></div>)}
            {!list.length && !subs.length && <Empty icon={<Paperclip size={24} />} {...emptyCopy(!!q || f !== 'all', files.length > 0)} />}
          </div>}
        </section>
        <section className="pane glass vwr" aria-label="Viewer">
          {cur ? <>
            <div className="viewer-h"><button className="iconbtn vh-list" aria-label="Show file list" title="File list" aria-pressed={listOpen} onClick={() => setListOpen(o => !o)}><PanelLeft size={16} /></button><div className="tx" style={{ minWidth: 0 }}><b className="vt">{cur.name}</b><span className="meta-s">{size(cur.size)} · added {ago(cur.createdAt)}</span></div>
              <span className="sp" style={{ flex: 1 }} />
              <label className="link-pick"><Link2 size={14} /><Select value={cur.itemId ?? ''} onChange={v => linkFile(cur.id, v || null)} options={[{ value: '', label: 'Not linked' }, ...[...notes].sort((a, b) => a.type === b.type ? 0 : a.type === 'note' ? -1 : 1).map(n => ({ value: n.id, label: n.title || 'Untitled', group: n.type === 'task' ? 'Tasks' : 'Notes' }))]} label="Linked to" /></label>
              {linked && <button className="btn sm" onClick={() => useUI.getState().open(linked.id, linked.type as 'note' | 'task')} title={"Open " + linked.type}><ExternalLink size={14} /><span className="lbl">Open {linked.type}</span></button>}
              <button className="iconbtn" aria-label="Open in split view" title="Open in split view" onClick={() => useUI.getState().setSplit({ kind: 'note' })}><Columns2 size={16} /></button>
              <button className="iconbtn" aria-label="Save a copy" title="Save a copy" onClick={save}><Download size={16} /></button>
              <button className="iconbtn" aria-label="Delete file" title="Delete" onClick={() => removeFile(cur.id)}><Trash2 size={16} /></button></div>
            <Preview key={cur.id} f={cur} />
          </> : <Empty icon={<Paperclip size={24} />} title="Select a file" hint="Choose one on the left to read it here." />}
        </section>
      </div>
      {cm && (() => { const d = folders.find(x => x.id === cm.id); if (!d) return null; const close = () => setCm(null); return <div className="ctxm-bg" onClick={close} onContextMenu={e => { e.preventDefault(); close() }}><div className="ctxm" style={{ left: cm.x, top: cm.y }}><button onClick={() => { setDir(join(d.path ?? '', d.name)); close() }}>Open</button><button onClick={() => { setNameEd({ id: d.id, v: d.name }); close() }}>Rename</button>{(d.path ?? '') !== '' && <button onClick={() => { moveTo(d.id, ''); close() }}>Move to top level</button>}<button onClick={async () => { if (await askConfirm('Delete this folder and everything in it?', 'Delete folder')) removeDir(d); close() }}>Delete folder</button></div></div> })()}
      {cm && !folders.find(x => x.id === cm.id) && <div className="ctxm-bg" onClick={() => setCm(null)} onContextMenu={e => { e.preventDefault(); setCm(null) }}><div className="ctxm" style={{ left: cm.x, top: cm.y }}><button onClick={() => { useUI.getState().setSplit({ kind: 'file', id: cm.id }); setCm(null) }}><Columns2 size={14} />Open in split view</button><button onClick={() => { useUI.setState({ fileSel: cm.id }); setLook(true); setCm(null) }}>Quick look</button><button onClick={async () => { const f = files.find(x => x.id === cm.id); const v = f && await askText('Rename file', f.name, 'Rename'); if (v && v.trim() && f) { await sharedDb.files.update(f.id, { name: v.trim(), updatedAt: Date.now() }); window.dispatchEvent(new Event('palace-files')) } setCm(null) }}>Rename</button><button onClick={async () => { const f = files.find(x => x.id === cm.id); if (f && await askConfirm(`Delete "${f.name}"?`, 'Delete')) removeFile(f.id); setCm(null) }}>Delete</button>{(files.find(x => x.id === cm.id)?.path ?? '') !== '' && <button onClick={() => { moveTo(cm.id, ''); setCm(null) }}>Move to top level</button>}{folders.map(d => join(d.path ?? '', d.name)).filter(p => p !== (files.find(x => x.id === cm.id)?.path ?? '')).slice(0, 12).map(p => <button key={p} onClick={() => { moveTo(cm.id, p); setCm(null) }}><Folder size={14} />Move to {p}</button>)}</div></div>}
      {look && cur && <div className="ql" onClick={() => setLook(false)}><div className="ql-card" onClick={e => e.stopPropagation()} tabIndex={-1} ref={el => el?.focus()} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape' || e.key === ' ') { e.preventDefault(); setLook(false) } else if (e.key === 'Enter' && kind(cur.mime) === 'pdf') { e.preventDefault(); setLook(false); useUI.getState().openReader(cur.id) } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = list.findIndex(x => x.id === cur.id); const nx = list[(n + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length]; if (nx) useUI.setState({ fileSel: nx.id }) } }}>
        <div className="viewer-h"><div className="tx" style={{ minWidth: 0 }}><b className="vt">{cur.name}</b><span className="meta-s">{size(cur.size)} · Space or Esc to close, arrows to browse</span></div><span style={{ flex: 1 }} />
          {kind(cur.mime) === 'pdf' && <button className="iconbtn" aria-label="Open full screen reader" title="Open in reader (Enter)" onClick={() => { setLook(false); useUI.getState().openReader(cur.id) }}><Maximize2 size={16} /></button>}<button className="iconbtn" aria-label="Save a copy" onClick={save}><Download size={16} /></button><button className="iconbtn" aria-label="Close" onClick={() => setLook(false)}><X size={16} /></button></div>
        <Preview key={cur.id} f={cur} /></div></div>}
    </div>
  )
}
