<div align="center">

<img src="docs/brand/banner.png" alt="Voxel: study in blocks, see the tower rise" width="100%" />

<br />

<p>
  <b>Voxel</b> is a local-first study planner. Every topic you master places a block on its subject's tower,<br />
  so you can see at a glance what is covered and what still needs you.
</p>

<p>
  <a href="https://github.com/voxelapp/voxel/releases/latest"><img alt="Download for Windows" src="https://img.shields.io/badge/Download%20for%20Windows-4F6BFF?style=for-the-badge&logo=windows&logoColor=white" /></a>
  &nbsp;
  <a href="https://github.com/voxelapp/voxel/releases/latest"><img alt="Download for Mac" src="https://img.shields.io/badge/Download%20for%20Mac-4F6BFF?style=for-the-badge&logo=apple&logoColor=white" /></a>
  &nbsp;
  <a href="https://voxelapp.github.io/voxel/"><img alt="Website" src="https://img.shields.io/badge/Website-141518?style=for-the-badge&logoColor=white" /></a>
</p>

<p>
  <a href="https://github.com/voxelapp/voxel/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/voxelapp/voxel?style=flat-square&color=4F6BFF&label=release" /></a>
  <a href="https://github.com/voxelapp/voxel/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/voxelapp/voxel/total?style=flat-square&color=3249c4" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-AGPL--3.0-2a2f3d?style=flat-square" /></a>
  <img alt="Local first" src="https://img.shields.io/badge/data-stays%20on%20your%20PC-2a2f3d?style=flat-square" />
  <img alt="No account" src="https://img.shields.io/badge/account-none-2a2f3d?style=flat-square" />
</p>

<p>
  <a href="#install">Install</a> ·
  <a href="#what-you-get">Features</a> ·
  <a href="#keyboard">Keyboard</a> ·
  <a href="#build-from-source">Build</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="https://voxelapp.github.io/voxel/status/">Build status</a>
</p>

<img src="docs/screens/home.png" alt="Voxel home: subject towers, exams, weekly goal" width="100%" />

</div>

<br />

## The idea

A syllabus is too big to feel. Voxel cuts it into **blocks you can finish** and stacks them into a **tower for every subject**. A filled block means a topic you are confident in. A hatched block is one you are still learning. A dashed outline is not started yet. Tall towers are covered. Stubs need you.

Planning, notes, tasks, tests and focus time live next to each other, so the answer to "what should I do next" is always on the Home screen.

<div align="center">
<img src="docs/screens/syllabus.png" alt="Syllabus tracker with subject towers" width="100%" />
</div>

## What you get

<table>
<tr>
<td width="33%" valign="top">

### Towers
Blocks per subject, fed by your syllabus. Click a tower and watch it grow. A weekly block goal keeps you honest.

</td>
<td width="33%" valign="top">

### Syllabus
Tap a topic to move it from not started, to learning, to confident. Start from a ready-made preset or build your own.

</td>
<td width="33%" valign="top">

### Tests
Upcoming and past papers, marks per subject, a mistakes-to-fix field and the question paper attached. Insights show trend and your weakest subject.

</td>
</tr>
<tr>
<td valign="top">

### Timed practice
Run a paper against the clock with per-subject sections. Results show a tower per subject and land in your tracker.

</td>
<td valign="top">

### Focus
Subject-tagged sessions, cycles, ambient sound, streaks and per-subject hours.

</td>
<td valign="top">

### Tasks and calendar
Quick add with natural language (`tomorrow`, `p1`, `#tag`), priorities, per-task timers, week, day and month views.

</td>
</tr>
<tr>
<td valign="top">

### Notes
Markdown with preview, tags, callouts, tables, `[[backlinks]]`, a canvas view, templates and PDF export.

</td>
<td valign="top">

### Cards
Spaced-repetition decks that schedule themselves, ten minutes a day.

</td>
<td valign="top">

### Files
Drop in PDFs, images and audio and read them in the built-in viewer.

</td>
</tr>
</table>

<div align="center">
<img src="docs/screens/tests.png" alt="Test tracker and insights" width="49%" />
<img src="docs/screens/focus.png" alt="Focus stats" width="49%" />
<br />
<img src="docs/screens/tasks.png" alt="Tasks" width="49%" />
<img src="docs/screens/calendar.png" alt="Calendar week view" width="49%" />
</div>

## Local first, for real

- No account. Open the app and start.
- Your data lives in one folder on your computer. Nothing is uploaded unless you turn sync on.
- Export everything as JSON whenever you like.
- AGPL-3.0, so you can read every line.

## Three themes

Dark, Black and Light, switched live. One signature colour, Cobalt `#4F6BFF`, on neutral graphite. See [docs/BRAND.md](docs/BRAND.md).

## Install

Get the latest build from the [releases page](https://github.com/voxelapp/voxel/releases/latest).

| Asset | What it is |
| --- | --- |
| `Voxel_<version>_x64-setup.exe` | Windows installer |
| `Voxel_<version>_universal.dmg` | macOS, Apple silicon and Intel |

Voxel is built with Tauri, so installs are small and it checks for updates itself. The builds are not code signed yet: on Windows, SmartScreen may warn on first run; on macOS, right-click the app and choose Open the first time. Current version and progress live on the [status page](https://voxelapp.github.io/voxel/status/).

## Keyboard

| Keys | Action |
| --- | --- |
| `Ctrl` `K` | Search and command palette |
| `Ctrl` `N` | Capture a note |
| `Ctrl` `F` | Start the focus timer |
| `Ctrl` `B` | Show or hide the sidebar |
| `Ctrl` `\` | Split view |
| `Ctrl` `1` to `9` | Switch section |

## Build from source

```bash
npm install
npm run dev       # in the browser
npx tauri dev     # desktop app (needs Rust)
npx vitest run    # tests
```

Stack: Tauri 2, Vite, React 18, zustand, Dexie (IndexedDB), zod.

## Roadmap

- [x] Windows installer, portable zip and auto-update
- [x] Syllabus towers, weekly block goal, timed practice with subject towers
- [x] Reminders, templates, PDF export, test tracker
- [ ] Full pomodoro timer with rounds, breaks and a session log
- [ ] Android (Capacitor)
- [ ] macOS
- [ ] Code signing
- [ ] Verified Google Drive and Calendar sync

The working list is in [docs/ROADMAP.md](docs/ROADMAP.md).

## Credits and license

Adopted patterns and asset sources are logged in [docs/REFERENCES.md](docs/REFERENCES.md) and [docs/ASSET_SOURCES.md](docs/ASSET_SOURCES.md).

GNU AGPLv3. Copyright (C) 2026 Voxel contributors. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
