# APEX 27 — Whiteboard/Gemini-key fix (2026-12-19)

Owner report 02:39 CAT: «والشرح في السبورة ما اشتغل مع مفاتيح جيمني».

## Root causes (evidence-based, two layers)

### 1. Fariss's stored Gemini key is dead at Google (real-key test, authorized)
- Key entered via Secure Vault (custom.gemini) and tested with the authd surrogate pattern (2 requests total):
  - `GET /v1beta/models` → **401** `ACCOUNT_STATE_INVALID`: "The bound service account is deleted or disabled. The service account bound to the API key must be active."
  - `generateContent` ping (gemini-3.5-flash-lite) → same **401**.
- This key can never work. Fariss must create a **new project in Google AI Studio + fresh key**, replace it in APEX Settings (and re-enter in the vault for the reliability suite). If his APEX settings hold several keys and one is this dead key, see cause 2b.
- Reliability suite script ready: `gemini_real_test.py` (counted requests, ≤300 budget). Blocked until a working key is stored.

### 2. APEX-side failure modes that made valid keys fail too (mock-reproduced)
- **Validator hard-rejected realistic Gemini output** (`wb-anatomy.js`): invented/case-variant templateIds (`heart-anatomy`, `Heart`, Arabic names), narration present only in `sentenceSteps`, label-capacity overflow, humanized part ids. One repair retry often still failed → English "schema v2 validation failed" toast.
- **Dead-key poisoning**: `callGeminiPool` picked ONE key and threw on `auth` — a single dead key in the list failed every call even when other keys worked.
- **Truncated replies** (stream cut / MAX_TOKENS) failed JSON parsing with a generic message; lesson calls did not request continuation (`cont`).
- **Error messages** did not name the cause (invalid key vs quota vs model vs parse), and there was no in-whiteboard key test.

## Fix (v5.137, based on published v5.136; anatomy viewer untouched)
- `wb-anatomy.js` `normalizeLessonV2` now **repairs instead of rejecting**: fuzzy template resolution (case/alias/Arabic-name/prefix), part/flow resolution by id or EN/AR name, narration rebuilt from sentenceSteps, labels trimmed to solver capacity, unresolvable-template scenes become labelled `diagram` scenes with customLabels, empty scenes dropped. Validator unchanged (still strict) but now passes repaired lessons. Reference lessons still validate.
- `index.html` (and split-tree `apex-bundle.js`): `salvageObjectJson` (fence stripping anywhere, balanced-object extraction, truncation repair), scene-level salvage after validation, two repair retries naming exact ids, `cont:true` continuation for cut replies, `wbAiError` Arabic cause-naming messages incl. the exact service-account-disabled case, «اختبر المفتاح» button on the lesson create card.
- `callGeminiPool`: iterates remaining keys on `auth`/`rate` failures (dead key no longer poisons the pool), with status text.
- `whiteboard.js` (board AI pane): «اختبر المفتاح» button + service-account message in `aiErr`.
- Model handling was already sound (default `gemini-3.5-flash-lite`, fallback chain 3.8-flash → 3.5-flash-lite → 3.1-flash-lite, Interactions API fallback); kept.

## Verification
- Unit: `node --test tests/*.test.mjs` — all pass (incl. 5 new normalize-repair tests in `tests/wb-anatomy.test.mjs`).
- Mock E2E (`tests/wb-key-e2e.mjs`, CDP Fetch interception + mock Gemini, publish-v5136 candidate): **10/10** — imperfect fenced JSON with invented ids generates + plays; truncated JSON salvaged; bad-key/quota/model-404 show the correct Arabic messages; «اختبر المفتاح» reports a working key; keyless demo/reference lessons listed; zero page exceptions.
- Real key: 2 requests consumed of the 300 budget; both 401 ACCOUNT_STATE_INVALID (see cause 1). The ≥12-topic reliability suite + other-feature checks await a fresh key.

## Publish
- `apex-v5137-wbkey.zip` (sha256 b337d1c75e49d6e797c33f2d60e45e702ed5ca2c4b21f607677c276bf1849844): index.html, service-worker.js (cache apex-27-v5.137), wb-anatomy.js, whiteboard.js — staged in `publish-v5137/`, based byte-for-byte on live v5.136 index.html + this diff only. Parent to publish via zip→incoming/→unpack-publish workflow, then verify live (SW v5.137, resolveTemplateId in wb-anatomy.js).
- Local split tree (round-2 work) version refs bumped to 5.138 to avoid collision; same code fixes applied there (`apex-bundle.js`, `whiteboard.js`, `wb-anatomy.js`).

## What Fariss should do on his phone
1. Google AI Studio → create a **new project** → create API key (the old key's service account is deleted/disabled).
2. APEX → الإعدادات → paste the new key (provider Google Gemini, model Gemini 3.5 Flash-Lite) → tap «اختبر المفتاح» in the whiteboard create card; expect «✔ المفتاح يعمل».
3. Generate a lesson (e.g. مفصل الركبة). Remove the dead key from the list if several are saved.
4. Re-enter the new key in the Secure Vault capture so the 300-request reliability suite can run.

## v5.139 — Claude whiteboard/Gemini fix + bilingual lessons (2026-12-19)

Spec: `CLAUDE-WB-GEMINI-FIX.md` (Claude chat 40ff2c46) + owner addition «الشرح باللغتين». Based byte-for-byte on live v5.138 (`publish-v5138/index.html`); staged in `publish-v5139/`.

### Classified Gemini transport (`gemFetch`, ai-generate module)
- `gemKeyList` (split/clean/dedupe), `readGemErr` (status/message/reason/RetryInfo/PerDay from error details), `classifyGem`: dead = 401, 400 with API_KEY_INVALID/ACCOUNT_STATE_INVALID/'API key not valid'/service-account/expired, 403 (tier-denied 403 → model, preserving prior behavior); daily/rate = 429 by PerDay; retry = 5xx; model = 404; bad = other 400; net = fetch throw.
- Per-key cooldowns: dead 6h, daily 1h, rate max(RetryInfo, 6s), retry 5s. ≤3 rounds; bad/model throw immediately (key change cannot fix them). Arabic `mkGemErr` messages name the cause; `wbAiError` passes classified messages through, and MAX_TOKENS/block parse errors name حد الطول/التفكير or the block reason.
- `callGemini` rewritten on gemFetch: full body (thinkCfg + JSON mode for lessons via new `json` flag threaded generateLesson → callModel → pool → stream), plain-body fallback only on class `bad`, finishReason/blockReason recorded via `gemParseErr`.
- `thinkCfg`: gemini-3 → thinkingLevel low; 2.5-pro → thinkingBudget 128; 2.5 → 0. Stream full/simple bodies use it (was hardcoded thinkingLevel, which 2.5 rejects).
- Stream errors classified via `gemErrFromRes`; pool breaks the model loop on dead/daily/rate and rotates keys; `/v1beta/interactions` now runs once as the last fallback after all generateContent models fail (was per-model). `callModel` no longer retries daily/dead (was: 20s wait + full pool retry on 429 PerDay); `retryAfter` now propagated from RetryInfo.
- Transcription (`geminiTranscribePart`) moved to gemFetch (its old loop broke on 400, so a dead first key killed transcription); audio/video uploads clean + rotate keys on 400/401/403/429; WS `connectOne` cleans its key.
- TTS: whiteboard narration routes through gemFetch with `Say clearly and calmly: ` prefix, PCM→WAV via existing `wavFromPcm` (verified correct 44-byte header). Quota economy: device TTS is now the default; Gemini TTS is opt-in (`apex_wb_gemini_tts`, toggle on the create card, default off). Narration failure still falls back to device speechSynthesis and drawing continues. Read-aloud TTS got the Say prefix + key cleaning; audio-lecture pool dead-key regex extended (service account/ACCOUNT_STATE/expired).
- `geminiPing` («اختبر المفتاح») runs through gemFetch classification (Interactions only as last fallback on bad/model). `apexSelfTest(rawKeys?, model?)` exposed on window from first load (lazy stub over the module loader): per-key generateContent ping, console.table with status/class/Arabic hint.
- SW: CACHE `apex-27-v5.139`; verified it returns early for non-GET and cross-origin requests, so googleapis.com is never intercepted. APP_VERSION + `?v=` refs bumped.

### Lesson cache (quota economy)
- Generated lesson JSON cached in IndexedDB (`apex-wb-cache`, separate DB — no main-schema migration), keyed by normalized topic+focus+provider/model+`bi1` (language-availability version). Repeat topic: «درس محفوظ — لم يُستهلك أي طلب» with فتح الدرس المحفوظ / إعادة توليد options; player header shows a «درس محفوظ» chip. Cache hits re-validate through parseLesson; stale entries regenerate.

### Bilingual lessons («الشرح باللغتين»)
- Schema: scenes gain `narrationEn` + `sentenceStepsEn` (aligned 1:1, parts/flows carried over). Generation prompt asks for both languages in the same response (no extra request); maxTokens raised 9000 → 12000 for the doubled narration. normalizeLessonV2 preserves/derives English steps (from narrationEn split when steps absent, parts inherited by index); validator accepts missing English (legacy lessons keep playing).
- Player language toggle عربي / English / ثنائي (persisted `apex_wb_langmode`; default ثنائي on Arabic UI when English exists): English mode speaks/shows English (device TTS en-US, labels EN); ثنائي speaks Arabic with English labels + English subtitle line + bilingual transcript. Legacy Arabic-only lessons: EN/Both disabled with an Arabic-only note.
- All 9 reference lessons gained aligned English narration (144 sentences, medical terms checked); the built-in demo lesson gained narrationEn for its 4 sections.

### Verification
- Syntax: all 11 inline scripts + wb-anatomy/audio-lecture/whiteboard/apex-quality `node --check` clean.
- Unit: `node --test tests/*.test.mjs` — **71/71** (incl. new `tests/wb-bilingual.test.mjs` 4/4: EN preservation, EN-step derivation, legacy tolerance, 9 reference lessons aligned + valid).
- Mock E2E `tests/wb-gemini-v5139-e2e.mjs` — **18/18**: (a) 400 API_KEY_INVALID first key → rotates, lesson plays; (b) 429 PerDay → Arabic daily message, 2 requests total (no storm); (c) MAX_TOKENS empty → Arabic حد الطول/التفكير message; (d) Gemini TTS 500 with opt-in on → lesson still plays (device fallback), and 0 TTS calls with opt-in off; (e) repeat topic → «درس محفوظ», zero Gemini calls, regenerate bypasses; (f) gemini-2.5-pro request carries thinkingBudget, not thinkingLevel; bilingual toggle/subtitle/transcript switching; legacy Arabic-only lesson plays with EN disabled; apexSelfTest present; zero page errors.
- Headless plain load (`tests/load-v5139.mjs`): zero console errors; `window.apexSelfTest` is a function at first load.

### Publish
- `apex-v5139-wbgemini.zip` (11,854,306 bytes, 74 files, sha256 f9ab915ad19a7517e8d017c26d6e4b9cb593f451fe24d06398068d2c8e891b11): publish-v5139/ contents (index.html, service-worker.js, wb-anatomy.js, audio-lecture.js + unchanged modules/statics, anatomy/ unchanged). Parent to publish via zip→incoming/→unpack-publish, then verify live (SW v5.139, apexSelfTest in console).
- Changed modules synced back to repo root (wb-anatomy.js, audio-lecture.js); root loader index.html untouched. Anatomy data and RUN untouched.
- Live-key test still pending Fariss's fresh AI Studio key: open APEX → console `apexSelfTest()` → «اختبر المفتاح» → one lesson; capture console.table + first real lesson JSON for wb-anatomy tuning (Claude's request).
