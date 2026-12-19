# APEX 27 — Round 1 implementation notes (ChatGPT eval 5.7/10)

- 2026-12-19 01:11 CAT — Coordinator: spec read fully (CHATGPT-APEX-EVAL-ROUND1.md). Plan: (A) whiteboard anatomical engine rebuild in new wb-anatomy.js + wblesson integration; (B) quality/security/tests + exams/SRS/planner/audio/video/social/RUN-availability improvements. Anatomy 3D and RUN character handled by sibling agents.

## Quality/Security/Tests agent (v5.134) — 2026-12-19

### apex-quality.js (new, pure + Node-tested)
- Validators: `validateExamQuestion` (≥2 distinct options, exactly one
  in-range answer, explanation/difficulty/topic; options to downgrade
  topic/explanation to warnings for legacy imports), `repairExamQuestion`
  (mechanical repairs only — never invents answers/explanations),
  `validateExamQuestions` (accept/repair/reject partition).
- `scoreExam` deterministic (mcq/tf/short/blank, Arabic-normalised short
  answers); `itemAnalysis` (p-value, upper/lower-27% discrimination +
  point-biserial, `insufficient_data` below 10 attempts, weak topics).
- `fsrsSchedule` FSRS-lite (stability/difficulty, monotonic intervals,
  absolute-ms arithmetic = timezone-stable) + lossless `migrateCardToFsrs`.
- `plannerConflicts`, `carryOverTasks`, versioned `migrateKv` /
  `migrateApexStores`, `redactSecrets`/`redactDeep`, `escapeHtml/Attr`,
  `safeJsonParse`, 12 built-in sample medical questions.

### Wiring (index.html, surgical)
- Router lazy-loads `apex-quality.js` for exams/flashcards/planner/backup/ai
  + idle preload at boot; all call sites guard on its presence (legacy
  fallback keeps the app working if the file fails to load).
- Exams: editor validates before save; TXT import partitions
  accept/repair/reject in the preview; AI generation drops invalid items
  with a visible count; exam start filters invalid questions with a toast;
  result screen shows item analysis (hardest, weak topics).
- Flashcards: review uses FSRS when available (SM-2 fallback), review log
  records stability/difficulty, interval labels from FSRS.
- Planner: conflict banner on day view; carry-over banner + one-tap
  "carry to today" for overdue tasks.
- Backups/exports/toasts redact secrets; backup manifest stamps
  `secretsRedacted`; Backup screen shows the user-visible note.

### Security
- CSP meta added (object-src none, base-uri/form-action self; inline
  still required by the single-file bundle — see SECURITY_AUDIT.md).
- innerHTML audit (54 sites): stripHtml → inert template parse; chart
  colours escaped; card-editor image preview via setAttribute; 4 button
  label interpolations escaped; AI text confirmed escaped via fmt/fmtRich;
  rich text confirmed behind whitelist sanitizeHtml.
- API keys: header-only on all fetch calls; Gemini Live WebSocket `?key=`
  is the one documented exception (browser WS cannot set headers); its log
  line now redacts. Keys live only in localStorage, never in backups.

### Offline
- SW cache `apex-27-v5.134`; FILES += apex-quality.js, wb-anatomy.js.
- Settings gained a bilingual "What works offline?" matrix.

### Audio / video (surgical)
- Audio: permanent failures now persist per-part (`failed`/`err`) via a new
  `onFail` callback; `onDone` storage errors requeue (quota fails fast with
  a clear message); resume adopts already-stored audio instead of
  regenerating it.
- Video: decode-fallback caps lowered (600 MB file / 512 MB PCM) with a
  clear Arabic message; PCM buffer freed on close; manual retry resets the
  auto-retry budget; oversized non-MP4 files rejected at project creation.

### Social (client)
- Avatar URL scheme check + referrerpolicy; duplicate-operation guard on
  all `btn()` actions; session refresh shared + 401 retry-once + clear
  "session expired" message; offline flush re-entrancy guard.
- Live RLS verification still required: SUPABASE-TEST-CHECKLIST.md.

### APEX RUN availability (renderer untouched)
- Empty bank → 12 built-in sample questions (bridge fallback); new
  free-run mode (no timer, no heart loss) + RUN-home button; real bank
  always wins when present.

### Design (CSS only)
- Focus-visible ring, 44 px targets on small buttons, larger option/rate
  hit areas, card padding/spacing, RTL overflow-wrap guards.

### Tests
- `node --test "tests/*.test.mjs"` → 34/34 green (apex-quality 20,
  sw-cache 4, wb-anatomy 10). Note: `node --test tests/` (directory form)
  fails in this Node build with MODULE_NOT_FOUND; the glob form is the
  supported invocation here.
- Syntax: all 11 inline scripts in index.html pass `node --check`;
  social/audio/video/apex-quality pass `node --check`.
- Headless smoke: see verification entry below.

### Docs added
ARCHITECTURE_AUDIT.md, FEATURE_INVENTORY.md, SECURITY_AUDIT.md,
DATA_SCHEMA.md, PERFORMANCE_BASELINE.md, IMPLEMENTATION_ROADMAP.md,
EXTEND.md, SUPABASE-TEST-CHECKLIST.md.

## Whiteboard anatomical rebuild + unified whiteboard merge (v5.134→5.135) — 2026-12-19

### Engine: `wb-anatomy.js` (new, plain script, `window.ApexAnatomy`)
- 35 hand-authored bezier templates, 289 named parts (ar+en), 1000×620 scene
  space, organ fitted large/centered with reserved label columns and a
  reserved title band (title can never be overlapped). Families: anatomy 8
  (heart/brain/kidney/GI/lungs/liver/eye/ear), musculoskeletal 13 (shoulder,
  knee, elbow, hip, spine+disc, long-bone, muscle-structure, contraction,
  fracture+healing, brachial plexus, skeleton-regions, joint-types, legacy
  joint), microbiology 7 (bacterium, Gram ±, virus, viral replication,
  bacterial shapes, spore, antibiotic sites), pharmacology 2, physiology 3
  (feedback loop, action potential, ECG), pathology 1 (inflammation),
  generic diagram 1 (customLabels fallback for arbitrary topics).
- Path engine: M/L/C/Q/Z/H/V parser (abs+rel), arc-length sampling,
  progressive stroke reveal, variable-width tapered strokes, seeded subtle
  jitter, sketch double-stroke, fill fade-in after outline, animated flow
  arrows (blood/urine/air/food/nerve/drug/movement), active-part glow.
- Label solver `layoutLabels` (pure, Node-testable): measured text (canvas
  measureText + fallback), left/right columns, curved leaders, iterative
  relaxation + enforcement pass → zero overlaps guaranteed, labels never in
  the title band. `labelCapacity()` feeds the validator.
- Lesson schema v2 + `validateLessonV2`/`normalizeLessonV2`: AI picks
  templateId/parts/labels/flows/sentenceSteps/quiz only — never coordinates
  or primitive organ shapes; validator rejects primitive-organ lessons,
  unknown ids, missing narration, bad quiz answers, over-capacity labels.
- 9 built-in reference lessons (4 scenes + quiz 4 each, Arabic narration,
  correct physiology): القلب والدورة الدموية، الجهاز العصبي، الكلية والجهاز
  البولي، العضلات والعظام والمفاصل، الجهاز الهضمي، البكتيريا: التركيب
  والتصنيف، مفصل الركبة، انقباض العضلة، العظام الطويلة والكسور (MSK course
  set for Fariss's next course). 3D-anatomy name mapping: anatomy-build
  inv-*.json/names-joints.json are English-only, so standard Arabic terms
  are used with English names aligned to the 3D inventory where shared.

### Player + AI integration (index.html wblesson module)
- v2 lessons render via ApexAnatomy; legacy lessons keep the old element
  renderer (backward compatible, incl. the built-in demo).
- Clock-based timeline: narration split into sentences mapped to part
  reveals; Gemini audio duration rescales the scene clock; speechSynthesis
  boundary events advance sentence highlight; pause freezes drawing+audio+
  speech together; speeds 0.75–2 keep sync; replay restarts cleanly.
- HTML title chip removed — title drawn inside the canvas title band.
- AI prompt v2 (catalog grouped by family; microbiology topics must use
  micro templates; fallback = closest family or generic diagram with
  customLabels); one repair retry with validator errors; reviewStatus
  'pending' + sources note stored. `__WB_STUB` hook preserved (string or
  object, v2 JSON accepted). Exports include part names ar/en.
- Design tokens applied (Primary #6948CC, Navy #25334A, radius 12–18,
  48px touch): one primary play action, toolbar row, overflow menu for
  export/clear-ink, autosave as status text, canvas largest element.

### Unified whiteboard merge ("ادمج السبورتين")
- One nav entry «السبورة» (route wblesson) with tabs دروس / لوحاتي. The
  boards tab embeds the existing free-board list; `#/whiteboard/<id>` deep
  links still open the editor; bare/list whiteboard routes redirect into
  the لوحاتي tab. No store renames (wb-lessons kv, whiteboards/wbdocs).
- Lesson → editable board («افتح للتحرير»): template parts become grouped
  path elements (paths preserved), labels become text+leader elements,
  flows become arrow paths, sentenceSteps become board steps; view framed
  on the drawing. Legacy lessons convert element-by-element too.
- Board → lesson («اشرح لي» in board list + editor header): collects board
  texts/labels/element summary (+ board images as JPEG when the provider
  supports vision), generates a schema-v2 narrated lesson, saves it, plays
  it in the unified space.
- Pause-and-annotate: draw mode pauses narration and adds ink on a separate
  annotation layer (per section, autosave status shown); ink is carried
  into the converted board; lesson replay stays clean.
- Migration test (headless, seeded pre-merge fixtures): old-format board
  listed in لوحاتي and opens in the editor with all elements; old-format
  lesson listed and plays. Node tests cover conversion element survival.

### Tests + verification
- `node --test tests/wb-anatomy.test.mjs` → 14/14 pass: label solver zero
  overlaps for every template at phone scaling, validator accept/reject
  cases, ar/en name completeness (≥250 parts), monotonic path sampling,
  heart flow order, family coverage, diagram customLabels, lesson→board
  conversion, boardSource collection.
- Headless screenshots (430×920, CDP Fetch serving): eval-screenshots/
  round2/ — wb1–wb9 mid-draw + complete for all 9 reference lessons,
  wb0-demo-legacy, merge-home-lessons, merge-home-boards,
  merge-old-board-opens, merge-old-lesson-plays, merge-lesson-annotate,
  merge-lesson-edit-board, merge-explain-lesson. Zero console/page errors.
- Visual-iteration defects fixed: aorta arch "padlock" shape widened +
  descending aorta behind LA; oxygenated-flow scribble replaced with a
  clean LA→LV→aorta path; heart scenes 3–4 now include context chambers
  (no half-empty heart); cerebrum silhouette lobulated + gyri from the
  first sentence; cerebellum tucked under occipital lobe with 4 folia;
  brainstem reshaped as a connected column; peripheral/cranial nerves
  given branching curves; kidney pyramids redrawn as 6 fan wedges with
  calyx cups + larger pelvis; nephron inset enlarged (capillary-loop
  glomerulus, Bowman cup, coiled PCT/DCT, long Henle loop); antibiotic
  targets enriched (6 ribosomes, double wall/membrane bands, DNA tangle,
  3-step folate chain); knee femur given condyles + intercondylar notch,
  tibia plateau + eminence, fibula added, patella teardrop, quadriceps
  tendon band; sarcomeres given Z-disc zigzags, 5 actin lines/side,
  myosin heads, overlapping filaments when contracted; colon given
  haustra waviness + sigmoid rectum; small intestine denser coils; liver
  falciform line; stomach rugae; long bone distal epiphysis added,
  periosteum on both sides, more trabeculae; board header wraps instead
  of overlapping; converted boards open framed on the drawing.
- One sibling syntax break fixed en route (comment swallowing a catch
  block's closing braces in the voice-live script).

### Honest limitations
- Drawings are stylized teaching diagrams, not atlas plates: brainstem and
  brachial plexus are schematic; organ recognizability verified visually
  at phone size, not by a clinician.
- AI-generated lessons still need human review (reviewStatus 'pending');
  the validator enforces structure/physiology ordering only where encoded
  (e.g., heart flow sequence in reference lessons), not full medical truth.
- Explain-my-board image understanding depends on the configured provider
  supporting vision; text-only providers use board texts/summary.
- whiteboard.js is built from a.js–e.js by build.sh; merge edits were made
  in whiteboard.js directly — if the coordinator rebuilds it, re-apply the
  merge points (routes, explain buttons, header wrap).

### Verification (headless smoke, 430×920, CDP Fetch interception)
18/18 checks pass: boot + ApexQuality load; RUN empty bank → 12 samples,
setup sample notice + free source, free-run canvas starts; exam flow
(invalid question filtered → 3-question exam, result shows item analysis
with hardest + weak topics, attempt saved total=3); flashcards FSRS
labels (من جديد 10د / صعب 12ي / جيد 18ي / سهل 28ي) and card persisted with
fsrs fields + mirrored legacy fields; planner conflict banner (Smoke A ×
Smoke B) + carry-over moved the overdue task to today (carryCount 1,
carriedFrom preserved); zero console errors in this agent's scope, zero
uncaught exceptions, zero CSP violations.
- Known external console error (sibling-owned RUN renderer, not this
  agent): `APEX RUN char Error: link: Precisions of uniform 'uCam' differ
  between VERTEX and FRAGMENT shaders` under SwiftShader — flagged for
  the renderer agent; the game still starts (canvas present).
- Harness artifact: SW registration fails under Fetch interception
  (script fetch intercepted); SW correctness is covered by
  tests/sw-cache.test.mjs instead.
- Tests: `node --test "tests/*.test.mjs"` → 38/38 green (cache-name test
  now asserts CACHE matches APP_VERSION, after the sibling design bump
  to v5.135). Inline scripts: 11/11 pass `node --check`.
- Scope note: the button-audit/design-cleanup follow-up was reassigned
  to the dedicated design agent (CHATGPT-APEX-DESIGN-PROMPT.md); this
  agent's round-1 CSS polish (focus rings, 44px targets, spacing) is
  superseded by that agent's design system where they overlap.
- 2026-12-19 01:54 CAT — Coordinator: quality/security/tests agent complete (38/38 unit tests, 18/18 smoke, CSP+redaction, FSRS, item analysis, planner conflicts, audio/video/social hardening, RUN free-run). Flagged for RUN agent: uCam shader precision error under SwiftShader. Waiting on whiteboard + design agents.

## Design-system agent (round 1) — 2026-12-19

- Phase 0 audit: DESIGN-AUDIT.md + before screenshots/inventory in eval-screenshots/round2/
  (design-before-*.png, buttons-before-inventory.json). Backup: /tmp/index-before-design.html.
- New apex-design.css (tokens spec palette + AA derivatives, buttons/components, dark mode,
  48px targets, focus rings, reduced motion, 320px guards); tokens mirrored in index :root;
  service-worker FILES += apex-design.css (cache name untouched).
- ui.js: overflowMenu/bottomSheet/segmented/sectionHeader/searchField/skeleton/errorState/
  guardAsync (double-tap + loading on btn/modal actions) — available to whiteboard agent too.
- Button law enforced per section (data-primary markers): home context primary
  (تابع الدراسة/ابدأ المراجعة/ابدأ التركيز), library ⋯ menus (tile fav/AI duplicates removed),
  flashcards single show-answer + 4 equal ratings + postpone toggle, exams create sheet +
  card primaries + sticky progress + always-confirm submit, planner task ⋯ overflow,
  audio/video ⋯ grouping, anatomy 48px chips, RUN single gold primary, social duplicate
  removed, settings danger zone separated, backup exports demoted.
- Verification: DOM audit + functional smoke 99/99 (primaries, >=44/48px targets, aria labels,
  no h-overflow at 320/360/390/768/1024, primary actions exercised with seeded data),
  0 console errors; after + dark screenshots in eval-screenshots/round2/. Report: DESIGN-REPORT.md.
- Flag: tests/sw-cache.test.mjs still expects cache v5.134 (SW now v5.135 by sibling agent).

## Coordinator integration — 2026-12-19 ~02:20 CAT
- All three round-1 agents complete (whiteboard engine+merge, quality/security/tests, design system).
- Coordinator fix: APP_VERSION 5.124→5.135 + stale ?v=5.112→5.135 (version consistency with SW CACHE apex-27-v5.135).
- Coordinator verification: node --test "tests/*.test.mjs" → 38/38 pass; 12 inline scripts node --check clean; wb-anatomy/apex-quality/whiteboard/service-worker node --check clean.
- Remote GitHub Test still at v5.133 (7048090): no sibling publish yet; local index.html already contains RUN GLB integration + anatomy lazy refs, so one coordinated publish covers all.
- Publish set (round 1): index.html, service-worker.js, wb-anatomy.js, apex-quality.js, apex-design.css, whiteboard.js, audio-lecture.js, video-translator.js, social.js. Anatomy GLBs (anatomy/, 9.3MB) publish with the anatomy agent's completion (its index refs are lazy; SW excludes /anatomy/ from shell cache by design).
- Coordinator fixes during integration: (1) APP_VERSION/?v= → 5.135; (2) missing i18n keys added (wb_* ×44, nav_wblesson, weak_*, xp_*, exam-plan keys, plan_* — AR+EN; these rendered as raw keys before); (3) created 8 missing assets/illustrations/*.svg (referenced but absent locally AND on GitHub → production 404s) + added to SW FILES.
- Coordinator E2E (430×920 headless): boot ready, unified whiteboard home (دروس/لوحاتي tabs, 9 reference lessons), heart canvas 1000×620 renders, knee lesson progressive drawing verified, library/flashcards/exams/planner load, offline reload via SW ready=1, zero page errors (only the now-fixed board.svg 404s).
- Publish package: APEX27-round1-publish.zip (index.html, service-worker.js, wb-anatomy.js, apex-quality.js, apex-design.css, whiteboard.js, audio-lecture.js, video-translator.js, social.js, assets/illustrations/*.svg). Browser upload required (connector 413 on 7.6MB index).
