// PDF annotations. Stored on the file record (never inside the original PDF), in PDF page units
// at scale 1 so they stay put at any zoom. Synced with the file's metadata.
export type Tool = 'pan' | 'pen' | 'hl' | 'hlt' | 'ul' | 'text' | 'rect' | 'ellipse' | 'arrow' | 'erase' | 'select'
export interface Obj {
  id: string; t: 'pen' | 'hl' | 'hlt' | 'ul' | 'text' | 'rect' | 'ellipse' | 'arrow'
  p: number            // page number, 1-based
  c: string; w: number // colour, stroke width in page units
  pts?: number[]       // pen/hl: x,y,pressure triples
  rects?: number[][]   // hlt/ul: [x,y,w,h]
  x?: number; y?: number; w2?: number; h?: number; x2?: number; y2?: number
  text?: string; size?: number
}
export interface AnnDoc { v: 1; objs: Obj[] }
export const emptyAnn = (): AnnDoc => ({ v: 1, objs: [] })
export const COLORS = ['#FFD84D', '#4F6BFF', '#E5533D', '#2FB36E', '#A15BFF', '#1B1F2A']
export const nid = () => Math.random().toString(36).slice(2, 10)

export type Box = { x: number; y: number; w: number; h: number }
export function bounds(o: Obj): Box {
  if (o.pts && o.pts.length) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < o.pts.length; i += 3) { x0 = Math.min(x0, o.pts[i]); x1 = Math.max(x1, o.pts[i]); y0 = Math.min(y0, o.pts[i + 1]); y1 = Math.max(y1, o.pts[i + 1]) } const r = o.w / 2; return { x: x0 - r, y: y0 - r, w: x1 - x0 + o.w, h: y1 - y0 + o.w } }
  if (o.rects?.length) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, w, h] of o.rects) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h) } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } }
  if (o.t === 'arrow') { const x = Math.min(o.x!, o.x2!), y = Math.min(o.y!, o.y2!); return { x, y, w: Math.abs(o.x2! - o.x!), h: Math.abs(o.y2! - o.y!) } }
  if (o.t === 'text') return { x: o.x!, y: o.y!, w: Math.max(40, (o.text?.length ?? 1) * (o.size ?? 14) * .55), h: (o.size ?? 14) * 1.4 * ((o.text ?? '').split('\n').length) }
  return { x: o.x!, y: o.y!, w: o.w2!, h: o.h! }
}
const inside = (b: Box, x: number, y: number, pad = 0) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad
const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => { const dx = bx - ax, dy = by - ay; const l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)) }
/** Does a point (page units) touch this object? Used by the eraser. */
export function hit(o: Obj, x: number, y: number, r: number): boolean {
  if (o.pts) { for (let i = 0; i + 3 < o.pts.length; i += 3) if (segDist(x, y, o.pts[i], o.pts[i + 1], o.pts[i + 3], o.pts[i + 4]) <= r + o.w / 2) return true; return o.pts.length === 3 && Math.hypot(x - o.pts[0], y - o.pts[1]) <= r + o.w / 2 }
  if (o.rects) return o.rects.some(([rx, ry, rw, rh]) => inside({ x: rx, y: ry, w: rw, h: rh }, x, y, r))
  if (o.t === 'arrow') return segDist(x, y, o.x!, o.y!, o.x2!, o.y2!) <= r + o.w / 2
  if (o.t === 'rect' || o.t === 'ellipse') { const b = bounds(o); return inside(b, x, y, r + o.w) && !inside({ x: b.x + o.w + r, y: b.y + o.w + r, w: Math.max(0, b.w - 2 * (o.w + r)), h: Math.max(0, b.h - 2 * (o.w + r)) }, x, y) }
  return inside(bounds(o), x, y, r)
}
export const intersects = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
export function move(o: Obj, dx: number, dy: number): Obj {
  const n: Obj = { ...o }
  if (o.pts) n.pts = o.pts.map((v, i) => i % 3 === 0 ? v + dx : i % 3 === 1 ? v + dy : v)
  if (o.rects) n.rects = o.rects.map(([x, y, w, h]) => [x + dx, y + dy, w, h])
  if (o.x != null) { n.x = o.x + dx; n.y = o.y! + dy }
  if (o.x2 != null) { n.x2 = o.x2 + dx; n.y2 = o.y2! + dy }
  return n
}
/** Smooth a freehand path a little and drop near-duplicate points. */
export function thin(pts: number[], min = .6): number[] {
  const out: number[] = pts.slice(0, 3)
  for (let i = 3; i < pts.length; i += 3) { const j = out.length - 3; if (Math.hypot(pts[i] - out[j], pts[i + 1] - out[j + 1]) >= min || i + 3 >= pts.length) out.push(pts[i], pts[i + 1], pts[i + 2]) }
  return out
}
/** SVG path for a pen stroke with pressure: a filled outline built from offset points. */
export function strokePath(o: Obj): string {
  const p = o.pts ?? []; const n = p.length / 3; if (!n) return ''
  const r = (i: number) => Math.max(.25, (o.w / 2) * (o.t === 'hl' ? 1 : .35 + (p[i * 3 + 2] || .5) * 1.1))
  if (n === 1) { const x = p[0], y = p[1], rr = r(0); return `M${x - rr} ${y}a${rr} ${rr} 0 1 0 ${rr * 2} 0a${rr} ${rr} 0 1 0 ${-rr * 2} 0`.replace(/(\d)-/g, '$1 -') }
  const L: number[][] = [], R: number[][] = []
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); const dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1]; const l = Math.hypot(dx, dy) || 1; const nx = -dy / l, ny = dx / l; const rr = r(i)
    L.push([p[i * 3] + nx * rr, p[i * 3 + 1] + ny * rr]); R.push([p[i * 3] - nx * rr, p[i * 3 + 1] - ny * rr])
  }
  const f = (q: number[]) => q[0].toFixed(2) + ' ' + q[1].toFixed(2)
  const cap = (c: number[], from: number[], to: number[], rr: number) => `A${rr.toFixed(2)} ${rr.toFixed(2)} 0 0 1 ${f(to)}`
  return 'M' + f(L[0]) + L.slice(1).map(q => 'L' + f(q)).join('') + cap(L[n - 1], L[n - 1], R[n - 1], r(n - 1)) + R.slice().reverse().map(q => 'L' + f(q)).join('') + cap(R[0], R[0], L[0], r(0)) + 'Z'
}
export const annText = (a?: AnnDoc) => (a?.objs ?? []).filter(o => o.t === 'text' && o.text).map(o => `p${o.p}: ${o.text}`).join('\n')
export const pagesWith = (a: AnnDoc | undefined, p: number) => (a?.objs ?? []).filter(o => o.p === p)

const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] as const }
/** Bake annotations into a copy of the PDF. Lazy-loads pdf-lib. */
export async function exportAnnotated(pdf: Blob, doc: AnnDoc): Promise<Blob> {
  const L = await import('pdf-lib'); const pd = await L.PDFDocument.load(await pdf.arrayBuffer(), { ignoreEncryption: true }); const font = await pd.embedFont(L.StandardFonts.Helvetica)
  const pages = pd.getPages()
  for (const o of doc.objs) {
    const pg = pages[o.p - 1]; if (!pg) continue; const H = pg.getHeight(); const [r, g, b] = hex(o.c); const col = L.rgb(r, g, b); const Y = (y: number) => H - y
    if (o.pts && o.pts.length >= 6) {
      const op = o.t === 'hl' ? .35 : 1
      for (let i = 0; i + 5 < o.pts.length; i += 3) pg.drawLine({ start: { x: o.pts[i], y: Y(o.pts[i + 1]) }, end: { x: o.pts[i + 3], y: Y(o.pts[i + 4]) }, thickness: o.t === 'hl' ? o.w : Math.max(.4, o.w * (.35 + (o.pts[i + 2] || .5) * 1.1)), color: col, opacity: op, lineCap: L.LineCapStyle.Round })
    } else if (o.t === 'hlt') for (const [x, y, w, h] of o.rects ?? []) pg.drawRectangle({ x, y: Y(y + h), width: w, height: h, color: col, opacity: .35 })
    else if (o.t === 'ul') for (const [x, y, w, h] of o.rects ?? []) pg.drawLine({ start: { x, y: Y(y + h) }, end: { x: x + w, y: Y(y + h) }, thickness: 1.2, color: col })
    else if (o.t === 'rect') pg.drawRectangle({ x: o.x!, y: Y(o.y! + o.h!), width: o.w2!, height: o.h!, borderColor: col, borderWidth: o.w })
    else if (o.t === 'ellipse') pg.drawEllipse({ x: o.x! + o.w2! / 2, y: Y(o.y! + o.h! / 2), xScale: o.w2! / 2, yScale: o.h! / 2, borderColor: col, borderWidth: o.w })
    else if (o.t === 'arrow') {
      const x1 = o.x!, y1 = o.y!, x2 = o.x2!, y2 = o.y2!; const a = Math.atan2(y2 - y1, x2 - x1), s = 8 + o.w * 2
      pg.drawLine({ start: { x: x1, y: Y(y1) }, end: { x: x2, y: Y(y2) }, thickness: o.w, color: col })
      for (const d of [2.7, -2.7]) pg.drawLine({ start: { x: x2, y: Y(y2) }, end: { x: x2 + Math.cos(a + d) * s, y: Y(y2 + Math.sin(a + d) * s) }, thickness: o.w, color: col })
    } else if (o.t === 'text') (o.text ?? '').split('\n').forEach((ln, i) => pg.drawText(ln.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '?'), { x: o.x!, y: Y(o.y! + (o.size ?? 14) * (1 + i * 1.3)), size: o.size ?? 14, font, color: col }))
  }
  const bytes = await pd.save(); return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
}
