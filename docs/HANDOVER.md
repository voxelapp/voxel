# Handover

Everything needed to continue the project cold.

## Stack
Electron (main process in `electron/`), React 18 + Vite renderer in `src/`, zustand stores, Dexie (IndexedDB) for data, zod for validation. Optional sync server in `server/`.

## Layout
- `src/main.tsx` app shell, global overlays, title bar, sidebar toggle, toasts (`vx-toast` window event)
- `src/views/` one file per module (Home, Lists, Calendar, WeekGrid, Files, Cards, Focus, Editor)
- `src/ui/` shared components (Sidebar, Mark, FocusBits: timer chip and stop summary)
- `src/panels/Overlays.tsx` command palette and quick capture
- `src/data/` repo, time (timer store), cycle, player, demo (three-year demo generator)
- `src/store.ts` UI state (view, selection, split, task filter preset)
- `src/style.css` tokens and all styles; later rules override earlier ones, so append overrides at the end
- `electron/main.cjs`, `preload.cjs`, `drive-auth.cjs`
- `installer/` custom dark installer app
- `site/` project website
- `docs/` this documentation

## Run, build, test
```
npm install
npm run dev        # renderer in the browser
npm run start      # build and run in Electron
npm run build      # typecheck and production build
npm test           # vitest
npm run dist:win   # Windows installer and zip (run on Windows or CI)
```

## Release
1. Tag `vX.Y.Z` on main and push the tag.
2. Workflow "Windows release" builds `Voxel-Setup-X.Y.Z.exe`, the portable zip, `latest.yml`, the blockmap and `Voxel-Installer.exe`, and attaches them to the release.
3. Workflow "Installer e2e" (manual) downloads the latest release through the installer on a Windows runner, installs silently and checks that `%LOCALAPPDATA%\Programs\Voxel\Voxel.exe` exists. Do not announce an installer until it passes.
4. Installed apps pick up new releases through electron-updater.

## Site
`.github/workflows/pages.yml` deploys `site/` on every push to main that touches it. If the deploy step fails right after upload, re-run the job.

## Conventions
- Commit titles: short, lowercase, conventional ("add custom installer", "fix success check geometry").
- No personal data, real names or chat text in code, comments, commits or docs. Demo data stays generic.
- Free or CC0 assets only; record sources in `ASSET_SOURCES.md`.
- Update `docs/` in every push that changes behavior: DECISIONS for decisions, ROADMAP for queue changes, DESIGN for tokens or rules.
- Verify UI changes visually. Headless Chrome checks are not a substitute for a Windows runner check of window chrome and install flow.
- Never run installers on a developer machine as part of automation.

## Testing notes
Screenshots are taken with puppeteer against `vite preview` on port 4173. Simulate the Electron shell by defining `window.slate = { frameless: true }` before load.
