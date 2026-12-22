# BUILD NOTES — APEX v5.296 trial: Anatomy Mind Maps (خرائط التشريح)

**Date:** 2026-12-22 · **Base:** origin/main `f4cfdfa` (v5.295 live) · **Status: TRIAL — machine-verified, DEVICE UNVERIFIED (pending Fariss phone acceptance). No 10/10 claimed.**
Design + deputy binding specs: `MINDMAP-MEETING-V5296.md`. Not published/pushed; packaged as zip for the publish gate.

## IMPLEMENTED
- **Main nav button «خريطة»** (bottom bar + sidebar), section title «خرائط التشريح» / EN "Anatomy Maps", route `#/mindmap`. `apex-core.js` minimal edits only: MAIN entry, SHORT label, i18n `nav_mindmap` AR/EN, lazy `loadMindmap()` + `ROUTES.mindmap`, and a `map` icon added to the icon set (it did **not** exist — `icon('map')` previously fell back to the file icon).
- **New lazy module `apex-mindmap.js`** — loads only on first open of the section (verified: absent before first open), no external libs, self-injected CSS using existing `--ds-*` vars (dark/light follow app theme), Arabic RTL UI, EN anatomy names, touch targets ≥40px.
- **Map list home:** my maps (create/open/rename/delete/export), template card, import JSON.
- **Editor:** central node; add child/sibling; edit text; delete (confirm when children); collapse/expand; branch colors (inherited); relation per edge from the deputy list (Derivative of / Part of / Contains / Supplied by / Drained by / Innervated by / Originates from / Develops into / Connected to / Functionally related to / Custom + custom text) shown in node detail, not cluttering the canvas; pan (drag), zoom (pinch/wheel/buttons), fit-to-screen (big maps open readable at 0.55 on the center; fit-all on the ⛶ button); SVG connectors + HTML nodes; tree layout balanced on both sides of the center.
- **Anatomy-linked nodes:** center/node from structure search (EN/AR/FJ over `apex-anatomy-overlay-index.json`, fetched lazily, cached in `apex-anatomy-bp3d-v2` like the overlay) or free text. Linked node stores `fj+en+side+sys+linkSource='BodyParts3D 4.0 overlay index'+modelVersion='BodyParts3D 4.0'+linkStatus`. On open, FJs are re-checked against the index: missing → node kept, badge `3D ✕`, detail shows "3D structure unavailable", manual re-link/unlink. **«عرض 3D»** summons the existing overlay (`ApexAnatomyOverlay.summon(fj)` — note the real API takes the FJ string/array, not `{fj}`; event fallback included). Names-after-tap inside the 3D viewer unchanged.
- **Reverse integration:** MutationObserver injects **«＋ خريطة» (Add to Mind Map)** into the overlay header (`.axo-head`) when the viewer is open; adds the current structure (FJ from `ApexAnatomyOverlay.state()`) as child-of-center or new main branch into a chosen map (defaults to last-used), warns on duplicate FJ instead of silently duplicating. **Known limit:** the observer is installed when the lazy module first loads, so the button appears only after the first visit to the maps section in that app session lineage (module stays loaded after first open; a fresh app start before ever opening maps has no button). Documented gap, not hacked around in core.
- **Persistence:** IndexedDB `apex-mindmaps` schema v1 (stores `maps` + `meta` with `schemaVersion` and a write journal: pending record → commit → clear; interrupted writes recovered on load). Autosave debounce 600ms, visible save state (جارٍ الحفظ… / حُفظ HH:MM), plus the app autosave pill.
- **Export:** JSON (full: ids, relations, 3D links, schemaVersion, template source/objective/note), standalone SVG, PNG rendered from the SVG via canvas. **Import:** strict validation (≤2MB, depth ≤12, ≤2000 nodes, text rendered via textContent only, unknown fields dropped, relation/color/FJ whitelisted), duplicate map-id → dialog (import as copy / replace only on explicit tap / cancel), corrupt file rejected with Arabic error, existing maps untouched.
- **In-map search** by name/id/FJ: highlight + navigate (expands ancestors, pans), results show path + ancestors/descendants counts. **Study mode:** hide labels beyond depth 1–4, tap to reveal (recall).
- **Template:** *Derivatives of the three germ layers*, 71 nodes, transcribed from Fariss's image structure as specified in the meeting doc (relation default `Derivative of`; branch colors Ectoderm/Mesoderm/Endoderm). Metadata: source `Fariss mind-map image 2026-12-22 (student notes)`, objective, simplification note ("student notes — not a verified reference"). Editable copy saved to the user's maps; fresh-copy button on the template card.
- **Offline:** module in PRECACHE group `optional`; maps in IDB; structure index in the anatomy cache. Works offline after first load/install.
- **Version bump:** `SW_VERSION='5.296'`, PRECACHE hashes/sizes recomputed for changed files (`index.html`, `apex-core.js`) + `apex-mindmap.js` added as optional (111→112 entries), `precache-manifest.json` mirrored with gz, `apex-core.js?v=5.296` in index.html. `LIVING_KEEP` and all other entries untouched. `scripts/gen-precache.mjs` was **not** run (outdated).

## Sizes
- `apex-mindmap.js`: **68,077 B raw / 19,309 B gzip** — hard cap ≤120KB gzip met with ~6× margin; the ≤60KB raw *target* is missed by ~8KB (Arabic UI strings + full feature set; noted honestly).
- Initial bundle increase: **0 KB** (lazy; verified not loaded before first open).
- Update download vs v5.295 (changed+new precached files, gzip): index.html 34,699 + apex-core.js 87,020 + apex-mindmap.js 19,309 = **141,028 B gz**, plus the service-worker.js file itself (~12.9KB gz) ≈ **154KB total**. The mindmap module is in the optional group (best-effort, non-blocking).
- vs v5.292: no per-version history exists in `precache-manifest.json` (single snapshot), so a v5.292 delta cannot be computed from repo data — v5.295 delta above is the measured one.

## AUTOMATED (tests/mindmap-v5296.test.mjs — headless Chromium 390×844, Fetch-interception harness like anatomy-studio e2e)
**42/42 PASS.** Covers: bottom-nav «خريطة» main button; module not loaded before first open; route + lazy load; template 71 nodes + metadata + key names; search `femur` → FJ3259; bone-centered map, 3 levels, relations, linked tibia node; linkSource/modelVersion/linkStatus stored; 3D badge; «عرض 3D» summon stub called once with correct FJ; export→import round-trip identical tree; corrupt import rejected (Arabic); duplicate-id preserved for detection; standalone SVG; IndexedDB persistence across page reload; zero new console errors.
- **Performance probe** (headless, this VM; two runs): 100 nodes render 8–17ms / select 32–53ms / save 92–305ms; 250 nodes render 10–19ms / select 67–90ms / save 14–27ms; 500 nodes render 14–37ms / select 53–88ms / save 6–7ms. Deputy targets (select <100ms, save <300ms) met in these runs; first-save 305ms once (IDB warm-up) noted. Phone numbers will differ — Fariss device test gates any claim.
- **Regression:** `tests/apex-quality.test.mjs` 20/20 pass. `tests/bridge-v5141.test.mjs`: 95 PASS then aborts on a pre-existing absolute screenshot path (`/your_files/apex-voice-mode.png` ENOENT) unrelated to this change. `tests/sw-cache.test.mjs` **already fails at v5.295 HEAD** (asserts v5.264 counts: 48 precache downloads vs 111 entries at HEAD; 112 now) — pre-existing staleness, not caused by this change; verified by counting HEAD's PRECACHE.
- **Known test impact:** `tests/anatomy-studio-phone-e2e.mjs` waits for exactly 5 bottom-nav buttons; with the new main button there are 6, so its boot wait needs 5→6 when next run. Not edited here (outside the agreed file set).

## BROWSER VERIFIED
Headless Chromium screenshots (390×844): (a) home with «خريطة» main button, (b) germ-layers template open in editor, (c) femur-centered editor with branches + 3D-linked nodes. The "offline" banner visible in (b)/(c) is a test-environment artifact (fake origin), not app behavior on device.

## DEVICE VERIFIED
**Pending Fariss** — phone test needed: button placement, pan/pinch smoothness, small-node readability, template accuracy vs his image, 3D summon from a node, offline after update, and his rating. Trial label until then.

## Known limits / gaps
1. Reverse «Add to Mind Map» button only after first maps-section visit (lazy module; see above).
2. No 3D thumbnails inside nodes (deferred by meeting decision — system/side badge instead).
3. Module raw size 68KB vs 60KB target (gzip 19.3KB, cap met).
4. PNG export renders at up to 2× SVG size, capped 2400px wide; very large maps may be soft.
5. Node width is estimated from text length (no DOM measuring) — very long Arabic labels may wrap to two lines; layout stays correct.
6. Duplicate-id import dialog and file-picker flows are logic-tested (importJSON/duplicate id) but the dialog taps themselves were not automated.

## Send to deputy (ChatGPT) for evaluation
Screenshots (a)(b)(c) + `MINDMAP-MEETING-V5296.md` + this file + `apex-mindmap.js` + core diff summary above + test output (42/42, perf numbers). Ask: strict per-aspect score + next improvement prompt; do not claim 10/10 before Fariss phone rating.
