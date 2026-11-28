# References and sources

Pattern literacy, not copying. Record each pattern adopted, in neutral wording, and where it came from.

## Licensing rules
- The repo is AGPL-3.0 and public. Only use assets and code that are MIT, Apache-2.0, CC0 or explicitly free for commercial use.
- Credit sources whose license requires attribution. Log every borrowed element in `ASSET_SOURCES.md`.
- Reference-only sites (screenshots, concept shots) inform design; no pixels or code are taken from them.

## Source types
- Product UX: Notion, Bear, Todoist, Linear, Things, Obsidian, Raycast, Cron.
- Open source code to read: AFFiNE, Logseq, Joplin, AppFlowy, SiYuan, Outline.
- Free UI element sources: uiverse.io (check each element's license), Figma Community (check each file), Godly, Collect UI, Lapa Ninja, Mobbin (reference only).

## Patterns adopted
| Pattern | Origin type | Where used |
| --- | --- | --- |
| Command palette with grouped actions | Launcher apps | `src/panels/Overlays.tsx` |
| Persistent running-timer chip | Time trackers | `src/ui/FocusBits.tsx` |
| Stat cards that navigate with a pre-applied filter | Task managers | `src/views/Home.tsx` |

## Accounts on resource sites
None created yet. Record only the site name and that an account exists. Credentials live in the secure store, never here.

## Theme colour reference (not used): AFFiNE design tokens, superseded by docs/BRAND.md
- Source: https://github.com/toeverything/design (packages/theme/src/v2/variables.ts), checked 2026-11-28. The repo is MPL-2.0. Only colour values are used as reference; no code is copied.
- Dark: background #141414, panel #252525, border #414141, text #e6e6e6 / #929292 / #7a7a7a, hover #ffffff17, brand #1e96eb, link #7ac8ff.
- Light (for a later pass): background #ffffff, secondary #f5f5f5, tertiary #f3f3f3, border #e6e6e6, text #141414 / #7a7a7a / #929292, brand #1e96eb, link #035f9f.
