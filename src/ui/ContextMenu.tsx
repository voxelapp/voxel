import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useUI } from '../store'

export interface MenuItem { label: string; icon?: ReactNode; run?: () => void; danger?: boolean; sep?: boolean; head?: boolean; kbd?: string }
type Ev = { preventDefault(): void; stopPropagation(): void; clientX: number; clientY: number }

/** Open the app menu at the pointer. Call from an onContextMenu handler. */
export function showMenu(e: Ev, items: MenuItem[]) {
  e.preventDefault(); e.stopPropagation()
  window.dispatchEvent(new CustomEvent('vx-ctx', { detail: { x: e.clientX, y: e.clientY, items } }))
}

const isField = (t: EventTarget | null) => { const el = t as HTMLElement | null; return !!el?.closest?.('input,textarea,select,[contenteditable="true"],[contenteditable=""],.cm-editor,.ProseMirror') }

/** Blocks the browser menu everywhere except text fields, and shows a view menu on empty space. */
export function ContextMenuHost() {
  const [m, setM] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  useEffect(() => {
    const open = (e: Event) => setM((e as CustomEvent).detail)
    const guard = (e: MouseEvent) => {
      if (isField(e.target)) return
      if (e.defaultPrevented) return
      e.preventDefault()
      const view = useUI.getState().view
      const ov = (k: string) => () => window.dispatchEvent(new CustomEvent('vx-ov', { detail: k }))
      const go = (v: any) => () => useUI.getState().go(v)
      const items: MenuItem[] = [
        ...(view === 'notes' || view === 'home' ? [{ label: 'New note', kbd: 'Ctrl N', run: ov('cap') }] : []),
        ...(view === 'tasks' ? [{ label: 'New task', kbd: 'Ctrl N', run: ov('cap') }] : []),
        ...(!['notes', 'tasks', 'home'].includes(view) ? [{ label: 'Quick capture', kbd: 'Ctrl N', run: ov('cap') }] : []),
        { label: 'Search', kbd: 'Ctrl K', run: ov('cmd') }, { label: '', sep: true },
        { label: 'Home', run: go('home') }, { label: 'Notes', run: go('notes') }, { label: 'Tasks', run: go('tasks') }, { label: 'Calendar', run: go('calendar') }, { label: 'Files', run: go('files') },
        { label: '', sep: true }, { label: 'Settings', run: go('settings') }]
      setM({ x: e.clientX, y: e.clientY, items })
    }
    const close = () => setM(null)
    window.addEventListener('vx-ctx', open); document.addEventListener('contextmenu', guard); window.addEventListener('blur', close)
    return () => { window.removeEventListener('vx-ctx', open); document.removeEventListener('contextmenu', guard); window.removeEventListener('blur', close) }
  }, [])
  useLayoutEffect(() => {
    if (!m || !box.current) { setPos(null); return }
    const r = box.current.getBoundingClientRect()
    setPos({ x: Math.max(6, Math.min(m.x, window.innerWidth - r.width - 6)), y: Math.max(6, Math.min(m.y, window.innerHeight - r.height - 6)) })
  }, [m])
  useEffect(() => { if (!m) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setM(null) }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }, [m])
  if (!m) return null
  const close = () => setM(null)
  return <div className="ctxm-bg" onMouseDown={close} onContextMenu={e => { e.preventDefault(); close() }}>
    <div ref={box} className="ctxm" role="menu" style={{ left: (pos ?? m).x, top: (pos ?? m).y, visibility: pos ? 'visible' : 'hidden' }} onMouseDown={e => e.stopPropagation()}>
      {m.items.map((it, i) => it.sep ? <hr key={i} /> : it.head ? <div key={i} className="ctxm-h">{it.label}</div> : <button key={i} role="menuitem" className={it.danger ? 'danger' : ''} onClick={() => { close(); it.run?.() }}>{it.icon}<span>{it.label}</span>{it.kbd && <kbd>{it.kbd}</kbd>}</button>)}
    </div></div>
}
