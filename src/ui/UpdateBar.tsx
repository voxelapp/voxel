import { Download } from 'lucide-react'
import { useUpdate, installUpdate, dismissUpdate } from '../data/updater'

export function UpdateBar() {
  const u = useUpdate()
  if ((u.phase !== 'ready' && u.phase !== 'installing') || u.dismissed) return null
  const busy = u.phase === 'installing'
  return <div className="updbar" role="status"><Download size={15} />
    <span><b>Voxel {u.version}</b> is ready</span>
    <button className="btn sm primary" disabled={busy} onClick={installUpdate}>{busy ? 'Restarting…' : 'Restart to update'}</button>
    {!busy && <button className="btn sm" onClick={dismissUpdate}>Later</button>}
  </div>
}
