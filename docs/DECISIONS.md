# Decisions log

Dated engineering decisions. Newest last. Add an entry for every product or design decision that changes behavior.

| Date | Decision | Rationale |
| --- | --- | --- |
| 2026-11 | Name and brand: Voxel, stepped V mark | Distinct, works at small sizes |
| 2026-11 | License AGPL-3.0 | Keeps hosted forks open |
| 2026-11 | Electron + React + Vite, zustand, Dexie, zod | Fast iteration, offline data |
| 2026-11 | Platform order: Windows, Android (Capacitor), macOS | Primary users are on Windows |
| 2026-11 | Wordmark is a single outlined vector | Spacing no longer varies by browser |
| 2026-11 | Dark theme follows a soft-grey palette (#191919) with pastel accents | Lower contrast, easier long sessions |
| 2026-11 | Keep two dark variants (soft grey and OLED black) plus light | Different preferences and displays |
| 2026-11 | Custom Electron installer instead of stock NSIS UI | NSIS cannot be themed dark |
| 2026-11 | Installed app auto-updates from GitHub releases | No update server to run |
| 2026-11 | Files module ships empty; demo content is generated and removable in one click | Demos must not look like user data |
| 2026-11 | Demo data simulates three years of use with generic names and dates | Screenshots show real depth |
| 2026-11 | AI assistant features removed from scope | Focus on core study workflow |
| 2026-11 | Solid surfaces, no blur, except the command palette | Readability; glass looked noisy over dense grids |
| 2026-11 | Frameless window with in-app title bar and native caption overlay | Matches theme, keeps snap layouts |
| 2026-11 | Focus stop opens a summary card; auto-stops save quietly | Capture subject/topic without blocking |
| 2026-11 | Home cards navigate to their module, tasks card pre-applies a filter | Cards should act like buttons |
| 2026-11 | Syllabus presets must be fetched from official sources at build time, never typed from memory | Accuracy |
| 2026-11 | Public repo contains no personal data; neutral commit identity | Privacy |
| 2026-11 | Product identity: study planner and tracker first, notes second; Home leads with schedule and tasks | Planning and tracking are the core use |
| 2026-11 | Seed completion notifies data subscribers | First launch showed an empty Home until restart |

## Reminders
Reminders run in the renderer on a 20 s timer, so they work without a background service. Tasks fire at their due time (date-only tasks at a configurable hour, default 9 AM); events fire a configurable number of minutes before the start (default 10). Anything more than 6 hours stale is skipped, and each reminder fires once (seen keys kept in local storage). Sample data never notifies. Delivery uses the system notification, with an in-app toast as the fallback. Limitation: reminders only fire while the app is open or in the tray; a background service is a later item.

## Exam countdowns
Exams are calendar events whose title names an exam (final, midterm, exam, mock, quiz, test, viva, practical), minus review or revision titles. Home shows the next four with days left; the count turns blue within 3 days. No separate exam model, so exams created in the calendar or synced from Google appear automatically.

## Syllabus tracker
A syllabus is an item of type goal with sections and topics in its data, one or more per subject. Each topic cycles not started, learning, confident. Progress counts confident topics; learning counts half in the lighter bar segment. Outlines are pasted as text (# for sections, one topic per line) and parsed locally. Home shows per-syllabus progress for the current space. Demo syllabi are generic and removed with the other sample data. Official presets (with source link and date) are added separately and are always fetched from the issuing body, never typed from memory.

## Test mode
A test is a timed run with a question count, marks per correct and an optional deduction per wrong answer. While running, each question is marked correct, wrong or skipped (keys C, W, S, arrows to move) and time per question is tracked. The run survives a restart (kept in local storage) and ends at zero or on Finish. Results (score, accuracy, slowest questions) are saved as items of type goal with data kind test, so they sync like other items, and appear in the history list. Shortcut Ctrl 9.

## Daily notes
Each subject (or no subject) can have one note per day, titled "Daily YYYY-MM-DD" and tagged daily. Home has a button to start or open today's note, and the command palette has "Open today's note". A new note is pre-filled with the day's open tasks as a checklist plus Notes, What went well and Tomorrow sections. These are ordinary notes, so search, links and sync work unchanged.

## Templates and PDF export
Templates are plain note bodies (Cornell, weekly planner, exam revision, problem set review, past paper review, error log, weekly review). PDF export renders the note's markdown into a print stylesheet (light, serif body, A4, page break between notes). In the desktop app the HTML is printed by a hidden, script-disabled window with printToPDF and saved through a native save dialog; in a browser it falls back to the print dialog. The note toolbar has a PDF button and the palette has "Export this space as PDF" for a revision pack of every note in the space.

## Test tracker
Tests now has two tabs. Tracker holds every test as a goal item with data.kind 'paper': date, type, per-subject marks with their own maximum, optional rank, notes, mistakes to fix, and attached files (the question paper is a normal attachment on the item, so it opens in the built-in viewer). A test is Upcoming until its date passes, then Awaiting marks until every subject has a score, then Past. Insights are computed from scored tests only: overall average, best, latest, recent change (last three against the earlier ones), per-subject average with a trend, and the weakest subject. Timed practice results still appear in Past tests. Demo data is generic and clearable.

## App icon and title bar
electron-builder skips icon stamping when signAndEditExecutable is false, so the exe kept the Electron icon. An afterPack step now stamps the Voxel icon and version info with rcedit, the window sets its own icon and an explicit app user model id (so the taskbar groups and labels it correctly), and icon.ico carries 16 to 256 px. On Windows a drag region swallows clicks on controls underneath, which made the collapsed-sidebar toggle unclickable. The drag area now starts to the right of the wordmark and toggle.

## First run
A new profile opens a welcome sequence: five illustrated screens (plan, track, measure, focus), a preferences step (name, theme, subjects, optional official syllabi, whether to show sample content) and a finish screen, then an optional guided tour that spotlights the sidebar, search, capture, exam countdowns, syllabus, tests, focus and spaces. Skip is available everywhere. The name is stored on the device only. Sample content is clearly labelled, can be switched off during setup, cleared in one click from the Home banner or the command palette, and the tour ends by offering to clear it. About has "Take the tour" and "Welcome screens" to replay both. Clearing sample content is a single bulk write.

## Flat workspace with subject filters

Subjects replaced spaces as containers. Every item keeps an optional subject (the wing id, null for none) and views show all items by default. A subject chip bar above Home, Notes, Tasks, Calendar, Cards, Syllabus and Tests, and the sidebar list, set a filter; new items take the active filter's subject. Existing data needed no migration because spaces were already the subject attribute. Timed practice can run a multi-subject paper: sections with their own question count, marks and negative marking, a per-subject breakdown in the result, and a matching tracker entry with one mark line per subject.

## No demo data by default
A fresh install starts empty with one plain space. Sample content is only added when the user turns it on in onboarding, and profiles that never opted in have it removed once.

| 2026-11 | Study-style parts (Goals, Tests, Cards, Focus) are optional switches | Voxel is for any age and use. New profiles start with them off and pick a Student, Work or Personal template in onboarding. Existing profiles keep everything on. Settings, About, "Parts of Voxel" flips each one; disabled views leave the sidebar, palette, Ctrl+number shortcuts and tour, and redirect to Home. "Subjects" became "Spaces" and "Syllabus" became "Goals" in the UI. |

## In-app updates
The desktop app checks for a new release shortly after launch and every few hours, downloads it in the background and shows a "Restart to update" card. About has a "Check for updates" button. Updates are signed and read from the release's latest.json. An update that was downloaded but not applied installs when the app closes.

## Focus and light theme (0.2.4)
Focus opens as a calm card: mode, ring, task name, Start. Cycle, durations, rounds, options and sound sit behind one Settings disclosure. The light theme now has tonal layers (grey canvas, darker sidebar, white panels with a soft edge and shadow) so white-on-white no longer flattens the hierarchy. About switch rows keep their toggle in a right column and the brand mark is the locked blue V.

## Title bar and folders (0.2.6)
The custom title bar is 32px: brand on the left, a search pill in the centre, window controls on the right. The sidebar starts directly under it. Files gain nested folders. A folder is a file record with a directory type, so folders sync, move and rename with the same rules as files.

## Study rooms use polling and D1, not WebSockets (0.3.36)
Heartbeat every 8 s while visible (45 s hidden), one upsert row per person, 12 people per room, rows expire after 12 h. Fits the Workers and D1 free tiers for small friend groups (100k requests a day shared with sync). No accounts: a random device id and a nickname. Only status, elapsed time and three totals are sent.
