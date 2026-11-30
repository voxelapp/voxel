import { mergeLines, R } from '../data/hlrects'
import { setPending } from '../data/flush'
import { useUI } from '../store'
import { diag } from '../data/diag'
import { PdfSide } from './PdfSide'
import { PanelLeft, Maximize2 as FitIc, StretchHorizontal } from 'lucide-react'
import { palmReject } from '../data/prefs'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { ZoomIn, ZoomOut, Loader2, Moon, Sun, MousePointer2, Hand, Pen, Highlighter, Underline, Type, Square, Circle, MoveUpRight, Eraser, Undo2, Redo2, Download, TextSelect, Pipette } from 'lucide-react'
import type { FileRec } from '../shared/types'
import { sharedDb } from '../data/repo'
import { type Obj, type Tool, type AnnDoc, COLORS, nid, strokePath, thin, hit, bounds, move, intersects, exportAnnotated, pagesWith } from '../data/ann'
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

type Ed = {
  tool: Tool; color: string; sw: number; objs: Obj[]; sel: string[]; setSel(s: string[]): void
  begin(): void; live(o: Obj[]): void; end(): void; add(o: Obj): void; penSeen: React.MutableRefObject<number>
  editing: { id?: string; p: number; x: number; y: number; text: string; c: string; size: number } | null; setEditing(e: Ed['editing']): void
}
const DRAW: Tool[] = ['pen', 'hl', 'text', 'rect', 'ellipse', 'arrow', 'erase', 'select']
const WIDTHS = [{ k: 1.2, hl: 10 }, { k: 2.2, hl: 16 }, { k: 4, hl: 24 }]

export function PdfViewer({ file, full }: { file: FileRec; full?: boolean }) {
  const blob = file.blob
  const host = useRef<HTMLDivElement>(null)
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [hlQ] = useState(() => { const v = localStorage.getItem('voxel-hl:' + file.id); if (v) localStorage.removeItem('voxel-hl:' + file.id); return v })
  const [hlPg] = useState(() => +(localStorage.getItem('voxel-pg:' + file.id) || 1))
  const [err, setErr] = useState(''); const [zoom, setZoom] = useState(1); const [page, setPage] = useState(1); const [width, setWidth] = useState(640); const [fitMode, setFit] = useState<'w' | 'p' | null>(null)
  const [pdfDark, setPdfDark] = useState(() => { const v = localStorage.getItem('slate-pdf'); return v ? v === 'dark' : document.documentElement.dataset.theme === 'dark' })
  const flip = () => setPdfDark(d => { localStorage.setItem('slate-pdf', d ? 'light' : 'dark'); return !d })
  const [tool, setTool] = useState<Tool>('pan'); const [color, setColor] = useState(COLORS[0]); const [picked, setPicked] = useState<string[]>([]); const [wi, setWi] = useState(1)
  const [objs, setObjs] = useState<Obj[]>(file.ann?.objs ?? []); const [sel, setSel] = useState<string[]>([])
  const undo = useRef<Obj[][]>([]); const redo = useRef<Obj[][]>([]); const base = useRef<Obj[] | null>(null); const [, tick] = useState(0)
  const penSeen = useRef(0); const [editing, setEditing] = useState<Ed['editing']>(null); const [jump, setJump] = useState('')
  const [side, setSide] = useState(() => localStorage.getItem('voxel-pdfside') !== '0');
  useEffect(() => { if (!full) return; const f = () => setSide(v => { localStorage.setItem('voxel-pdfside', v ? '0' : '1'); return !v }); window.addEventListener('vx-pdfside', f); return () => window.removeEventListener('vx-pdfside', f) }, [full]); const [aspect, setAspect] = useState(1.294)
  const saved = useRef<AnnDoc | undefined>(file.ann); const objsRef = useRef(objs); objsRef.current = objs
  // take in annotations that arrive from sync
  useEffect(() => { if (file.ann && file.ann !== saved.current) { saved.current = file.ann; setObjs(file.ann.objs); undo.current = []; redo.current = [] } }, [file.ann])
  const persist = useCallback((o: Obj[]) => { const a: AnnDoc = { v: 1, objs: o }; saved.current = a; sharedDb.files.update(file.id, { ann: a, updatedAt: Date.now() } as any) }, [file.id])
  const timer = useRef<any>(0)
  const commit = useCallback((next: Obj[]) => { setObjs(next); clearTimeout(timer.current); setPending('pdf:' + file.id, () => persist(next)); timer.current = setTimeout(() => { setPending('pdf:' + file.id, null); persist(next) }, 500) }, [persist, file.id])
  useEffect(() => () => { clearTimeout(timer.current); if (saved.current?.objs !== objsRef.current && (objsRef.current.length || saved.current)) persist(objsRef.current) }, [persist])
  const ed: Ed = useMemo(() => ({
    tool, color, sw: wi, objs, sel, setSel,
    begin: () => { base.current = objsRef.current },
    live: (o: Obj[]) => setObjs(o),
    end: () => { const b = base.current; base.current = null; if (b && b !== objsRef.current) { undo.current.push(b); if (undo.current.length > 100) undo.current.shift(); redo.current = []; commit(objsRef.current); tick(n => n + 1) } },
    add: (o: Obj) => { undo.current.push(objsRef.current); redo.current = []; commit([...objsRef.current, o]); tick(n => n + 1) },
    penSeen, editing, setEditing,
  }), [tool, color, wi, objs, sel, editing, commit])
  const doUndo = () => { const p = undo.current.pop(); if (!p) return; redo.current.push(objsRef.current); setSel([]); commit(p); tick(n => n + 1) }
  const doRedo = () => { const p = redo.current.pop(); if (!p) return; undo.current.push(objsRef.current); setSel([]); commit(p); tick(n => n + 1) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (/INPUT|TEXTAREA/.test(t.tagName) || t.isContentEditable) return
      if (!host.current?.closest('.pdf')?.contains(document.activeElement) && document.activeElement !== document.body) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo() }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo() }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel.length && tool === 'select') { e.preventDefault(); undo.current.push(objsRef.current); redo.current = []; commit(objsRef.current.filter(o => !sel.includes(o.id))); setSel([]); tick(n => n + 1) }
      else if (e.key === 'Escape') { setSel([]); setEditing(null) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [sel, tool, commit])
  useEffect(() => {
    let dead = false, lt: any = null
    setDoc(null); setErr('')
    blob.arrayBuffer().then(buf => { lt = pdfjs.getDocument({ data: new Uint8Array(buf) }); return lt.promise }).then((x: pdfjs.PDFDocumentProxy) => { if (!dead) setDoc(x) }).catch(e => { if (!dead) { setErr(String(e?.message || e)); diag('pdf', 'open failed: ' + String(e?.message || e)) } })
    return () => { dead = true; lt?.destroy?.() }
  }, [blob])
  useEffect(() => {
    if (!doc || !full) return
    doc.getPage(1).then(p => { const v = p.getViewport({ scale: 1 }); setAspect(v.height / v.width) }).catch(() => {})
    const n = +(localStorage.getItem('voxel-pg:' + file.id) || 1); if (n > 1) { const ts = [200, 700, 1500].map(ms => setTimeout(() => host.current?.querySelector(`[data-pg="${Math.min(n, doc.numPages)}"]`)?.scrollIntoView({ block: 'start' }), ms)); return () => ts.forEach(clearTimeout) }
  }, [doc, full, file.id])
  useEffect(() => { if (full && doc) localStorage.setItem('voxel-pg:' + file.id, String(page)) }, [page, full, doc, file.id])
  useEffect(() => { const el = host.current; if (!el) return; const ro = new ResizeObserver(() => setWidth(el.clientWidth - 40)); ro.observe(el); return () => ro.disconnect() }, [])
  // touchpad pinch arrives as ctrl+wheel: zoom the page around the pointer instead of the whole window
  const anchor = useRef<{ r: number; x: number; y: number } | null>(null); const pinching = { get current() { return pinchState.on }, set current(v: boolean) { pinchState.on = v } }; const zRef = useRef(1); zRef.current = zoom
  useEffect(() => {
    const el = host.current; if (!el) return
    const on = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const z0 = zRef.current, z1 = Math.max(.3, Math.min(4, +(z0 * Math.exp(-e.deltaY * (e.deltaMode === 1 ? .05 : .0022))).toFixed(3))); if (z1 === z0) return
      const b = el.getBoundingClientRect(); anchor.current = { r: z1 / z0, x: e.clientX - b.left, y: e.clientY - b.top }; setFit(null); setZoom(z1)
    }
    el.addEventListener('wheel', on, { passive: false }); return () => el.removeEventListener('wheel', on)
  }, [doc, err])
  // touchscreen pinch: two fingers zoom around their midpoint; drawing and scrolling are paused while it lasts
  useEffect(() => {
    const el = host.current; if (!el) return
    let d0 = 0, z0 = 1
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const start = (e: TouchEvent) => { if (e.touches.length === 2) { d0 = dist(e.touches); z0 = zRef.current; pinching.current = true; e.preventDefault() } }
    const move = (e: TouchEvent) => {
      if (!pinching.current || e.touches.length !== 2 || !d0) return
      e.preventDefault()
      const z1 = Math.max(.3, Math.min(4, +(z0 * dist(e.touches) / d0).toFixed(3))), zc = zRef.current; if (Math.abs(z1 - zc) < .005) return
      const b = el.getBoundingClientRect(), mx = (e.touches[0].clientX + e.touches[1].clientX) / 2, my = (e.touches[0].clientY + e.touches[1].clientY) / 2
      anchor.current = { r: z1 / zc, x: mx - b.left, y: my - b.top }; setFit(null); setZoom(z1)
    }
    const end = (e: TouchEvent) => { if (e.touches.length < 2) { d0 = 0; setTimeout(() => { pinching.current = false }, 150) } }
    el.addEventListener('touchstart', start, { passive: false, capture: true }); el.addEventListener('touchmove', move, { passive: false, capture: true })
    el.addEventListener('touchend', end, true); el.addEventListener('touchcancel', end, true)
    return () => { el.removeEventListener('touchstart', start, true); el.removeEventListener('touchmove', move, true); el.removeEventListener('touchend', end, true); el.removeEventListener('touchcancel', end, true) }
  }, [doc, err])
  useLayoutEffect(() => { const a = anchor.current, el = host.current; if (!a || !el) return; anchor.current = null; el.scrollLeft = (el.scrollLeft + a.x) * a.r - a.x; el.scrollTop = (el.scrollTop + a.y) * a.r - a.y }, [zoom])
  const fit = (m: 'w' | 'p') => { const el = host.current; if (!el) return; setFit(m); const bw = el.clientWidth - 40; setZoom(m === 'w' ? 1 : Math.max(.3, Math.min(3, +((el.clientHeight - 40) / (aspect * bw)).toFixed(3)))) }
  useEffect(() => { if (fitMode) fit(fitMode) }, [width, side])
  const goto = (n: number) => { if (!doc) return; const p = Math.max(1, Math.min(doc.numPages, n)); host.current?.querySelector(`[data-pg="${p}"]`)?.scrollIntoView({ block: 'start' }); setPage(p) }
  const exportPdf = async () => { const out = await exportAnnotated(blob, { v: 1, objs }); const a = document.createElement('a'); a.href = URL.createObjectURL(out); a.download = file.name.replace(/\.pdf$/i, '') + ' (annotated).pdf'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
  const T = (t: Tool, icon: React.ReactNode, label: string) => <button className={'ptool' + (tool === t ? ' on' : '')} aria-label={label} title={label} aria-pressed={tool === t} onClick={() => { setTool(t); setSel([]); setEditing(null) }}>{icon}</button>
  if (err) return <div className="empty"><b>Can't open this PDF</b><span>{err}</span></div>
  return (
    <div className={'pdf' + (pdfDark ? ' inv' : '') + (full ? ' full' : '')} tabIndex={-1}>
      {full && side && <PdfSide doc={doc} page={page} go={goto} />}
      <div className="pmain">
      <div className="pdf-bar">{!full && <button className="iconbtn pdf-expand" aria-label="Open in full screen reader" title="Open in full screen reader" onClick={() => useUI.getState().openReader(file.id)}><FitIc size={16} /></button>}{full && <button className={'iconbtn' + (side ? ' on' : '')} aria-label="Pages and outline" title="Pages and outline" onClick={() => setSide(v => { localStorage.setItem('voxel-pdfside', v ? '0' : '1'); return !v })}><PanelLeft size={16} /></button>}<span className="pg">{doc ? <><span className="pg-l">Page </span><input className="pg-in" aria-label="Go to page" value={jump || page} onFocus={e => e.target.select()} onChange={e => setJump(e.target.value.replace(/\D/g, ''))} onKeyDown={e => { if (e.key === 'Enter') { goto(+jump || page); setJump(''); (e.target as HTMLInputElement).blur() } }} onBlur={() => setJump('')} /><span className="pg-l"> of </span><span className="pg-s">/</span>{doc.numPages}</> : 'Loading…'}</span>
        <span className="sp" />
        <button className="btn quiet sm" onClick={flip} title="Switch page colour" aria-label={pdfDark ? 'Use white pages' : 'Use dark pages'}>{pdfDark ? <Sun size={14} /> : <Moon size={14} />}</button>
        <button className="iconbtn" aria-label="Zoom out" onClick={() => { setFit(null); setZoom(z => Math.max(.3, +(z - .15).toFixed(2))) }}><ZoomOut size={16} /></button>
        {full && <><button className={'iconbtn' + (fitMode === 'w' ? ' on' : '')} aria-label="Fit width" title="Fit width" onClick={() => fit('w')}><StretchHorizontal size={16} /></button><button className={'iconbtn' + (fitMode === 'p' ? ' on' : '')} aria-label="Fit page" title="Fit page" onClick={() => fit('p')}><FitIc size={16} /></button></>}
        <button className="btn quiet sm" onClick={() => { setFit(null); setZoom(1) }}>{Math.round(zoom * 100)}%</button>
        <button className="iconbtn" aria-label="Zoom in" onClick={() => { setFit(null); setZoom(z => Math.min(4, +(z + .15).toFixed(2))) }}><ZoomIn size={16} /></button></div>
      <div className="ptools" role="toolbar" aria-label="Annotate">
        {T('pan', <Hand size={16} />, 'Read and scroll')}{T('select', <MousePointer2 size={16} />, 'Select area')}<i className="pdiv" />
        {T('pen', <Pen size={16} />, 'Pen')}{T('hl', <Highlighter size={16} />, 'Highlighter')}{T('hlt', <TextSelect size={16} />, 'Highlight text')}{T('ul', <Underline size={16} />, 'Underline text')}<i className="pdiv" />
        {T('text', <Type size={16} />, 'Text note')}{T('rect', <Square size={16} />, 'Rectangle')}{T('ellipse', <Circle size={16} />, 'Ellipse')}{T('arrow', <MoveUpRight size={16} />, 'Arrow')}{T('erase', <Eraser size={16} />, 'Eraser')}<i className="pdiv" />
        <div className="pcol" role="group" aria-label="Colour">{[...COLORS, ...picked].map(c => <button key={c} className={color === c ? 'on' : ''} style={{ ['--c' as any]: c }} aria-label={'Colour ' + c} onClick={() => { setColor(c); if (sel.length) { undo.current.push(objsRef.current); commit(objsRef.current.map(o => sel.includes(o.id) ? { ...o, c } : o)); tick(n => n + 1) } }} />)}{'EyeDropper' in window && <button className="pdrop" aria-label="Pick a colour from the screen" title="Pick a colour from the screen" onClick={async () => { try { const r = await new (window as any).EyeDropper().open(); const c = String(r.sRGBHex).toUpperCase(); setPicked(p => p.includes(c) || COLORS.includes(c) ? p : [...p.slice(-3), c]); setColor(c) } catch { /* closed without picking */ } }}><Pipette size={13} /></button>}</div>
        <div className="pwid" role="group" aria-label="Thickness">{WIDTHS.map((_, i) => <button key={i} className={wi === i ? 'on' : ''} aria-label={'Thickness ' + (i + 1)} onClick={() => setWi(i)}><i style={{ height: 1.5 + i * 1.5 }} /></button>)}</div><i className="pdiv" />
        <button className="ptool" aria-label="Undo" title="Undo (Ctrl Z)" disabled={!undo.current.length} onClick={doUndo}><Undo2 size={16} /></button>
        <button className="ptool" aria-label="Redo" title="Redo (Ctrl Shift Z)" disabled={!redo.current.length} onClick={doRedo}><Redo2 size={16} /></button>
        <button className="ptool wide" aria-label="Export annotated PDF" title="Export annotated PDF" onClick={exportPdf} disabled={!doc}><Download size={15} /><span>Export</span></button>
      </div>
      <div className="pdf-scroll" ref={host}>
        {!doc && <div className="pdf-load"><Loader2 className="spin" size={22} /></div>}
        {doc && Array.from({ length: doc.numPages }, (_, i) => <Page key={i + ':' + Math.round(width * zoom)} doc={doc} n={i + 1} w={Math.max(240, width * zoom)} onSee={setPage} root={host} ed={ed} hl={hlQ} hlp={hlPg} />)}
      </div>
      </div>
    </div>
  )
}

const pinchState = { on: false }
function Page({ doc, n, w, onSee, root, ed, hl, hlp }: { doc: pdfjs.PDFDocumentProxy; n: number; w: number; onSee(n: number): void; root: React.RefObject<HTMLDivElement | null>; ed: Ed; hl?: string | null; hlp?: number }) {
  const ref = useRef<HTMLDivElement>(null); const cv = useRef<HTMLCanvasElement>(null); const tl = useRef<HTMLDivElement>(null)
  const [h, setH] = useState(w * 1.294); const [pw, setPw] = useState(612); const [ph, setPh] = useState(792)
  useEffect(() => {
    let task: pdfjs.RenderTask | null = null, done = false, dead = false
    doc.getPage(n).then(pg => {
      const v1 = pg.getViewport({ scale: 1 }); const scale = w / v1.width; setH(v1.height * scale); setPw(v1.width); setPh(v1.height)
      const io = new IntersectionObserver(es => {
        for (const e of es) if (e.isIntersecting) {
          if (e.intersectionRatio > .3) onSee(n)
          if (!done && !dead) {
            done = true; const dpr = window.devicePixelRatio || 1, v = pg.getViewport({ scale: scale * dpr }); const c = cv.current!; c.width = v.width; c.height = v.height
            task = pg.render({ canvas: c, viewport: v }); task.promise.catch(() => {})
            const el = tl.current; if (el) { el.replaceChildren(); el.style.setProperty('--total-scale-factor', String(scale)); pg.getTextContent().then(tc => { if (dead) return; const layer = new pdfjs.TextLayer({ textContentSource: tc, container: el, viewport: pg.getViewport({ scale }) }); return layer.render().then(() => {
              // the browser's font metrics differ from the PDF's, so fit every run to the width the PDF gives it
              const items = tc.items.filter((it: any) => 'str' in it) as any[]; const divs = layer.textDivs as HTMLElement[]; let fixed = 0
              if (items.length === divs.length) divs.forEach((d, i) => { const it = items[i]; if (!it.str.trim() || Math.abs(it.transform[1]) > 0.01) return; const want = it.width * scale, got = d.getBoundingClientRect().width; if (got > 1 && Math.abs(want / got - 1) > 0.004) { d.style.setProperty('--scale-x', String((parseFloat(d.style.getPropertyValue('--scale-x')) || 1) * want / got)); fixed++ } })
              diag('pdf', 'text layer ' + el.childElementCount + ' nodes, refit ' + fixed)
              if (hl && hlp === n) { const qw = [...new Set(hl.toLowerCase().split(/\s+/).filter(x => x.length > 2))]; let marks = 0
                for (const d of divs) { const t = (d.textContent || '').toLowerCase(); const m = qw.filter(x => t.includes(x)); if (m.length >= 2 || m.some(x => x.length >= 5)) { d.classList.add('vx-hl'); marks++ } }
                if (marks) diag('pdf', 'search highlight: ' + marks + ' runs on page ' + n) }
            }) }).catch(e => diag('error', 'text layer failed: ' + String(e))) }
          }
        }
      }, { root: root.current, rootMargin: '600px 0px', threshold: [0, .3] })
      if (dead || !ref.current) { io.disconnect(); return }
      io.observe(ref.current)
      ;(ref.current as any)._io = io
    })
    return () => { dead = true; task?.cancel(); (ref.current as any)?._io?.disconnect() }
  }, [doc, n, w])
  const mine = pagesWith({ v: 1, objs: ed.objs }, n)
  const textTool = ed.tool === 'hlt' || ed.tool === 'ul'
  // text-selection highlight / underline: turn the selection into page-unit rects
  const onTextUp = () => {
    if (!textTool) return; const s = window.getSelection(); if (!s || s.isCollapsed || !ref.current) return
    const pr = ref.current.getBoundingClientRect(); const k = pw / pr.width; const rects: number[][] = []
    const rg = s.getRangeAt(0)
    // spans fully inside the selection use their own box (it is fitted to the page glyph widths); the two end spans use the range box
    for (const sp of Array.from(tl.current?.querySelectorAll('span') ?? [])) {
      if (!rg.intersectsNode(sp)) continue
      const tn = sp.firstChild; let full = false
      if (tn && tn.nodeType === 3) { try { full = rg.comparePoint(tn, 0) === 0 && rg.comparePoint(tn, (tn.textContent ?? '').length) === 0 } catch { full = false } }
      const rs = full ? [sp.getBoundingClientRect()] : Array.from(rg.getClientRects()).filter(r => { const b = sp.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 2 && r.bottom <= b.bottom + 2 })
      for (const r of rs) { if (r.width < 2 || r.height < 2) continue; rects.push([(r.left - pr.left) * k, (r.top - pr.top) * k, r.width * k, r.height * k]) }
    }
    s.removeAllRanges(); const merged = mergeLines(rects as R[]); if (merged.length) ed.add({ id: nid(), t: ed.tool as 'hlt' | 'ul', p: n, c: ed.color, w: 1, rects: merged })
  }
  return <div ref={ref} data-pg={n} className={'pdf-page' + (ed.tool !== 'pan' && !textTool ? ' drawing' : '')} style={{ width: w, height: h }}>
    <canvas ref={cv} style={{ width: w, height: h }} />
    <svg className="pann" viewBox={`0 0 ${pw} ${ph}`} width={w} height={h} aria-hidden="true">
      {mine.map(o => <Shape key={o.id} o={o} sel={ed.sel.includes(o.id)} hidden={ed.editing?.id === o.id} />)}
    </svg>
    <div ref={tl} className={'tlayer' + (ed.tool === 'pan' || textTool ? ' on' : '')} onPointerUp={onTextUp} />
    {ed.tool !== 'pan' && !textTool && <Capture n={n} pw={pw} ph={ph} ed={ed} mine={mine} />}
    {ed.editing && ed.editing.p === n && <TextBox ed={ed} k={w / pw} />}
  </div>
}

function Shape({ o, sel, hidden }: { o: Obj; sel: boolean; hidden: boolean }) {
  const b = bounds(o); const halo = sel ? <rect x={b.x - 3} y={b.y - 3} width={b.w + 6} height={b.h + 6} className="psel" /> : null
  if (hidden) return null
  let el: React.ReactNode = null
  if (o.t === 'pen') el = <path d={strokePath(o)} fill={o.c} />
  else if (o.t === 'hl') el = <path d={strokePath(o)} fill={o.c} className="phl" />
  else if (o.t === 'hlt') el = <g className="phl">{o.rects!.map((r, i) => <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill={o.c} />)}</g>
  else if (o.t === 'ul') el = <g>{o.rects!.map((r, i) => <rect key={i} x={r[0]} y={r[1] + r[3] - 1.4} width={r[2]} height={1.4} fill={o.c} />)}</g>
  else if (o.t === 'rect') el = <rect x={o.x} y={o.y} width={o.w2} height={o.h} fill="none" stroke={o.c} strokeWidth={o.w} rx={1.5} />
  else if (o.t === 'ellipse') el = <ellipse cx={o.x! + o.w2! / 2} cy={o.y! + o.h! / 2} rx={o.w2! / 2} ry={o.h! / 2} fill="none" stroke={o.c} strokeWidth={o.w} />
  else if (o.t === 'arrow') { const a = Math.atan2(o.y2! - o.y!, o.x2! - o.x!), s = 8 + o.w * 2; el = <g stroke={o.c} strokeWidth={o.w} strokeLinecap="round" fill="none"><line x1={o.x} y1={o.y} x2={o.x2} y2={o.y2} /><path d={`M${o.x2! + Math.cos(a + 2.7) * s} ${o.y2! + Math.sin(a + 2.7) * s}L${o.x2} ${o.y2}L${o.x2! + Math.cos(a - 2.7) * s} ${o.y2! + Math.sin(a - 2.7) * s}`} /></g> }
  else if (o.t === 'text') el = <text x={o.x} y={o.y! + (o.size ?? 14)} fill={o.c} fontSize={o.size ?? 14} className="ptxt">{(o.text ?? '').split('\n').map((l, i) => <tspan key={i} x={o.x} dy={i ? (o.size ?? 14) * 1.3 : 0}>{l}</tspan>)}</text>
  return <g>{el}{halo}</g>
}

function Capture({ n, pw, ph, ed, mine }: { n: number; pw: number; ph: number; ed: Ed; mine: Obj[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<Obj | null>(null); const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const drag = useRef<any>(null); const [hov, setHov] = useState<{ x: number; y: number; up: boolean } | null>(null)
  const pt = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); const k = pw / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k] as const }
  const wid = () => { const t = ed.tool; return t === 'hl' ? WIDTHS[ed.sw].hl : WIDTHS[ed.sw].k }
  const down = (e: React.PointerEvent) => {
    if (pinchState.on) return
    if (e.pointerType === 'pen') ed.penSeen.current = Date.now()
    if (e.pointerType === 'touch' && palmReject() && Date.now() - ed.penSeen.current < 8000) return // palm rejection
    const penErase = e.pointerType === 'pen' && (e.button === 5 || (e.buttons & 32) !== 0 || (e.buttons & 2) !== 0) // S Pen button or Apple Pencil-style eraser end
    if (e.button > 0 && !penErase) return
    ;try { (e.target as HTMLElement).setPointerCapture(e.pointerId) } catch { /* synthetic or lost pointer */ }; const [x, y] = pt(e); const t = penErase ? 'erase' : ed.tool
    if (t === 'text') {
      const hitT = [...mine].reverse().find(o => o.t === 'text' && hit(o, x, y, 2))
      if (hitT) ed.setEditing({ id: hitT.id, p: n, x: hitT.x!, y: hitT.y!, text: hitT.text ?? '', c: hitT.c, size: hitT.size ?? 14 }); else ed.setEditing({ p: n, x, y, text: '', c: ed.color, size: 14 + ed.sw * 2 })
      return
    }
    if (t === 'erase') { ed.begin(); drag.current = { t }; sweep(x, y); return }
    if (t === 'select') {
      const sel = mine.filter(o => ed.sel.includes(o.id)); const inSel = sel.some(o => { const b = bounds(o); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h })
      if (inSel) { ed.begin(); drag.current = { t: 'move', x, y, px: x, py: y, base: ed.objs }; return }
      drag.current = { t: 'marq', x, y }; setBox({ x, y, w: 0, h: 0 }); ed.setSel([]); return
    }
    drag.current = { t }
    if (t === 'pen' || t === 'hl') setDraft({ id: nid(), t, p: n, c: ed.color, w: wid(), pts: [x, y, e.pressure || .5] })
    else if (t === 'rect' || t === 'ellipse') { drag.current.x = x; drag.current.y = y; setDraft({ id: nid(), t, p: n, c: ed.color, w: wid(), x, y, w2: 0, h: 0 }) }
    else if (t === 'arrow') setDraft({ id: nid(), t, p: n, c: ed.color, w: wid(), x, y, x2: x, y2: y })
  }
  const sweep = (x: number, y: number) => { const r = 5; const keep = ed.objs.filter(o => o.p !== n || !hit(o, x, y, r)); if (keep.length !== ed.objs.length) ed.live(keep) }
  const mv = (e: React.PointerEvent) => {
    if (pinchState.on) return
    if (e.pointerType === 'pen' && !drag.current) { const r = ref.current!.getBoundingClientRect(); setHov({ x: e.clientX - r.left, y: e.clientY - r.top, up: e.pressure === 0 }) }
    const d = drag.current; if (!d) return; const [x, y] = pt(e)
    if (d.t === 'erase') { sweep(x, y); return }
    if (d.t === 'move') { const dx = x - d.px, dy = y - d.py; d.px = x; d.py = y; ed.live(ed.objs.map(o => ed.sel.includes(o.id) ? move(o, dx, dy) : o)); return }
    if (d.t === 'marq') { setBox({ x: Math.min(d.x, x), y: Math.min(d.y, y), w: Math.abs(x - d.x), h: Math.abs(y - d.y) }); return }
    setDraft(o => { if (!o) return o
      if (o.pts) { const evs = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? [e.nativeEvent]; const r = ref.current!.getBoundingClientRect(), k = pw / r.width; const add: number[] = []; for (const c of evs) add.push((c.clientX - r.left) * k, (c.clientY - r.top) * k, c.pressure || .5); return { ...o, pts: [...o.pts, ...add] } }
      if (o.t === 'rect' || o.t === 'ellipse') return { ...o, x: Math.min(d.x, x), y: Math.min(d.y, y), w2: Math.abs(x - d.x), h: Math.abs(y - d.y) }
      return { ...o, x2: x, y2: y } })
  }
  const up = () => {
    const d = drag.current; drag.current = null; if (!d) return
    if (d.t === 'erase' || d.t === 'move') { ed.end(); return }
    if (d.t === 'marq') { const b = box; setBox(null); if (b && (b.w > 3 || b.h > 3)) ed.setSel(mine.filter(o => intersects(bounds(o), b)).map(o => o.id)); return }
    const o = draft; setDraft(null); if (!o) return
    if (o.pts) { const pts = thin(o.pts); if (o.t === 'pen' || pts.length >= 3) ed.add({ ...o, pts }); return }
    if ((o.t === 'rect' || o.t === 'ellipse') && ((o.w2 ?? 0) < 3 || (o.h ?? 0) < 3)) return
    if (o.t === 'arrow' && Math.hypot(o.x2! - o.x!, o.y2! - o.y!) < 4) return
    ed.add(o)
  }
  return <div ref={ref} className={'pcap t-' + ed.tool} onPointerDown={down} onPointerMove={mv} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onPointerLeave={() => setHov(null)} style={{ touchAction: 'none' }}>{hov && hov.up && <i className="pen-hover" style={{ left: hov.x, top: hov.y }} />}
    <svg viewBox={`0 0 ${pw} ${ph}`} className="pann live" aria-hidden="true">{draft && <Shape o={draft} sel={false} hidden={false} />}{box && <rect x={box.x} y={box.y} width={box.w} height={box.h} className="pmarq" />}</svg>
  </div>
}

function TextBox({ ed, k }: { ed: Ed; k: number }) {
  const e = ed.editing!; const [v, setV] = useState(e.text); const ta = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { ta.current?.focus(); ta.current?.select() }, [])
  const done = () => {
    const text = v.trim(); ed.setEditing(null)
    if (e.id) { ed.begin(); ed.live(text ? ed.objs.map(o => o.id === e.id ? { ...o, text } : o) : ed.objs.filter(o => o.id !== e.id)); ed.end() }
    else if (text) ed.add({ id: nid(), t: 'text', p: e.p, c: e.c, w: 1, x: e.x, y: e.y, text, size: e.size })
  }
  return <textarea ref={ta} className="ptbox" value={v} rows={Math.max(1, v.split('\n').length)} style={{ left: e.x * k, top: e.y * k, fontSize: e.size * k, color: e.c, minWidth: 80 * k }} placeholder="Note"
    onChange={x => setV(x.target.value)} onBlur={done} onPointerDown={x => x.stopPropagation()} onKeyDown={x => { if (x.key === 'Escape') { x.preventDefault(); (x.target as HTMLElement).blur() } if (x.key === 'Enter' && (x.ctrlKey || x.metaKey)) { x.preventDefault(); (x.target as HTMLElement).blur() }; x.stopPropagation() }} />
}
