# Renaming the product

User-facing name lives in `brand.json` (read by the app, the Electron window title and the sync dialog).
Run `node scripts/rename.mjs "New Name" new-slug` to update it plus README, LICENSE, package.json, electron-builder.yml, index.html, the landing site and the server docs.

Left alone on purpose (internal, safe to rename later, but renaming resets local settings):
- `appId: app.slate.desktop` in electron-builder.yml (to-rename before the first public release)
- localStorage keys `slate.*` / `slate-*`, the preload bridge `window.slate`, the sync header `X-Slate-Version` and the encryption salt `slate-sync-v1` (changing the salt breaks existing encrypted data)
- the CSS variable `--c-slate` (a colour name, unrelated)
