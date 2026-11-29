# Product spec

Voxel is a study planner and tracker first, and a notes app second. Study planning and tracking (tasks, calendar, exams, focus, spaced repetition) drives every product decision; notes support it. It is a local-first study workspace: notes, tasks, calendar, files, flashcards and focus tracking in one desktop app. Target users are students who want one quiet place instead of five apps.

## Principles
- Local-first. All data lives on the device (IndexedDB). Sync is optional and user-hosted.
- Quiet by default. Few controls on screen, teaching empty states, no clutter.
- Production quality. Every screen must hold up when zoomed in.
- Free and open source assets only (see ASSET_SOURCES.md). License: AGPL-3.0.

## Modules
| Module | Scope |
| --- | --- |
| Home | Planner first: quick task add with natural language, today's schedule, up next tasks with checkboxes, then recently edited notes; week focus card, task counts, pinned notes. Cards navigate. |
| Notes | Markdown editor, tags, pinning, attachments, templates, canvas view, split view. |
| Tasks | Due dates, priority, filters (all, today, overdue, priority 1), filtered by subject. |
| Calendar | Week, month and day views, drag and resize events, task scheduling, backlog panel, daily notes. |
| Files | Local file library with PDF viewer and attachments. Ships empty. |
| Cards | Spaced-repetition flashcards. |
| Focus | Timer with cycles (free, 25/5, 50/10), sounds, daily goal, streaks, history. A timer chip is shown on every page. Stopping a session opens a summary card (subject, topic, notes). |
| Subjects | One flat workspace. Every note, task, test and syllabus carries an optional subject; a filter bar and the sidebar narrow any view to one subject (wings in the data model). |
| Sync | Optional server sync and Google Drive backup. |
| Data safety | Saves on every edit and when you switch away or close. Recently deleted with a 6 second Undo. Daily local snapshots (last 14) with restore. A conflicting edit from another device is kept as a "(conflict copy)" note. Manual backup file in Settings, Data. |

## Platforms
1. Windows (Electron). Ships as a one-click installer plus a portable zip. Auto-updates from GitHub releases.
2. Android via Capacitor.
3. macOS.

## Not in scope
AI assistant features are not planned.

## PDF annotation
Files opens PDFs in an editor: pen (pressure and stylus, touch ignored while a pen is in use), highlighter, text highlight, underline, text notes, rectangle, ellipse, arrow, eraser, select and move, six colours, three widths, undo/redo, page jump and zoom. Annotations are stored beside the file, never inside it, sync with it, and note text is searchable from Files. "Export" writes a flattened copy with pdf-lib (MIT).

## Settings
The Voxel logo (or Ctrl K, "Settings") opens a full Settings page: General (reminders, calm mode, sidebar), Appearance (theme, accent, density, text size), Study (optional parts), Calendar & Planner (day capacity, working hours, week start, backlog), Files & PDF (palm rejection), Sync, AI agents, Shortcuts, Updates, Data (export and import) and About. Preferences are device-local and applied on start (src/data/prefs.ts).
