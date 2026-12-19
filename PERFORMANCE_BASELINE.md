# APEX 27 — Performance Baseline (v5.134)

Measured 2026-12-19 on the shipped files in this folder. No build step:
sizes are what the phone downloads and parses.

## Shipped files

| File | Bytes | Notes |
|---|---|---|
| index.html | 6,467,054 | Main bundle (61 modules), APEX RUN, Gemini Live engine, embedded PDF.js (base64), app CSS |
| apex-quality.js | 38,674 | Round 1: validation/FSRS/item analysis (lazy + idle preload) |
| audio-lecture.js | 83,144 | Lazy (`audiolec` route) |
| video-translator.js | 139,983 | Lazy (`videotr` route) |
| whiteboard.js | 121,481 | Lazy (`whiteboard` route) |
| wb-anatomy.js | 94,019 | Whiteboard lessons (sibling round-1) |
| social.js | 98,611 | Loaded with APEX SOCIAL panel |
| social-config.js | 293 | Supabase URL/anon key config |
| service-worker.js | 1,928 | Cache `apex-27-v5.134`, network-first |
| manifest.json | 1,105 | PWA manifest |

Legacy files in the folder (`a.js`–`e.js`, `audio-split.js`, `build-run.js`,
`APEX27-*.zip`, concept art) are **not** referenced by the app and are not
cached by the service worker.

## Loading profile

- First load: `index.html` only (plus manifest/icons). PDF.js is embedded
  and materialised as a blob worker on first PDF open.
- Lazy modules load on first visit to their route and are then served from
  the SW cache. `apex-quality.js` additionally idle-preloads after boot so
  exams/flashcards/planner open instantly; failure to load it degrades to
  legacy behaviour (SM-2 scheduling, unvalidated saves) instead of breaking.
- The SW precaches the shell + all lazy modules (19 files) so the first
  offline visit to any feature works. `tests/sw-cache.test.mjs` fails the
  build if a lazily-loaded script is missing from the precache list.

## Runtime characteristics (4 GB phone target)

- Lists render with caps and "show more" (library 100, notes 100, cards
  120, exam lists 100) to bound DOM size.
- Video translator: MP4/AAC streams only the audio track; the decode
  fallback is capped at 600 MB files / 512 MB PCM (round 1) so a 4 GB
  device cannot OOM mid-decode; object URLs are revoked on every path.
- Audio lecture: generation runs a bounded pool (2 parallel), persists
  per-part state after each part, and pauses on quota/429 instead of
  spinning.
- APEX RUN renders with raw WebGL; question rounds cap at 120 questions.

## Budgets to protect (future changes)

- Keep `index.html` growth deliberate: new feature logic belongs in lazy
  modules or pure services, not the main bundle.
- Any new lazy script must be added to `service-worker.js` FILES (the
  cache test enforces this).
- Target: cold boot to interactive < 3 s on a mid-range Android; keep
  idle preloads off the critical path (`requestIdleCallback`).
