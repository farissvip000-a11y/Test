# APEX 27 — Architecture Audit (Round 1, v5.134)

## Shape of the app

APEX 27 is a local-first, Arabic-RTL PWA for medical study. Almost
everything ships in one file, `index.html` (~6.5 MB, ~21.3k lines), which
contains a tiny CommonJS-style bundle runtime (`__d['path'] = function(exports){…}`,
`__r('path')` to require). 61 bundled modules: 1 app shell, 2 components,
2 database, 30+ feature modules, 20+ services. Four feature areas load as
separate scripts on demand through the router's lazy loaders:

| Lazy script | Size | Loaded by |
|---|---|---|
| `audio-lecture.js` | 83 KB | route `audiolec` |
| `video-translator.js` | 140 KB | route `videotr` |
| `whiteboard.js` | 121 KB | route `whiteboard` |
| `apex-quality.js` | 39 KB | routes `exams`, `flashcards`, `planner`, `backup`, `ai` + idle preload after boot (round 1) |
| `wb-anatomy.js` | 94 KB | whiteboard lesson engine (sibling round-1 work) |
| `social.js` + `social-config.js` | 99 KB | APEX SOCIAL panel |

APEX RUN (WebGL quiz runner) and the Gemini Live voice engine are inlined
in `index.html` after the main bundle. PDF.js is embedded base64 in the
head (`window.__PDFJS_SRC`) and materialised as a blob worker.

## Layering

- **Pure logic services** (no DOM, unit-testable): `exam-logic` (grading),
  `srs` (SM-2 scheduler), `planner-logic` (recurrence), `stats-calc`,
  `cloze`, `backup-format`, and round-1 `apex-quality.js` (validation,
  scoring, item analysis, FSRS-lite, planner conflicts/carry-over,
  migrations, redaction).
- **Data**: `database/db.js` (IndexedDB wrapper: get/put/create/kv),
  `database/schema.js` (stores, indexes, record validation, DB_VERSION 5).
  Feature modules never touch IndexedDB directly except the two lazy
  modules with their own databases (`apex-videotr`, audio-lecture stores).
- **Features**: one `render(root, {args, params})` per route; the hash
  router (`js/router.js`) swaps views and runs cleanups.
- **AI**: `services/ai-generate.js` (providers, prompts, parsing) behind
  `features/ai/ai-actions.js` (menus, generation UI). All network access
  is user-triggered; offline the buttons explain and the app keeps working.

## What round 1 changed (this agent)

1. `apex-quality.js` (new): pure, Node-tested helpers; loaded lazily by the
   router and idle-preloaded at boot. Exams validate/repair questions at
   every entry point (editor, TXT import, AI generation, exam start);
   results show item analysis; flashcards schedule with FSRS-lite
   (lossless SM-2 migration); planner shows conflicts + carry-over.
2. Security: CSP meta, escaping patches, secret redaction across
   backups/exports/toasts, social session/duplicate guards.
3. Offline: SW cache `apex-27-v5.134` includes `apex-quality.js` and
   `wb-anatomy.js`; `tests/sw-cache.test.mjs` pins the contract; Settings
   documents the per-feature offline matrix.
4. APEX RUN availability: empty bank → built-in sample questions; new
   free-run mode (no timer, no heart loss). Character renderer untouched.
5. Audio/video surgical fixes (resume dedupe, persisted failure state,
   memory guards, retry-budget reset).

## Strengths worth keeping

- Pure-logic services are genuinely pure; grading/scheduling can be tested
  without a browser (round 1 exploits this).
- Backup format validates checksums + record shapes before touching data.
- Lazy loading keeps first paint and memory reasonable on a 4 GB phone.
- The `h()` DOM helper makes text-safe rendering the default.

## Weaknesses / debt (honest)

1. **Single-file bundle**: 6.5 MB HTML with inline scripts forces a weak
   CSP (`unsafe-inline`) and makes concurrent editing risky (three agents
   edited disjoint regions this round by convention, not by tooling).
   A build step that emits external JS files would fix CSP and caching.
2. **Two schedulers**: SM-2 (`srs.js`) still powers queue counts and
   maturity labels while reviews now write FSRS fields. The fields are
   mirrored (`interval/ease/state/due`) so both stay consistent, but a
   future round should retire SM-2 intervals from `buildQueue` ordering.
3. **No test harness existed** before round 1; coverage is now strong for
   pure logic, absent for DOM flows except headless smoke checks.
4. **Version strings are scattered** (SW cache, `APP_VERSION`, lazy
   `?v=` params, backup manifest). Round 1 aligned them at 5.134; a
   single `VERSION` constant injected at build time would prevent drift.
5. **i18n**: strings live in two large tables; round-1 UI additions use
   inline bilingual literals (consistent with recent features) rather than
   new keys — acceptable, but the tables are the cleaner long-term home.
6. **Social trust boundary** is entirely server-side (Supabase RLS/RPCs);
   the client cannot prove it. See SUPABASE-TEST-CHECKLIST.md.
