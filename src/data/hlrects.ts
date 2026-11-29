export type R = [number, number, number, number] // x, y, w, h
/** Selection boxes arrive one per text fragment, so a line shows up as ragged pieces of different heights.
 *  Merge fragments that share a line into one box, and close the small gaps between them. */
export function mergeLines(rects: R[]): R[] {
  const rs = rects.filter(r => r[2] > 0 && r[3] > 0).map(r => [...r] as R).sort((a, b) => a[1] + a[3] / 2 - (b[1] + b[3] / 2) || a[0] - b[0])
  const lines: R[][] = []
  for (const r of rs) {
    const cy = r[1] + r[3] / 2
    const ln = lines.find(l => { const t = Math.min(...l.map(x => x[1])), b = Math.max(...l.map(x => x[1] + x[3])); return cy > t && cy < b && Math.abs(cy - (t + b) / 2) < Math.max(r[3], b - t) * .6 })
    if (ln) ln.push(r); else lines.push([r])
  }
  const out: R[] = []
  for (const l of lines) {
    const hs = l.map(x => x[3]).sort((a, b) => a - b); const h = hs[Math.floor(hs.length / 2)]
    const cy = l.reduce((s, x) => s + x[1] + x[3] / 2, 0) / l.length
    const top = cy - h / 2
    const xs = l.sort((a, b) => a[0] - b[0]); let cur: R | null = null
    for (const x of xs) {
      if (cur && x[0] <= cur[0] + cur[2] + h * .6) { cur[2] = Math.max(cur[0] + cur[2], x[0] + x[2]) - cur[0] } else { cur = [x[0], top, x[2], h]; out.push(cur) }
    }
  }
  return out
}
