# Roadmap and feature queue

Current focus, in order: landing art pass, app design pass (type, motion, ring animations), exam syllabus presets from official sources, then the sync server deploy. No dates.

Order is priority. Update this file in every push that ships or reorders work.

## Shipping now
- Windows one-click installer, portable zip, auto-update
- Project site (GitHub Pages)
- Focus timer chip, stop summary, palette start toast
- Solid surfaces, roomier calendar, custom title bar, sidebar toggle
- Interactive Home cards
- Theme switch: Dark (Cobalt brand), Black, Light
- Three-year demo dataset
- Subject towers on Home and Syllabus: one block per topic, solid for confident, hatched for learning, dashed for not started
- Subjects as tags with a filter, multi-subject timed practice (0.1.11)
- Full pomodoro in Focus (rounds, breaks, live ring), phone layout with bottom tabs, tower labels by syllabus name, titlebar buttons follow theme (0.1.12)

## Next (study planning and tracking come first)
1. Study features: reminders and notifications, multi-exam countdowns, syllabus tracker (presets fetched from official sources), test mode, planner daily-note link, note templates, PDF export
2. Natural-language quick-add: animated date popovers and click-to-edit chips (parsing and preview chips shipped)
3. Windows-runner screenshot workflow for real-window verification
4. Dedicated Settings screen (theme switch currently lives in About and the palette)
5. Polish pass: shared button, input and menu styles, empty states, first-run onboarding
6. Site redesign pass: animated sections, interactive product shots
7. Second brain: backlinks panel, graph view, Home resurfacing of old notes, local semantic search
8. Code signing (SignPath Foundation)
9. Android build (Capacitor, needs an Android SDK runner), then macOS
10. Tower mechanic in more places: weekly block goal, per-test towers, block-placed feedback

## Known gaps
- Windows install flow verified on a CI runner only
- Planner drag, Google sign-in and the sync server need live verification
- Focus history does not display session notes yet
- Home day bars open Focus, not a per-day view
- Reminders and notifications: shipped in 0.1.3 (see DECISIONS.md).
- Templates and PDF export: shipped in 0.1.5.
- Test tracker: upcoming/past split, per-subject marks, question paper attachments, insights. Shipped in 0.1.6.
Home Exams card now also lists upcoming tracker tests (each opens Tests).
