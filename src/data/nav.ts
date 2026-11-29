import { useEffect, useState } from 'react'
import { useUI } from '../store'
import { NavHistory } from './navhist'

type Place = { view: string; sel: string | null; fileSel: string | null; reader: string | null; deckSel: string | null }
const here = (): Place => { const s = useUI.getState(); return { view: s.view, sel: s.sel, fileSel: s.reader ? s.fileSel : s.view === 'files' ? s.fileSel : null, reader: s.reader, deckSel: s.view === 'cards' ? s.deckSel : null } }
const hist = new NavHistory<Place>(p => JSON.stringify(p))
let restoring = false, started = false, cur: Place | null = null
const subs = new Set<() => void>(); const ping = () => subs.forEach(f => f())

export function startNav() {
  if (started) return; started = true
  cur = here(); hist.visit(cur)
  useUI.subscribe(() => { if (restoring) return; const b = [hist.canBack, hist.canForward]; visit(); if (b[0] !== hist.canBack || b[1] !== hist.canForward) ping() })
}
// a view picking its own first item (null to something, same view) is not a new place: it refines the current one
function visit() {
  const n = here(); const c = cur
  const auto = !!c && c.view === n.view && c.reader === n.reader && c.deckSel === n.deckSel && (c.sel === null || c.fileSel === null) && (c.sel === n.sel || c.sel === null) && (c.fileSel === n.fileSel || c.fileSel === null)
  if (auto && hist.size) { hist.replace(n); cur = n; return }
  cur = n; hist.visit(n)
}
function go(p: Place | null) {
  if (!p) return
  restoring = true
  try { useUI.setState({ view: p.view as any, sel: p.sel, reader: p.reader, deckSel: p.deckSel, ...(p.fileSel ? { fileSel: p.fileSel } : {}), studying: false }) } finally { restoring = false }
  cur = p; ping()
}
export const navBack = () => go(hist.back())
export const navForward = () => go(hist.forward())
export function useNavState() {
  const [, set] = useState(0)
  useEffect(() => { const f = () => set(n => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  return { canBack: hist.canBack, canForward: hist.canForward }
}
const editable = (t: EventTarget | null) => { const e = t as HTMLElement | null; return !!e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.isContentEditable) }
export function installNavKeys() {
  window.addEventListener('keydown', e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !editable(e.target)) { e.preventDefault(); e.key === 'ArrowLeft' ? navBack() : navForward() }
    else if (e.key === 'BrowserBack') { e.preventDefault(); navBack() } else if (e.key === 'BrowserForward') { e.preventDefault(); navForward() }
  }, true)
  window.addEventListener('mouseup', e => { if (e.button === 3) { e.preventDefault(); navBack() } else if (e.button === 4) { e.preventDefault(); navForward() } }, true)
}
