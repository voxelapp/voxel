import type { Repos } from './repo'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.getItem('voxel.calm') === '1'

function toast(msg: string, undo: () => void) {
  document.querySelectorAll('.undo-toast').forEach(n => n.remove())
  const t = document.createElement('div'); t.className = 'undo-toast'; t.setAttribute('role', 'status')
  const s = document.createElement('span'); s.textContent = msg
  const b = document.createElement('button'); b.textContent = 'Undo'
  b.onclick = () => { undo(); t.remove() }
  t.append(s, b); document.body.appendChild(t)
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250) }, 4500)
}

/** Mark a task done with a short celebration: check draws, title strikes, row holds then collapses. */
export function completeTask(repos: Repos, id: string, title: string, row?: Element | null, prev = 'open') {
  const commit = () => { repos.items.update(id, { status: 'done' } as any); toast('Task completed', () => repos.items.update(id, { status: prev } as any)) }
  if (!row || reduced()) { commit(); return }
  const el = row as HTMLElement
  if (el.classList.contains('completing')) return
  el.classList.add('completing')
  setTimeout(() => {
    el.style.height = el.offsetHeight + 'px'; void el.offsetHeight
    el.classList.add('leaving')
    setTimeout(() => { commit(); el.classList.remove('completing', 'leaving'); el.style.height = '' }, 300)
  }, 700)
}
