import { useEffect, useRef, useState } from 'react'

// In-app replacements for confirm()/prompt(), plus a styled tooltip that takes over native title attributes.
type Req = { kind: 'confirm' | 'prompt'; msg: string; def?: string; ok?: string; resolve: (v: any) => void }
let push: ((r: Req) => void) | null = null
export const askConfirm = (msg: string, ok = 'Delete') => new Promise<boolean>(res => push ? push({ kind: 'confirm', msg, ok, resolve: res }) : res(false))
export const askText = (msg: string, def = '', ok = 'Save') => new Promise<string | null>(res => push ? push({ kind: 'prompt', msg, def, ok, resolve: res }) : res(null))

export function AskHost() {
  const [r, setR] = useState<Req | null>(null); const [v, setV] = useState(''); const inp = useRef<HTMLInputElement>(null)
  useEffect(() => { push = q => { setV(q.def ?? ''); setR(q) }; return () => { push = null } }, [])
  useEffect(() => { if (r?.kind === 'prompt') setTimeout(() => { inp.current?.focus(); inp.current?.select() }, 30) }, [r])
  const close = (val: any) => { r?.resolve(val); setR(null) }
  const tip = useTip()
  return <>
    {r && <div className="dlg-bg" onMouseDown={e => e.target === e.currentTarget && close(r.kind === 'confirm' ? false : null)} onKeyDown={e => { if (e.key === 'Escape') close(r.kind === 'confirm' ? false : null); if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) close(r.kind === 'confirm' ? true : v) }}>
      <div className="dlg ask" role="dialog"><div className="ask-b"><b>{r.msg}</b>{r.kind === 'prompt' && <input ref={inp} value={v} onChange={e => setV(e.target.value)} />}</div>
        <div className="dlg-a ask-a"><span style={{ flex: 1 }} /><button className="btn quiet sm" onClick={() => close(r.kind === 'confirm' ? false : null)}>Cancel</button><button autoFocus={r.kind === 'confirm'} className="btn primary sm" onClick={() => close(r.kind === 'confirm' ? true : v)}>{r.ok}</button></div></div></div>}
    {tip && <div className="tip" style={{ left: tip.x, top: tip.y }}>{tip.t}</div>}
  </>
}
function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; t: string } | null>(null)
  useEffect(() => {
    let timer: any
    const over = (e: PointerEvent) => {
      const el = (e.target as HTMLElement)?.closest?.('[title],[data-tip]') as HTMLElement | null
      if (!el) return
      if (el.hasAttribute('title')) { el.setAttribute('data-tip', el.getAttribute('title')!); el.removeAttribute('title') }
      const t = el.getAttribute('data-tip'); if (!t) return
      clearTimeout(timer); timer = setTimeout(() => { const r = el.getBoundingClientRect(); setTip({ t, x: Math.min(window.innerWidth - 160, Math.max(8, r.left + r.width / 2 - 40)), y: r.bottom + 8 }) }, 450)
      el.addEventListener('pointerleave', () => { clearTimeout(timer); setTip(null) }, { once: true })
    }
    const hide = () => { clearTimeout(timer); setTip(null) }
    document.addEventListener('pointerover', over); document.addEventListener('pointerdown', hide)
    return () => { document.removeEventListener('pointerover', over); document.removeEventListener('pointerdown', hide) }
  }, [])
  return tip
}
