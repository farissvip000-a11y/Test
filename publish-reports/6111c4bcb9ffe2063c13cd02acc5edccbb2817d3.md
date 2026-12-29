# APEX highlight fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «التظليل وقف».

## Root cause (proven by failing real-touch test first: PPT 7 PASS / 2 FAIL)
- PPT reader: `applyScale()` called `clearPptSel()`. The docked in-flow
  highlight bar (no-floating rule) shrinks the stage when it appears, the
  stage ResizeObserver fires `applyScale`, and the selection + colour bar
  died ~9ms after the long-press created them (MutationObserver log:
  shown, then hidden 9ms later, slide untouched).
- PDF reader survived: its ResizeObserver ignores height-only changes.
- The old highlight test selected text programmatically, so it never
  caught this. New test does a REAL CDP long-press in the REAL readers.

## Fix (Test only, version 10, build 10.20261229.16)
- Combined publish: also carries the pending update-delivery fix 4 and
  cache-generation change (builds .14/.15, reports already in zolai),
  which had not landed on main yet.
- `apex-library.js`: `applyScale()` no longer clears the PPT selection.
  Selection rects are page fractions and survive a rescale; the selection
  is redrawn and handles re-placed (TDZ-guarded for early calls).
- `apex-ui-v5419.css`: docked highlight bar is one row (sideways scroll),
  was wrapping to ~112px tall on phone; now ~62px.
- New regression test `tests/highlight-touch-phone-v10.test.mjs` +
  `media/test-lecture.pptx` fixture: real long-press in real PDF + PPT
  readers, bar inside viewport, colour tap applies and draws highlight.

## Tests
- highlight-touch-phone-v10: 10/10 PASS (PDF + PPT).
- term-lens-highlight-phone-v10: 14/14 PASS (offline translation intact).
- pdf-ppt-toolbar-top-v10: 14/14 PASS.

## Honest state
DEVICE UNVERIFIED until Fariss updates once and long-press-highlights in
a PDF/PPT on his phone. Apexx untouched. Anatomy packs and user data
untouched; shell-only update.
