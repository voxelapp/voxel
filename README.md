<div align="center">

<img src="docs/brand/banner.png" alt="Voxel: notes, tasks and the day around them" width="100%" />

<br />

<p>
  <a href="https://github.com/voxelapp/voxel/releases/latest"><img alt="Download for Windows" src="https://img.shields.io/badge/Download%20for%20Windows-4F6BFF?style=for-the-badge&logo=windows&logoColor=white" /></a>
  &nbsp;
  <a href="https://github.com/voxelapp/voxel/releases/latest"><img alt="Download for Mac" src="https://img.shields.io/badge/Download%20for%20Mac-15151A?style=for-the-badge&logo=apple&logoColor=white" /></a>
  &nbsp;
  <a href="https://voxelapp.github.io/voxel/"><img alt="Website" src="https://img.shields.io/badge/Website-15151A?style=for-the-badge" /></a>
</p>

<p>
  <a href="https://github.com/voxelapp/voxel/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/voxelapp/voxel?style=flat-square&color=4F6BFF&label=release" /></a>
  <a href="https://github.com/voxelapp/voxel/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/voxelapp/voxel/total?style=flat-square&color=15151A" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-AGPL--3.0-15151A?style=flat-square" /></a>
  <img alt="Local first" src="https://img.shields.io/badge/data-stays%20on%20your%20computer-15151A?style=flat-square" />
  <img alt="No account" src="https://img.shields.io/badge/account-none-15151A?style=flat-square" />
</p>

<p>
  <a href="#install">Install</a> ·
  <a href="#what-is-inside">Features</a> ·
  <a href="#keyboard">Keyboard</a> ·
  <a href="#build-from-source">Build</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="https://voxelapp.github.io/voxel/status/">Status</a>
</p>

<img src="docs/screens/light-home.png" alt="Voxel home in the dark theme: goal rings, today, up next" width="100%" />

</div>

<br />

## What it is

Voxel keeps your notes, tasks, calendar and goals in one quiet, fast desktop app. It is free, it has no account, and your data lives in one file on your computer.

It is built for anyone who plans their days: work, projects, home or study. Keep each in its own space, and switch off the parts you don't use (goals, tests, flashcards, the focus timer) in About.

## What is inside

<table>
<tr>
<td width="33%" valign="top">

### Notes
Markdown with preview, tags, callouts, tables, `[[backlinks]]`, a canvas view, templates and PDF export. Each day can have its own note.

</td>
<td width="33%" valign="top">

### Tasks
Quick add that understands `tomorrow 3pm`, `p1` and `#tag`. Priorities, due dates, per-task timers, and spaces to keep work and life apart.

</td>
<td width="33%" valign="top">

### Calendar
Week, day and month views. Drag a task onto the grid and it becomes a block of time. Resize it when it runs long.

</td>
</tr>
<tr>
<td valign="top">

### Goals and rings
Break a goal into topics and tap a dot to move each one from not started, to learning, to confident. Nested rings show how close every goal is. Optional.

</td>
<td valign="top">

### Focus
A timer that knows which task it is timing. Rounds, breaks, ambient sound, streaks and hours per space. Optional.

</td>
<td valign="top">

### Tests and cards
Track scores per topic with a mistakes-to-fix field, and review flashcard decks ten minutes a day. Both optional.

</td>
</tr>
</table>

<div align="center">
<img src="docs/screens/light-goals.png" alt="Goals page with nested rings and topic dots" width="100%" />
<br />
<img src="docs/screens/light-tasks.png" alt="Tasks with due chips and an open task" width="49%" />
<img src="docs/screens/light-calendar.png" alt="Calendar week view" width="49%" />
<br />
<img src="docs/screens/light-focus.png" alt="Focus timer and session stats" width="49%" />
<img src="docs/screens/light-notes.png" alt="Notes in the light theme" width="49%" />
</div>

## Spaces, goals and parts

- **Spaces** group everything by area of life. Filter the whole app with one click.
- **Goals** are the progress trackers. Nested rings on Home and on the Goals page show every goal at once.
- **Parts of Voxel** (Goals, Tests, Cards, Focus) are switches. A new profile starts with only what its template needs. Existing profiles keep everything on.

## Three themes

Light, Dark and a true Black, switched live. One accent, Cobalt `#4F6BFF`, on paper or graphite. The look is documented in [docs/DESIGN.md](docs/DESIGN.md) and [docs/BRAND.md](docs/BRAND.md).

<div align="center">
<img src="docs/screens/light-home.png" alt="Voxel home in the light theme" width="100%" />
</div>

## Local first, for real

- No account. Open the app and start.
- Your data is one database on your computer. Nothing is uploaded unless you turn sync on, and sync (when it ships) is end to end encrypted.
- Back up everything to a file in one click. Export as JSON whenever you like.
- AGPL-3.0, so you can read every line.

## Install

Get the latest build from the [releases page](https://github.com/voxelapp/voxel/releases/latest).

| Asset | What it is |
| --- | --- |
| `Voxel_<version>_x64-setup.exe` | Windows 10 and 11 installer, about 3 MB |
| `Voxel_<version>_universal.dmg` | macOS, Apple silicon and Intel |
| `Voxel_<version>_amd64.AppImage` | Linux, runs without install |
| `Voxel_<version>_amd64.deb` | Linux, Debian and Ubuntu |
| `Voxel_<version>-1.x86_64.rpm` | Linux, Fedora and openSUSE |

**Updates.** From version 0.2.3 Voxel checks for new releases on launch and every few hours. It downloads in the background and shows a "Restart to update" card. About also has a Check for updates button. Updates are signed.

**First run.** The builds are not code signed yet.

- Windows: SmartScreen asks once. Choose More info, then Run anyway.
- macOS: right-click the app, choose Open, the first time.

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

No dates, only order. The working list is in [docs/ROADMAP.md](docs/ROADMAP.md) and the live view is the [status page](https://voxelapp.github.io/voxel/status/).

**Shipped**
- Windows installer and macOS build, with signed in-app updates
- Notes, tasks, calendar, files, flashcards, tests and focus timer
- Goals with nested rings, spaces, Student, Work and Personal templates
- Optional parts: turn Goals, Tests, Cards and Focus on or off
- Light, Dark and Black themes, reminders, templates, PDF export

**In progress**
- A design pass on the app: shared type, motion and ring animations across every screen
- Ready-made presets for common goals, each labelled with its source and date
- Landing site art pass
- Deploying the optional end to end encrypted sync server

**Next ideas**
- More presets, and a way to share your own
- Code signing for Windows and macOS
- A graph view and resurfacing of old notes
- Android

## Contributing

Issues and pull requests are welcome. Keep changes small, run `npx vitest run` and `npx tsc --noEmit` before you push, and update `docs/` when behavior changes. Design rules are in [docs/DESIGN.md](docs/DESIGN.md).

## Credits and license

Fonts: Bricolage Grotesque, Hanken Grotesk and JetBrains Mono (SIL Open Font License). Adopted patterns and asset sources are logged in [docs/REFERENCES.md](docs/REFERENCES.md) and [docs/ASSET_SOURCES.md](docs/ASSET_SOURCES.md).

GNU AGPLv3. Copyright (C) 2026 Voxel contributors. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
