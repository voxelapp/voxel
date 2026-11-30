import { create } from 'zustand'
export type View = 'home' | 'notes' | 'tasks' | 'calendar' | 'planner' | 'files' | 'cards' | 'focus' | 'syllabus' | 'tests' | 'settings'
export type SplitSpec = { kind: 'note' | 'file' | 'tasks' | 'calendar' | 'focus'; id?: string | null }
interface UI {
  focusPre: { wingId: string | null; intent: string } | null; setFocusPre(p: { wingId: string | null; intent: string } | null): void
  deckSel: string | null; studying: boolean; openDeck(id: string | null, study?: boolean): void
  aboutOpen: boolean; setAboutOpen(b: boolean): void; syncOpen: boolean; setSyncOpen(b: boolean): void; agentsOpen: boolean; setAgentsOpen(b: boolean): void
  aiOpen: 'ask' | 'sum' | 'task' | 'cards' | null; aiQuery: string; setAiOpen(m: 'ask' | 'sum' | 'task' | 'cards' | null, q?: string): void
  split: SplitSpec | null; splitW: number; setSplit(s: SplitSpec | null): void; setSplitW(w: number): void
  taskFlt: 'all' | 'today' | 'overdue' | null; goTasks(f: 'all' | 'today' | 'overdue'): void
  zen: boolean; setZen(b: boolean): void
  view: View
  sel: string | null          // selected item id in notes/tasks
  fileSel: string | null      // selected file id in files view
  wingId: string | null
  go(v: View): void
  open(id: string, type?: 'note' | 'task'): void       // open an item in its own view; pass the item's type when it is known (links can point at either)
  openFile(id: string): void
  calFocus: { id: string; start: number } | null
  lookFor: string | null; reader: string | null; openReader(id: string): void; closeReader(): void
  setWing(id: string): void
}
export const useUI = create<UI>(set => ({
  deckSel: null, studying: false, openDeck: (deckSel, studying = false) => set({ deckSel, studying, view: 'cards' }),
  focusPre: null, setFocusPre: focusPre => set({ focusPre }),
  aboutOpen: false, setAboutOpen: aboutOpen => set({ aboutOpen }),
  syncOpen: false, setSyncOpen: open => { if (open) { try { localStorage.setItem('voxel-settings-sec', 'sync') } catch { /* ignore */ } window.dispatchEvent(new Event('vx-settings-sec')); set({ view: 'settings' }) } }, agentsOpen: false, setAgentsOpen: agentsOpen => set({ agentsOpen }), aiOpen: null, aiQuery: '', setAiOpen: (aiOpen, q) => set({ aiOpen, aiQuery: q ?? '' }),
  split: null, splitW: +((typeof localStorage !== 'undefined' && localStorage.getItem('slate.splitw')) || 0.5), setSplit: split => set({ split }), setSplitW: w => { localStorage.setItem('slate.splitw', String(w)); set({ splitW: w }) },
  zen: false, setZen: zen => set({ zen }),
  view: 'home', sel: null, fileSel: null, wingId: null,
  taskFlt: null, goTasks: f => set({ view: 'tasks', taskFlt: f, sel: null }),
  // A view switch drops the old selection: notes and tasks share `sel`, and a stale cross-view id breaks auto-select and back/forward history.
  go: view => set(s => ({ view, sel: s.view === view ? s.sel : null })),
  open: (id, type) => set(s => ({ sel: id, view: type ? (type === 'task' ? 'tasks' : 'notes') : s.view === 'tasks' ? 'tasks' : 'notes' })),
  openFile: id => set({ fileSel: id, view: 'files' }),
  calFocus: null, lookFor: null, reader: null, openReader: id => set({ reader: id, fileSel: id }), closeReader: () => set({ reader: null }),
  setWing: wingId => set({ wingId }),
}))
