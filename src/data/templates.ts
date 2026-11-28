export interface Template { id: string; label: string; title: string; tags: string[]; body: string }
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const TEMPLATES: Template[] = [
  { id: 'cornell', label: 'Cornell notes', title: 'Cornell notes: topic', tags: ['lecture'], body: '**Topic:** \n**Date:** \n\n## Cues\n- Key question 1\n- Key question 2\n- Term to remember\n\n## Notes\nWrite the lecture notes here in your own words.\n\n- \n- \n\n## Summary\nTwo or three sentences that capture the whole page.\n' },
  { id: 'weekly', label: 'Weekly planner', title: 'Week plan', tags: ['planning'], body: '## Goals this week\n- [ ] \n- [ ] \n- [ ] \n\n' + days.map(d => `## ${d}\n- [ ] \n`).join('\n') + '\n## Review\nWhat worked, what to change next week.\n' },
  { id: 'exam', label: 'Exam revision', title: 'Exam revision: subject', tags: ['exam', 'planning'], body: '**Exam date:** \n**Target score:** \n\n## Syllabus checklist\n- [ ] Chapter 1\n- [ ] Chapter 2\n- [ ] Chapter 3\n\n## Weak areas\n- \n\n## Schedule\n| Day | Block | Focus |\n|---|---|---|\n| 1 | 50 min | Theory |\n| 2 | 50 min | Problems |\n| 3 | 50 min | Past paper |\n\n## Formula and fact sheet\n- \n\n## Mistake log\n- \n' },
]
