# APEX tests

## Current suite (v5.144 local slices)

```bash
node --test --test-concurrency=1 tests/decisive-features.test.mjs tests/trust-learning-loop.test.mjs tests/studio-media-analytics-open.test.mjs tests/studio-catalog.test.mjs tests/studio-source.test.mjs tests/pptx-studio.test.mjs tests/design-slice.test.mjs tests/next-slice.test.mjs tests/sw-cache.test.mjs tests/quality-slice.test.mjs
node --test --test-concurrency=1 tests/zolai-p2-integration.test.mjs tests/zolai-v5143-integration.test.mjs tests/security-v5142.test.mjs tests/apex-quality.test.mjs tests/social-r2.test.mjs tests/wb-anatomy.test.mjs tests/wb-bilingual.test.mjs
node tests/perf-current.mjs 3 4
```

`decisive-features.test.mjs` covers the ten decisive deepenings inside existing units (no new navigation). `trust-learning-loop.test.mjs` covers evidence-threshold weakness labels,
forgetting vs comprehension, unified learningId/retest/before-after, binary
manifest warnings, and adversarial import rejection. `studio-media-analytics-open.test.mjs` covers cited/bounded Studio audio,
video, and infographic outputs; local learning analytics and weekly-plan
approval/undo; open JSON export/import citations, secret exclusion,
idempotency, and rollback; and the Gemini-key consent/session/clear policy.

`perf-current.mjs` is a repeatable local headless-Chromium probe (CDP Fetch at
`apex.test`, optional CPU throttling). It is **not** a real-phone measurement.

## Repointed former staging tests

These previously referenced absent `publish-v51xx/` folders and now run against
the repository root:

- `security-v5142.test.mjs`
- `bridge-v5141.test.mjs`
- `wb-bilingual.test.mjs`
- `wb-gemini-v5139-e2e.mjs` / `wb-key-e2e.mjs` (manual e2e scripts, not `node --test`)
- `load-current.mjs` (manual load script; superseded for timing by `perf-current.mjs`)

Known results on 2026-12-19 are recorded in `BUILD-NOTES-V5144.md`. Do not
claim a repointed script passes unless it was actually run to completion.

## Historical / non-runnable

- `bridge-v5140.historical.mjs`
- `bridge-v5140-browser.historical.mjs`

These keep the old v5.140 evidence but reference absent `publish-v5140/`
staging and are superseded by the v5.141/security/Zolai suites. They are
intentionally not named `*.test.mjs`, so they are not counted as passing.

Do not use a blind `node --test "tests/*.test.mjs"` as the only gate without
checking this file: manual e2e/load/perf scripts have different runtimes and
the historical files must stay excluded.
