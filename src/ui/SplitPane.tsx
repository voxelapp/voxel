import { useRef } from 'react'
import { Select } from './Controls'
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
        <Select value={split.kind} onChange={v => setSplit({ kind: v as any })} options={KINDS.filter(k => mainKind[view] !== k.v).map(k => ({ value: k.v, label: k.label }))} label="Pane content" />
        {split.kind === 'note' && <Select value={note?.id ?? ''} onChange={v => setSplit({ kind: 'note', id: v })} options={notes.map(n => ({ value: n.id, label: n.title || 'Untitled' }))} label="Note" />}
        {split.kind === 'file' && <Select value={file?.id ?? ''} onChange={v => setSplit({ kind: 'file', id: v })} options={files.map(f => ({ value: f.id, label: f.name }))} label="File" />}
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
