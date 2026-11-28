import { BRAND } from '../brand'
import { Remote, RemoteEntry } from './engine'

// Google Drive remote. Uses the narrow drive.file scope: Voxel only sees the
// "Voxel" folder it created. The access token comes from the Electron main process.
const API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3'
export function driveRemote(getToken: () => Promise<string>): Remote {
  let folder: string | null = null; const ids = new Map<string, string>()
  const call = async (url: string, init: RequestInit = {}) => {
    const r = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + await getToken() } })
    if (!r.ok) throw new Error('Drive ' + r.status + ': ' + (await r.text()).slice(0, 200))
    return r
  }
  const root = async () => {
    if (folder) return folder
    const q = encodeURIComponent(`mimeType='application/vnd.google-apps.folder' and name='${BRAND.name}' and trashed=false`)
    const f = (await (await call(`${API}/files?q=${q}&fields=files(id)`)).json()).files
    if (f[0]) return (folder = f[0].id)
    const c = await (await call(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: BRAND.name, mimeType: 'application/vnd.google-apps.folder' }) })).json()
    return (folder = c.id)
  }
  return {
    async list(): Promise<RemoteEntry[]> {
      const p = await root(); const out: RemoteEntry[] = []; let tok = ''
      do {
        const q = encodeURIComponent(`'${p}' in parents and trashed=false`)
        const j = await (await call(`${API}/files?q=${q}&pageSize=1000&fields=nextPageToken,files(id,name,appProperties)${tok ? '&pageToken=' + tok : ''}`)).json()
        for (const f of j.files) { ids.set(f.name, f.id); out.push({ name: f.name, u: Number(f.appProperties?.u ?? 0) }) }
        tok = j.nextPageToken ?? ''
      } while (tok)
      return out
    },
    async read(name) { const id = ids.get(name); if (!id) throw new Error('missing ' + name); return (await call(`${API}/files/${id}?alt=media`)).blob() },
    async write(name, data, u) {
      const p = await root(); const id = ids.get(name)
      const meta = { name, appProperties: { u: String(u) }, ...(id ? {} : { parents: [p] }) }
      const b = '----slate' + Math.random().toString(36).slice(2)
      const body = new Blob([`--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/octet-stream\r\n\r\n`, data, `\r\n--${b}--`])
      const r = await (await call(`${UP}/files${id ? '/' + id : ''}?uploadType=multipart&fields=id`, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body })).json()
      ids.set(name, r.id)
    },
  }
}
