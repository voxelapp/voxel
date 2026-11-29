import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { ChevronRight } from 'lucide-react'

type OItem = { title: string; page: number; depth: number }

async function flatten(doc: pdfjs.PDFDocumentProxy): Promise<OItem[]> {
  const out: OItem[] = []
  const walk = async (list: any[], depth: number) => {
    for (const it of list) {
      try {
        let dest = it.dest; if (typeof dest === 'string') dest = await doc.getDestination(dest)
        const page = Array.isArray(dest) && dest[0] != null ? (typeof dest[0] === 'object' ? await doc.getPageIndex(dest[0]) : Number(dest[0])) + 1 : 0
        if (page) out.push({ title: String(it.title || '').trim() || 'Untitled', page, depth })
      } catch { /* a broken bookmark is skipped */ }
      if (it.items?.length) await walk(it.items, depth + 1)
    }
  }
  const o = await doc.getOutline(); if (o) await walk(o, 0)
  return out
}

function Thumb({ doc, n, on, go, root }: { doc: pdfjs.PDFDocumentProxy; n: number; on: boolean; go(n: number): void; root: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLButtonElement>(null); const cv = useRef<HTMLCanvasElement>(null); const [ar, setAr] = useState(1.294)
  useEffect(() => {
    let dead = false, task: pdfjs.RenderTask | null = null, started = false
    const run = async () => {
      if (started) return; started = true
      const pg = await doc.getPage(n); if (dead) return
      const base = pg.getViewport({ scale: 1 }); const w = 112; const sc = w / base.width; const dpr = Math.min(2, window.devicePixelRatio || 1)
      const vp = pg.getViewport({ scale: sc * dpr }); setAr(base.height / base.width)
      const c = cv.current; if (!c) return; c.width = vp.width; c.height = vp.height
      task = pg.render({ canvasContext: c.getContext('2d')!, viewport: vp, canvas: c } as any); try { await task.promise } catch { /* cancelled */ }
    }
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) run() }, { root: root.current, rootMargin: '300px' })
    if (ref.current) io.observe(ref.current)
    return () => { dead = true; io.disconnect(); task?.cancel() }
  }, [doc, n])
  useEffect(() => { if (on) ref.current?.scrollIntoView({ block: 'nearest' }) }, [on])
  return <button ref={ref} className={'pth' + (on ? ' on' : '')} onClick={() => go(n)} aria-label={'Page ' + n} aria-current={on}><canvas ref={cv} style={{ aspectRatio: `1 / ${ar}` }} /><span>{n}</span></button>
}

export function PdfSide({ doc, page, go }: { doc: pdfjs.PDFDocumentProxy | null; page: number; go(n: number): void }) {
  const [tab, setTab] = useState<'pages' | 'outline'>('pages'); const [outline, setOutline] = useState<OItem[] | null>(null); const box = useRef<HTMLDivElement>(null)
  useEffect(() => { setOutline(null); if (doc) flatten(doc).then(setOutline).catch(() => setOutline([])) }, [doc])
  const cur = outline ? [...outline].reverse().find(o => o.page <= page) : undefined
  return <aside className="pside" aria-label="Pages and outline">
    <div className="pside-t" role="tablist"><button role="tab" aria-selected={tab === 'pages'} className={tab === 'pages' ? 'on' : ''} onClick={() => setTab('pages')}>Pages</button>
      <button role="tab" aria-selected={tab === 'outline'} className={tab === 'outline' ? 'on' : ''} onClick={() => setTab('outline')}>Outline</button></div>
    <div className="pside-b" ref={box}>
      {tab === 'pages' && doc && Array.from({ length: doc.numPages }, (_, i) => <Thumb key={i} doc={doc} n={i + 1} on={page === i + 1} go={go} root={box} />)}
      {tab === 'outline' && (outline === null ? <div className="pside-e">Reading outline…</div> : !outline.length ? <div className="pside-e">This PDF has no outline. Use Pages to jump around.</div> :
        outline.map((o, i) => <button key={i} className={'pol' + (o === cur ? ' on' : '')} style={{ paddingLeft: 10 + o.depth * 14 }} onClick={() => go(o.page)}>{o.depth === 0 ? <ChevronRight size={12} /> : <i />}<span>{o.title}</span><em>{o.page}</em></button>))}
    </div></aside>
}
