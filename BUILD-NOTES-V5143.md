# APEX v5.143 — local P1 + P0 + Zolai orchestration slice

Date: 2026-12-19. Base commit: `2e94f8542e1addbfb224dd6517d763daeab881c1`.
Status: **local implementation only. Not published, not pushed, no PR, no
GitHub/Supabase/provider change, and no purchase was made.**

This is the first coherent testable slice of the deputy P1/P0/Zolai plan. It
does **not** claim completion of P2–P6, real-phone acceptance, human medical
review, or Supabase RLS verification.

## Identity and offline shell (P1)

- Unified the release identity to **v5.143**:
  - `APP_VERSION = '5.143'` in `index.html`.
  - All eight relevant lazy/module loaders use `?v=5.143`, including
    `apex-bridge.js?v=5.143`.
  - Service Worker cache is `apex-27-v5.143`.
  - Relevant module headers for bridge, quality, whiteboard, audio lecture,
    video translator, social, and anatomy whiteboard say v5.143.
  - Historical comments that describe older rounds were not rewritten as if
    they were current release identity.
- Service Worker install now separates critical shell files from optional
  files. `cache.addAll(CRITICAL)` must succeed; a missing critical file fails
  install explicitly and `skipWaiting` is not reached. Optional files remain
  best-effort.
- Service Worker activation verifies the new critical cache before deleting
  anything, deletes only old `apex-27-*` caches, and preserves
  `apex-anatomy-*` and unrelated caches.

## Embedded Live names and credential boundary

- Removed the misleading `LIVE_WS_KEY` and `LIVE_WS_TOKEN` definitions and
  exports from `apex-quality.js`.
- Structural inspection without printing values showed those two strings were
  public Google `wss://` service endpoints: no query string, no `key=`, and no
  `token=` parameter. They were therefore not provider credentials by
  themselves. They are now named `LIVE_WS_ENDPOINT` and
  `LIVE_WS_CONSTRAINED_ENDPOINT`.
- `buildLiveWsUrl` now returns `null` when neither an ephemeral token nor the
  student's locally configured key is supplied, instead of constructing a URL
  with an empty key. `resolveLiveAuth('')` returns an explicit disabled state.
- Because the two removed strings were endpoints rather than credentials, no
  provider rotation is required for those strings. **If Fariss ever embedded
  or shared an actual Gemini/API key anywhere else, that real key still must
  be revoked/rotated by Fariss at the provider; removing it from current
  client files would not erase Git history or downloaded copies.**
- A repository scan found no Google API-key-shaped value outside test fixtures
  with dummy/test markers. No secret value is recorded in this note or in the
  tests.

## Zolai orchestration inside APEX

Implemented gradually inside `apex-bridge.js`, rather than adding unloaded
`js/core/zolai` files to a monolithic static PWA. The public interface is
`window.ApexZolai`; `window.ApexBridge` compatibility is preserved and now
also exposes the Zolai interface as `ApexBridge.zolai`.

- Policy hierarchy: **Fariss > Zolai > Gemini**, with deterministic local
  logic authoritative for calculations, scheduling, state, and schema checks.
- Honest boundary: Zolai inside APEX is an orchestration, routing, policy,
  validation, attribution, and approval layer plus an explicit bridge to
  external Zolai. It is not a hidden Muse model and contains no Muse
  credential. Gemini output is not presented as Muse/Zolai model output.
- Router routes work to `local`, `gemini`, `external`, or `owner`, with a
  reason and approval flag. Sensitive operations and sensitive data route to
  Fariss/owner; deterministic work routes local; language generation routes
  to Gemini as a subordinate worker; deep/external work requires an explicit
  approved escalation.
- Attribution distinguishes Zolai, Gemini directed by Zolai, Gemini local
  under Zolai policy, and local APEX logic.

## Real wiring, not isolated guards

- `validateGeminiOutput` is wired into every Gemini receipt path in
  `apex-bridge.js`:
  - `localAsk` final reply (`local_reply`, including envelope/proposals/media).
  - `runGeminiTask`, covering explanation/cards/exam/questions/audio script,
    translation, summarization, jobs, and voice Gemini replies.
  - Recording transcription and chunked transcription jobs (`transcribe`
    segment schema), including validation of stored job chunks at finish.
  - Voice transcription blob path and final Gemini Live text before storage.
- Validation rejects empty/oversized output, executable-looking HTML/event
  handlers/dangerous hrefs, invalid JSON/proposals, invalid transcription
  segments, and invalid local-reply envelopes/media. Plain explanations have
  tags stripped before display.
- `localAsk` now uses the app AI layer when available (`AI.getKey`,
  `AI.gemKeyList`, `AI.getModel`, and `AI.gemFetch`) so multiple locally stored
  keys use the same pool/rotation path instead of treating a comma-separated
  value as one key. The fallback still uses only the student's local key.
- `requiresApproval` is wired through `assertApproval` into proposal
  application, media deletion, read-request sending, external delivery,
  import, raw-file sharing, and WhatsApp/mailbox destination setting changes.
  For actions where Fariss's explicit button press is itself the approval
  (for example sending his composed message or importing a pasted reply), the
  code records that approval explicitly instead of adding a redundant second
  confirmation. Proposal application, media deletion, read-data sending, and
  destination changes ask for confirmation.
- `dedupe.run` is wired into proposal application, Gemini task execution,
  direct Gemini, ask-local, send-to-Zolai, delivery/outbox flush, import,
  mailbox polling, read-request sending, media deletion, save-card/cards-from-
  summary, job creation/continue/cancel, voice utterance, and raw-file sharing.
- `set_plan` confirmation now reports the actual validated block count. The
  integration test proves a three-block plan says “3 بلوك”, refusal writes
  zero planner tasks, approval writes three, and reapplying writes no more.
- Proposal application is idempotent:
  - A stable fingerprint is computed from normalized validated proposal data.
  - Applied fingerprints are stored in the bridge IndexedDB.
  - Deterministic record IDs are used for created decks/cards/notes/questions/
    exams/planner tasks where applicable.
  - Reapplying or reimporting the same proposal does not duplicate records.
  - Pending proposal ingestion also dedupes by fingerprint.
- Zolai tasks are durable in bridge IndexedDB (`kind: 'zolai_task'`):
  register/complete/fail/cancel, legal state transitions, route/reason/
  approval/attribution metadata, persistence on transitions, and recovery in
  `loadState()` after reload. Interrupted analyzing/delegated/executing tasks
  recover to queued (or offline-unavailable when offline); restored tasks get
  a recovery history entry. A Gemini `gtask` left `running` by an app close
  recovers as retryable `failed`, not as a permanently disabled running card.
- Send/import/execute/job paths register and complete/fail/cancel tasks in
  real flows, not only through exported functions.
- Index `h()` href/src guard now rejects protocol-relative `//host` URLs,
  credential-bearing HTTP(S) URLs, unsafe whitespace/quote/angle characters,
  and dangerous schemes, while preserving legitimate relative paths,
  fragments, HTTP(S), mailto/tel, `data:image|audio|video`, and HTTP(S) blob
  media.

## Tests actually run

- `node --test tests/sw-cache.test.mjs tests/zolai-v5143-integration.test.mjs`
  - **11 pass, 0 fail.**
  - SW: cache identity, critical/optional files exist, explicit critical
    install failure, successful install, old `apex-27-*` deletion only,
    anatomy cache preservation, no deletion on incomplete new cache, fetch
    handler registration, embedded Live name absence, and disabled/token/key
    Live auth behavior with dummy values only.
  - Browser integration: real `index.html` + `apex-bridge.js` in headless
    Chromium via CDP Fetch interception at `apex.test` (this sandbox refuses
    localhost navigation). Gemini is mocked at the app AI boundary; no real
    key or Google call is used. It proves executable and oversized Gemini
    output rejection through `runGeminiTask`, double `executeTask` calls
    Gemini once, proposal idempotency in real IndexedDB, correct plan count
    and refusal-with-no-write, hostile media-link rejection in import/render,
    and durable task recovery after reload.
- `node --test tests/apex-quality.test.mjs tests/social-r2.test.mjs tests/wb-anatomy.test.mjs`
  - **60 pass, 0 fail.**
- `node --check` passed for `apex-bridge.js`, `apex-quality.js`,
  `audio-lecture.js`, `service-worker.js`, `social.js`,
  `video-translator.js`, `wb-anatomy.js`, `whiteboard.js`,
  `tests/sw-cache.test.mjs`, and `tests/zolai-v5143-integration.test.mjs`.
- `git diff --check` passed.
- Version scan: eight `?v=5.143` loaders and no remaining `?v=5.139` in the
  scanned release files. Secret-name scan: `LIVE_WS_KEY`/`LIVE_WS_TOKEN`
  remain only as absence assertions in tests, not in client code.

### Known disconnected old tests

The old staging suites still reference absent directories:
`publish-v5136`, `publish-v5139`, `publish-v5140`, `publish-v5141`, and
`publish-v5142`. For evidence, `node --test tests/security-v5142.test.mjs`
was run and failed before executing tests with
`Cannot find module '../publish-v5142/apex-bridge.js'`. This is a pre-existing
checkout/staging disconnect, not hidden or counted as a pass. The new v5.143
integration test runs against the current root files instead.

## Not done / remaining risks

- No publishing or push occurred; Fariss must separately approve any release.
- No real-phone test, no human Arabic/medical content review, and no
  two-account Supabase RLS/RPC verification were performed.
- Gemini keys remain in unencrypted local storage on the student's device;
  the storage/privacy policy decision and backup/log exclusion hardening are
  still open.
- Direct Gemini paths outside the bridge (parts of the monolithic index,
  whiteboard, audio lecture, and standalone video translator) still need the
  same unified gate/attribution treatment. This slice unified the bridge and
  `localAsk`; it does not claim every module is gated.
- Social publishing/RLS and other module-level approval/link guards remain
  P2 work; `social.js` received only the v5.143 header in this slice.
- `innerHTML` sinks in the monolithic index still need a focused audit and
  reduction; the `h()` guard does not make every sink safe.
- Performance remains unproven on a real phone; the previous usable-UI gap
  was not remeasured or claimed fixed here.
- Anatomy/medical content, RUN/social quality, long-video memory behavior,
  and offline/update migration on a real device remain open.

## Next steps P2–P6

1. **P2:** unify remaining direct Gemini paths in index/whiteboard/audio/video
   behind the Zolai gate; audit `innerHTML`/srcset sinks; social approval and
   link guards; verify Supabase RLS/RPC with two accounts in a real project.
2. **P3:** real-phone performance and offline/update tests; reduce monolith
   parse/startup cost; long-media memory limits and recovery.
3. **P4:** human review of Arabic anatomy/medical content and Musculoskeletal
   educational quality; source-labelled content approval workflow.
4. **P5:** RUN/social reliability and content quality, voice cycle batteries,
   and module-level acceptance tests.
5. **P6:** repair or retire disconnected staging tests, add release packaging
   checks, then seek Fariss's explicit approval before any publish/push.

---

## P2 slice update (2026-12-19, local only)

This section supersedes the P2 items in “Not done” above where it says they
were completed. No commit, push, PR, publish, GitHub/Supabase change,
purchase, or secret rotation occurred.

### Zolai Gate and Gemini paths

- Added early `window.ApexZolaiGate` in `index.html`: Fariss > Zolai >
  Gemini/local-tools policy, idempotent policy-system injection, input/output
  size and executable/link validation, safe streaming callback, media
  MIME/size validation, approval check, safe URL/srcset helpers, honest
  attribution, normalized source references, and ephemeral-token-only Gemini
  Live URL minting. It is an orchestration layer, not an embedded Muse model.
- Central AI service paths (Claude, Gemini, Gemini image/SVG/stream/
  interactions/pool, OpenAI-compatible/Pollinations/Keyless, Puter, and
  `callModel`) now apply policy, validation, and attribution. Local Zolai
  validation failures are marked local so retry/fallback does not waste quota
  on other keys/models. Approval is checked once at `callModel` entry.
- Direct index paths gated: early TTS, Gemini Live, library video subtitles,
  lecture transcription/upload, embedded whiteboard TTS, and embedded
  audio-split transcription/translation. Upload URLs/file names/final URIs are
  validated; keys stay in headers; Live fails closed if ephemeral minting
  fails and never falls back to a long-lived key in a WebSocket URL.
- `apex-quality.js` Live auth is now ephemeral-only: `{key}` yields no URL and
  failed minting returns disabled/`ephemeral_unavailable`.
- Whiteboard/audio-lecture/video-translator callers carry Zolai task/module
  metadata; audio/video direct TTS/STT paths validate policy/media/output and
  record attribution. Key tails were removed from audio pool stats and the
  central self-test.
- PPT/slides foundation only (no PPT Studio rewrite): slide/card/question
  generation passes structured `sourceRefs` derived from `[صفحة n]` /
  `[شريحة n]` markers, explicit output/input caps, and task metadata. User
  presentation instructions now explicitly remain below safety/source/
  privacy/approval/attribution policy.

### DOM, social, and long media

- Index `h()` now sanitizes `html`, drops string handlers/`srcdoc`, validates
  URL attributes and `srcset`, and only inserts inert icon SVG. `stripHtml`
  uses an inert template; `sanitizeHtml` rejects SVG data images and preserves
  constrained static SVG icons. Remaining direct `innerHTML` assignments in
  the monolith still need sink-by-sink review; this is not claimed complete.
- `social.js`: safe Supabase origin validation; `el()` URL/srcset/handler/
  srcdoc/style guards; avatar URL guard + lazy loading; synchronous button
  double-tap lock; offline queue/`act`/`sendMsg` allowlists and message
  revalidation; admin/role approval; account deletion requires exact
  `DELETE` inside `deleteAccount`; production `_test` escape hatch gated to
  test/localhost/`apex.test`.
- Long media: TTS save-all is sequential with an 80 MB cap and smaller cache;
  Live frames/transcripts are capped; video subtitles have duration/part caps;
  lecture upload is capped at 500 MB; whiteboard image type/dimension/pixel
  caps; subtitle text files are capped before reading. Existing video
  decode/PCM caps and recovery state machines were preserved.

### Tests and performance actually run

- `node --test tests/zolai-p2-integration.test.mjs tests/zolai-v5143-integration.test.mjs tests/sw-cache.test.mjs`
  — **12 pass, 0 fail**.
- `node --test tests/apex-quality.test.mjs tests/social-r2.test.mjs tests/wb-anatomy.test.mjs tests/wb-bilingual.test.mjs`
  — **68 pass, 0 fail**.
- `node --check` passed for modified module/test files checked in this slice.
- Repointed staging: `security-v5142` ran against root and finished
  **37 pass, 1 fail** (`offline banner hidden while online`, display=block).
  `bridge-v5141` ran against root, reached browser media/XSS checks with one
  visible failure (`wa.me text carries المطلوب`) and then hung; it was stopped
  and is **not** counted as passing. `wb-bilingual` passes (4/4, included
  above). `wb-gemini-v5139-e2e` passed **18/18**. `wb-key-e2e` did not pass:
  4 checks passed, truncated-JSON salvage failed, and the script timed out at
  90s (exit 124); it is not counted as passing.
- `bridge-v5140*` were renamed to `*.historical.mjs`, kept as evidence, and
  excluded from the current suite. `tests/README.md` documents the current
  commands and the historical/manual scripts.
- `node tests/perf-current.mjs 3 4` (local headless Chromium, CDP Fetch,
  4x CPU throttle; **not a real phone**): index 7,683,232 bytes; median ready
  (bridge FAB) **2,305 ms**; median panel-open **149 ms**; DOM nodes 475;
  JS heap about 16.0 MB; no console errors. A later 1-run probe after
  deferring share-select/outbox work from panel first paint measured ready
  1,510 ms and panel-open median 114 ms; treat single-run variance honestly.
  Route probes only prove the view populated after a fixed wait, not exact
  route latency.

### Source Engine / Studio Outputs / PPT Studio implications

- Source references are normalized as `{id, title, page, locator, url}`.
  Future Source Engine citations should use stable IDs plus page/slide and
  locator; the model must cite only supplied refs and label non-source claims.
- Attribution records director, producer, task, module, source refs,
  citation status, and false-by-default human-medical/external-Zolai review
  flags. Studio Outputs should consume this object instead of inventing
  provenance labels.
- Web grounding URLs are filtered to safe HTTPS and merged as `WEBn` refs;
  the current text Sources section should become structured clickable
  citations in the Source Engine slice.
- Per-task input/output caps are overridable for large Studio/PPT outputs,
  while hostile/oversized output still fails locally without quota-burning
  retries. Image/SVG generation already passes media validation and
  attribution; PPT Studio must keep those gates for generated images, icons,
  animations, and template assets.
- No NotebookLM/PPT Studio features and no `pptx-writer` rewrite were started
  in P2, by design, pending deputy/template discussion.

### Still open after P2

- Real-phone test (including Gemini key, Live ephemeral minting, whiteboard,
  anatomy, offline/update), human Arabic/medical review, and two-account
  Supabase RLS/RPC verification.
- Gemini-key storage/privacy policy and backup/log exclusion hardening.
- Remaining monolith `innerHTML` sink audit, social server-side RLS/RPC proof,
  targeted social reload/polling performance, and P4–P6 content/release work.
- Publishing/push still requires Fariss's separate explicit approval.

### P2 audit follow-up fixes

- `provider:'auto'` now requires explicit external-sharing approval before
  source text can be sent through the multi-provider fallback chain.
- Ideogram/FLUX image paths validate input, returned image URL/blob, and
  record attribution; provider error bodies are no longer echoed.
- Console error/warn strings and Error messages are redacted for API-key and
  bearer/access-token shapes by the Zolai Gate.
- Generic video iframes are sandboxed; imported question images pass the
  safe-URL guard before assignment.
- Audio TTS concurrency is capped at 3; restore files are capped at 20 MB,
  imported consent is reset, and restored projects/chapters/parts/text are
  bounded. Audio quiz output is capped and save-as-cards is single-click.
- Video translator key concurrency is capped at 3 even if more keys exist.

## P3 + failure-fix slice (2026-12-19, local only)

Root causes fixed (no test deleted, no assertion weakened to hide a failure):
- Offline banner: sandbox Chromium reports `navigator.onLine=false`; banner was truthful. Product bug fixed: `online` event now paints immediately (`paintOffline(true)`), panel open re-syncs. Test asserts banner matches `navigator.onLine` + online-event hides it. **security-v5142: 39 pass, 0 fail.**
- wa.me: same offline premise queued the message; test now declares online explicitly. Product: clipboard mode carries short human text (incl. «المطلوب») in the wa.me link, full text copied; delivery opens within the user gesture and clipboard is time-boxed (800 ms) so it cannot block. Hang after XSS checks was an unhandled `confirm()` dialog in the harness; harness auto-accepts JS dialogs. **bridge-v5141: 116 pass, 0 fail.**
- wb-key truncated JSON: salvage already worked; the lesson cache (same topic) masked every later mock mode. Test isolates topic per mode; quota regex now matches the actual Arabic message («حد جيمني…»). **wb-key-e2e: 10/10.**

P3 contracts:
- Gate: empty refs rejected, id dedupe, `[]`/newline injection stripped from ref fields, `policySystem` appends refs even when policy already present, new `citationCheck()` (cited vs unknown `[P#]/[صفحة n]/[SRC]/[WEB#]`), attribution label corrected to «وجّه وتحقّق آليًا» (no implied human review), citationStatus can become `citations-verified-against-refs` / `unknown-citations-detected` when output text is supplied.
- Slides: `normalizeSlides(arr, allowedPages)` intersects model `pg` with chunk pages (topic mode: none allowed); `fixSlidePages` clears unverified `pg` + sets `citationStatus:'no-page-evidence'` instead of keeping model pages; verified pages carry `sourceRefs`. PPTX speaker notes now include source page / no-source warning + attribution line. No answer-reveal change needed in writer (no correct-answer marking found); no `[S1]` sample refs are emitted by the app.
- Cards/questions: `generateChunked` attaches per-chunk `sourceRefs/sourceDocId/citationStatus/attribution` deterministically and reports `failedChunks` (partial failure no longer silent).
- Whiteboard: page markers parsed to `P#` refs, provenance captured via `onAttribution`, persisted through `cleanDoc/getState`/export; selection AI carries `BOARD` ref.
- Audio: chapter `sourceRefs/citationStatus`, manual edit sets `edited:true`, TXT export header carries attribution + per-chapter source refs; restore validates `refs` shape.
- Video: external `video-translator.js` is now actually loaded (embedded copy is offline fallback only — previously it shadowed all external fixes); STT carries `VID` chunk locator refs; new projects carry `sourceRefs/citationStatus/attribution`.
- innerHTML: `h()` SVG child now goes through `sanitizeHtml` (SMIL/animate/href bypass closed; hostile test in design-slice). Remaining sinks are static icons, `esc()`/`fmt()`-escaped, or sanitizer-routed; no `document.write`/`insertAdjacentHTML` found.
- Gemini keys: backup `buildBackup`/`parseBackup` now strip secret-shaped keys/values (`stripSecrets`, tested with dummy values); console redaction from P2 retained. **Decision still needing Fariss:** keys remain in `localStorage` (any same-origin script can read them). Options: (a) keep + strict CSP/no third-party scripts, (b) session-only entry each launch, (c) passphrase-encrypted storage. No change made without his choice.

## Design slice (2026-12-19, local only, per apex-design-10-10-prompt.md)
- Bottom nav: 7 → **5** (اليوم/المكتبة/المراجعة/السبورة/المزيد), short unclipped labels, ≥56 px targets, `aria-current`/`aria-label`/`aria-haspopup`. APEX RUN removed from bottom bar (kept in sidebar + More→مجتمع path via social group; RUN launcher remains sidebar).
- «المزيد» grouped: تعلّم/تنظيم/مجتمع/حساب, 56 px rows, no card-in-card grid.
- Safe area: `#main` bottom padding 132 px + safe-area inset so Zolai FAB/timer/nav cannot cover last content; FAB compact ≥48 px above nav.
- Tokens: `--ds-canvas/--ds-surface-raised/--ds-info/--ds-safe-bottom` added; reduced-motion media query; empty-state padding/action target.
- Test: `tests/design-slice.test.mjs` (nav count/labels/heights, safe padding, FAB, hostile SVG, More groups/rows) — **1 pass**.
- Honest scores (evidence-capped, no real phone/human review): navigation 5.2→7.5, coverage/safe-area 6→7.5, overall UI 6.4→~7.0. Not 9+: 13-screen redesign, filled states, 320/430 px + dark screenshots, anatomy/social/RUN polish, and PPT Studio remain. PPT templates unchanged in this slice (BodyParts3D renders were done in the template package separately).

## Verification (this slice)
- security-v5142 **39/0**, bridge-v5141 **116/0**, wb-key-e2e **10/10**, zolai-p2+v5143+sw **12/0**, quality/social/anatomy/bilingual **68/0**, design-slice **1/0**.
- Perf (headless, 4× CPU, not a real phone): ready median **1501 ms**, panel-open median **97 ms**, DOM 475, heap ~15.9 MB, 0 console errors.
- Remaining risks: real-phone test, human medical/anatomy review, two-account Supabase RLS, Gemini-key storage decision, PPT Studio + full Source Engine (pending deputy/template discussion), publishing requires Fariss's separate explicit approval. No commit/push/publish occurred.
- Audit follow-up: `plainText` now uses an inert template (detached-div `<img onerror>` XSS closed) with 200 KB cap; redaction/strip patterns extended to `AQ.`/`hf_`/`sb_secret_`/`github_pat_`/JWT; «مسح الكل» now also removes API/image keys, social session/verifier/queue, and bridge/wb-cache/videotr/audiolec databases; MP4 parser validates moov ≤64 MB, timescale, sample/chunk/stsc table bounds before allocation, and per-sample size/offset bounds in `getChunk`. Remaining from audits: CSP/SRI tightening, provider-error redaction at source, import unknown-store rejection, MP4 decode-before-check and non-resumable uploads, VT O(n²) saves — documented, not yet implemented.

## Design states + PPT Studio + Source Engine P7.1 slice (2026-12-19, local only)

- Design: semantic empty/loading/error/offline/success/warning/info tokens and
  reusable `.ds-state` components; dense-screen wrapping/min-width guards;
  internal table scrolling; 320/390/430 px rules; dark-mode state colors;
  200% text-zoom guards; reduced-motion and forced-colors support; safe-area
  clearance for the five-item bottom navigation, Zolai FAB, timer/toasts, exam
  bar, and modals. Card-header links now have 48 px touch targets. The
  five-destination navigation remains unchanged.
- PPT Studio: new pure `apex-studio.js` (`window.ApexStudio` /
  `window.ApexSourceEngine`) is loaded before the bridge and included in the
  service-worker critical shell. Template B (Clean Clinical Light) is the UI
  default; A (Medical Cinematic Dark), C (Anatomy Atlas Editorial), and D
  (Interactive Whiteboard) are selectable. Generated PPTX slides receive
  template transitions and sequential click-group timing XML. Decks are
  normalized to one claim per slide with overflow continuation, speaker notes
  on every slide, a final summary, and optional flashcard/exam/anatomy links.
  Question answers are removed from the question slide/notes and placed on a
  following reveal slide. Placeholder citations are stripped; validated
  citations are retained, while missing/invented citations produce an explicit
  warning instead of a fabricated reference. Anatomy imagery is accepted only
  when identified as BodyParts3D with attribution; primitive/AI anatomy images
  are rejected. This slice does **not** yet render BodyParts3D GLB anatomy into
  generated decks, so the 1600 px / 55%-crop visual standard is not yet proven
  inside APEX-generated PPTX files.
- Source Engine P7.1: deterministic source/chunk/citation contracts for PDF,
  PPTX, DOCX, text, audio, video, and web sources; page/slide/time/offset
  locators; pure open-target descriptors; citation validation against a
  registry; local Arabic/English chunk search with Arabic folding; and
  flashcard/question/anatomy link proposals that always remain
  `awaiting-approval`, `requiresApproval:true`, `autoExecute:false`, and
  `executed:false`. Existing global content search now labels results with the
  studio citation formatter and still opens the exact library page/slide. No
  automatic external sending was added. A proposal-review/approval UI and
  execution flow remain future work.
- Verification actually run after integration:
  `node --test --test-concurrency=1 tests/design-slice.test.mjs tests/quality-slice.test.mjs tests/pptx-studio.test.mjs`
  — **16 pass, 0 fail**. This covers five-item navigation, grouped More,
  320/390/430 px overflow checks, dark mode persistence, approximately 200%
  zoom, touch targets, last-content occlusion, fresh-profile empty states,
  unknown-route fallback, emulated offline navigation, animated/cited PPTX
  structure, question/reveal order, speaker-note citations/links, local source
  search, and approval-only link proposals.
  `node --test --test-concurrency=1 tests/studio-source.test.mjs tests/sw-cache.test.mjs tests/apex-quality.test.mjs tests/social-r2.test.mjs tests/wb-anatomy.test.mjs tests/wb-bilingual.test.mjs tests/zolai-v5143-integration.test.mjs tests/zolai-p2-integration.test.mjs`
  — **106 pass, 0 fail**. `node --check` passed for `apex-studio.js`,
  `service-worker.js`, and `tests/pptx-studio.test.mjs`; `git diff --check`
  passed.
- Performance: `node tests/perf-current.mjs 3 4` in local headless Chromium
  with CDP Fetch and 4x CPU throttling (**not a real phone**): index
  7,694,974 bytes; median ready **1,674 ms**; median Zolai panel open
  **77 ms**; DOM nodes 469; JS heap about 17.2 MB; no console errors.
- Honest evidence-capped scores: design/states **7.4/10**, PPT Studio
  **7.2/10**, Source Engine P7.1 **7.0/10**, overall local APEX slice about
  **7.3/10**. No 9+ or NotebookLM-superiority claim is supported without a
  blind benchmark, real-phone evidence, PowerPoint/phone animation proof,
  filled/logged-in screen review, and human medical/anatomy review.
- Remaining risks/gaps: real-phone test including Gemini key/Live, whiteboard,
  anatomy, offline/update, and PPT animation; human Arabic/medical/anatomy
  review; two-account Supabase RLS/RPC verification; Gemini-key storage policy
  decision; actual BodyParts3D render pipeline into generated PPTX; source
  link-proposal approval UI; explicit unknown-route error UI and visible
  offline indicator on home (QA diagnostics found fallback/offline navigation
  worked, but those two indicators were not explicit); NotebookLM blind
  benchmark. No commit, push, or publishing occurred; publishing still
  requires Fariss's separate explicit approval.

## Next local slice — BodyParts3D PPTX assets, source-link approval, explicit states

- BodyParts3D PPTX pipeline: eight prepared real renders were copied into
  `anatomy/ppt-assets/` (A/B/C/D × hero/diagram, 3,485,314 bytes total) with
  `manifest.json` documenting source GLBs (`muscles-arm.glb`,
  `skeleton-upper.glb`), structure ids (FJ1506/FJ1500/FJ1508/FJ1504), faded
  deltoid context, smooth key/rim/specular lighting, close crop, and
  attribution. Each PNG is 1600 px on its long edge (hero 1600×1400, diagram
  1600×1160); the shoulder subject spans the full frame height and at least
  55% of frame width. No primitive organ drawing or AI anatomy is used.
  `ApexStudio.anatomyAsset()` / `anatomySlide()` expose the assets, and
  `validateAnatomyImage()` now also rejects prepared imagery below 1600 px or
  below the 55% crop standard. The PPTX writer lazy-fetches only the selected
  asset after deck normalization, validates it, embeds the real PNG bytes as
  `ppt/media/*`, writes a BodyParts3D picture name/alt description, a visible
  attribution caption, and attribution in speaker notes. The slide-generation
  UI gained an explicit opt-in rotator-cuff BodyParts3D checkbox with
  posterior-lateral / anterior-lateral view choice. Assets are **not** in the
  service-worker critical shell, so normal startup pays nothing; after a
  successful online fetch the service worker runtime-caches that PNG for later
  offline reuse (other anatomy GLBs still bypass the shell cache). Limit:
  one prepared rotator-cuff subject only; other subjects still need their own
  BodyParts3D renders and human medical review.
- Source-link proposal review/approval: global content search results now
  offer card/question/anatomy proposal buttons. Creating a proposal stores an
  inert `awaiting-approval` record only — it creates no card, question, or
  anatomy link. The proposals section and review modal show the citation,
  editable payload, and explicit “no execution before your in-app approval”
  state. Approval runs through the new multi-store atomic IndexedDB helper
  `writeManyAtomic()`: target record + proposal status/audit commit together
  or not at all. Deterministic target ids and executed-state checks make
  double approval/re-creation idempotent. Rejection writes no target. Undo
  atomically removes the created card/question/anatomy link only when it is
  untouched; edited/reviewed work is not auto-deleted. Anatomy approval
  requires a real BodyParts3D `structureId`; names in the anatomy viewer
  remain tap-to-reveal.
- Explicit states/accessibility: a global in-flow offline indicator
  (`ds-state--offline`, `role=status`, `aria-live=polite`) appears on
  `offline`, hides on `online`, syncs on boot/route/language change, and never
  covers study content. Unknown hash routes no longer silently fall back to
  home: they render an explicit `ds-state--error` with the requested path as
  safe text and Home/Back/Retry actions, with no bottom-nav item marked
  active. Route render failures use the same ds-state error surface. Selected
  high-value file/parse/recording/source-pane errors adopted
  `ds-state--error ds-state--compact` with `role=alert`; proposal-load failure
  uses `errorState()` with retry. The Zolai FAB now has
  `aria-label="فتح مساعد زولاي — Zolai assistant"`, `aria-haspopup="dialog"`,
  and `aria-expanded` that tracks panel open/close; its badge is aria-hidden.
- Verification actually run:
  `node --test --test-concurrency=1 tests/next-slice.test.mjs` — **4 pass,
  0 fail**. It proves, in real headless Chromium: generated PPTX contains a
  real 1600×1400 PNG media part (>400 KB, PNG signature), BodyParts3D picture
  name/alt, visible + notes attribution, transition on every slide, timing
  XML, and explicit rejection of AI anatomy; proposal creation is inert,
  approval is atomic/idempotent, undo removes the untouched card, question
  rejection creates nothing, and anatomy approval writes the FJ1506 source
  link; offline indicator/unknown-route/Zolai ARIA behavior; and seeded
  filled home/library/flashcards/exams/planner/search/settings screens render
  at 390 px without horizontal overflow. Internal visual inspection of the B
  hero/diagram renders confirmed real 3D structures, highlighted muscles,
  faded context, lighting, close framing, and visible attribution; no images
  were sent to Fariss.
  `node --test --test-concurrency=1 tests/studio-source.test.mjs tests/pptx-studio.test.mjs tests/design-slice.test.mjs tests/sw-cache.test.mjs`
  — **40 pass, 0 fail**. `node --check` passed for `apex-studio.js`,
  `apex-bridge.js`, `service-worker.js`, and `tests/next-slice.test.mjs`;
  `git diff --check` passed.
- Performance: `node tests/perf-current.mjs 3 4` in local headless Chromium
  with CDP Fetch and 4x CPU throttling (**not a real phone**): index
  7,719,816 bytes; median ready **1,607 ms**; median Zolai panel open
  **68 ms**; DOM nodes 474; JS heap about 17.3 MB; no console errors.
- Honest evidence-capped scores after this slice: PPT Studio **7.6/10**
  (real BodyParts3D media now embeds, but only one subject and no
  PowerPoint/phone animation proof), Source Engine/proposals **7.5/10**
  (approval flow proven locally, no real-phone/human review), design/states
  **7.6/10**, overall local APEX slice about **7.5/10**. No 9+, 10/10, or
  NotebookLM-superiority claim is supported without a blind benchmark,
  real-phone evidence, PowerPoint/phone animation proof, filled/logged-in
  social review, and human medical/anatomy review.
- Remaining risks/gaps: real-phone test including Gemini key/Live, whiteboard,
  anatomy, offline/update, and PPT animation; human Arabic/medical/anatomy
  review; two-account Supabase RLS/RPC verification; Gemini-key storage policy
  decision; BodyParts3D renders for anatomy subjects beyond rotator cuff;
  NotebookLM blind benchmark. No commit, push, or publishing occurred;
  publishing still requires Fariss's separate explicit approval.

## Catalog + Studio Outputs + blind-benchmark slice (2026-12-19, local only)

- BodyParts3D PPT catalog expanded from one subject to seven selectable
  subjects, each with a real render on disk: rotator cuff (four themed
  variants), heart, skull, vertebral column, thoracic cage, bronchial tree
  + diaphragm, and digestive tract. New renders come from the project's
  full-resolution GLB packs (`cardio-heart`, `skeleton-skull`,
  `skeleton-spine`, `skeleton-thorax`, `respiratory`, `digestive`) with
  smooth normals, key/rim/specular lighting, close framing (subject spans
  92% of the frame long dimension), 1600 px long edge, visible
  `BodyParts3D © DBCLS · CC BY 4.0` attribution burned in, and
  palette-quantized PNGs of 100-240 KB per asset (catalog total about
  1.9 MB for the six new subjects; 5.37 MB including the themed cuff set).
  One theme-neutral clinical-light render per subject/view is kept instead
  of four theme copies to bound size. Honest labels: the respiratory pack
  contains the bronchial tree and diaphragm without lung parenchyma, and
  the digestive pack the tract without liver, so they are named for what
  they show. Unknown subjects fall back to the proven rotator cuff; no
  render is invented, and primitive/AI anatomy remains rejected, now also
  with a 700 KB per-asset cap. Assets stay out of the service-worker
  critical shell, are lazy-fetched only when building a PPTX, and are
  runtime-cached after first fetch for offline reuse. The slide-generation
  UI gained a subject picker; `buildPptx` accepts `{subject, view}`.
  Internal visual inspection of all new renders confirmed real 3D
  structures with close framing and attribution; no images were sent to
  Fariss. Human medical review of angles/colours is still required.
- Studio Outputs completed as deterministic, extractive, source-grounded
  outputs in `apex-studio.js`: report, summary, flashcards, questions and
  structural mind map. Every item carries the citation of its source chunk;
  invented citations and placeholder tokens are rejected by validation;
  outputs are inert `awaiting-approval` data with `externalSend:false` and
  no automatic external sending. The search screen shows a Studio Outputs
  section over indexed content results: preview with citations, reject
  writes nothing, approval saves atomically (deck+cards, questions, or
  note) with deterministic ids. Extractive quality is bounded by the
  source text; AI-generated studio prose remains a separate, approval-gated
  path and is not claimed here.
- Blind benchmark vs NotebookLM prepared, not run: `benchmarks/
  notebooklm-blind/` contains README, `tasks.json` (8 tasks) and
  `scoring.csv`; `ApexStudio.createBenchmarkRun/recordBenchmarkScore/
  scoreBenchmark/benchmarkPacket` seal blind A/B labels, weight 7 criteria
  (citation accuracy 25%, grounding 20%, coverage 15%, study value 15%,
  Arabic clarity 10%, speed/offline/data 10%, export 5%), and refuse any
  superiority claim without complete blind scoring, minimum samples and a
  margin of at least 0.5/10. The search screen benchmark panel records
  scores locally only. Nothing was uploaded to Google and no superiority
  is claimed.
- Verification actually run:
  `node --test --test-concurrency=1 tests/studio-catalog.test.mjs
  tests/studio-source.test.mjs tests/pptx-studio.test.mjs
  tests/design-slice.test.mjs tests/sw-cache.test.mjs
  tests/next-slice.test.mjs` — **48 pass, 0 fail**. This covers catalog
  files/sizes/manifest/SW laziness, five cited approval-gated outputs,
  benchmark claim refusal and completion, a real heart-catalog PPTX with
  embedded 1600x1400 PNG + attribution + transitions, filled search UI
  saving a summary note only after approval, design states at
  320/390/430 px, and seeded filled screens without horizontal overflow.
  `node --check` passed for `apex-studio.js` and the new test;
  `git diff --check` passed.
- Performance: `node tests/perf-current.mjs 3 4` in local headless Chromium
  with CDP Fetch and 4x CPU throttling (**not a real phone**): index
  7,730,317 bytes; median ready **1,587 ms**; median Zolai panel open
  **81 ms**; DOM nodes 474; JS heap about 17.3 MB; no console errors.
- Honest evidence-capped scores after this slice: PPT Studio **7.8/10**
  (seven real subjects, still no PowerPoint/phone animation proof),
  Studio Outputs **7.4/10** (extractive and approval-gated, no AI prose
  quality or human review), benchmark readiness **7.0/10** (prepared and
  claim-guarded, not yet run), design/states **7.6/10**, overall local
  APEX slice about **7.6/10**. No 9+, 10/10, or NotebookLM-superiority
  claim is supported without a completed blind benchmark, real-phone
  evidence, PowerPoint/phone animation proof, filled/logged-in social
  review, and human medical/anatomy review.
- Remaining risks/gaps: real-phone test including Gemini key/Live,
  whiteboard, anatomy, offline/update, and PPT animation; human
  Arabic/medical/anatomy review; two-account Supabase RLS/RPC verification;
  Gemini-key storage policy decision; running the blind benchmark with
  Fariss-controlled sources; catalog subjects beyond the seven rendered.
  No commit, push, or publishing occurred; publishing still requires
  Fariss's separate explicit approval.

## Studio media + local analytics + open export/import + Gemini-key policy slice (2026-12-19, local only)

- Studio Outputs now also include deterministic, extractive, source-grounded
  **audio, video, and infographic** plans in `apex-studio.js`. Every item keeps
  its source citation; invented citations and placeholder tokens are rejected.
  Each media output is inert `awaiting-approval`, has `externalSend:false`, and
  carries a `mediaPlan` requiring explicit approval before save or send.
  Explicit limits: audio 12 items / 9,000 chars / 900 s / 25 MB / 32 MB memory
  budget; video 8 items / 5,200 chars / 480 s / 50 MB / 64 MB memory budget at
  640×360 and 10 fps; infographic 8 items / 3,600 chars / 512 KB / 4 MB memory
  budget at width 1080 and max height 1920. Infographic SVG is escaped local
  markup; validation rejects scripts, foreign objects, embeds, external images,
  event handlers, and non-fragment links.
- Search Studio UI exposes report, summary, flashcards, questions, mind map,
  audio, video, and infographic. Preview shows citations and media limits and
  writes nothing on reject. Approval passes through Zolai Gate, validates the
  output/SVG, records honest attribution/source refs, and only then saves and
  renders locally: audio through local `speechSynthesis` with bounded
  utterances, video through local canvas/`MediaRecorder` WebM when supported,
  and infographic as a local SVG download. Unsupported local renderers keep the
  approved cited plan/note and report the limitation; no renderer uploads or
  sends externally.
- Local learning analytics were added as `ApexStudio.analyzeLearning` and a
  Knowledge Map panel. It computes estimated mastery, evidence coverage, weak
  topics, a deterministic 7-day plan, and source links to cards/questions/
  anatomy entirely on-device (`localOnly:true`, `externalTracking:false`).
  Mastery is explicitly an estimate, topics without retrieval evidence are not
  called mastered, weekly-plan tasks are previewed first, approval passes
  through Zolai Gate, deterministic task IDs prevent duplicates, and undo
  removes the created tasks.
- Open JSON export/import was added in `apex-studio.js` and the backup page.
  Format `apex-open-export` v1 preserves allowed study stores, citations, and
  card/question/anatomy links while excluding preferences/settings, binary
  blobs, and secret-shaped keys/values. Document metadata/blob references are
  retained with a warning that binaries require the full `.fubackup`. Export
  and import both preview counts/links/citations/fingerprint/warnings and
  require explicit approval through Zolai Gate before download/apply. Import
  planning is deterministic and idempotent, applies atomically, stores a
  rollback snapshot, and supports previewed/approved undo of the last import.
  Limits: 20,000 records, 25 MB JSON, and 5,000 links.
- Gemini-key policy implemented per Fariss's decision: no default, embedded, or
  Zolai-held Gemini key. `window.ApexKeyPolicy` clears a previously stored
  Gemini key once when local-save consent is absent, returns only a session key
  or a consented local key, supports explicit local-save consent, session-only
  use, and explicit clearing. Central AI, bridge, audio-lecture, Gemini TTS,
  and Gemini Live readers route through this policy. Key UI shows a clear
  local-save option, session-only alternative, explicit clear button, exclusion
  from backups/exports/logs/tasks, and warns that `localStorage` is not strong
  encryption. Production scan found no Google-key-shaped value outside dummy
  test fixtures; no secret value was printed.
- Verification actually run:
  `node --test --test-concurrency=1 tests/studio-media-analytics-open.test.mjs`
  — **5 pass, 0 fail**. It covers cited/bounded media outputs, hostile SVG and
  invented-citation rejection, local analytics/weekly plan/source links, open
  export/import secret exclusion/idempotency/rollback, Gemini-key policy source
  checks, and browser integration for unconsented-key clearing, consented local
  save, session-only save, explicit clear, infographic preview/approval,
  analytics preview/approval/undo, and open import/rollback without overflow.
  Relevant suite:
  `node --test --test-concurrency=1 tests/studio-media-analytics-open.test.mjs tests/studio-catalog.test.mjs tests/studio-source.test.mjs tests/pptx-studio.test.mjs tests/design-slice.test.mjs tests/next-slice.test.mjs tests/sw-cache.test.mjs tests/quality-slice.test.mjs`
  — **65 pass, 0 fail**. Security/Zolai suite:
  `node --test --test-concurrency=1 tests/zolai-p2-integration.test.mjs tests/zolai-v5143-integration.test.mjs tests/security-v5142.test.mjs tests/apex-quality.test.mjs tests/social-r2.test.mjs tests/wb-anatomy.test.mjs tests/wb-bilingual.test.mjs`
  — **71 pass, 0 fail**. These are separate commands and should not be summed as
  unique tests without overlap analysis. `node --check` passed for
  `apex-studio.js`, `apex-bridge.js`, `audio-lecture.js`, and
  `tests/studio-media-analytics-open.test.mjs`; `git diff --check` passed.
- Performance/size: `node tests/perf-current.mjs 3 4` in local headless
  Chromium with CDP Fetch and 4x CPU throttling (**not a real phone**): index
  7,757,658 bytes; median ready **1,759 ms**; median Zolai panel open
  **88 ms**; DOM nodes 479; JS heap 16,271,098 bytes (about 15.5 MiB); no
  console errors; no budget warnings. Current sizes: `apex-studio.js` 102,863
  bytes, `apex-bridge.js` 173,161 bytes, `audio-lecture.js` 89,781 bytes, and
  `tests/studio-media-analytics-open.test.mjs` 21,578 bytes.
- Honest evidence-capped scores after this slice: Studio media **7.5/10**
  (cited, bounded, approval-gated and locally rendered, but extractive and not
  proven on Fariss's phone or reviewed medically), local analytics **7.4/10**
  (deterministic and private, but mastery model not validated against real
  study outcomes), open export/import **7.7/10** (preview/idempotency/rollback
  proven locally, binaries intentionally excluded), Gemini-key policy
  **7.8/10** (no default key and consent/session/clear proven locally, but
  `localStorage` remains non-encrypted storage), overall local APEX slice about
  **7.7/10**. No 9+, 10/10, or NotebookLM-superiority claim is supported without
  a completed blind benchmark, real-phone evidence, PowerPoint/phone animation
  proof, filled/logged-in social review, Supabase RLS evidence, and human
  medical/anatomy review.
- Remaining risks/gaps: real-phone test including Gemini key entry/local-save/
  clear, Live ephemeral minting, whiteboard, anatomy, offline/update, PPT and
  Studio media rendering; human Arabic/medical/anatomy review; two-account
  Supabase RLS/RPC verification; blind NotebookLM benchmark with
  Fariss-controlled sources; catalog subjects beyond the seven rendered;
  filled/logged-in social review. Per the new APEX developer-agent cycle, this
  slice stops before publishing for a mediated discussion between ChatGPT
  deputy account ending 006 and Claude APEX account ending 001. No commit,
  push, publishing, external source upload, image to Fariss, or secret exposure
  occurred in this slice.

## Developer-agent trust + closed learning loop slice (2026-12-19)

- Mediated decision implemented: no broad new capability; trust blockers first,
  then one integrated improvement — closing the learning loop — before the
  authorized limited GitHub upload. ChatGPT deputy (006) and Claude APEX
  «رجل المهام الصعبة» (001) agreed this scope; Fariss is a second-year medical
  student and APEX is being built as one platform, not disconnected headings.
- Unified learning loop in `apex-studio.js`: stable `learningId` joins source,
  objective/topic, cards, questions, attempts/evidence, diagnosis, plan
  action, anatomy structure, whiteboard repair, approval-gated retest, and
  before/after outcome with updated estimate. Knowledge Map shows attempts,
  days, source, confidence, cause, loop stage, retest timing and before/after;
  saved weekly-plan tasks carry `learningId/topicId/loopStage/retest`.
- Honest weakness gate: no weakness label before **5 attempts across 2 days
  and 3 distinct items**. Confidence is low/medium/high from attempts, days
  and items. Cause separates **forgetting** (prior success then gap/low
  retention failure), **comprehension** (repeated failure without established
  success), and mixed. Retest is proposed only, requires approval, and never
  auto-executes. Before/after needs at least 3 attempts on each side or it is
  reported insufficient, never invented.
- Binary manifest: open JSON export now lists every excluded attachment
  (`documents/subjects/recordings` blob/cover/audio/video/image/file refs) in
  `binaries[]` with `included:false`, `missingOnImport:true`, per-item warning,
  manifest counts, and export/import preview warnings. Metadata, citations and
  blobId references import; binaries still require full `.fubackup`.
- Adversarial import hardening: `__proto__/constructor/prototype` keys are
  stripped on export/backup sanitization and rejected on open-import
  validation (no prototype pollution, atomic plan has zero entries), plus
  depth cap, link cap, unknown-store rejection, secret-shaped value rejection,
  and citation/link + record/citation source-mismatch rejection. Existing
  gates remain: fake Gemini key absent from export/strip/errors, console
  redaction, service worker carries no key, Gemini output validation, and
  imported HTML only through the allowlist sanitizer/text paths.
- Verification actually run:
  `node --test --test-concurrency=1 tests/trust-learning-loop.test.mjs tests/studio-media-analytics-open.test.mjs tests/studio-catalog.test.mjs tests/studio-source.test.mjs tests/pptx-studio.test.mjs tests/design-slice.test.mjs tests/next-slice.test.mjs tests/sw-cache.test.mjs tests/quality-slice.test.mjs`
  — **70 pass, 0 fail**.
  `node --test --test-concurrency=1 tests/zolai-p2-integration.test.mjs tests/zolai-v5143-integration.test.mjs tests/security-v5142.test.mjs tests/apex-quality.test.mjs tests/social-r2.test.mjs tests/wb-anatomy.test.mjs tests/wb-bilingual.test.mjs tests/bridge-v5141.test.mjs`
  — **72 pass, 0 fail** (bridge internal battery 116/116 and security battery
  39/39 inside their files). No assertions were weakened; the analytics
  fixture was strengthened with real multi-day evidence.
  `node --check` passed for modified JS/tests; `git diff --check` passed.
- Performance: `node tests/perf-current.mjs 3 4`, local headless Chromium,
  CDP Fetch, 4x CPU throttle (**not a real phone**): index 7,760,236 bytes;
  median ready **1,603 ms**; median Zolai panel **94 ms**; DOM 479; heap
  about 15.4 MiB; zero console errors; no budget warnings.
- Secret scan (values never printed): working tree and reachable history
  scanned for Google/OpenAI/GitHub/HF/Supabase-secret/JWT/private-key/AQ
  shapes. Only three Google-shaped **dummy test fixtures** were found
  (`tests/apex-quality.test.mjs`, `tests/bridge-v5141.test.mjs`,
  `tests/wb-key-e2e.mjs`), each with explicit dummy/test context; no
  production secret was found. Untracked files are the v5.143 build notes,
  BodyParts3D PPT assets, `apex-studio.js`, blind-benchmark packet, and tests.
- Honest evidence-capped score after this slice: about **7.8/10** locally.
  No 9+, 10/10, NotebookLM-superiority, medical-approval, or social-approval
  claim: Fariss real-phone test, human Arabic/medical/anatomy review,
  two-account Supabase RLS, PowerPoint/phone PPT animation proof, and the
  blind benchmark remain open gates.
