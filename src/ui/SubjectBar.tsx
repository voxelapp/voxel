import { useData } from '../ctx'
import { useUI } from '../store'

/** Flat workspace: everything shows by default, a subject chip narrows the view to one subject. */
export function SubjectBar() {
  const { wings, wing } = useData(); const setWing = useUI(s => s.setWing)
  if (wings.length < 2) return null
  return (
    <div className="subbar" role="group" aria-label="Filter by subject">
      <button className={'sf' + (!wing.id ? ' on' : '')} aria-pressed={!wing.id} onClick={() => setWing(null as any)}>All subjects</button>
      {wings.map(w => <button key={w.id} className={'sf' + (wing.id === w.id ? ' on' : '')} aria-pressed={wing.id === w.id} style={{ ['--c' as any]: w.color }} onClick={() => setWing(wing.id === w.id ? null as any : w.id)}><i className="sdot" />{w.name}</button>)}
    </div>
  )
}
