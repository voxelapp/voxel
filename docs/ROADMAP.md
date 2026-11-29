# Roadmap and feature queue

Current focus, in order: landing art pass, app design pass (type, motion, ring animations), exam syllabus presets from official sources, then the sync server deploy. No dates.

Order is priority. Update this file in every push that ships or reorders work.

## Shipping now
- Windows one-click installer, portable zip, auto-update
- Project site (GitHub Pages)
- Focus timer chip, stop summary, palette start toast
- Solid surfaces, roomier calendar, custom title bar, sidebar toggle
- Interactive Home cards
- Theme switch: Dark (Cobalt brand), Black, Light
- Three-year demo dataset
- Subject towers on Home and Syllabus: one block per topic, solid for confident, hatched for learning, dashed for not started
- Subjects as tags with a filter, multi-subject timed practice (0.1.11)
- Full pomodoro in Focus (rounds, breaks, live ring), phone layout with bottom tabs, tower labels by syllabus name, titlebar buttons follow theme (0.1.12)

## Next (study planning and tracking come first)
1. Study features: reminders and notifications, multi-exam countdowns, syllabus tracker (presets fetched from official sources), test mode, planner daily-note link, note templates, PDF export
2. Natural-language quick-add: animated date popovers and click-to-edit chips (parsing and preview chips shipped)
3. Windows-runner screenshot workflow for real-window verification
4. Dedicated Settings screen (theme switch currently lives in About and the palette)
5. Polish pass: shared button, input and menu styles, empty states, first-run onboarding
6. Site redesign pass: animated sections, interactive product shots
7. Second brain: backlinks panel, graph view, Home resurfacing of old notes, local semantic search
8. Code signing (SignPath Foundation)
9. Android build (Capacitor, needs an Android SDK runner), then macOS
10. Tower mechanic in more places: weekly block goal, per-test towers, block-placed feedback

## Known gaps
- Windows install flow verified on a CI runner only
- Planner drag, Google sign-in and the sync server need live verification
- Focus history does not display session notes yet
- Home day bars open Focus, not a per-day view
- Reminders and notifications: shipped in 0.1.3 (see DECISIONS.md).
- Templates and PDF export: shipped in 0.1.5.
- Test tracker: upcoming/past split, per-subject marks, question paper attachments, insights. Shipped in 0.1.6.
Home Exams card now also lists upcoming tracker tests (each opens Tests).

## Semantic recall (spec)
- Extract text from every imported PDF per page (pdf.js), chunk by passage, embed locally, index stored on the device next to the library (never uploaded).
- Search shows a snippet with file and page number. Click opens the reader on that page with the matched passage highlighted.
- Meaning-based and typo tolerant: "adjoin" or "adjugate" finds "adjoint of a matrix".
- Ask Voxel answers from these passages and cites file and page.
- Limits: scanned PDFs without a text layer need on-device OCR (later step); large files index in the background.
- Hardware tiers (detected at first run, shown in Settings with a manual override, opt-in download, free models only):
  - Off: under 8 GB RAM or very old CPU. No model, no background indexing. Keyword search stays. Settings says why.
  - Small: 8 GB RAM, no usable GPU. Quantised MiniLM-class multilingual model (about 25 to 120 MB download, under 300 MB RAM).
  - Standard: 12 GB+ RAM or a GPU with 4 GB+ VRAM. e5-small / bge-small class (about 120 MB download).
  - Large: 16 GB+ RAM and a GPU with 6 GB+ VRAM. bge-m3 class, better on typos and mixed language (about 600 MB quantised download).
  Exact sizes are checked against the model cards when the work starts.
- Android never runs a model. The index is built on the PC and synced as a file to the user's own storage (his Drive app folder or direct device sync). The phone searches that index; queries are embedded by a tiny lookup of the stored vectors plus keyword match. PC off or no model: the phone keeps the last synced index and falls back to keyword search for new files.
- XL tier (GPU with 8 GB+ VRAM and 16 GB+ RAM): Qwen3-Embedding-4B (Apache 2.0, 100+ languages, 32k context, MTEB multilingual leaderboard family, https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF), Q4_K_M quantised, about 2.5 GB download and about 3.5 GB VRAM. Optional Qwen3-Reranker-0.6B on the top 20 results (https://huggingface.co/Qwen/Qwen3-Reranker-0.6B). Qwen3-Embedding-8B is not used: it needs more than 8 GB VRAM once quantised plus overhead. Opt-in download, GPU first, CPU fallback. Exact sizes re-checked at build.

### Semantic recall, stage 1 (0.3.56)
Shipped: page text of every imported PDF is read on the device into a small local index (IndexedDB "voxel-passages", never synced or uploaded). Ctrl+K shows an "In files" group with the matching passage, file name and page, typo tolerant (one slip per word, two for long words, prefix and phrase boosts). Enter opens the reader on that page.
Not yet: the embedding model and hardware tiers above (meaning-based matches, not just word and typo matches), highlight of the passage on the page, scanned PDFs (OCR), Ask Voxel answers, Android index sync.
