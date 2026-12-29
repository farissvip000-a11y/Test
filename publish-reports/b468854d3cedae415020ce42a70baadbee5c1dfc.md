# APEX v10 — Highlight translation in players, offline (trial, DEVICE UNVERIFIED)

Fariss order 2026-12-29: «عند التظليل في المشغلات الترجمة وين» then
«جرّبه» + «أوفلاين». Test highlight+translation with no network at all,
fix, publish Test only.

## Root cause (proven by failing test first: 3 PASS / 11 FAIL)
- `body`, `.textLayer` and `.ppt-stage` are all `user-select:none`, so a
  long-press highlight produced an EMPTY selection and the
  «عدسة المصطلح / تشريح» bar never appeared in PDF/PPT players.
- Text reader `.doc-body` was missing from the lens selection/tap
  contexts, so highlighting there did nothing either.

## Fix (`apex-term-lens.js` only + SW precache hash)
- Reader text selectable: `.pdf-viewer .textLayer(+span)`,
  `.ppt-viewer .ppt-slide/.ppt-notes`, `.doc-body`
  (`user-select:text`, touch-callout default). Chrome/buttons unchanged.
- Selectable rules injected at lens init, before first highlight.
- `.doc-body`/`.ppt-notes` added to selection-bar and tap contexts.

## Test (phone 390x844, literal, OFFLINE)
`tests/term-lens-highlight-phone-v10.test.mjs` — after first load every
network request is failed+counted (CDP Fetch + offline emulation):
- PDF highlight `humerus` -> bar -> card «عظمة العضد» + explanation +
  anatomy button. PASS
- PPT highlight `myocarditis` -> «التهاب عضلة القلب» + clinical. PASS
- TXT highlight `osteoporosis` -> «هشاشة العظام» + clinical. PASS
- Zero dictionary/AI network requests while offline. 14/14 PASS.
- Syntax clean; precache gate PASS (117 entries, SW 10).
- Note: `study-lens-precache-v5419` has a stale threshold (listed>=140,
  now 117) failing pre-existing, unrelated to this change.

## Honest limits
- DEVICE UNVERIFIED until Fariss updates once and long-press-highlights
  a term in a player on his phone.
- Apexx untouched (Test only, per order).
- Update: term-lens shell file + service-worker only (~45KB raw);
  dictionary packs/anatomy cache untouched, no re-download.
