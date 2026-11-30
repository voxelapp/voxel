import { setPending, flushAll } from '../data/flush'
import { useEffect, useRef, useState } from 'react'
import { Plus, StickyNote, Link2, Trash2, FileText, CheckSquare, Paperclip, Minus, Maximize2, X } from 'lucide-react'
import { Item, uid } from '../shared/types'
import { useData, excerpt } from '../ctx'
import { useUI } from '../store'
import { useFiles, kind } from '../data/files'

export interface CNode { id: string; x: number; y: number; w: number; h: number; ref?: { kind: 'item' | 'file'; id: string }; text?: string }
export interface CEdge { id: string; from: string; to: string }
export interface CData { nodes: CNode[]; edges: CEdge[]; view: { x: number; y: number; z: number } }
export const emptyCanvas = (): CData => ({ nodes: [], edges: [], view: { x: 0, y: 0, z: 1 } })

export function Canvas({ item }: { item: Item }) {
  const { repos, items } = useData(); const files = useFiles()
  const [c, setC] = useState<CData>(() => ({ ...emptyCanvas(), ...(item.data?.canvas ?? {}) }))
  const [sel, setSel] = useState<string | null>(null), [linkFrom, setLinkFrom] = useState<string | null>(null)
  const [pick, setPick] = useState(false), [q, setQ] = useState('')
  const first = useRef(true); const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const key = 'canvas:' + item.id
    const write = async () => { setPending(key, null); await repos.items.update(item.id, { data: { ...item.data, canvas: c } }) }
    setPending(key, write)
    const t = setTimeout(write, 400)
    return () => clearTimeout(t)
  }, [c])
  useEffect(() => () => { void flushAll() }, [item.id])
  const upd = (id: string, p: Partial<CNode>) => setC(s => ({ ...s, nodes: s.nodes.map(n => n.id === id ? { ...n, ...p } : n) }))
  const center = () => { const r = box.current!.getBoundingClientRect(); return { x: (r.width / 2 - c.view.x) / c.view.z, y: (r.height / 2 - c.view.y) / c.view.z } }
  const add = (n: Partial<CNode>) => { const p = center(), j = (c.nodes.length % 6) * 24; const node = { id: uid(), x: p.x - 110 + j, y: p.y - 50 + j, w: 220, h: 96, ...n }; setC(s => ({ ...s, nodes: [...s.nodes, node] })); setSel(node.id); setPick(false); setQ('') }
  const drag = (e: React.PointerEvent, move: (dx: number, dy: number) => void) => {
    const sx = e.clientX, sy = e.clientY; const el = e.currentTarget as HTMLElement; el.setPointerCapture(e.pointerId); let lx = sx, ly = sy
    const m = (ev: PointerEvent) => { move(ev.clientX - lx, ev.clientY - ly); lx = ev.clientX; ly = ev.clientY }
    const u = () => { el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', u) }
    el.addEventListener('pointermove', m); el.addEventListener('pointerup', u)
  }
  const onWheel = (e: React.WheelEvent) => {
    const r = box.current!.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top
    setC(s => { const z = Math.min(2, Math.max(0.3, s.view.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); const k = z / s.view.z; return { ...s, view: { z, x: px - (px - s.view.x) * k, y: py - (py - s.view.y) * k } } })
  }
  const zoom = (f: number) => setC(s => ({ ...s, view: { ...s.view, z: Math.min(2, Math.max(0.3, s.view.z * f)) } }))
  const del = () => { if (!sel) return; setC(s => ({ ...s, nodes: s.nodes.filter(n => n.id !== sel), edges: s.edges.filter(e => e.from !== sel && e.to !== sel) })); setSel(null) }
  const click = (n: CNode) => {
    if (linkFrom && linkFrom !== n.id) { setC(s => s.edges.some(e => e.from === linkFrom && e.to === n.id) ? s : { ...s, edges: [...s.edges, { id: uid(), from: linkFrom, to: n.id }] }); setLinkFrom(null) } else setSel(n.id)
  }
  const nodeOf = (id: string) => c.nodes.find(n => n.id === id)
  const cand = [...items.filter(i => !i.deletedAt && i.id !== item.id && (i.type === 'note' || i.type === 'task')).map(i => ({ k: 'item' as const, id: i.id, label: i.title || 'Untitled', sub: i.type === 'task' ? 'Task' : 'Note' })), ...files.map(f => ({ k: 'file' as const, id: f.id, label: f.name, sub: 'File' }))].filter(x => x.label.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
  const body = (n: CNode) => {
    if (n.text != null) return <textarea className="cv-text" value={n.text} placeholder="Type…" onPointerDown={e => e.stopPropagation()} onChange={e => upd(n.id, { text: e.target.value })} />
    if (n.ref?.kind === 'file') { const f = files.find(x => x.id === n.ref!.id); return <><div className="cv-h"><Paperclip size={13} /><b>{f?.name ?? 'Missing file'}</b></div><span className="muted">{f ? kind(f.mime).toUpperCase() : ''}</span>{f && <button className="btn sm" onPointerDown={e => e.stopPropagation()} onClick={() => useUI.getState().openFile(f.id)}>Open</button>}</> }
    const it = items.find(x => x.id === n.ref?.id); if (!it || it.deletedAt) return <span className="muted">Deleted item</span>
    const task = it.type === 'task'
    return <><div className="cv-h">{task ? <CheckSquare size={13} /> : <FileText size={13} />}<b style={it.status === 'done' ? { textDecoration: 'line-through' } : undefined}>{it.title || 'Untitled'}</b></div><p>{excerpt(it.body) || (task ? 'Task' : 'Empty note')}</p><button className="btn sm" onPointerDown={e => e.stopPropagation()} onClick={() => useUI.getState().open(it.id, it.type as 'note' | 'task')}>Open</button></>
  }
  return (
    <div className="cv" ref={box} onWheel={onWheel} tabIndex={0} onKeyDown={e => { if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof HTMLTextAreaElement)) del(); if (e.key === 'Escape') { setLinkFrom(null); setSel(null) } }}
      onPointerDown={e => { if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('cv-world')) { setSel(null); setLinkFrom(null); drag(e, (dx, dy) => setC(s => ({ ...s, view: { ...s.view, x: s.view.x + dx, y: s.view.y + dy } }))) } }}
      style={{ backgroundPosition: `${c.view.x}px ${c.view.y}px`, backgroundSize: `${24 * c.view.z}px ${24 * c.view.z}px` }}>
      <div className="cv-world" style={{ transform: `translate(${c.view.x}px,${c.view.y}px) scale(${c.view.z})` }}>
        <svg className="cv-edges" width="1" height="1" style={{ overflow: 'visible' }}>
          <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)" /></marker></defs>
          {c.edges.map(e => { const a = nodeOf(e.from), b = nodeOf(e.to); if (!a || !b) return null; const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2; const horiz = Math.abs(bx - ax) > Math.abs(by - ay); const sx = horiz ? (bx > ax ? a.x + a.w : a.x) : ax, sy = horiz ? ay : (by > ay ? a.y + a.h : a.y), tx = horiz ? (bx > ax ? b.x : b.x + b.w) : bx, ty = horiz ? by : (by > ay ? b.y : b.y + b.h)
            const d = horiz ? `M${sx} ${sy} C${(sx + tx) / 2} ${sy} ${(sx + tx) / 2} ${ty} ${tx} ${ty}` : `M${sx} ${sy} C${sx} ${(sy + ty) / 2} ${tx} ${(sy + ty) / 2} ${tx} ${ty}`
            return <g key={e.id}><path d={d} className="cv-edge" markerEnd="url(#ar)" /><path d={d} className="cv-hit" onClick={() => setC(s => ({ ...s, edges: s.edges.filter(x => x.id !== e.id) }))}><title>Click to remove connector</title></path></g> })}
        </svg>
        {c.nodes.map(n => <div key={n.id} className={'cv-n' + (sel === n.id ? ' on' : '') + (linkFrom === n.id ? ' link' : '') + (n.text != null ? ' sticky' : '')} style={{ left: n.x, top: n.y, width: n.w, minHeight: n.h }}
          onPointerDown={e => { e.stopPropagation(); click(n); if (!linkFrom) drag(e, (dx, dy) => setC(s => ({ ...s, nodes: s.nodes.map(m => m.id === n.id ? { ...m, x: m.x + dx / s.view.z, y: m.y + dy / s.view.z } : m) }))) }}>
          {body(n)}
          {sel === n.id && <div className="cv-tools" onPointerDown={e => e.stopPropagation()}><button className="iconbtn" title="Connect to another card" onClick={() => setLinkFrom(n.id)}><Link2 size={13} /></button><button className="iconbtn" title="Remove from canvas" onClick={del}><Trash2 size={13} /></button></div>}
        </div>)}
      </div>
      {!c.nodes.length && <div className="empty cv-empty"><div className="ic"><Maximize2 size={20} /></div><b>An empty canvas</b><span>Add cards that point at your notes, tasks and files, then connect them. Scroll to zoom, drag to pan.</span></div>}
      <div className="cv-bar" onPointerDown={e => e.stopPropagation()}>
        <button className="btn sm" onClick={() => setPick(p => !p)}><Plus size={13} />Card</button>
        <button className="btn sm" onClick={() => add({ text: '', h: 80 })}><StickyNote size={13} />Text</button>
        <span className="vr" /><button className="iconbtn" aria-label="Zoom out" onClick={() => zoom(1 / 1.2)}><Minus size={13} /></button><span className="muted">{Math.round(c.view.z * 100)}%</span><button className="iconbtn" aria-label="Zoom in" onClick={() => zoom(1.2)}><Plus size={13} /></button>
      </div>
      {linkFrom && <div className="cv-hint">Click the card to connect to · Esc to cancel</div>}
      {pick && <div className="cv-pick" onPointerDown={e => e.stopPropagation()}><div className="cv-pk-h"><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Find a note, task or file" /><button className="iconbtn" onClick={() => setPick(false)}><X size={13} /></button></div>
        {cand.map(x => <button key={x.k + x.id} onClick={() => add({ ref: { kind: x.k, id: x.id } })}><span>{x.label}</span><em>{x.sub}</em></button>)}{!cand.length && <span className="muted" style={{ padding: 10 }}>Nothing found</span>}</div>}
    </div>
  )
}
