import { create } from 'zustand'
export type View = 'home' | 'notes' | 'tasks' | 'calendar' | 'planner' | 'files' | 'cards' | 'focus' | 'syllabus' | 'tests' | 'settings'
export type SplitSpec = { kind: 'note' | 'file' | 'tasks' | 'calendar' | 'focus'; id?: string | null }
interface UI {
  focusPre: { wingId: string | null; intent: string } | null; setFocusPre(p: { wingId: string | null; intent: string } | null): void
  deckSel: string | null; studying: boolean; openDeck(id: string | null, study?: boolean): void
  aboutOpen: boolean; setAboutOpen(b: boolean): void; syncOpen: boolean; setSyncOpen(b: boolean): void; agentsOpen: boolean; setAgentsOpen(b: boolean): void
  split: SplitSpec | null; splitW: number; setSplit(s: SplitSpec | null): void; setSplitW(w: number): void
  taskFlt: 'all' | 'today' | 'overdue' | null; goTasks(f: 'all' | 'today' | 'overdue'): void
  zen: boolean; setZen(b: boolean): void
  view: View
  sel: string | null          // selected item id in notes/tasks
  fileSel: string | null      // selected file id in files view
  wingId: string | null
  go(v: View): void
  open(id: string): void       // open an item in its own view
  openFile(id: string): void
  calFocus: { id: string; start: number } | null
  lookFor: string | null; reader: string | null; openReader(id: string): void; closeReader(): void
  setWing(id: string): void
}
export const useUI = create<UI>(set => ({
  deckSel: null, studying: false, openDeck: (deckSel, studying = false) => set({ deckSel, studying, view: 'cards' }),
  focusPre: null, setFocusPre: focusPre => set({ focusPre }),
  aboutOpen: false, setAboutOpen: aboutOpen => set({ aboutOpen }),
  syncOpen: false, setSyncOpen: open => { if (open) { try { localStorage.setItem('voxel-settings-sec', 'sync') } catch { /* ignore */ } window.dispatchEvent(new Event('vx-settings-sec')); set({ view: 'settings' }) } }, agentsOpen: false, setAgentsOpen: agentsOpen => set({ agentsOpen }),
  split: null, splitW: +((typeof localStorage !== 'undefined' && localStorage.getItem('slate.splitw')) || 0.5), setSplit: split => set({ split }), setSplitW: w => { localStorage.setItem('slate.splitw', String(w)); set({ splitW: w }) },
  zen: false, setZen: zen => set({ zen }),
  view: 'home', sel: null, fileSel: null, wingId: null,
  taskFlt: null, goTasks: f => set({ view: 'tasks', taskFlt: f, sel: null }),
  go: view => set({ view }),
  open: id => set(s => ({ sel: id, view: s.view === 'tasks' ? 'tasks' : 'notes' })),
  openFile: id => set({ fileSel: id, view: 'files' }),
  calFocus: null, lookFor: null, reader: null, openReader: id => set({ reader: id, fileSel: id }), closeReader: () => set({ reader: null }),
  setWing: wingId => set({ wingId }),
}))
