import { useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, X, Send, Settings as SettingsIcon, FileText, Paperclip, CheckSquare } from 'lucide-react'
import { aiCfg, aiChat, aiReady, type Msg } from '../data/ai'
import { fuzzy } from '../data/fuzzy'
import { searchAll } from '../data/embed'
import { createDeck, addNote } from '../data/cards'
import { useData } from '../ctx'
import { Repos } from '../data/repo'
import { useUI } from '../store'
import { sharedDb } from '../data/repo'
import { planOpen } from '../data/openfile'
import { fail } from '../data/diag'

export type AiMode = 'ask' | 'sum' | 'task' | 'cards'
interface Src { kind: 'note' | 'pdf' | 'task'; id: string; title: string; text: string; fileId?: string; page?: number }

const SYS = 'You are Ask Voxel, the assistant inside the Voxel study app. Answer from the sources provided. Cite sources inline like [1], [2] right after the sentence they support. If the sources do not cover the question, say so in one line, then answer briefly from general knowledge. Keep answers tight and plain.'

export function AskAI({ repos, mode, query, onClose }: { repos: Repos; mode: AiMode; query: string; onClose: () => void }) {
  const { items } = useData(); const wingId = useUI(s => s.wingId); const sel = useUI(s => s.sel)
  const [q, setQ] = useState(query)
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [out, setOut] = useState(''); const [srcs, setSrcs] = useState<Src[]>([])
  const [made, setMade] = useState(''); const boxRef = useRef<HTMLDivElement>(null)
  const note = useMemo(() => items.find(i => i.id === sel && i.type === 'note' && !i.deletedAt) || items.filter(i => i.type === 'note' && !i.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt)[0], [items, sel])
  const hasKey = aiReady(); const cfg = aiCfg()
  const titles: Record<AiMode, string> = { ask: 'Ask Voxel', sum: 'Summarize this note', task: 'Make tasks from this note', cards: 'Make flashcards from this note' }

  async function openSrc(s: Src) {
    onClose()
    if (s.kind === 'pdf' && s.fileId) {
      localStorage.setItem('voxel-pg:' + s.fileId, String(s.page || 1)); localStorage.setItem('voxel-hl:' + s.fileId, s.text.split(/\s+/).slice(0, 5).join(' '))
      try { const f = await sharedDb.files.get(s.fileId); const p = planOpen(f); if (!p.ok) return fail(p.why); const ui = useUI.getState(); if (p.how === 'reader') ui.openReader(s.fileId); else { ui.openFile(s.fileId); useUI.setState({ lookFor: s.fileId }) } } catch (e) { fail("Couldn't open that file", e) }
    } else {
      const it = items.find(i => i.id === s.id); if (it) useUI.setState({ sel: it.id, view: it.type === 'task' ? 'tasks' : 'notes' })
    }
  }

  async function runAsk(question: string) {
    const t = question.trim(); if (!t || busy) return
    setBusy(true); setErr(''); setOut(''); setSrcs([])
    try {
      const notes = items.filter(i => i.type === 'note' && !i.deletedAt && i.body)
        .map(i => ({ i, sc: Math.max(fuzzy(t, i.title) * 2, fuzzy(t, i.body)) })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 4)
        .map(x => ({ kind: 'note' as const, id: x.i.id, title: x.i.title, text: x.i.body.slice(0, 1400) }))
      const tasks = items.filter(i => i.type === 'task' && !i.deletedAt)
        .map(i => ({ i, sc: fuzzy(t, i.title + ' ' + (i.body || '')) })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 3)
        .map(x => ({ kind: 'task' as const, id: x.i.id, title: x.i.title, text: (x.i.body || '').slice(0, 500) || 'No details' }))
      const pdfHits = await searchAll(t, 4).catch(() => [])
      const pdfs = pdfHits.map(h => ({ kind: 'pdf' as const, id: 'pg-' + h.fileId + '-' + h.page, title: h.name.replace(/\.pdf$/i, '') + ' · p.' + h.page, text: h.text.slice(0, 900), fileId: h.fileId, page: h.page }))
      const all: Src[] = [...notes, ...pdfs, ...tasks]
      const body = all.map((s, n) => `[${n + 1}] ${s.kind.toUpperCase()} "${s.title}"\n${s.text}`).join('\n\n')
      const msgs: Msg[] = [{ role: 'system', content: SYS }, { role: 'user', content: (all.length ? 'Sources:\n' + body + '\n\n' : 'No matching sources were found in the app.\n\n') + 'Question: ' + t }]
      setOut(await aiChat(msgs)); setSrcs(all)
    } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong') }
    setBusy(false)
  }

  async function runNote(m: 'sum' | 'task' | 'cards') {
    if (!note || busy) return
    setBusy(true); setErr(''); setOut(''); setMade('')
    try {
      const text = note.body.slice(0, 6000)
      if (m === 'sum') {
        setOut(await aiChat([{ role: 'system', content: 'Summarize the note in a short paragraph plus up to 6 bullets. Plain wording, no fluff.' }, { role: 'user', content: `Note "${note.title}":\n${text}` }], 900))
      } else if (m === 'task') {
        const r = await aiChat([{ role: 'system', content: 'Turn the note into concrete study tasks. Output one task per line, nothing else: no numbers, no dashes, no headings. Max 8 lines. Each line an imperative under 12 words.' }, { role: 'user', content: `Note "${note.title}":\n${text}` }], 600)
        const lines = r.split('\n').map(x => x.replace(/^[\s\-*•\d.)\]]+/, '').trim()).filter(x => x.length > 2 && x.length < 120).slice(0, 8)
        for (const title of lines) await repos.items.create({ type: 'task', title, wingId, body: 'From note: ' + note.title })
        setMade(lines.length ? `Made ${lines.length} task${lines.length > 1 ? 's' : ''} from "${note.title}".` : 'The model returned nothing usable.')
        if (lines.length) setOut(lines.map(x => '· ' + x).join('\n'))
      } else {
        const r = await aiChat([{ role: 'system', content: 'Make flashcards from the note. Output one card per line as: question => answer. Max 10 lines, nothing else.' }, { role: 'user', content: `Note "${note.title}":\n${text}` }], 900)
        const pairs = r.split('\n').map(x => x.split('=>').map(y => y.trim())).filter(p => p.length === 2 && p[0].length > 3 && p[1].length > 0).slice(0, 10)
        if (pairs.length) { const d = await createDeck(note.title, wingId); for (const [f, b] of pairs) await addNote(d.id, 'basic', f, b); setMade(`Made ${pairs.length} card${pairs.length > 1 ? 's' : ''} in a new deck "${d.name}".`); setOut(pairs.map(([f, b]) => `Q ${f}\nA ${b}`).join('\n\n')) }
        else setMade('The model returned no usable cards.')
      }
    } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong') }
    setBusy(false)
  }

  useEffect(() => { if (hasKey && mode !== 'ask') void runNote(mode) }, [])
  useEffect(() => { boxRef.current?.scrollTo(0, boxRef.current.scrollHeight) }, [out, err, made])

  return (
    <div className="dlg-bg" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="dlg ai-dlg" role="dialog" aria-label={titles[mode]}>
        <div className="ai-top"><span className="ai-ic"><Sparkles size={15} /></span><b>{titles[mode]}</b>
          {mode !== 'ask' && note && <span className="muted ai-note">{note.title}</span>}
          <button className="iconbtn ai-x" aria-label="Close" onClick={onClose}><X size={15} /></button></div>
        {!hasKey ? <div className="ai-setup">
          <p>Ask Voxel needs your own API key. It stays on this device: it never syncs and never leaves except to the provider you choose.</p>
          <p className="muted">Current provider: {cfg.provider === 'opencode' ? 'OpenCode Go' : 'OpenAI-compatible endpoint'}. Paste the key in Settings to switch this on.</p>
          <button className="btn primary" onClick={() => { onClose(); useUI.getState().setAgentsOpen(true) }}><SettingsIcon size={14} />Open AI settings</button>
        </div> : <>
        <div className="ai-body" ref={boxRef}>
          {mode === 'ask' && !out && !busy && !err && <div className="muted ai-empty">Ask across your notes, PDF pages and tasks. Answers cite the sources they used.</div>}
          {err && <div className="ai-err">{err}</div>}
          {made && <div className="ai-made">{made}</div>}
          {out && <div className="ai-out">{out.split('\n').map((l, i) => <p key={i}>{l || ' '}</p>)}</div>}
          {busy && <div className="muted ai-empty">Thinking…</div>}
          {srcs.length > 0 && <div className="ai-srcs">{srcs.map((s, n) => <button key={s.id} className="ai-src" onClick={() => void openSrc(s)}>{s.kind === 'note' ? <FileText size={12} /> : s.kind === 'pdf' ? <Paperclip size={12} /> : <CheckSquare size={12} />}[{n + 1}] {s.title}</button>)}</div>}
        </div>
        {mode === 'ask' && <div className="ai-in">
          <input value={q} placeholder="Ask anything…" autoFocus onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void runAsk(q) }} />
          <button className="btn primary" disabled={busy || !q.trim()} onClick={() => void runAsk(q)}><Send size={14} />Ask</button>
        </div>}
        {mode !== 'ask' && !busy && <div className="ai-in"><span className="muted" style={{ flex: 1 }}>{err ? 'You can try again.' : ''}</span><button className="btn" onClick={() => void runNote(mode)}>Run again</button></div>}
        </>}
      </div>
    </div>
  )
}
