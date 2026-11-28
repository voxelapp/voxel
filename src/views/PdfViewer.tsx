import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ZoomIn, ZoomOut, Loader2, Moon, Sun } from 'lucide-react'
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export function PdfViewer({ blob }: { blob: Blob }) {
  const host = useRef<HTMLDivElement>(null)
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [err, setErr] = useState(''); const [zoom, setZoom] = useState(1); const [page, setPage] = useState(1); const [width, setWidth] = useState(640)
  const [pdfDark, setPdfDark] = useState(() => { const v = localStorage.getItem('slate-pdf'); return v ? v === 'dark' : document.documentElement.dataset.theme === 'dark' })
  const flip = () => setPdfDark(d => { localStorage.setItem('slate-pdf', d ? 'light' : 'dark'); return !d })
  useEffect(() => {
    let dead = false, lt: any = null
    setDoc(null); setErr('')
    blob.arrayBuffer().then(buf => { lt = pdfjs.getDocument({ data: new Uint8Array(buf) }); return lt.promise }).then((x: pdfjs.PDFDocumentProxy) => { if (!dead) setDoc(x) }).catch(e => !dead && setErr(String(e?.message || e)))
    return () => { dead = true; lt?.destroy?.() }
  }, [blob])
  useEffect(() => { const el = host.current; if (!el) return; const ro = new ResizeObserver(() => setWidth(el.clientWidth - 40)); ro.observe(el); return () => ro.disconnect() }, [])
  if (err) return <div className="empty"><b>Can't open this PDF</b><span>{err}</span></div>
  return (
    <div className={'pdf' + (pdfDark ? ' inv' : '')}>
      <div className="pdf-bar"><span className="pg">{doc ? <><span className="pg-l">Page </span>{page}<span className="pg-l"> of </span><span className="pg-s">/</span>{doc.numPages}</> : 'Loading…'}</span><span className="sp" />
        <button className="btn quiet sm" onClick={flip} title="Switch page colour" aria-label={pdfDark ? 'Use white pages' : 'Use dark pages'}>{pdfDark ? <Sun size={14} /> : <Moon size={14} />}<span className="bl">{pdfDark ? 'White pages' : 'Dark pages'}</span></button>
        <button className="iconbtn" aria-label="Zoom out" onClick={() => setZoom(z => Math.max(.5, +(z - .15).toFixed(2)))}><ZoomOut size={16} /></button>
        <button className="btn quiet sm" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
        <button className="iconbtn" aria-label="Zoom in" onClick={() => setZoom(z => Math.min(3, +(z + .15).toFixed(2)))}><ZoomIn size={16} /></button></div>
      <div className="pdf-scroll" ref={host}>
        {!doc && <div className="pdf-load"><Loader2 className="spin" size={22} /></div>}
        {doc && Array.from({ length: doc.numPages }, (_, i) => <Page key={i + ':' + Math.round(width * zoom)} doc={doc} n={i + 1} w={Math.max(240, width * zoom)} onSee={setPage} root={host} />)}
      </div>
    </div>
  )
}
function Page({ doc, n, w, onSee, root }: { doc: pdfjs.PDFDocumentProxy; n: number; w: number; onSee(n: number): void; root: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null); const cv = useRef<HTMLCanvasElement>(null)
  const [h, setH] = useState(w * 1.294)
  useEffect(() => {
    let task: pdfjs.RenderTask | null = null, done = false, dead = false
    doc.getPage(n).then(pg => {
      const v1 = pg.getViewport({ scale: 1 }); const scale = w / v1.width; setH(v1.height * scale)
      const io = new IntersectionObserver(es => {
        for (const e of es) if (e.isIntersecting) {
          if (e.intersectionRatio > .3) onSee(n)
          if (!done && !dead) { done = true; const dpr = window.devicePixelRatio || 1, v = pg.getViewport({ scale: scale * dpr }); const c = cv.current!; c.width = v.width; c.height = v.height; task = pg.render({ canvas: c, viewport: v } as any); task.promise.catch(() => {}) }
        }
      }, { root: root.current, rootMargin: '600px 0px', threshold: [0, .3] })
      if (ref.current) io.observe(ref.current)
      ;(ref.current as any)._io = io
    })
    return () => { dead = true; task?.cancel(); (ref.current as any)?._io?.disconnect() }
  }, [doc, n, w])
  return <div ref={ref} className="pdf-page" style={{ width: w, height: h }}><canvas ref={cv} style={{ width: w, height: h }} /></div>
}
