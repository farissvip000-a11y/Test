# APEX 27 — Extending the App Safely

APEX ships as one bundled `index.html` (module registry `__d`/`__r`) plus
lazy scripts. Follow these recipes and the app stays fast, offline-safe
and XSS-safe. Every recipe ends with the same verification trio:

```
node --test "tests/*.test.mjs"     # pure-logic + SW contract tests
# headless smoke: boot, open the new feature, zero console errors
# manual: toggle airplane mode once, feature must degrade gracefully
```

## Add a new feature module (route)

1. **Write the module** as a bundle entry or a lazy script.
   - Small + needed at boot → bundle entry:
     `__d['js/features/<name>/<name>.js'] = function(exports){ … }` with
     `exports.render = async (root, { args, params }) => { … }`.
   - Heavy or rarely used → separate file `<name>.js` exposing
     `window.Apex<Name> = { render(root, ctx){…} }`, loaded by a router
     lazy loader (copy `loadQuality()` in `js/router.js`: cache the
     promise, reset it on error, version the URL `?v=<APP_VERSION>`).
2. **Register the route** in `js/router.js` (`routes` table). If the
   feature needs `apex-quality.js`, chain `loadQuality().then(...)` like
   `exams`/`flashcards`/`planner` do — never assume it is loaded.
3. **Add the script to the service worker** `FILES` in
   `service-worker.js` and bump the cache name. `tests/sw-cache.test.mjs`
   fails if a router-loaded script is missing from `FILES` — that is
   intentional; fix the list, not the test.
4. **Data**: reuse existing stores if possible. A new store means: add it
   to `STORES` + `VALIDATION` in `js/database/schema.js`, bump
   `DB_VERSION`, add an additive `MIGRATIONS` step (never drop stores),
   and decide whether it belongs in backup `SCOPES`
   (`js/services/backup-format.js`). Document it in DATA_SCHEMA.md.
5. **UI rules**: build DOM with `h()`/`el()` text children. Use the
   `html:` attribute only for app-generated markup (icons, fixed layout);
   every user/AI string goes through `esc()` or a text node. Rich text
   from users/AI must pass `sanitizeHtml`. Touch targets ≥44 px
   (`.btn.small` already enforces this), visible `:focus-visible` states,
   test at 430×920 in RTL.
6. **Offline**: decide the matrix row (works offline / needs network) and
   add it to the Settings offline table + FEATURE_INVENTORY.md. Network
   features must show a clear bilingual offline message, never a spinner
   forever.
7. **Secrets**: never put an API key in a URL, a store record, or a log.
   Read keys via `prefs.getAiKey(provider)`, send them as headers, and
   pass any text that leaves the app (exports, toasts with provider
   errors) through `ApexQuality.redactSecrets`.

## Add a new question type

1. Add the type id to `QTYPES` in `apex-quality.js`.
2. Extend `validateExamQuestion` (structural rules + stable error codes),
   `gradeOne` (deterministic scoring, partial credit if meaningful), and
   `repairExamQuestion` (only mechanical repairs — never invent answers).
3. Add tests in `tests/apex-quality.test.mjs`: valid case, each invalid
   case, scoring determinism, item-analysis behaviour.
4. Wire the UI: editor fields + save validation in
   `js/features/exams/exams.js`, runner rendering + answer collection,
   TXT import format (document it in the import help), AI prompt/parser
   in `js/services/ai-generate.js` (parser output is validated — invalid
   items are dropped with a count, so prompts must be strict).
5. `scoreExam` in `apex-quality.js` must stay in lock-step with
   `js/services/exam-logic.js` (the app's grader). Change both, or make
   the app call the quality module; never let them drift.
6. Update DATA_SCHEMA.md (question shape) and the in-app import help.

## Add pure logic (the preferred place for rules)

Put rules in a pure service (`js/services/*` bundle entry or
`apex-quality.js`), not inside render functions. Pure functions take
plain data + `now` timestamps (never read the clock or the DOM), return
new objects instead of mutating inputs, and ship with `node:test` cases.
Scheduling/statistics code must be timezone-stable: absolute millisecond
arithmetic only, no local-calendar math (FSRS tests pin this).

## Version bumps

One release = one version string, updated in four places:
`service-worker.js` (`CACHE`), `js/services/backup-format.js`
(`APP_VERSION`), lazy-loader `?v=` params in `js/router.js`, and the
head `<meta name="apex-version">` if present. Keep them identical
(5.134 at round 1) so caches and backups always agree.
