# BUILD NOTES — APEX v5.297 trial: Mind Map R2 Stabilization (خرائط التشريح)

**Date:** 2026-12-22 · **Base:** git `f4cfdfa` (v5.295) + v5.296 mind-map worktree state (byte-identical to published v5.296, PR #106 merge `e31ca318`) · **Status: TRIAL — machine/browser-verified, DEVICE UNVERIFIED (pending Fariss phone acceptance). No 10/10 claimed. NOT published by this build.**
Fariss approved R2 explicitly 2026-12-22 20:04 CAT «نفّذ تحسينات R2 هسه». Deputy rated v5.296 8.5/10 and wrote the R2 prompt implemented here.

## IMPLEMENTED

### 1. Initial overview clarity (71-node template)
- Big maps (>30 nodes) open in a computed **overview**: fit root + depth-1 branches only, center at canvas middle (measured root offset ≈0 at 360/390/430px). Layout now recenters each side so depth-1 branches straddle the root height even when branch sizes differ (Ectoderm vs Endoderm).
- **Progressive detail (LOD):** scale <0.72 → only root+branches labeled, deeper nodes are tappable dots; <1.0 → depth≤2 labeled; <1.35 → depth≤3; above → all. Tapping a branch/dot in overview selects and zooms to it (scale 1.0). Overview hint line explains tap-branch / ⛶ / ◎.
- **⛶ Fit-all** and **◎ Center-on-selected** buttons (toolbar + panel) restore a useful view after arbitrary pan/zoom (tested from scale 2.5 offset −1400/900: fit-all shows 71/71 centers; center puts Mesoderm within 0.01px/0.13px of canvas center at scale 0.95, 14 labels revealed).
- **Manual pan/zoom persists** per map (`map.viewport {cx,cy,scale}`, saved debounced, restored on reopen — tested exact). **Editing never resets viewport** (tested: scale/tx/ty unchanged after add-node). All nodes reachable via fit-all dots, search, and center.

### 2. Small-screen touch editing
- Tap select; ＋ child / ＋ sibling; edit name **and description** (new `desc` field, ≡ marker, shown in panel); relation type + custom text (panel select + custom input, form fields); link/re-link/unlink 3D with duplicate warning; **delete always confirms** (even leaf) + undo; **undo/redo** toolbar (↩/↪, 60-step history); collapse/expand. No essential action needs precise dragging.
- Panel is below the canvas (not covering it); compact two-row bar/tools; visible save state (جارٍ الحفظ…/حُفظ HH:MM); touch targets ≥44px (swatches raised 40→44); no horizontal overflow at 360/390/430 (tested, editor + overview).
- Acceptance tested with real CDP touch taps: create + edit + relation change (Custom) + delete-with-confirm + undo/redo, touch only.

### 3. Relation audit
- Every non-root node relation carries: type (deputy list incl. Custom), `relSource`, `relStatus` (`unverified` / `student-notes` / `checked`), optional `relNote`. Unverified = ⚠ badge on node + ⚠ in panel + «بلا مصدر مسجل» when no source. Nothing is silently inferred: missing status displays as unverified.
- **Germ Layers template:** all 70 relations `Derivative of`, source `Fariss mind-map image 2026-12-22 (student notes)`, status `unverified` (tested 70/70/70). Template remains an editable copy; no template fact was changed.
- **Femur demo map** (test fixture, not a shipped template): all 8 relations typed + sourced; **tibia = `Connected to`** with note “Articulates with femur at the knee joint — NOT part of the femur”, status unverified (tested).
- **Change log:** map-level `changeLog` (cap 100) records add/text/relation/relationCustom/delete/link3d/unlink3d/add-from-3d with from→to + source; last change shown in node panel; exported/imported. Changing a `checked` relation in the panel demotes it to `unverified`.

### 4. 3D proof + viewer button fix
- **«＋ خريطة» in the 3D viewer now works without visiting the maps section first.** Tiny bootstrap in `apex-core.js` injects the button when `.axo-head` appears; the mind-map module still loads **lazily on the tap** (tested: module absent at boot and before tap; tap loads it, dialog opens, structure becomes new map center FJ3259). Duplicate-FJ warning retained.
- **10 linked nodes tested end-to-end** (select → «عرض 3D» → summon with exact FJ, in order): femur FJ3259, tibia FJ3282, fibula FJ3260, patella FJ3275, humerus FJ3262, radius FJ3277, ulna FJ3286, scapula FJ3279, clavicle FJ3237, sacrum FJ3393 — 10/10. Selection + viewport + map preserved after summon/return (tested). Viewer name-after-tap rule untouched.
- Absent structure (FJ999999): node kept, badge `3D ✕`, panel “3D structure unavailable”, no summon button, no silent substitute. Corrupt FJ in import: rejected with Arabic error. Duplicate link in editor: warns, links only on explicit second tap.

### 5. Offline / persistence
- Simulated airplane mode (fetch forced to reject + counted): create/edit/save/export/import with **0 network requests**; corrupt import leaves maps untouched; app reopen (page reload in harness; files = SW-cache equivalent) → offline-created map intact, zero loss.
- **v5.296 compatibility:** legacy map object (no desc/relSource/viewport/changeLog) opens losslessly, relation kept, status defaults to unverified. Schema stays v1 — all new fields are additive/optional, so v5.296 maps open in v5.297 and vice versa (old code drops unknown fields). IDB `apex-mindmaps` v1 unchanged; anatomy cache + `LIVING_KEEP` untouched (verified byte-identical vs HEAD).

### 6. Export / import hardening
- JSON round-trip preserves nodes/edges/relations/custom/desc/colors/3D link/source/status/note/viewport/changeLog (tested field-by-field).
- SVG exports the full laid-out map (all visible nodes, ⚠ marker + `<title>` metadata with relation/source/desc/FJ); PNG rendered from SVG (tested blob: image/png, 16,489 B for fixture).
- Safe Arabic failures, never silent replacement: corrupt JSON, missing node text, **duplicate node id** (previously silently regenerated — now rejected), unsupported schema (99), >2000 nodes, >2MB, corrupt FJ. Existing maps untouched in every case (tested counts). Duplicate map-id dialog (copy / explicit replace / cancel) unchanged from v5.296.

### 7. Performance / size (measured, headless Chromium this VM)
- Sizes (raw / gzip-9): `apex-mindmap.js` 68,077/19,309 → **87,565/24,201** (lazy; cap ≤120KB gz met with ~5× margin). `apex-core.js` 274,720/87,020 → 276,255/**87,593** (viewer-button bootstrap: **initial bundle +573 B gz**, honest non-zero). `index.html` 118,959/34,699 → 118,959/34,698. `service-worker.js` 35,624 → 35,624 (gz 12,943).
- Update download vs v5.296 (changed precached files + SW, gz): 34,698 + 87,593 + 24,201 + 12,943 = **159,435 B ≈ 155.7 KiB**. Total precache gz 11,113,038 → 11,118,502 (+5,464). No eager engine load, no anatomy DB duplication, no new library.
- Perf probe (render=open editor, select=avg of 20 taps, save, export, transform=pan/zoom update cost, heap=`performance.memory`):

  | nodes | render | select | save | export JSON | export SVG | transform/update | heap |
  |---|---|---|---|---|---|---|---|
  | 100 | 18ms | 5.1ms | 90ms | 0ms (15KB) | 1ms (44KB) | 0.03ms | 9.8MB |
  | 250 | 32ms | 8.6ms | 73ms | 21ms (39KB) | 10ms (108KB) | 0.01ms | 8.2MB |
  | 500 | 14ms | 9.9ms | 9ms | 0ms (80KB) | 2ms (218KB) | 0.01ms | 8.6MB |

  Select fast-path added (class toggle + panel only, no DOM rebuild). No crash at 500. **Frame-rate caveat:** headless rAF deltas measured ~95–103ms avg / ~183–200ms p95 even for transform-only updates — the headless compositor is frame-capped, so real fps is **not** measurable here; transform cost itself is ≤0.03ms. Phone smoothness remains Fariss's gate.

### Version / precache
- `SW_VERSION='5.297'`; `apex-core.js?v=5.297` (index.html), `apex-mindmap.js?v=5.297` (core), module header + `version:'5.297'`. PRECACHE + `precache-manifest.json` hashes/sizes/gz recomputed for the 3 changed files (112 entries, SW↔manifest identical, all hashes verified against files). Anatomy cache and `LIVING_KEEP` untouched.

## AUTOMATED
- `tests/mindmap-r2-v5297.test.mjs` — **59/59 PASS** (new R2 suite: viewer-button-before-maps, overview 360/390/430, fit/center, LOD, template audit 70/70, touch-only edit/delete/undo/redo, viewport persist + no-reset-on-edit, femur/tibia audit, 10×3D summon FJ order, unavailable/corrupt/duplicate, offline 0-network, round-trip, 5 import failures, legacy v5.296 map, reload persistence, perf 100/250/500, zero new console errors).
- `tests/mindmap-v5296.test.mjs` — **42/42 PASS** (existing suite, header updated to v5.297).
- `tests/apex-quality.test.mjs` — **20/20 PASS**.
- `tests/anatomy-studio-phone-e2e.mjs` — **PASS** after fixing bottom-nav expectation 5→6 (and its stale `v5.229 visible` assert, replaced with the 6-button check; parts=290, fuzzy/clip/opacity/explode/games all pass). Anatomy viewer regression: none found.
- Pre-existing failures, unchanged by this build: `tests/bridge-v5141.test.mjs` 95 PASS then aborts ENOENT `/your_files/apex-voice-mode.png`; `tests/sw-cache.test.mjs` fails asserting 48 precache downloads vs 112 entries (already failing at v5.295 HEAD).

## BROWSER VERIFIED
Headless Chromium screenshots: template overview at 360/390/430px (root centered, Ectoderm/Mesoderm/Endoderm fully visible, deeper nodes as dots, hint line) + touch-edit panel at 390px (Neck of femur selected, desc/relation ⚠ unverified/custom/change-log visible). Files: `mindmap-r2-template-360.png`, `mindmap-r2-template-390.png`, `mindmap-r2-template-430.png`, `mindmap-r2-touch-edit-390.png`. The “offline” banner in shots is a test-environment artifact (fake origin), not device behavior.

## DEVICE VERIFIED
**No — pending Fariss.** Phone test needed: overview readability, branch tap-to-zoom, pinch/pan smoothness + fps, touch editing, «＋ خريطة» from the real 3D viewer, offline after update, template accuracy vs his image, and his rating. Trial label until then.

## Known limits / gaps
1. Overview dots for deep nodes sit mostly off-canvas vertically (edges point to them); fit-all shows the full shape. Branch tap / search / center reach every node.
2. Headless fps unmeasurable (frame-capped); only transform cost measured. Weak-phone smoothness unproven.
3. Femur map is an audited test fixture, not a shipped template; its relations are marked unverified with student-notes source, not textbook-verified.
4. Template relations remain unverified student notes by design — no fact was upgraded without a source.
5. PNG export capped 2400px wide; very large maps may be soft. Node width is estimated; very long labels may wrap.
6. Duplicate map-id import dialog taps are logic-tested, not tap-automated.

## Send to deputy (ChatGPT) for evaluation
This file + 4 screenshots + `apex-mindmap.js` + core bootstrap diff + test logs (59/59, 42/42, perf table). Ask: strict per-aspect R2 score + next prompt; do not claim 10/10 before Fariss phone rating.
