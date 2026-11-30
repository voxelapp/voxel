import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { Item } from '../shared/types'

export const WIKI = /\[\[([^\[\]\n]+?)\]\]/g
const norm = (s: string) => s.trim().toLowerCase()
export function linksIn(body: string): string[] { const out: string[] = []; for (const m of body.matchAll(WIKI)) out.push(m[1].split('|')[0].trim()); return out }
export function findByTitle(items: Item[], title: string) { return items.find(i => i.type === 'note' && !i.deletedAt && norm(i.title) === norm(title)) }
export function backlinks(items: Item[], self: Item) { return items.filter(i => i.id !== self.id && !i.deletedAt && linksIn(i.body).some(t => norm(t) === norm(self.title))) }
export function renderMd(body: string, items: Item[]): string {
  const pre = body.replace(WIKI, (_, inner: string) => {
    const [t, label] = inner.split('|'); const ok = !!findByTitle(items, t)
    const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
    return `<a href="#" class="wl${ok ? '' : ' new'}" data-wl="${esc(t.trim())}">${esc((label || t).trim())}</a>`
  })
  const html = marked.parse(pre, { async: false, gfm: true, breaks: true }) as string
  let n = 0
  const live = DOMPurify.sanitize(html, { ADD_ATTR: ['data-wl'] }).replace(/<input (checked="" )?disabled="" type="checkbox">/g, (_m, c) => `<input type="checkbox" data-ck="${n++}"${c ? ' checked' : ''}>`)
  return marks(callouts(live))
}
const ICON: Record<string, string> = {
  note: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  warn: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/></svg>',
  accent: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4z"/></svg>',
}
const LABEL: Record<string, string> = { note: 'Note', warn: 'Heads up', accent: 'Key idea' }
// "> [!warn] Title" starts a callout. Tones: note, warn, accent (aliases: info, warning, danger, tip). ==text== is a marker highlight.
const ALIAS: Record<string, string> = { info: 'note', warning: 'warn', danger: 'warn', tip: 'accent' }
function callouts(html: string): string {
  html = html.replace(/<blockquote>\s*<p>\[!(note|warn|accent|info|warning|danger|tip)\][ \t]*([^<\n]*?)(?:<br>\s*|<\/p>)/gi, (_m, raw: string, title: string, end: string) => {
    const tone = ALIAS[raw.toLowerCase()] ?? raw.toLowerCase()
    return `<blockquote class="callout ${tone}"><div class="co-t">${ICON[tone]}<b>${title.trim() || LABEL[tone]}</b></div><p>${end === '</p>' ? '</p>' : ''}`
  })
  return html.replace(/<p><\/p>/g, '')
}
// ==mark== runs on text nodes only, never inside tags or links, so URLs like ?x==y survive.
function marks(html: string): string {
  let a = 0
  return html.split(/(<[^>]+>)/g).map(part => {
    if (part.startsWith('<')) { if (/^<a[\s>]/i.test(part)) a++; else if (/^<\/a>/i.test(part)) a = Math.max(0, a - 1); return part }
    return a ? part : part.replace(/==([^=\n]+?)==/g, '<mark>$1</mark>')
  }).join('')
}
const rowCells = (l: string) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim())
// Edit one cell of the Nth markdown table (row 0 is the header). Used by the editable preview.
export function setCell(body: string, table: number, row: number, col: number, text: string): string {
  const lines = body.split('\n'); let t = -1, i = 0
  while (i < lines.length) {
    if (!/^\s*\|/.test(lines[i])) { i++; continue }
    let j = i; while (j < lines.length && /^\s*\|/.test(lines[j])) j++
    if (++t === table) {
      const idx = row === 0 ? i : i + row + 1; if (idx >= j) return body
      const cells = rowCells(lines[idx]); cells[col] = text.replace(/\|/g, '/').replace(/\s+/g, ' ').trim(); lines[idx] = '| ' + cells.join(' | ') + ' |'
      return lines.join('\n')
    }
    i = j
  }
  return body
}
export const TABLE_SNIPPET = '\n| Column | Column | Column |\n|---|---|---|\n| | | |\n| | | |\n'
export const CALLOUT_SNIPPET = '\n> [!warn] Title\n> Write the point worth remembering here.\n'


const TASK = /^(\s*(?:[-*+]|\d+\.)\s+)\[([ xX])\]/
/** Flip the Nth task box in a note body. Boxes inside code fences are skipped, as the renderer skips them. */
export function toggleTask(body: string, n: number): string {
  const lines = body.split('\n'); let k = -1, fence = false
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) { fence = !fence; continue }
    if (fence) continue
    const m = TASK.exec(lines[i]); if (!m) continue
    if (++k === n) { lines[i] = lines[i].replace(TASK, (_a, pre, c) => pre + (c === ' ' ? '[x]' : '[ ]')); break }
  }
  return lines.join('\n')
}
