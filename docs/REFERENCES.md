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

## Dropdowns, selects, comboboxes with long labels (0.3.19)
17 pages read (docs and design guidance; headless shots are of Voxel only).
- https://m3.material.io/components/menus/guidelines , https://m3.material.io/foundations/writing/text-truncation , https://github.com/material-components/material-web/discussions/5176
- https://www.radix-ui.com/primitives/docs/components/select , https://github.com/radix-ui/primitives/issues/1363
- https://ui.shadcn.com/docs/components/base/combobox , https://v3.shadcn.com/docs/components/combobox , https://ui.shadcn.com/docs/components/radix/command , https://github.com/dip/cmdk , https://www.shadcn.io/combobox-examples
- https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons , https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons
- https://linear.app/docs/display-options , https://hairlineui.com/ui/filter-bar
- https://www.notion.com/help/guides/database-properties-help-organize-your-teams-information , https://www.notion.com/help/views-filters-and-sorts
Took: one line per option with ellipsis and the full text as tooltip, a search field once the list passes 8 options, group headers (Notes, Tasks), popover width capped, popover rendered at the page root so no parent can offset it, active row scrolled into view.

## Split views, narrow layouts, toolbar overflow (0.3.19)
16 pages read.
- https://developer.apple.com/design/human-interface-guidelines/split-views , https://appguidelines.com/human-interface-guidelines/version/29/split-views/ , https://developer.apple.com/documentation/swiftui/navigationsplitview.md
- https://m3.material.io/foundations/layout/canonical-layouts , https://m3.material.io/components/navigation-rail/guidelines
- https://learn.microsoft.com/en-us/windows/apps/develop/ui/layouts-with-xaml , https://fluent2.microsoft.design/layout/ , https://github.com/MicrosoftDocs/windows-dev-docs/blob/docs/hub/apps/design/layout/responsive-design.md
- https://fluent2.microsoft.design/components/web/react/core/toolbar/usage/ , https://www.honestui.com/docs/product/overflow-toolbar , https://developer.apple.com/documentation/swiftui/toolbaroverflowmenu
- https://github.com/microsoft/vscode/issues/67210 , https://stackoverflow.com/questions/76757843/how-can-i-adjust-the-minimal-width-height-of-an-editor-group-in-vs-code
- https://culturedcode.com/things/support/articles/3238254/ , https://www.todoist.com/help/todoist/features/customize-the-sidebar-and-navigation-menu-in-todoist-S9JLTYqZV
- https://helpx.adobe.com/acrobat/desktop/get-started/preferences-and-settings/customize-toolbar.html
Took: in a split the file list collapses behind a toggle instead of squeezing, header buttons turn into icons, the annotation toolbar wraps instead of clipping, split limited to 30 to 70 percent, page title stays on one line.

## Back / forward history (title bar)
Studied how editors and browsers do history navigation. Taken: arrow buttons next to the sidebar toggle, disabled when empty, shortcut in the tooltip, Alt+Left/Right as the main keys, mouse back/forward buttons, a new visit drops the forward list, a view picking its first item is not a new step.
- Obsidian, back/forward buttons in the title bar, Ctrl+Alt+Left/Right: https://obsidian.md/changelog/2020-04-27-desktop-v0.4.0/
- Notion, Ctrl+[ back, Ctrl+] forward: https://www.notion.com/help/keyboard-shortcuts
- VS Code, Go Back / Go Forward (Alt+Left / Alt+Right on Windows): https://code.visualstudio.com/docs/reference/default-keybindings
- Linear, visual back/forward buttons plus Cmd+Arrow and Cmd+[ ]: https://linear.app/changelog/2021-09-23-desktop-navigation
- Microsoft Edge, Alt+Left go back, Alt+Right go forward: https://support.microsoft.com/en-us/edge/keyboard-shortcuts-in-microsoft-edge
- Chrome keyboard shortcuts: https://support.google.com/chrome/answer/157179?hl=en
- Arc (command bar and shortcut list): https://start.arc.net/command-bar-actions

## Android tablet and S Pen
Taken: keep the desktop split layout on a 12.4in landscape tablet (list-detail), larger touch targets only on coarse pointers, pen button maps to eraser, hover ring, pressure strokes, touch ignored while the pen is active.
- Pointer events and pen buttons (buttons bit 2 barrel, bit 32 eraser): https://developer.mozilla.org/en-US/docs/Web/API/MouseEvent/buttons , https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events , https://www.w3.org/TR/pointerevents4/
- Samsung Notes with the S Pen: https://www.samsung.com/us/support/answer/ANS10003634/ ; S Pen Air actions: https://www.samsung.com/us/support/answer/ANS10003221/
- GoodNotes for Android (layout, toolbar): https://support.goodnotes.com/hc/en-us/articles/7378598719759-Get-Started-With-Goodnotes-for-Android-Windows-and-Web , https://support.goodnotes.com/hc/en-us/articles/8900755183631-Customize-the-toolbar
- Notability, writing with a pen: https://support.gingerlabs.com/en-us/articles/16300204-writing-with-apple-pencil
- Android large screens, canonical list-detail layouts: https://developer.android.com/develop/adaptive-apps/guides/list-detail , https://developer.android.com/guide/topics/large-screens , https://developer.android.com/develop/ui/views/layout/canonical-layouts
- Sideloading and Play Protect: https://support.google.com/android/answer/2812853?hl=en , https://www.howtogeek.com/two-ways-to-install-apps-when-google-play-protect-wont-allow-it/

## Reader batch (0.3.28)
- pdf.js legacy build for browsers without recent JavaScript features: https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions#which-browsers-are-supported
- Wheel events with ctrlKey carry touchpad pinch in Chromium: https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event
- Iterator helpers shipped in Chromium 122, Promise.withResolvers in 119 (compat tables): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator , https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers

## Sidebar sound player (0.3.32)
- Spotify desktop: Your Library and Now Playing anchored in the app frame, not floating over content: https://newsroom.spotify.com/2023-06-20/spotify-desktop-experience-redesign-your-library-now-playing-views-customize/
- Apple Music MiniPlayer: controls appear on hover, tiny footprint, volume in the control row: https://support.apple.com/guide/music/use-music-miniplayer-mus71d7dcfce/mac
- Arc: a small media controller appears at the bottom of the sidebar while audio plays: https://start.arc.net/master-multitasking
- Arc Spotify integration (same bottom-of-sidebar mini player): https://arc.net/integrations/spotify
- Obsidian Soundscapes plugin: ambient player lives in the status bar, volume remembered: https://community.obsidian.md/plugins/soundscapes
Took: bottom-of-sidebar placement (Arc, Spotify), play button first then title and time, volume and stop revealed on hover (Apple Music), a small icon with play state when the sidebar is collapsed.

## Landing redesign (0.3.33), reference pass
Pages resolved (43): linear.app, notion.com, raycast.com, arc.net, culturedcode.com/things, obsidian.md, stripe.com, vercel.com, figma.com, framer.com, cal.com, superhuman.com, craft.do, bear.app, todoist.com, ticktick.com, sunsama.com, usemotion.com, reflect.app, anytype.io, logseq.com, capacities.io, goodnotes.com, notability.com, remnote.com, supernotes.app, amie.so, akiflow.com, fey.com, resend.com, clerk.com, posthog.com, cursor.com, zed.dev, warp.dev, ia.net/writer, readwise.io, tana.inc, height.app, lemon.ai, attio.com, loom.com, retool.com.
Read in full (20): linear.app, raycast.com, culturedcode.com/things, obsidian.md, stripe.com, vercel.com, framer.com, cal.com, superhuman.com, craft.do, bear.app, sunsama.com, reflect.app, goodnotes.com, remnote.com, resend.com, cursor.com, zed.dev, attio.com, notion.com.
Took:
- Obsidian, Bear, Things: one short promise as the hero, three plain beats, calm and product-first, no stock art.
- Linear, Stripe, Cursor: large statement headlines with a small label above, real product UI as the hero visual, tight grid, restrained colour.
- Raycast: keyboard-first story with the shortcut shown as part of the visual.
- Goodnotes: "annotate PDFs" as its own section with the product shot; per-use-case sections for students.
- RemNote: study-specific proof sections (flashcards, exams) without inflated numbers. Voxel states no user counts.
- Cal.com, Resend, Zed: open-source and developer trust blocks (licence, source link, MCP) placed near the end.
- Avoided: customer-logo walls, fake stats, gradient blobs, AI sparkle art, stock photos.

## Landing motion (0.3.34)
Pages opened: https://affine.pro/ (read, plus headless scroll captures at four depths). Search results pointed to gallery pages (landingpagegallery.com, screenrove.com, narrowlabs.design) that returned no readable content, so they are not counted.
Seen on affine.pro: staged hero entrance with the product card rising under the headline, scroll-linked product visuals that settle into place, floating tool chips converging on one mark, hover cards on feature tiles, a Rive/Lottie animated hero.
Took: staged hero entrance, hero shot that tilts flat as you scroll, shots that lift into place, section reveals with stagger, an animated Ctrl+K palette that types and fills in, hover lift on cards and buttons. Left out: logo walls, Rive/Lottie weight, anything that runs without reduced-motion support.

## Focus timer and stats rebuild (0.3.43)
Images actually viewed: 44 frames. Useful screens: 12 (Session App Store frames x4, Focus To-Do App Store frames x4, Toggl Track App Store frames x4). The rest were app icons (Be Focused, Forest, Oura, Strava; no screens), marketing frames (Flow, Linear Insights poster, Vercel observability, Forest onboarding x5) and a Session blog card. Not seen: Pomofocus, Tide, real Linear Insights or Stripe dashboards.
Sources: apps.apple.com listings for Session (id1521432881), Focus To-Do (id966057213), Toggl Track (id1291898086); flow.app; linear.app/insights; vercel.com/products/observability; uiland.design Forest screens.
What the useful screens showed:
- Focus To-Do: timer is a hairline ring with very light, large numerals on a calm full-bleed background; one pill to start; secondary controls tiny at the bottom.
- Toggl: one soft track plus one arc, state word above the digits, a single wide primary button, controls reduced to a segmented pair.
- Session: dense dark analytics, small stacked week bars, pie, tables with small stat rows; sections separated by space and rules, not stacked boxes.
Why ours read cheap: every section was the same boxed card, so nothing led; a thick bright ring; heavy digits; saturated primary subject colours at full strength; an orange goal line outside the palette; centred small numbers with no scale contrast.
Second pass (0.3.44): live pages rendered in a browser and viewed: Pomofocus app (pomofocus.io), Tide landing, Linear Insights landing, Vercel observability landing, Forest landing. Four 404 or consent pages (Pomofocus report, Stripe, Toggl) were discarded. Running total of images viewed for this rebuild: 52, of which 16 real app or product screens. Takeaways: Pomofocus keeps one high-contrast Start and tasks directly under the timer; Vercel charts use a single thin line, one marker and a tooltip, with lots of space.

## Task priority ordering (0.3.49)
Honest count: 2 help pages read in full as text (Todoist "Default sorting order", TickTick "Manage Tasks with Group & Sort"). 0 product screenshots viewed this pass. Linear display-options and Things were not read.
Sources: todoist.com/help/todoist/features/default-sorting-order-in-todoist-mqmgerY7, help.ticktick.com/articles/7056594711640801280.
What they showed: Todoist smart sort is date and time, then priority, then deadline, then manual, then created; label views sort priority first. TickTick separates Group by (time, priority, created) from Sort within a group.
What we took: Voxel sorted by exact due time, so a P1 due 11 PM sat under a P3 due 8 AM and ties never happened; the ordering is now calendar day, then priority, then time. A By priority grouping like TickTick's Group by Priority. Number keys to set priority. We did not copy any layout.

## Landing page pass 1 (before the rebuild)
Images actually viewed: 12 live-page frames at 1351 wide (first 2700 px of notion.com, affine.pro, linear.app, obsidian.md, three frames each). Not seen: lower sections of each page, mobile layouts.
What they showed: Notion leads with one plain sentence, two buttons and a large product window on a rich image; sections are a heading plus three short columns. AFFiNE leads with a big headline with inline marks, a real product frame with depth, a trust line, then a feature grid of product cards. Linear is dark with a headline, a real app frame, a logo row, and numbered "fig" wireframe illustrations. Obsidian leads with the download button, an app frame, and large text blocks with alternating visuals.
What we take (never a layout copy): a real product frame in the hero, short three-column benefit rows, a feature grid with live-looking mini visuals drawn from our own voxel block, a quiet trust and privacy section, download and pricing-style block, full footer. What we avoid: group study on the landing, glow, gradient blobs.
