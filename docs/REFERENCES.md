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

## Free UI and template sweep (checked 2026-11-28)

Rule: only MIT, Apache, CC0 or CC BY 4.0 material is adapted into Voxel, restyled with Voxel tokens (Cobalt on graphite). Anything else is reference only. Credit goes here.

| Source | Licence | Use | Notes |
|---|---|---|---|
| HyperUI, https://github.com/markmead/hyperui | MIT (LICENSE read) | Adapt: marketing sections (headers, feature grids, pricing, CTAs, testimonials, footers) for the landing page; application patterns (stats, tabs, toggles, empty states, progress bars, button groups, badges) for the app | Markup is Tailwind; rebuilt in plain CSS on our tokens. About 60 families, light and dark variants rendered and reviewed |
| Uiverse Galaxy, https://github.com/uiverse-io/galaxy | MIT (LICENSE read) | Reference for toggles and checkboxes only | About 1,200 buttons and 1,200 checkboxes reviewed. Most are decorative (neon, glow, mascot faces) and clash with the brand, so only simple switch and checkbox mechanics are considered |
| shadcn/ui, https://github.com/shadcn-ui/ui | MIT | Reference for primitives (select, popover, calendar, command menu) | Pattern source for the native control restyle |
| Magic UI, https://github.com/magicuidesign/magicui | MIT | Reference for restrained landing motion | No glow or particle effects, per BRAND.md |
| Flowbite, https://github.com/themesberg/flowbite | MIT | Reference for form controls | |
| daisyUI, https://github.com/saadeghi/daisyui | MIT | Reference for control states | |
| Figma Community free files | CC BY 4.0 per Figma's licence page, https://help.figma.com/hc/en-us/articles/360042296374-Figma-Community-copyright-and-licensing | Reference now, adapt only with credit and a per-file licence check (creators may add terms) | Candidates found: Modern Dark Landing Page Free UI Kit, palm ui's SaaS website kit (dark), Bento UI Kit 60+ Dark Components, Nova Metrics SaaS landing page kit. Signed up with an agent account (the web app is slow in the remote browser, so files are inspected as reference only so far). Licence on the Modern Dark Landing Page kit page reads CC BY 4.0 |
| Cruip free templates | No licence file found in the repositories | Not used | Cannot adapt without a licence |
| Preline | Custom licence (not an SPDX one), not reviewed in full | Not used | |
| Dribbble freebies | Per-shot terms | Reference for mood only, nothing copied | |
| Framer Marketplace SaaS templates, https://www.framer.com/marketplace/templates/categories/saas/ | Framer Community terms: free templates carry a limited commercial licence, no redistribution or republishing of the template, and templates live inside Framer with no code export (https://www.framer.com/legal/community-terms) | Not used as code. Reference for layout and pacing only | Voxel is public AGPL, so a Framer template cannot be included or republished |
| shadcn-admin, https://github.com/satnaing/shadcn-admin | MIT | Reference for app dashboard cards, tabs and sidebar density | Live demo reviewed |
| TailAdmin free, https://github.com/TailAdmin/free-react-tailwind-admin-dashboard | MIT | Reference for stats cards and chart layout | Live demo reviewed |
| Flowbite admin dashboard, https://github.com/themesberg/flowbite-admin-dashboard | MIT | Reference | |
| Tailwind Toolbox landing page, https://github.com/tailwindtoolbox/Landing-Page | MIT | Reference for section order | |
| Heroicons, Tabler Icons, Phosphor, Octicons | MIT | Icon alternatives if Lucide gaps appear | |
| Lucide, https://github.com/lucide-icons/lucide | ISC (plus MIT for Feather-derived icons), already used in the app | Icons | GitHub shows no single SPDX id; the licence file has both notices |
| Radix Colors, https://github.com/radix-ui/colors | MIT | Reference for accessible neutral scales | |

## Landing page design reference
- Tessel Blocks (Framer template, https://www.framer.com/marketplace/templates/tessel-blocks/): studied for structure, spacing and section composition only. No code, artwork or wording is copied; all drawings are generated by our own code.
- Fonts (all SIL OFL 1.1, self-hosted in site/fonts): Inter Tight, Instrument Serif, JetBrains Mono.
- Landing 3D hero: three.js 0.187 (MIT, https://github.com/mrdoob/three.js), bundled into site/hero3d.js. The cube scene, shaders and floor grid are our own code.
- Inspiration only, nothing copied (no code, artwork or wording): the Nightfold, Unveil and Antimatter Framer previews, for pacing, type scale and section rhythm.
- Inter (SIL OFL 1.1) is also used on the landing page.

## Fonts (SIL Open Font License 1.1, self-hosted)
- Bricolage Grotesque (display), Hanken Grotesk (text) and JetBrains Mono (labels), via the Fontsource packages. Used on the landing site and being carried into the app.

## Data safety (v0.3.7)
- Apple Notes, Recently Deleted: https://support.apple.com/guide/iphone/delete-and-recover-notes-iph904eee369/ios . Took: deletes are recoverable, one calm list, one action per row.
- Obsidian, File recovery: https://obsidian.md/help/plugins/file-recovery . Took: periodic local snapshots with a fixed retention, restore from a list.
- Notion, delete and restore: https://www.notion.com/help/duplicate-delete-and-restore-content . Took: restore returns the item to where it was.
- Bear, backup and restore: https://bear.app/faq/backup-restore/ . Took: keep a safety copy before any restore.
- Standard Notes, duplicates on conflict: https://github.com/standardnotes/forum/issues/1569 . Took: keep both texts as a clearly named copy, never overwrite silently.

## Rings, completion and capacity (v0.3.8), 24 sources
Read in full: Apple Fitness teardown (productguys.arthakram.in/teardowns/apple-fitness-rings): an unfinished arc makes the gap visible, three rings is the number you can state aloud. Took: two rings on Focus, one on the planner. Streaks teardown (gummble.com/showcase/streaks-ios): ring fill on tap, counts as the only gamification. Things 3 (blakecrosley.com/guides/design/things): the check fills, then ticks, about 500 ms. Took: a 340 ms ease-out ring pulse plus a drawn tick, off under reduced motion.
Scanned for pacing, state and density:
- https://journals.sagepub.com/doi/10.1177/13548565261442032
- https://swipefile.design/ref/mobile-streaks/
- https://mobbin.com/explore/screens/9badad21-688b-4324-902b-4660eb1d77ed
- https://www.ripplix.com/library/select-todoist-productivity-5830
- https://help.sunsama.com/docs/usage-guides/tasks/planned-and-actual-times/
- https://www.usemotion.com/help/project-management/capacity-planning/capacity-planning-faq
- https://ixd.prattsi.org/2022/09/design-critique-forest-ios-app/
- https://dailydesignchallenge.com/breakdowns/forest/
- https://dezzayn.com/apps/opal
- https://docs.gentler.app/understanding-your-activity-path/what-is-the-activity-path
- https://ouraring.com/blog/readiness-score/
- https://www.uxsnaps.com/daily-health-dashboard
- https://m3.material.io/components/progress-indicators/guidelines
- https://blakecrosley.com/guides/design/amie
- https://akiflow.com/features/time-blocking
- https://builtux.com/why-linear-feels-instant-optimistic-ui-local-first-ux-2026/
- https://dailydesignchallenge.com/breakdowns/structured/
- https://help.reclaim.ai/en/articles/6332766-focus-time-overview-defend-time-for-productive-work
- https://interfacelineage.com/apple-watch-activity-rings
- https://uiland.design/screens/superlist/screens/2268fd7b-af0e-4626-b630-fc432066b9ff/flows/marking-tasks-as-completed
- https://screenrove.com/ticktick/product/ticktick-product-pomodoro
- https://screensdesign.com/showcase/flow-focus-pomodoro-timer
Running total in this file: 36 sources.
Search (v0.3.9): typo tolerance uses one slip per four letters with swaps counted as one (optimal string alignment distance), so "determinatns" finds "Determinants". Ranking puts the group holding the best match first, as Raycast, Linear and Obsidian's quick switcher do.
Focus mode (v0.3.11), 8 sources: iA Writer https://ia.net/writer/support/editor/focus-mode/focus-mode-windows (a shortcut, off by default, best full screen), Bear https://bear.app/faq/hide-the-sidebar-and-note-list-on-mac-and-ipad/ (editor alone, one step back), Typora https://docs.typora.io/guide/writing-modes , Obsidian Zen Mode https://community.obsidian.md/plugins/zenmode , Notion page styling https://www.notion.com/help/customize-and-style-your-content , Apple Notes https://ladedu.com/how-to-focus-in-apple-notes-for-mac/ , Ulysses https://help.ulysses.app/en_US/dive-into-editing/editor-customization-guide , Craft https://support.craft.do/en/introduction/shortcuts . Took: hide everything but a centred 740 px column, a toolbar button plus Ctrl Shift F and F11, Esc leaves.

## Timed practice, plain countdown (v0.3.13)
Pomofocus https://pomofocus.io/ (big numerals, presets, one primary button); Pomofocus teardown https://swipefile.design/ref/pomofocus-timer/; Apple Clock timer https://www.petercountsdesigns.com/apple-clock; Toggl timer https://docs.toggl.com/overview-of-the-timer-page and https://toggl.com/features/work-timer; Forest https://apps.apple.com/us/app/forest-focus-for-productivity/id866450515; Flow https://www.flow.app/ and https://apps.apple.com/us/app/flow-focus-pomodoro-timer/id1423210932; Be Focused https://apps.apple.com/us/app/be-focused-focus-timer/id973130201; Session https://www.stayinsession.com/learn/getting-started-with-session-pomodoro-app; 3 hour exam timers https://focustomato.app/3-hour-mock-exam-timer.html, https://pomodorotimer.com.au/pages/3-hour-timer, https://freeexamtimer.com/, https://www.seatingplan.com/tools/examclock; NTA CBT interface https://nta.ac.in/Download/AboutCBT.pdf and https://vacademy.io/blog/nta-mock-vs-tcs-console-jee-main-interface/.
Took: preset chips plus custom minutes, one large tabular countdown, a thin progress line, Pause and End only, no per-question controls, optional score afterwards.

## Right-click menus (v0.3.14)
Linear https://linear.app/now/invisible-details; Notion https://www.notion.com/help/duplicate-delete-and-restore-content; Things https://www.macstories.net/reviews/things-for-ipad-adds-enhanced-cursor-support-with-context-menus-and-special-clicks/; Apple HIG https://developer.apple.com/design/human-interface-guidelines/context-menus; Untitled UI https://www.untitledui.com/components/context-menus; VS Code https://code.visualstudio.com/api/ux-guidelines/context-menus; Material 3 https://m3.material.io/components/menus; Obsidian https://obsidian.md/help/plugins/file-explorer; Fluent 2 https://fluent2.microsoft.design/components/web/react/core/menu/usage/; Radix https://www.radix-ui.com/primitives/docs/components/context-menu.
Took: short menus, most used action first, destructive action last and red, a divider before it, shortcut hints on the right, text fields keep the native menu (cut, copy, paste, spell).

## Browser shortcuts in a desktop webview (v0.3.15)
WebView2 AreBrowserAcceleratorKeysEnabled spec https://raw.githubusercontent.com/MicrosoftEdge/WebView2Feedback/master/specs/AreBrowserAcceleratorKeysEnabled.md ; WebView2 browser features https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/browser-features ; ICoreWebView2Settings3 https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2settings3?view=webview2-1.0.4314.35 ; Tauri request to expose it https://github.com/tauri-apps/tauri/issues/16306 and the merged change https://github.com/tauri-apps/tauri/pull/16397 .
Took: swallow Ctrl+J/U/S/P/F/L/D/G/H/O/E, Alt+Left/Right, mouse back/forward and (release builds only) reload and devtools keys, in a capture-phase handler that leaves Voxel's own keys alone. The native switch is tried separately once a build confirms the installed Tauri accepts it.

## Full-page PDF reader (0.3.18)
Studied for the reader layout. 7 apps, 18 pages read (docs and help pages; no screenshots taken of the apps themselves).
- Apple Preview, sidebar with thumbnails and table of contents, one tap to toggle: https://support.apple.com/guide/preview/view-pdfs-and-images-prvw11470/mac , https://tidbits.com/2016/03/13/the-power-of-preview-viewing-images-and-pdfs/
- Adobe Acrobat, navigation pane with page thumbnails and bookmarks, full screen mode: https://helpx.adobe.com/acrobat/using/page-thumbnails-bookmarks-pdfs.html , https://helpx.adobe.com/acrobat/using/viewing-pdfs-viewing-preferences.html
- Zotero reader, left sidebar with thumbnails, outline and annotations tabs: https://www.zotero.org/support/pdf_reader , https://libguides.lib.hku.hk/zotero/pdfs
- Obsidian, PDFs open in their own tab, back to the vault: https://obsidian.md/help/pdf , https://obsidian.md/help/pop-out-windows
- SumatraPDF, fit page and fit width modes, per-file position remembered: https://www.sumatrapdfreader.org/docs/Viewing-modes , https://www.sumatrapdfreader.org/docs/How-we-store-settings
- Okular, navigation panel with contents and thumbnails: https://docs.kde.org/stable_kf6/en/okular/okular/navigating.html
- Notability, users ask for a full screen mode that hides chrome: https://www.reddit.com/r/notabilityapp/comments/nwnhq0/feature_request_full_screen_mode/
Took: left panel with Pages and Outline tabs, fit width and fit page buttons, last page remembered per file, header that hides in full screen and returns when the pointer reaches the top edge, Esc to leave.
