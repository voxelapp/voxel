import type { Item } from '../shared/types'
import { renderMd } from '../panels/md'

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const CSS = `@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font:11pt/1.55 Georgia,'Times New Roman',serif;color:#111;margin:0}
h1,h2,h3,h4{font-family:Inter,Segoe UI,Arial,sans-serif;line-height:1.2;margin:1.2em 0 .4em}h1{font-size:22pt;margin-top:0}h2{font-size:15pt}h3{font-size:12.5pt}
.note{page-break-after:always}.note:last-child{page-break-after:auto}.meta{font:9pt Inter,Segoe UI,Arial,sans-serif;color:#666;margin:0 0 14pt}
table{border-collapse:collapse;width:100%;margin:.6em 0}th,td{border:1px solid #bbb;padding:4pt 7pt;text-align:left;font-size:10pt}th{background:#f1f1f1}
code,pre{font:9.5pt Consolas,Menlo,monospace;background:#f4f4f4;border-radius:3px}code{padding:1px 4px}pre{padding:8pt;overflow:hidden;white-space:pre-wrap}
blockquote,.callout{border-left:3px solid #999;margin:.8em 0;padding:2pt 10pt;color:#333;background:#f8f8f8}img{max-width:100%}a{color:#111;text-decoration:underline}
input[type=checkbox]{margin-right:6px}ul{padding-left:18pt}`

/** One printable HTML document from notes, a page break between each. */
export function notesHtml(notes: Item[], all: Item[], heading?: string) {
  const body = notes.map(n => `<section class="note"><h1>${esc(n.title || 'Untitled')}</h1><p class="meta">${esc(new Date(n.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }))}${n.tags.length ? ' · ' + esc(n.tags.join(', ')) : ''}</p>${renderMd(n.body, all)}</section>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(heading || notes[0]?.title || 'Notes')}</title><style>${CSS}</style></head><body>${body}</body></html>`
}

export async function exportPdf(html: string, name: string): Promise<{ ok: boolean; path?: string; error?: string }> {
  const api = (window as any).slate?.pdf
  const file = name.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'Notes'
  if (api) return api(html, file + '.pdf')
  const w = window.open('', '_blank'); if (!w) return { ok: false, error: 'Pop-up blocked' }
  w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 300); return { ok: true }
}
