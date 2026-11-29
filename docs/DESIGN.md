# Design system

All tokens live at the top of `src/style.css`. Components use tokens, not raw colours.

## Themes
Three themes, switchable from the About dialog and the command palette (`src/data/theme.ts`):
- Dark (default): canvas `#0D0E10`, sidebar and panels `#141518`, raised `#1E2024`, floating `#25282D`, brand Cobalt `#4F6BFF`. See `docs/BRAND.md`.
- OLED Black: `data-variant=oled` on top of the dark theme; same palette on near-black surfaces.
- Light: neutral white surfaces.

Theme is stored under the `slate-theme` localStorage key and applied as `data-theme` on `<html>`.

## Surfaces
- Solid surfaces only. Elevation comes from shadow and a 1px border (`--shadow-pop`, `--e2`, `--e3`).
- No translucent panels and no backdrop blur anywhere. The only exception is the command palette (`.cmd`), which keeps its glass look.
- Popovers, dialogs, menus and toasts use `--float`.

## Type and spacing
- Font: Inter Variable. Sizes 11 (eyebrow), 12 (meta), 13 (UI), 14, 16 (document), 22, 28.
- 8px rhythm: 4, 8, 12, 16, 24, 32.
- Radii: 4, 6, 8, 12.

## Interaction
- Anything that navigates is a real `<button>` or link with a hover state and pointer cursor.
- Calendar: 80px per hour, event pills with 7px/10px padding.
- Window: frameless with a 36px in-app title bar; Windows draws the caption buttons in theme colours via the title bar overlay, which keeps snap layouts.
- Sidebar toggles with Ctrl+B; the choice is stored under `voxel.nosb`.

## Brand
- Name: Voxel. Mark: stepped V made of square cells.
- Wordmark: one vector, V cells plus the letters "oxel" outlined from Inter at weight 620, with the o tucked under the arm of the V and a small clear gap. Do not rebuild it from live text; spacing must not depend on font rendering.
- Source of truth: `src/ui/Mark.tsx` (`Wordmark`) and the two inline `svg.wmk` elements in `site/index.html`. Regenerate them together.
- Favicon is the V mark only.

## Accent use (0.3.42)
- Fills are neutral: primary buttons, selected tabs and chips use the ink colour, not the brand colour.
- Cobalt appears in small doses only: line charts, the selected cell outline, today markers, links and focus rings. No glow halos.
- Charts are built from square blocks (the voxel cell) rather than smooth gradient bars.
- The page column is centred with a fixed max width; the page title sits inside that column.
