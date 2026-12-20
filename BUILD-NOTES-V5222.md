# APEX v5.222 — page-first split sheet (emergency meeting 3)

Owner rated v5.221 **1/10**: tapping a term closed the sheet and the page was
buried under chrome. This is a radical rebuild of the split reference/anatomy
screen, not a patch. Real-phone proof by Fariss is still pending — not claimed.

## 12 documented items
1. **Killer fixed**: `jumpStructure3d`/`jumpLower3d` in split mode now do
   layer + highlight only, never `open()` — including when the structure is
   already loaded in a different pack (the exact v5.221 failure). Regression
   guard in `tests/split-sheet-v5222.test.mjs` + real tap in e2e.
2. **Page-first flex panel**: one compact header (back / ‹ page › / split /
   ⋯ / ✕) + PDF host `flex:1;min-height:0` + one horizontal terms bar.
   The panel itself never scrolls; the only scroll is inside the PDF.
   Measured 390×844: anatomy stage 321px (38dvh), panel 523px (62dvh),
   visible PDF host **423px** (was ~115px), panel scrollHeight == clientHeight.
3. **Drag handle** on the panel resizes the split 45–78% (persisted,
   keyboard arrows too); default 38/62. Side-by-side ≥760px unchanged in spirit.
4. **PDF toolbar collapsed by default** in split (basics in the sheet header:
   prev/next/page); full 17-button bar only via ⋯ → «أدوات PDF الكاملة».
5. **⋯ sheet** holds everything secondary: privacy note, fidelity measure,
   page offset, actual/proxy/absent counters, book titles + search, English
   toggle, page-lesson button, replace/delete card. Nothing sits above the page.
6. **Silent page sync**: page flip → debounced (350ms) + deduped + sequenced
   highlight, no toasts (status text in the terms bar), gentle camera (no jump
   when already framed, keeps yaw), silent sync loads at most one missing pack
   (the lesson's main pack), loaded pack layers stay hidden except highlighted.
7. **Floaters hidden in split**: AI FAB, Zolai FAB and focus-timer bubble are
   hidden while the sheet is open and return on close (CSS + chrome helper +
   timer/AI-fab guards).
8. **Layer integrity**: pack layers registered in `layerOn['pack:…']`, shared
   in-flight dedup with `setLayer`, one `rebuildParts()` path for system+pack
   layers, sel/hl re-bound by name after sort (old `base[i]` bug), no duplicate
   part names, pack layers survive system-layer toggles.
9. **Titles/fidelity honesty**: 800-title silent cap removed (cap 10000,
   overflow counted and announced, every page scanned); extraction is pure —
   titles + fidelity are committed only after the blob save succeeds and are
   bound to that file's `blobId`; stale titles/fidelity from another file are
   never shown; mid-extract replace cannot commit.
10. **Atomic import**: extract in memory → save blob → verify saved size →
    commit meta (with fidelity) → commit titles → only then delete old blob /
    clear old highlights. Any failure leaves the old copy untouched.
11. **Place memory**: close/reopen returns to the sheet at the last page;
    lesson view has «↩ ارجع للشيت صفحة N»; English toggle redraws the same
    lesson/sheet page instead of destroying it; v5.222 visible in the anatomy
    footer, lower-limb header and sheet header.
12. **Generation/dispose**: sheet generation guard on every async continuation
    (viewer mount, titles, page events), anatomy dispose kills sheet/sync/
    in-flight layers and restores chrome; PDF viewer destroy cancels its
    timers/RAFs. Stale version-pinned tests updated to 5.222.

## Tests
- `tests/split-sheet-phone-e2e.mjs` — REAL 390×844: boot → anatomy → lower
  limb → import an actual 80-page PDF through the file input → split opens by
  itself (no forced classes) → geometry above → flip to page 3, tap loaded
  term FJ3152 (sheet stays, highlighted 2/2, zero toasts) → ⋯ fidelity →
  page 74, tap cross-pack term FJ1396 (layer `pack:muscles-leg`, visible,
  0 duplicate names, ≤2 pack parts visible) → lesson → return to sheet p.74 →
  close (FAB returns) → reopen at p.74. Zero browser errors. **PASS**
- `tests/split-sheet-v5222.test.mjs` 43/43; private-sheet 57/57;
  lower-exact 27/27; lower-limb 1935/1935; local-consistency gate 10/10.

## Honest limits
- Not yet tested on Fariss's real phone with his real 139-page file; the e2e
  PDF is a generated 80-page stand-in. Page-fit is width-based, so a full A4
  page still scrolls inside the 423px host (by design, one scroll only).
- Internal designer self-score after fix: **8/10** (page finally first,
  one header, one terms row; deductions: terms text small, drag handle
  discoverability, ⋯ sheet dense). Not 10/10 until Fariss scores it on-device.
