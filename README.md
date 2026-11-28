# Voxel (source snapshot for audit)

![License: AGPL v3](https://img.shields.io/badge/license-AGPLv3-444.svg)

Windows desktop app: Electron + Vite + React 18, zustand, Dexie (IndexedDB, local-first), zod. Checked only in headless Chrome, never run on real Windows. Data lives locally in the app's browser storage (userData in Electron).

## Implemented
- Notes: markdown editor + preview, tags, interactive property rows, callouts, editable tables, ==highlight==, backlinks via [[links]], canvas view (pan/zoom, live cards, connectors), templates (Cornell, weekly planner, exam revision)
- Tasks: quick-add with natural language (date, p1-p4, #tag) and preview, priorities, filter pills, status, per-task timer
- Calendar: week/day/month, drag create/move/resize, calendars, all-day tasks, focus sessions, quick-add event from palette
- Files: add/drop files, search, filter, preview (PDF via pdfjs, images, audio), keyboard nav
- Focus: session launcher (intent, subject, sound), per-subject hours, streak, 7-day bars, session history, daily goal; sounds: brown/rain/ocean/white noise or imported audio file; floating sound pill during a session
- Palette (Ctrl+K): search across notes/tasks/files, actions, templates, quick add
- Themes: dark (default) and light; Inter font; tonal surface ramps
- Seed content with a Clear sample button

## Stubbed / not working yet
- Google Drive sync: engine and tests exist (in-memory remote only); Drive remote and Electron OAuth are written but never run live; needs a Google OAuth Desktop client ID
- Google Calendar two-way sync: not built (events have a gcalId field only)
- AI/Oracle: not built
- Files: no grid view, no quick-look yet
- Focus: no monthly view, no Pomodoro break cycles
- Mobile/web/touch: out of scope (Windows only)
- Windows installer: not built yet (win-unpacked and zip build only)
- No real-device testing, no auto-update, no code signing

## Run
npm install; npm run dev (browser) or npm start (Electron); npx vitest run

## License

GNU AGPLv3. Copyright (C) 2026 Voxel contributors. See [LICENSE](LICENSE) and [NOTICE](NOTICE). If you run a modified version as a network service, the AGPL requires you to offer its source to your users.
