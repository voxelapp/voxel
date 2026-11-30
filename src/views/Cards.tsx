import { BRAND } from '../brand'
import { NumberField } from '../ui/Controls'
import { askConfirm } from '../ui/Ask'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Layers, Play, Settings2, Trash2, Pencil, X, ArrowLeft, Undo2 } from 'lucide-react'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { useUI } from '../store'
import { useData, inScope } from '../ctx'
import { Card, CardKind, Deck, addNote, buildQueue, createDeck, deleteDeck, deleteNote, editNote, gradeCard, stats, undoGrade, updateDeck, useCards, useDecks, useReviews } from '../data/cards'
import { DEFAULT_CONF, Grade, clozeNums, preview, renderCloze, fmtIn, DAY } from '../data/srs'

const md = (t: string) => DOMPurify.sanitize(marked.parseInline(t || '', { async: false, breaks: true }) as string, { ADD_ATTR: ['class'] })
export const side = (c: Pick<Card, 'kind' | 'ord' | 'front' | 'back'>, reveal: boolean): string => {
  if (c.kind === 'cloze') return md(renderCloze(c.front, c.ord, reveal)) + (reveal && c.back ? `<div class="cx-extra">${md(c.back)}</div>` : '')
  const [q, a] = c.kind === 'reversed' && c.ord === 1 ? [c.back, c.front] : [c.front, c.back]
  return reveal ? `<div class="cx-q">${md(q)}</div><hr/>${md(a)}` : md(q)
}
const KINDS: { v: CardKind; l: string }[] = [{ v: 'basic', l: 'Basic' }, { v: 'reversed', l: 'Basic + reversed' }, { v: 'cloze', l: 'Cloze' }]

export function CardsView() {
  const { deckSel, studying } = useUI(); const decks = useDecks()
  const deck = decks.find(d => d.id === deckSel)
  if (deck && studying) return <Study key={deck.id} deck={deck} />
  if (deck) return <DeckPage deck={deck} />
  return <DeckList />
}

function DeckList() {
  const { wing } = useData(); const decks = useDecks().filter(d => inScope(d.wingId, wing.id) || d.wingId == null); const cards = useCards(); const reviews = useReviews()
  const st = useMemo(() => stats(cards, reviews), [cards, reviews]); const [name, setName] = useState<string | null>(null)
  const max = Math.max(1, ...st.forecast); const open = useUI.getState().openDeck
  const rows = decks.map(d => { const cs = cards.filter(c => c.deckId === d.id); const rv = reviews.filter(r => r.deckId === d.id); return { d, n: cs.length, q: buildQueue(cs, rv, d.conf) } })
  const create = async () => { if (name === null) return; const d = await createDeck(name || 'New deck', wing.id); setName(null); open(d.id) }
  return <div className="view cards">
    <header className="head"><div><h1>Flashcards</h1><div className="sub">Spaced repetition · {wing.name}</div></div>
      <div className="act"><button className="btn primary sm" onClick={() => setName('')}><Plus size={14} />New deck</button></div></header>
    <div className="scroll">
      {name !== null && <div className="deck-new"><input autoFocus value={name} placeholder="Deck name, e.g. Organic chemistry" onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') create(); if (e.key === 'Escape') setName(null) }} /><button className="btn primary sm" onClick={create}>Create</button><button className="btn quiet sm" onClick={() => setName(null)}>Cancel</button></div>}
      {!rows.length && name === null ? <div className="empty big"><Layers size={26} /><b>Remember what you study</b><span>Make a deck, add a few cards, and {BRAND.name} schedules each one for the day you are about to forget it. Ten minutes a day is enough.</span><button className="btn primary" onClick={() => setName('')}><Plus size={14} />Create your first deck</button></div> : <>
        <div className="cd-stats">
          <div><span className="eyebrow">Due today</span><b>{rows.reduce((a, r) => a + r.q.queue.length, 0)}</b></div>
          <div><span className="eyebrow">Reviewed today</span><b>{st.today}</b></div>
          <div><span className="eyebrow">Retention · 30d</span><b>{st.retention == null ? '–' : st.retention + '%'}</b></div>
          <div className="fc"><span className="eyebrow">Next 7 days</span><div className="bars">{st.forecast.map((n, i) => <i key={i} title={n + ' due'} style={{ height: 4 + (n / max) * 26 }} className={i === 0 ? 'now' : ''} />)}</div></div>
        </div>
        <div className="deck-list">{rows.map(({ d, n, q }) => <div key={d.id} className="deck-row" onClick={() => open(d.id)}>
          <div className="dn"><b>{d.name}</b><span className="muted">{n} card{n === 1 ? '' : 's'}</span></div>
          <div className="dc"><span className={q.counts.new ? 'n' : 'z'} title="New">{q.counts.new}</span><span className={q.counts.learn ? 'l' : 'z'} title="Learning">{q.counts.learn}</span><span className={q.counts.due ? 'd' : 'z'} title="To review">{q.counts.due}</span></div>
          <button className="btn sm" disabled={!q.queue.length} onClick={e => { e.stopPropagation(); open(d.id, true) }}><Play size={13} />Study</button></div>)}</div>
        <div className="legend muted"><span className="n">New</span><span className="l">Learning</span><span className="d">Review</span></div></>}
    </div></div>
}

function Editor({ deck, edit, onDone }: { deck: Deck; edit?: Card | null; onDone: () => void }) {
  const [kind, setKind] = useState<CardKind>(edit?.kind ?? 'basic'); const [f, setF] = useState(edit?.front ?? ''); const [b, setB] = useState(edit?.back ?? ''); const fr = useRef<HTMLTextAreaElement>(null)
  const [added, setAdded] = useState(0)
  const ok = f.trim() && (kind === 'cloze' ? clozeNums(f).length > 0 : b.trim())
  const save = async () => {
    if (!ok) return
    if (edit) { await editNote(edit.noteId, kind, f, b); onDone(); return }
    await addNote(deck.id, kind, f, b); setF(''); setB(''); setAdded(a => a + 1); fr.current?.focus()
  }
  const cloze = () => { const t = fr.current; if (!t) return; const n = Math.max(0, ...clozeNums(f)) + 1; const s = t.selectionStart, e = t.selectionEnd; if (s === e) return; setF(f.slice(0, s) + `{{c${n}::` + f.slice(s, e) + '}}' + f.slice(e)) }
  const prev = { kind, ord: kind === 'cloze' ? clozeNums(f)[0] ?? 1 : 0, front: f, back: b }
  return <div className="ced">
    <div className="ced-h"><div className="seg">{KINDS.map(k => <button key={k.v} className={kind === k.v ? 'on' : ''} onClick={() => setKind(k.v)}>{k.l}</button>)}</div>{added > 0 && <span className="muted">{added} added</span>}</div>
    <label className="fld"><span>{kind === 'cloze' ? 'Text' : 'Front'}</span><textarea ref={fr} autoFocus rows={kind === 'cloze' ? 4 : 3} value={f} onChange={e => setF(e.target.value)} placeholder={kind === 'cloze' ? 'The {{c1::mitochondria}} produces {{c2::ATP}}.' : 'Question'} onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') save(); if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c' && kind === 'cloze') { e.preventDefault(); cloze() } }} /></label>
    {kind === 'cloze' && <div className="muted small">Select text and press <kbd>Ctrl</kbd><kbd>Shift</kbd><kbd>C</kbd> or <button className="linkbtn" onClick={cloze}>make cloze</button>. Optional hint: {'{{c1::answer::hint}}'}</div>}
    <label className="fld"><span>{kind === 'cloze' ? 'Extra (optional)' : 'Back'}</span><textarea rows={3} value={b} onChange={e => setB(e.target.value)} placeholder={kind === 'cloze' ? 'Shown with the answer' : 'Answer'} onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') save() }} /></label>
    {f.trim() && <div className="ced-pv"><span className="eyebrow">Preview</span><div className="cx-body sm" dangerouslySetInnerHTML={{ __html: side(prev, kind === 'cloze' ? false : false) }} /><div className="cx-body sm ans" dangerouslySetInnerHTML={{ __html: side(prev, true) }} /></div>}
    <div className="dlg-a"><span className="muted small">Ctrl Enter to {edit ? 'save' : 'add'}</span><span style={{ flex: 1 }} /><button className="btn quiet sm" onClick={onDone}>{edit ? 'Cancel' : 'Done'}</button><button className="btn primary sm" disabled={!ok} onClick={save}>{edit ? 'Save' : 'Add card'}</button></div>
  </div>
}

function DeckPage({ deck }: { deck: Deck }) {
  const open = useUI.getState().openDeck; const cards = useCards().filter(c => c.deckId === deck.id); const reviews = useReviews().filter(r => r.deckId === deck.id)
  const [ed, setEd] = useState<'new' | Card | null>(null); const [cfg, setCfg] = useState(false); const [nm, setNm] = useState(deck.name)
  useEffect(() => setNm(deck.name), [deck.id])
  const q = buildQueue(cards, reviews, deck.conf); const notes = [...new Map(cards.sort((a, b) => a.createdAt - b.createdAt).map(c => [c.noteId, c])).values()].reverse()
  const setConf = (p: Partial<typeof DEFAULT_CONF>) => updateDeck(deck.id, { conf: { ...deck.conf, ...p } })
  const num = (k: 'newPerDay' | 'reviewCap', lbl: string) => <label className="fld inl"><span>{lbl}</span><NumberField min={0} max={9999} value={deck.conf[k]} onChange={v => setConf({ [k]: Math.max(0, +v || 0) })} label={lbl} /></label>
  return <div className="view cards">
    <header className="head"><button className="iconbtn" aria-label="Back to decks" onClick={() => open(null)}><ArrowLeft size={16} /></button>
      <div style={{ minWidth: 0 }}><input className="deck-title" value={nm} onChange={e => setNm(e.target.value)} onBlur={() => nm.trim() && nm !== deck.name && updateDeck(deck.id, { name: nm.trim() })} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} /><div className="sub">{cards.length} cards · {q.counts.new} new · {q.counts.learn} learning · {q.counts.due} to review today</div></div>
      <div className="act"><button className="iconbtn" aria-label="Deck settings" title="Deck settings" onClick={() => setCfg(!cfg)}><Settings2 size={16} /></button>
        <button className="iconbtn" aria-label="Delete deck" title="Delete deck" onClick={async () => { if (await askConfirm('Delete this deck and all its cards?')) { deleteDeck(deck.id); open(null) } }}><Trash2 size={16} /></button>
        <button className="btn sm" onClick={() => setEd('new')}><Plus size={14} />Add cards</button>
        <button className="btn primary sm" disabled={!q.queue.length} onClick={() => open(deck.id, true)}><Play size={13} />Study{q.queue.length ? ' · ' + q.queue.length : ''}</button></div></header>
    <div className="scroll">
      {cfg && <div className="cfg"><div className="cfg-g">{num('newPerDay', 'New cards per day')}{num('reviewCap', 'Maximum reviews per day')}
        <label className="fld inl"><span>Learning steps (minutes)</span><input defaultValue={deck.conf.steps.join(' ')} onBlur={e => { const v = e.target.value.split(/[\s,]+/).map(Number).filter(n => n > 0); if (v.length) setConf({ steps: v }) }} /></label></div>
        <span className="muted small">Lapses relearn after {deck.conf.lapseSteps[0]} min. New cards graduate to {deck.conf.gradIvl} day, Easy jumps to {deck.conf.easyIvl}.</span></div>}
      {ed && <div className="ced-wrap"><Editor key={typeof ed === 'string' ? 'new' : ed.id} deck={deck} edit={typeof ed === 'string' ? null : ed} onDone={() => setEd(null)} /></div>}
      {!cards.length && !ed ? <div className="empty big"><Layers size={26} /><b>This deck is empty</b><span>Add a basic card (question and answer) or a cloze card to hide a word inside a sentence.</span><button className="btn primary" onClick={() => setEd('new')}><Plus size={14} />Add your first card</button></div>
        : <div className="note-list">{notes.map(c => { const sib = cards.filter(x => x.noteId === c.noteId); const due = Math.min(...sib.map(x => x.due)); return <div key={c.noteId} className="note-row">
          <div className="nt" dangerouslySetInnerHTML={{ __html: md(c.front.replace(/\{\{c\d+::(.*?)(?:::.*?)?\}\}/g, '$1')) }} /><span className="chip gray">{c.kind === 'basic' ? 'Basic' : c.kind === 'reversed' ? 'Reversed' : 'Cloze'}</span>
          <span className="muted nd">{sib.every(x => x.state === 'new') ? 'New' : due < Date.now() ? 'Due' : fmtIn(due - Date.now())}</span>
          <button className="iconbtn" aria-label="Edit card" onClick={() => setEd(c)}><Pencil size={14} /></button><button className="iconbtn" aria-label="Delete card" onClick={() => deleteNote(c.noteId)}><Trash2 size={14} /></button></div> })}</div>}
    </div></div>
}

function Study({ deck }: { deck: Deck }) {
  const open = useUI.getState().openDeck; const all = useCards(); const reviews = useReviews()
  const [queue, setQueue] = useState<Card[] | null>(null); const [i, setI] = useState(0); const [show, setShow] = useState(false); const [done, setDone] = useState(0); const [undo, setUndo] = useState<Card | null>(null); const total = useRef(0)
  useEffect(() => { if (!queue && all.some(c => c.deckId === deck.id)) { const q = buildQueue(all.filter(c => c.deckId === deck.id), reviews.filter(r => r.deckId === deck.id), deck.conf).queue; setQueue(q); total.current = q.length } }, [all, reviews])
  // A deck with no cards at all never satisfies the guard above: give the tables a moment to load, then show the empty state instead of a blank view.
  useEffect(() => { if (queue) return; const t = setTimeout(() => { if (!all.some(c => c.deckId === deck.id)) setQueue([]) }, 800); return () => clearTimeout(t) }, [queue, all, deck.id])
  const cur = queue?.[i]; const now = Date.now()
  const grade = async (g: Grade) => {
    if (!cur || !queue) return; setUndo(cur); const n = await gradeCard(cur, g, deck.conf)
    const nq = [...queue]; nq[i] = n; if (n.state === 'learn' || n.state === 'relearn') nq.push(n)
    setQueue(nq); setI(i + 1); setShow(false); setDone(d => d + 1)
  }
  const back = async () => { if (!undo || !queue || i === 0) return; await undoGrade(undo); const nq = [...queue]; nq[i - 1] = undo; if (queue[queue.length - 1]?.id === undo.id && queue.length > total.current && queue.length - 1 >= i) nq.pop(); setQueue(nq); setI(i - 1); setShow(false); setUndo(null); setDone(d => d - 1) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape') { open(deck.id); return }
      if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey || !e.shiftKey)) { back(); return }
      if (!cur) return
      if (!show && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); setShow(true) }
      else if (show && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); grade(3) }
      else if (show && /^[1-4]$/.test(e.key)) grade(+e.key as Grade)
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  if (!queue) return <div className="view cards study"><div className="fin"><Layers size={26} /><b>Loading cards</b></div></div>
  if (!cur) return <div className="view cards study"><div className="fin"><Layers size={26} /><b>{done ? 'Session complete' : total.current === 0 && !all.some(c => c.deckId === deck.id) ? 'No cards in this deck' : 'Nothing due'}</b><span>{done ? `You reviewed ${done} card${done === 1 ? '' : 's'}. Come back tomorrow, the schedule will have ready the ones you are about to forget.` : 'All caught up for today.'}</span><div className="dlg-a"><button className="btn primary" onClick={() => open(deck.id)}>Back to deck</button></div></div></div>
  const pv = preview(cur, now, deck.conf); const left = queue.length - i
  return <div className="view cards study">
    <div className="st-top"><button className="iconbtn" aria-label="End session" onClick={() => open(deck.id)}><X size={16} /></button><span className="muted">{deck.name}</span>
      <div className="st-prog"><i style={{ width: Math.min(100, done / Math.max(1, done + left) * 100) + '%' }} /></div><span className="muted">{left} left</span>
      <button className="iconbtn" aria-label="Undo" title="Undo (Z)" disabled={!undo} onClick={back}><Undo2 size={15} /></button></div>
    <div className="st-body" onClick={() => !show && setShow(true)}><div className="st-card"><span className="st-state">{cur.state === 'new' ? 'New' : cur.state === 'review' ? 'Review' : 'Learning'}</span>
      <div className="cx-body" dangerouslySetInnerHTML={{ __html: side(cur, show) }} /></div></div>
    <div className="st-foot">{!show ? <button className="btn primary big" onClick={() => setShow(true)}>Show answer<kbd>Space</kbd></button>
      : <div className="grades">{(['Again', 'Hard', 'Good', 'Easy'] as const).map((l, k) => <button key={l} className={'g g' + (k + 1)} onClick={() => grade((k + 1) as Grade)}><span>{pv[k]}</span><b>{l}</b><kbd>{k + 1}</kbd></button>)}</div>}</div>
  </div>
}
