# BUILD NOTES v5.305 — Parity + Image Occlusion (trial, DEVICE UNVERIFIED)

Base: v5.303 (`b0d2584`, PR #120 merge). Branch: `publish/v5.305-parity` (local only, not pushed by this build).

## What changed
- New `apex-parity.js` (deferred): notes `[[links]]`/backlinks/aliases logic, Anki-parity
  (search syntax, true retention, forecast, sibling burying, type-in grading, calibration
  report), Image Occlusion core + studio UI. Node-exportable for tests.
- New `mind-parity-core.js`: Mind Studio durable IndexedDB (`apex-mind-studio` v1 — separate
  from legacy `apex-mindmaps` v1 to avoid shape collision), layouts
  (radial/tree-right/tree-left/org/free), Outline, styles, OPML/Markdown/print export.
- `mind-studio.html`: loads core, autosaves every mutation, seeds templates only on first run,
  `?map=<id>` deep link, layouts/Outline/styles sheets, persisted toolbar customization,
  save-state indicator. Badge v5.305.
- `apex-core.js`: `expandNote`/`renderCard` occlusion cases (delegates to ApexOcclusion,
  honest fallback), search section strings.
- `apex-library.js`: notes Arabic-normalized search + `tag:`, templates, Markdown export with
  frontmatter/wikilinks, aliases + word count + links/backlinks panel; global search now
  covers page notes, sheets, mind nodes (ال-prefix tolerant matching).
- `apex-study.js`: occlusion entry points (decks + deck menu), type-in checkbox, deck parity
  stats card, browse Anki search syntax with unknown-operator errors, sibling burying with
  undo restore, type-in verdict, occlusion source chip; backup includes both mind DBs and
  notes-scope now carries annotated documents + ink/sheets stats (old notes backups still
  restore). `APP_VERSION='5.305'`.
- `index.html` / `service-worker.js` / `precache-manifest.json` / `scripts/gen-precache.mjs`:
  version 5.305, precache regenerated (117 entries; apex-parity critical, mind-parity-core optional).

Occlusion cards are real `type:'occlusion'` cards in the existing `cards` store (shared
`noteId`, `ord` = rect index), image as compressed data URI in `fields.occlusion` — existing
FSRS review, queue, backup and deck export work unchanged. Modes: hide-all / hide-one.

## Evidence
- `tests/parity-v5305.test.mjs`: 14/14 pass.
- Headless Chromium smoke (local server, 420px): 15/15 pass — occlusion review mask/no label
  leak/type-in/reveal/source/rate, sibling buried, parity stats, browse search, note links,
  global search page-note, studio opens, mind seed/edit/persist-across-reload/outline/layout
  persisted, no page errors.
- Relevant existing suites: apex-quality 20/20; backup-full-csp-sri 2/3 (SRI pin failure also
  on base); mindmap-v5296 pass; sw-cache, occlusion-cloze-v5159, fsrs-arabic-v5154,
  cards-v5259, mindmap-r2-v5297 fail identically on unmodified base v5.303 (pre-existing).
- Full suite `tests/*.test.mjs`: 362 pass / 217 fail of 579 — the repo suite is largely
  version-pinned historical tests; failures were not individually baselined except the
  relevant ones above. Do not read this as 217 regressions.
- Update download ≈ 441 KB gz (changed shell files only; anatomy cache reused by hash).

## Honest gaps
- Mind: boundary visual rendering, drag-to-reparent, attachments UI, focus-branch UI not
  wired (core functions exist); outline keyboard Enter/Tab only.
- Notes: no folders/pin/archive/trash/version history/graph view.
- Anki: no FSRS weight optimizer (calibration report only, ≥400-review honest gate), no
  per-deck presets, no audio cards; occlusion has no native .apkg Image Occlusion export
  (deck JSON + occlusion JSON + full backup carry it).
- Occlusion: rectangles only, one image per note, text labels only.
- DEVICE UNVERIFIED: not tested on Fariss's phone/tablet. His rating gates acceptance.
