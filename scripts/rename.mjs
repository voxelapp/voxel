// Rename the product everywhere user-facing in one go.
// usage: node scripts/rename.mjs "New Name" new-slug [owner/repo] [example.host]
// Internal keys (localStorage keys, the preload bridge, appId) are left alone on purpose; see docs/RENAME.md.
import fs from 'node:fs'; import path from 'node:path'
const [name, slug, repo, host] = process.argv.slice(2)
if (!name || !slug) { console.error('usage: node scripts/rename.mjs "New Name" new-slug [owner/repo] [example.host]'); process.exit(1) }
const b = JSON.parse(fs.readFileSync('brand.json', 'utf8')); const old = { ...b }
const next = { name, slug, repo: repo || b.repo.replace(b.slug, slug), exampleHost: host || b.exampleHost.replace(b.slug, slug) }
fs.writeFileSync('brand.json', JSON.stringify(next) + '\n')
const files = ['README.md', 'LICENSE', 'package.json', 'electron-builder.yml', 'index.html', 'docs/ASSET_SOURCES.md', 'site/index.html', 'site/style.css', 'server/README.md', 'server/package.json', 'server/fly.toml', 'server/render.yaml', 'server/Dockerfile']
const swaps = [[old.repo, next.repo], [old.exampleHost, next.exampleHost], [old.name, next.name], [`"name": "${old.slug}"`, `"name": "${next.slug}"`], [`name = "your-${old.slug}-sync"`, `name = "your-${next.slug}-sync"`], [`${old.slug}-sync`, `${next.slug}-sync`], [`${old.slug}_data`, `${next.slug}_data`], [`/brand/${old.slug}.svg`, `/brand/${next.slug}.svg`]]
// "<name> contributors" in the licence/author lines follows the new name too (covered by the name swap).
for (const f of files) { if (!fs.existsSync(f)) continue; let s = fs.readFileSync(f, 'utf8'); for (const [a, c] of swaps) s = s.split(a).join(c); fs.writeFileSync(f, s) }
console.log(`Renamed ${old.name} -> ${next.name}. Review with git diff. Also rename public/brand/${old.slug}.svg if you want the file name to match.`)
