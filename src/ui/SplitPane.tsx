import { useRef } from 'react'
import { X } from 'lucide-react'
import { useUI, SplitSpec } from '../store'
import { useData } from '../ctx'
import { useFiles } from '../data/files'
import { Editor } from '../views/Editor'
import { Preview } from '../views/Files'
import { Lists } from '../views/Lists'
import { CalendarView } from '../views/Calendar'
import { Focus } from '../views/Focus'

const KINDS: { v: SplitSpec['kind']; label: string }[] = [{ v: 'note', label: 'Note' }, { v: 'file', label: 'File / PDF' }, { v: 'tasks', label: 'Tasks' }, { v: 'calendar', label: 'Calendar' }, { v: 'focus', label: 'Focus' }]

/* Second pane, workspace-level: hosts a note, a file/PDF, or another module next to whatever the main pane shows. */
export function SplitPane() {
  const { split, setSplit, splitW, setSplitW, view } = useUI(); const { items } = useData(); const files = useFiles(); const ref = useRef<HTMLDivElement>(null)
  if (!split) return null
  const notes = items.filter(i => !i.deletedAt && i.type === 'note')
  const note = notes.find(n => n.id === split.id) ?? notes[0]; const file = files.find(f => f.id === split.id) ?? files[files.length > 1 ? 1 : 0]
  const drag = (e: React.PointerEvent) => {
    const host = ref.current!.parentElement!, r = host.getBoundingClientRect(); (e.target as HTMLElement).setPointerCapture(e.pointerId)
    const mv = (ev: PointerEvent) => setSplitW(Math.min(.75, Math.max(.25, (ev.clientX - r.left) / r.width)))
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
  }
  const mainKind: Record<string, SplitSpec['kind'] | undefined> = { tasks: 'tasks', calendar: 'calendar', focus: 'focus' }
  return <>
    <div className="split-div" role="separator" aria-orientation="vertical" onPointerDown={drag} onDoubleClick={() => setSplitW(.5)} />
    <div className="pane-b" ref={ref}>
      <div className="sp-h">
        <select value={split.kind} onChange={e => setSplit({ kind: e.target.value as any })} aria-label="Pane content">{KINDS.map(k => <option key={k.v} value={k.v} disabled={mainKind[view] === k.v}>{k.label}</option>)}</select>
        {split.kind === 'note' && <select value={note?.id ?? ''} onChange={e => setSplit({ kind: 'note', id: e.target.value })} aria-label="Note">{notes.map(n => <option key={n.id} value={n.id}>{n.title || 'Untitled'}</option>)}</select>}
        {split.kind === 'file' && <select value={file?.id ?? ''} onChange={e => setSplit({ kind: 'file', id: e.target.value })} aria-label="File">{files.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select>}
        <span style={{ flex: 1 }} /><button className="iconbtn" aria-label="Close split" title="Close split (Ctrl+\)" onClick={() => setSplit(null)}><X size={15} /></button></div>
      <div className="sp-b">
        {split.kind === 'note' && (note ? <Editor key={note.id} item={note} /> : <div className="empty"><b>No notes yet</b></div>)}
        {split.kind === 'file' && (file ? <Preview key={file.id} f={file} /> : <div className="empty"><b>No files yet</b><span>Add a PDF in Files.</span></div>)}
        {split.kind === 'tasks' && <Lists kind="task" />}
        {split.kind === 'calendar' && <CalendarView />}
        {split.kind === 'focus' && <Focus />}
      </div>
    </div>
  </>
}
