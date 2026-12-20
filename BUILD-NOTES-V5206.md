# APEX v5.206 — emergency lag meeting (all seats, chaired by Zolai)
Meeting: workspace/goals/apex-27-gemini/files/apex-lag-emergency-meeting-2026-12-20.md
Prompt (Zolai + deputy rule): measure first (CPU 4x headless), fix root causes only, ≥10 items, no feature change, verify before/after, publish, honest phone gate.

## 12 items
1. APEX RUN extracted: 1.27MB game code out of index.html into apex-run.js, lazy-loaded on first RUN tap (honest Arabic error + button re-enable on failure).
2. apex-studio + apex-decisive (297KB) parse in idle time or first pointerdown, order preserved.
3. AI FAB MutationObserver narrowed from body subtree+class to body childList + click sync.
4. FAB scroll handler writes styles once per gesture, not per scroll event.
5. Bridge 1s forever-interval → 2s, skipped while document hidden, mailbox paint every 3rd tick only when panel open.
6. content-visibility:auto + intrinsic size on tiles/cards/list items (off-screen lists cost ~0).
7. touch-action:manipulation + tap-highlight transparent (instant taps).
8. overscroll-behavior none; compositor-only FAB motion (will-change transform).
9. Coarse-pointer phones: lighter shadows, no modal backdrop blur.
10. Images lazy + async decode (idle + on route change).
11. On-device long-task ledger window.__apexPerf + __apexYield (scheduler.yield) for future chunking; nothing leaves the device.
12. Version/cache bump 5.206 everywhere incl. SW; apex-run.js added to optional offline cache.

## Measured (headless Chromium, CPU throttle 4x, 390x844)
Before: boot-ready 1931ms, DCL 1274ms, long tasks 7 / 815ms total, heap 11MB, scroll frame p95 17ms.
After: boot-ready 1721ms, DCL 925ms (-27%), heap 8MB, scroll p95 17ms, zero page errors. Long-task totals vary run to run (main bundle parse dominates).
index.html 4.47MB → 3.11MB.
Honest limit: Fariss's real phone not measured here.

## Exact slide count + dedupe (Fariss reports, same release)
13. Exact-count contract: requested N = final N. Adaptive word budget, semantic dedupe (Jaccard >=0.72), adjacent merge with overflow to speaker notes, split-up only for explicit target. Verified: 200 long slides -> exactly 12.
14. Auto mode: proportional ceiling from source words (words/80, clamp 8..60), ceiling only — never pads. Verified: 4-page source repeated into 241 slides -> 6 auto / 12 exact; long 14-slide deck stays 14 under cap 25.
15. Pre-generation count preview + compression warning; preview header shows final count; buildPptx re-normalization and pagination cannot re-explode the count.
Strict gate: perf/exact/dedupe + word-budget + SW + boot suites 27/27; AI menu headless (all 5 options + Gemini mock) pass; design dense-screens pass after restricting content-visibility to tiles/list-items.
Perf after (3 runs, CPU 4x): boot 1680-1992ms, DCL 1025-1137ms, heap 8MB, scroll p95 17ms.
