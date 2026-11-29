import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Maximize, Minimize, Download } from 'lucide-react'
import { useUI } from '../store'
import { useFiles, size } from '../data/files'
import { PdfViewer } from './PdfViewer'
import { inTauri, winCtl } from '../data/tauri'
import { revealHeader } from '../data/fsreveal'

/** Full-window PDF reader. The quick peek (Space) stays a modal; this is the place to actually study. */
export function Reader() {
  const id = useUI(s => s.reader); const close = useUI(s => s.closeReader); const files = useFiles()
  const f = files.find(x => x.id === id && !x.deletedAt)
  const [fs, setFs] = useState(false); const [show, setShow] = useState(false); const root = useRef<HTMLDivElement>(null); const fsRef = useRef(false)
  const setFull = (on: boolean) => {
    fsRef.current = on; setFs(on); setShow(false)
    if (inTauri) { try { winCtl().fullscreen(on) } catch { /* window API missing */ } }
    else if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen?.()
  }
  const toggleFs = () => setFull(!fsRef.current)
  // browser-driven exits (Esc in a plain browser) keep our state in sync
  useEffect(() => { const rel = () => { const a = document.activeElement as HTMLElement | null; if (fsRef.current === false) a?.blur?.() }; return () => rel() }, [])
  useEffect(() => { const c = () => { if (!inTauri && !document.fullscreenElement && fsRef.current) { fsRef.current = false; setFs(false); setShow(false) } }; document.addEventListener('fullscreenchange', c); return () => document.removeEventListener('fullscreenchange', c) }, [])
  // header reveal from pointer position only, never from CSS hover, so the cursor and the header can't trap each other
  useEffect(() => {
    if (!fs) return
    const mv = (e: PointerEvent) => setShow(v => revealHeader(e.clientY, v))
    const off = () => setShow(false)
    window.addEventListener('pointermove', mv); window.addEventListener('blur', off); document.addEventListener('mouseleave', off)
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('blur', off); document.removeEventListener('mouseleave', off) }
  }, [fs])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'F11') { e.preventDefault(); toggleFs(); return }
      const t = e.target as HTMLElement
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); toggleFs(); return }
      if (e.key === 'Escape' && fsRef.current && !/INPUT|TEXTAREA/.test(t.tagName)) { e.preventDefault(); setFull(false); return }
      if (e.key === 'Escape' && !e.defaultPrevented && !/INPUT|TEXTAREA/.test(t.tagName) && !t.isContentEditable) close()
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [close])
  useEffect(() => { root.current?.focus(); return () => { if (fsRef.current) { fsRef.current = false; if (inTauri) winCtl().fullscreen(false); else if (document.fullscreenElement) document.exitFullscreen?.() } } }, [])
  useEffect(() => { if (id && files.length && !f) close() }, [id, files.length, !!f])
  // the reader is a full-window layer: any navigation (logo, sidebar, Ctrl+K, settings) must close it, or it covers the page that opened
  useEffect(() => { const v0 = useUI.getState().view; return useUI.subscribe(st => { if (st.view !== v0) close() }) }, [close])
  if (!f) return null
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(f.blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
  return <div className={'rd' + (fs ? ' fs' : '') + (fs && show ? ' show' : '')} ref={root} tabIndex={-1} role="region" aria-label={'Reading ' + f.name}>
    <div className="rd-h"><button className="btn quiet sm" onClick={close} aria-label="Back to Files"><ArrowLeft size={15} />Files</button>
      <div className="rd-t"><b>{f.name}</b><span>{size(f.size)}</span></div><span style={{ flex: 1 }} />
      <button className="iconbtn" aria-label="Save a copy" title="Save a copy" onClick={save}><Download size={16} /></button>
      <button className="iconbtn" aria-label={fs ? 'Leave full screen' : 'Full screen'} title="Full screen (F or F11)" onClick={toggleFs}>{fs ? <Minimize size={16} /> : <Maximize size={16} />}</button></div>
    <PdfViewer key={f.id} file={f} full />
  </div>
}
