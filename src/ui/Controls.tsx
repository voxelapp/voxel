import { createPortal } from 'react-dom'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, ReactNode } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, CalendarDays } from 'lucide-react'

/** Popover anchored under a trigger, closes on outside click or Escape. */
function usePop(open: boolean, close: () => void, anchor: React.RefObject<HTMLElement | null>) {
  const [pos, setPos] = useState<{ left: number; top: number; minWidth: number; up: boolean } | null>(null)
  useLayoutEffect(() => {
    if (!open || !anchor.current) return
    const r = anchor.current.getBoundingClientRect()
    const up = window.innerHeight - r.bottom < 280 && r.top > 280
    setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - Math.max(r.width, 360) - 12)), top: up ? r.top - 6 : r.bottom + 6, minWidth: r.width, up })
  }, [open, anchor])
  useEffect(() => {
    if (!open) return
    const dn = (e: MouseEvent) => { const t = e.target as Node; if (!anchor.current?.contains(t) && !(t as HTMLElement).closest?.('.ctl-pop')) close() }
    const kd = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
    document.addEventListener('mousedown', dn, true); document.addEventListener('keydown', kd, true)
    window.addEventListener('resize', close)
    return () => { document.removeEventListener('mousedown', dn, true); document.removeEventListener('keydown', kd, true); window.removeEventListener('resize', close) }
  }, [open, close, anchor])
  return pos
}

export type Opt = { value: string; label: ReactNode; text?: string; group?: string }
const optText = (o: Opt) => o.text ?? (typeof o.label === 'string' ? o.label : String(o.value))

export function Select({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: Opt[]; label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [q, setQ] = useState('')
  const btn = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const pos = usePop(open, () => setOpen(false), btn)
  const cur = options.find(o => o.value === value) ?? options[0]
  const searchable = options.length > 8
  const shown = q.trim() ? options.filter(o => optText(o).toLowerCase().includes(q.trim().toLowerCase())) : options
  const pick = (v: string) => { onChange(v); setOpen(false); btn.current?.focus() }
  const openIt = () => { setQ(''); setHi(Math.max(0, options.findIndex(o => o.value === value))); setOpen(true) }
  useEffect(() => { if (open) listRef.current?.querySelector('.hi')?.scrollIntoView({ block: 'nearest' }) }, [hi, open])
  const key = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openIt(); return }
    if (!open) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(shown.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)) }
    else if (e.key === 'Enter' || (e.key === ' ' && !searchable)) { e.preventDefault(); if (shown[hi]) pick(shown[hi].value) }
    else if (e.key === 'Tab') setOpen(false)
  }
  let last: string | undefined
  return <>
    <button ref={btn} type="button" className={'ctl-sel ' + (className || '')} aria-haspopup="listbox" aria-expanded={open} aria-label={label} title={cur ? optText(cur) : undefined} onClick={() => open ? setOpen(false) : openIt()} onKeyDown={key}>
      <span className="ctl-v">{cur?.label}</span><ChevronDown size={14} className="ctl-chev" />
    </button>
    {open && pos && createPortal(<div className="ctl-pop ctl-lw" style={{ left: pos.left, minWidth: Math.max(pos.minWidth, 160), ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }) }}>
      {searchable && <input className="ctl-q" ref={el => { el?.focus({ preventScroll: true }) }} placeholder="Search" aria-label="Search options" value={q} onChange={e => { setQ(e.target.value); setHi(0) }} onKeyDown={key} />}
      <div className="ctl-list" role="listbox" ref={listRef}>
        {shown.map((o, i) => { const g = o.group !== last ? o.group : undefined; last = o.group
          return <Fragment key={o.value}>{g && <div className="ctl-grp">{g}</div>}
            <button type="button" role="option" aria-selected={o.value === value} title={optText(o)} className={'ctl-opt' + (i === hi ? ' hi' : '') + (o.value === value ? ' sel' : '')} onMouseEnter={() => setHi(i)} onClick={() => pick(o.value)}>
              <span className="ctl-ot">{o.label}</span>{o.value === value && <Check size={14} />}</button></Fragment> })}
        {!shown.length && <div className="ctl-none">No matches</div>}
      </div>
    </div>, document.body)}
  </>
}

export function NumberField({ value, onChange, min = 0, max = 99999, step = 1, label, placeholder }: { value: string | number; onChange: (v: string) => void; min?: number; max?: number; step?: number; label?: string; placeholder?: string }) {
  const n = value === '' ? NaN : Number(value)
  const bump = (d: number) => { const b = Number.isFinite(n) ? n : (d > 0 ? min - step : min); onChange(String(Math.min(max, Math.max(min, b + d)))) }
  return <div className="ctl-num">
    <button type="button" tabIndex={-1} aria-label="Decrease" disabled={Number.isFinite(n) && n <= min} onClick={() => bump(-step)}><Minus size={13} /></button>
    <input inputMode="numeric" aria-label={label} placeholder={placeholder} value={value}
      onChange={e => { const v = e.target.value.replace(/[^\d.]/g, ''); onChange(v) }}
      onKeyDown={e => { if (e.key === 'ArrowUp') { e.preventDefault(); bump(step) } else if (e.key === 'ArrowDown') { e.preventDefault(); bump(-step) } }} />
    <button type="button" tabIndex={-1} aria-label="Increase" disabled={Number.isFinite(n) && n >= max} onClick={() => bump(step)}><Plus size={13} /></button>
  </div>
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const parse = (s: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null }

export function DateField({ value, onChange, label, clearable }: { value: string; onChange: (v: string) => void; label?: string; clearable?: boolean }) {
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const pos = usePop(open, () => setOpen(false), btn)
  const sel = parse(value)
  const [view, setView] = useState(() => { const d = sel ?? new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  useEffect(() => { if (open) { const d = parse(value) ?? new Date(); setView(new Date(d.getFullYear(), d.getMonth(), 1)) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const first = (view.getDay() + 6) % 7 // Monday first
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const cells: (Date | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))]
  const today = iso(new Date())
  const pick = (d: Date) => { onChange(iso(d)); setOpen(false); btn.current?.focus() }
  return <>
    <button ref={btn} type="button" className="ctl-sel" aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
      <CalendarDays size={14} className="ctl-lead" /><span className="ctl-v">{sel ? sel.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Pick a date'}</span>
    </button>
    {open && pos && <div className="ctl-pop ctl-cal" role="dialog" aria-label="Choose a date" style={{ left: pos.left, ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }) }}>
      <div className="cal-h"><button type="button" aria-label="Previous month" onClick={() => setView(v => new Date(v.getFullYear(), v.getMonth() - 1, 1))}><ChevronLeft size={15} /></button>
        <b>{MONTHS[view.getMonth()]} {view.getFullYear()}</b>
        <button type="button" aria-label="Next month" onClick={() => setView(v => new Date(v.getFullYear(), v.getMonth() + 1, 1))}><ChevronRight size={15} /></button></div>
      <div className="cal-g cal-w">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="cal-g">{cells.map((d, i) => d ? <button type="button" key={i} className={(iso(d) === value ? 'sel ' : '') + (iso(d) === today ? 'today' : '')} onClick={() => pick(d)}>{d.getDate()}</button> : <span key={i} />)}</div>
      <div className="cal-f"><button type="button" onClick={() => pick(new Date())}>Today</button>{clearable && <button type="button" onClick={() => { onChange(''); setOpen(false) }}>Clear</button>}</div>
    </div>}
  </>
}

/** Text field with a real suggestion list: type to filter, arrows and Enter to pick, free text allowed. */
export function Combo({ value, onChange, options, placeholder, label, className }: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string; label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [typed, setTyped] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const pos = usePop(open, () => setOpen(false), box)
  const q = typed ? value.trim().toLowerCase() : ''
  const list = options.filter(o => !q || o.toLowerCase().includes(q))
  const fresh = value.trim() && !options.some(o => o.toLowerCase() === value.trim().toLowerCase())
  const rows = [...list.map(o => ({ v: o, add: false })), ...(fresh ? [{ v: value.trim(), add: true }] : [])]
  const pick = (v: string) => { onChange(v); setOpen(false); setTyped(false) }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) { setOpen(true); setHi(0) } else setHi(h => Math.min(rows.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); setHi(h => Math.max(0, h - 1)) }
    else if (e.key === 'Enter' && open && rows[hi]) { e.preventDefault(); pick(rows[hi].v) }
    else if (e.key === 'Tab') setOpen(false)
  }
  return <div ref={box} className={'ctl-combo ' + (className || '')}>
    <input className="sy-in" value={value} placeholder={placeholder} aria-label={label} role="combobox" aria-expanded={open} autoComplete="off"
      onChange={e => { onChange(e.target.value); setTyped(true); setHi(0); setOpen(true) }} onFocus={() => { setTyped(false); setHi(0); setOpen(true) }} onKeyDown={key} />
    <button type="button" tabIndex={-1} className="ctl-chev-b" aria-label="Show options" onMouseDown={e => e.preventDefault()} onClick={() => { setTyped(false); setHi(0); setOpen(o => !o) }}><ChevronDown size={14} /></button>
    {open && pos && rows.length > 0 && <div className="ctl-pop ctl-list" role="listbox" style={{ left: pos.left, minWidth: Math.max(pos.minWidth, 160), ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }) }}>
      {rows.map((r, i) => <button type="button" role="option" key={r.v + r.add} className={'ctl-opt' + (i === hi ? ' hi' : '')} onMouseDown={e => e.preventDefault()} onMouseEnter={() => setHi(i)} onClick={() => pick(r.v)}>
        <span>{r.add ? `Add "${r.v}"` : r.v}</span>{!r.add && r.v === value && <Check size={14} />}</button>)}
    </div>}
  </div>
}
