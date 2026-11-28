import { useRef } from 'react'
import { Paperclip, FileText, Image as Img, Music2, File as F, X } from 'lucide-react'
import { addFiles, removeFile, useFiles, kind, size } from '../data/files'
import { useUI } from '../store'

export const FileIcon = ({ mime, s = 16 }: { mime: string; s?: number }) => { const k = kind(mime); return k === 'pdf' ? <FileText size={s} /> : k === 'image' ? <Img size={s} /> : k === 'audio' ? <Music2 size={s} /> : <F size={s} /> }

export function Attachments({ itemId, hint }: { itemId: string; hint?: string }) {
  const files = useFiles().filter(f => f.itemId === itemId); const input = useRef<HTMLInputElement>(null)
  return (
    <div className="attach">
      <div className="attach-h"><Paperclip size={14} /><span>Attachments{files.length ? ` · ${files.length}` : ''}</span>
        <button className="btn sm" style={{ marginLeft: 'auto' }} onClick={() => input.current?.click()}>Attach file</button>
        <input ref={input} type="file" multiple hidden onChange={e => { addFiles([...(e.target.files ?? [])], itemId); e.target.value = '' }} /></div>
      {files.length ? <div className="attach-l">{files.map(f => (
        <div className="afile" key={f.id} role="button" tabIndex={0} onClick={() => useUI.getState().openFile(f.id)} onKeyDown={e => e.key === 'Enter' && useUI.getState().openFile(f.id)}>
          <span className="ai"><FileIcon mime={f.mime} /></span><span className="an"><b>{f.name}</b><small>{size(f.size)}</small></span>
          <button className="iconbtn" style={{ width: 24, height: 24 }} aria-label={'Remove ' + f.name} onClick={e => { e.stopPropagation(); removeFile(f.id) }}><X size={13} /></button></div>))}</div>
        : <div className="attach-e">{hint ?? 'Drop PDFs, images or files anywhere on this note to attach them.'}</div>}
    </div>
  )
}
