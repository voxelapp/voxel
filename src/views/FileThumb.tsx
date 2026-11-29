import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { kind } from '../data/files'
import { FileRec } from '../shared/types'
import { FileIcon } from './Attachments'
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

/* Thumbnail: image blob, first page of a PDF, or a type icon. Rendered lazily. */
export function FileThumb({ f }: { f: FileRec }) {
  const k = kind(f.mime); const cv = useRef<HTMLCanvasElement>(null); const [url, setUrl] = useState(''); const [ok, setOk] = useState(false)
  useEffect(() => {
    let dead = false, u = '', doc: any = null
    if (k === 'image') { u = URL.createObjectURL(f.blob); setUrl(u) }
    else if (k === 'pdf') {
      f.blob.arrayBuffer().then(b => { doc = pdfjs.getDocument({ data: new Uint8Array(b) }); return doc.promise }).then((d: pdfjs.PDFDocumentProxy) => d.getPage(1)).then(pg => {
        if (dead || !cv.current) return; const v0 = pg.getViewport({ scale: 1 }); const s = 320 / v0.width, v = pg.getViewport({ scale: s })
        const c = cv.current; c.width = v.width; c.height = v.height
        return (pg.render({ canvas: c, viewport: v } as any).promise).then(() => !dead && setOk(true))
      }).catch(() => {})
    }
    return () => { dead = true; if (u) URL.revokeObjectURL(u); doc?.destroy?.() }
  }, [f.id])
  if (k === 'image' && url) return <img className="th-img" src={url} alt="" />
  if (k === 'pdf') return <><canvas ref={cv} className={'th-pdf' + (ok ? ' ok' : '')} />{!ok && <span className="th-ic"><FileIcon mime={f.mime} s={28} /></span>}</>
  return <span className="th-ic"><FileIcon mime={f.mime} s={28} /></span>
}
