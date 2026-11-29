import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Maximize, Minimize, Download } from 'lucide-react'
import { useUI } from '../store'
import { useFiles, size } from '../data/files'
import { PdfViewer } from './PdfViewer'

/** Full-window PDF reader. The quick peek (Space) stays a modal; this is the place to actually study. */
export function Reader() {
  const id = useUI(s => s.reader); const close = useUI(s => s.closeReader); const files = useFiles()
  const f = files.find(x => x.id === id && !x.deletedAt)
  const [fs, setFs] = useState(!!document.fullscreenElement); const root = useRef<HTMLDivElement>(null)
  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}) }
  useEffect(() => { const c = () => setFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange', c); return () => document.removeEventListener('fullscreenchange', c) }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'F11') { e.preventDefault(); toggleFs(); return }
      const t = e.target as HTMLElement
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); toggleFs(); return }
      if (e.key === 'Escape' && !e.defaultPrevented && !document.fullscreenElement && !/INPUT|TEXTAREA/.test(t.tagName) && !t.isContentEditable) close()
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [close])
  useEffect(() => { root.current?.focus(); return () => { if (document.fullscreenElement) document.exitFullscreen?.() } }, [])
  useEffect(() => { if (id && files.length && !f) close() }, [id, files.length, !!f])
  if (!f) return null
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(f.blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
  return <div className={'rd' + (fs ? ' fs' : '')} ref={root} tabIndex={-1} role="region" aria-label={'Reading ' + f.name}>
    <div className="rd-hot" />
    <div className="rd-h"><button className="btn quiet sm" onClick={close} aria-label="Back to Files"><ArrowLeft size={15} />Files</button>
      <div className="rd-t"><b>{f.name}</b><span>{size(f.size)}</span></div><span style={{ flex: 1 }} />
      <button className="iconbtn" aria-label="Save a copy" title="Save a copy" onClick={save}><Download size={16} /></button>
      <button className="iconbtn" aria-label={fs ? 'Leave full screen' : 'Full screen'} title="Full screen (F or F11)" onClick={toggleFs}>{fs ? <Minimize size={16} /> : <Maximize size={16} />}</button></div>
    <PdfViewer key={f.id} file={f} full />
  </div>
}
