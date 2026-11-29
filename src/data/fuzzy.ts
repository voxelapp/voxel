// Search scoring: exact substring first, then a typo-tolerant word match, then a tight in-order letter match.
const osa = (a: string, b: string): number => {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c)
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}
export function fuzzy(q: string, text: string): number {
  q = q.toLowerCase().trim(); text = text.toLowerCase()
  if (!q) return 1
  const idx = text.indexOf(q); if (idx >= 0) return 100 - idx * 0.5 + (idx === 0 ? 20 : 0)
  // typos: every query word must be close to some word in the text (one slip per four letters, swaps count as one)
  const words = text.split(/[^a-z0-9]+/).filter(Boolean), qw = q.split(/\s+/).filter(Boolean)
  if (qw.every(w => w.length >= 4)) {
    let total = 0
    for (const w of qw) {
      const max = Math.max(1, Math.floor(w.length / 4)); let bestD = 99
      for (const t of words) { if (Math.abs(t.length - w.length) > max + 3) continue; bestD = Math.min(bestD, osa(w, t), t.length > w.length ? osa(w, t.slice(0, w.length)) : 99) }
      if (bestD > max) { total = 0; break }
      total += 70 - bestD * 12
    }
    if (total) return total / qw.length
  }
  let qi = 0, score = 0, last = -2, first = -1
  for (let i = 0; i < text.length && qi < q.length; i++) if (text[i] === q[qi]) { if (first < 0) first = i; score += i === last + 1 ? 3 : 1; last = i; qi++ }
  if (qi < q.length) return 0
  return last - first + 1 <= q.length * 2 + 2 ? score : 0
}
