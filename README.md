<div align="center">

<img src="public/brand/voxel.svg" alt="Voxel" width="72" />

<h1 style="border-bottom: none">
  <b>Voxel</b><br />
  Plan, track and ace your studies
</h1>

<p>
  A local-first, open-source study planner for Windows.<br />
  Notes, tasks, exam countdowns, syllabus tracking, test marks and focus time in one calm workspace.
</p>

<p>
  <a href="https://github.com/voxelapp/voxel/releases/latest/download/Voxel-Installer.exe"><img alt="Download for Windows" src="https://img.shields.io/badge/Download%20for%20Windows-111111?style=for-the-badge&logo=windows&logoColor=white" /></a>
</p>

<p>
  <a href="https://voxelapp.github.io/voxel/">Website</a> |
  <a href="https://github.com/voxelapp/voxel/releases/latest">Releases</a> |
  <a href="https://voxelapp.github.io/voxel/status/">Build status</a> |
  <a href="docs/PRODUCT.md">Product notes</a> |
  <a href="docs/ROADMAP.md">Roadmap</a>
</p>

[![Latest release](https://img.shields.io/github/v/release/voxelapp/voxel?color=444&label=release)](https://github.com/voxelapp/voxel/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/voxelapp/voxel/total?color=444)](https://github.com/voxelapp/voxel/releases)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPLv3-444.svg)](LICENSE)
[![Stars](https://img.shields.io/github/stars/voxelapp/voxel?color=444)](https://github.com/voxelapp/voxel/stargazers)

<br />

<img src="docs/screens/home.png" alt="Voxel home" width="100%" />

</div>

<br />

## What is Voxel

Voxel is a desktop app built around one idea: studying goes better when planning and tracking live in the same place as your notes. Your exams, syllabus, tests and daily tasks sit on one Home screen, so you always know what is next and how far along you are. Everything is stored on your own machine.

## Study planning, built in

<table>
<tr>
<td width="50%" valign="top">

**Exam countdowns**<br />
Days left for every exam, on Home and in the calendar.

**Syllabus tracker**<br />
Tap a topic to move it from not started to learning to confident. Start from an official public syllabus (CBSE Class XII, JEE Main 2026), each with its source link and check date, or build your own.

**Test tracker**<br />
Upcoming, awaiting marks and past tests. Per-subject marks, notes, a mistakes-to-fix field, and the question paper attached to the test. Insights show your average, trend and weakest subject.

</td>
<td width="50%" valign="top">

<img src="docs/screens/tests.png" alt="Test tracker" width="100%" />

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/screens/syllabus.png" alt="Syllabus tracker" width="100%" />

</td>
<td width="50%" valign="top">

**Timed practice**<br />
Run a paper against the clock, log the result, and see it in your past tests.

**Reminders and daily note**<br />
Reminders for tasks and tests, and a one-key daily note to start the day.

**Templates and PDF export**<br />
Cornell notes, weekly planner and exam revision templates. Export any note as a PDF.

</td>
</tr>
</table>

## Everything else you need to study

- **Notes**: Markdown editor with preview, tags, callouts, tables, highlights, `[[backlinks]]` and a canvas view.
- **Tasks**: quick add with natural language (`tomorrow`, `p1`, `#tag`), priorities and a per-task timer.
- **Calendar**: week, day and month views, drag to create, move and resize events.
- **Focus**: sessions with a subject and intent, ambient sound, streaks, per-subject hours and history.
- **Files**: drop in PDFs, images and audio and read them in the built-in viewer.
- **Command palette**: `Ctrl+K` to search and run anything.

<div align="center">
<img src="docs/screens/tasks.png" alt="Tasks" width="49%" />
<img src="docs/screens/focus.png" alt="Focus" width="49%" />
</div>

## A proper first run

A short illustrated welcome, a preferences step (name, theme, subjects, optional syllabus presets), then a guided tour that spotlights the real app. Sample content is clearly marked and can be cleared in one click. Replay the tour any time from About.

<div align="center">
<img src="docs/screens/onboarding.png" alt="Welcome screens" width="49%" />
<img src="docs/screens/tour.png" alt="Guided tour" width="49%" />
</div>

## Themes

Dark, Black and Light, switched live from About. Solid surfaces, no glass, one signature colour: Cobalt (`#4F6BFF`). See [docs/BRAND.md](docs/BRAND.md).

## Install

1. Download [Voxel-Installer.exe](https://github.com/voxelapp/voxel/releases/latest/download/Voxel-Installer.exe) (or Setup / portable zip from the [releases page](https://github.com/voxelapp/voxel/releases/latest)).
2. Run it. Voxel updates itself in the background when a new release is published.

Windows builds are produced and checked by CI on a real Windows runner. Progress and the latest verified build are on the [status page](https://voxelapp.github.io/voxel/status/). Android and macOS builds are planned.

## Run from source

```bash
npm install
npm run dev      # in the browser
npm start        # in Electron
npx vitest run   # tests
```

Stack: Electron, Vite, React 18, zustand, Dexie (IndexedDB), zod. Your data stays in the app's local storage.

## Not done yet

- Google Drive and Calendar sync are written but not verified live.
- Reminders fire only while the app is open.
- No code signing yet, so Windows SmartScreen may warn on first run.

## Acknowledgements

Voxel learns from open-source apps and tools. Adopted patterns and asset sources are logged in [docs/REFERENCES.md](docs/REFERENCES.md) and [docs/ASSET_SOURCES.md](docs/ASSET_SOURCES.md).

## License

GNU AGPLv3. Copyright (C) 2026 Voxel contributors. See [LICENSE](LICENSE) and [NOTICE](NOTICE). If you run a modified version as a network service, the AGPL requires you to offer its source to your users.

<a href="https://star-history.com/#voxelapp/voxel&Date"><img alt="Star history" src="https://api.star-history.com/svg?repos=voxelapp/voxel&type=Date" width="100%" /></a>
