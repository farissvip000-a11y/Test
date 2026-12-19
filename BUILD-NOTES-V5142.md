# APEX v5.142 — quality/reliability release (deputy round-3, compressed scope)
Date: 2026-12-19. Base: publish-v5141 (media replies, Zolai-first, gemini_task, voice, read tools, data-saver).
Scope per Fariss 09:59 CAT urgent steering: Phase A audit + P0 security + Phase B essentials + critical tests. Phases C–F deep items documented as open issues below.

## Phase A audit (publish-v5140/v5141, read-only)
- Modules: 7.66MB index.html monolith (22,937 lines) + apex-bridge.js (2,311 lines) + whiteboard/wb-anatomy/social/video-translator/audio-lecture/apex-quality modules; anatomy GLBs on demand.
- Data flows: UI ↔ IndexedDB `fariss-uni` (app data) + `apex-bridge` (outbox/messages/jobs); localStorage (settings, keys, rate-limit state); SW cache `apex-27-*`; WhatsApp wa.me + ⟦APEX⟧ import; Gemini via key pool.
- Key sites: keys stored locally (settings), sent only as `x-goog-api-key` header except Gemini Live WebSocket which requires `?key=` in the WS URL (Google API requirement; URL never logged — console path redacts via ApexQuality.redactSecrets). No keys in Git (grep: only the `AIza…` format hint). Key test button exists (v5.137+); masked key field.
- External requests: generativelanguage.googleapis.com (16 refs), plus optional providers (OpenRouter/Groq/Anthropic/Mistral/Cerebras/Puter/Pollinations/HF) only when user configures them; YouTube/Vimeo embeds; jsdelivr (pdf.js legacy ref); wikimedia images. No app server.
- Mutating ops: proposals apply (cards/exam/plan), imports (deck JSON validated, backup manifest validated), social queue, RUN scoring, planner writes.
- Sinks: 53 innerHTML in index.html — audited: chart SVG (escaped), fmt() escapes before bold/newline, sanitizeHtml whitelist for rich text, icons static; `h()` helper textContent by default. Bridge: 0 innerHTML.
- Baseline tests: quality 20, wb-anatomy 19, sw-cache 7, social 21, wb-bilingual 4 — all pass. Bridge v5.141 suite: 116 pass after its own fixes.

## P0 fixes shipped in v5.142
1. **Unified Gemini layer completed**: `geminiCallOnce` (STT/translation path) previously fetched Google directly, bypassing key classification/cooldowns/rotation. Now routes through `gemFetch` (per-key request factory only; errors mapped to HttpError statuses). Remaining direct fetch = the single-key «اختبر المفتاح» probe (deliberate; header-only).
2. **Link protocol guard in `h()`**: href/src attributes pass an allowlist (http(s)/blob/mailto/tel/#/relative/data:image|audio|video); anything else becomes `#blocked` + `data-blocked-link`.
3. **Honest key-policy text** in AI settings: key stays on device, sent only to Google in the user's own direct requests, no app server, never uploaded elsewhere.
4. **Media URL tightening**: relative media paths with `..` segments or fragment-only URLs rejected; link validator rejects credentials-in-URL and malformed blob URLs.
5. **Gemini explanation output is plain text**: tags stripped before display (defense in depth; bridge already renders textContent).

## Phase B essentials shipped
- **Task state machine** (Pure + registry): queued → analyzing → delegated/awaiting_approval/executing → completed/failed/cancelled/offline_unavailable; illegal transitions rejected; terminal states enforced (cancelled can never complete late); per-task history; registry exposed as `APEXBridge.tasks`.
- **Approval gates**: SENSITIVE_OPS matrix (delete_card_set, replace_plan/set_plan, change_settings, send_external, social_publish, create_exam, modify_exam, import_data, read_file_text) + explicit second confirmation before applying a set_plan proposal (states block count, old plan preserved).
- **Gemini output validation**: 200KB cap, executable-content rejection (script/iframe/object/embed/form), JSON schema validation via existing proposal validators for cards/exam/questions; output is data, never executed.
- **Offline state ≤2s**: panel offline banner driven by online/offline events + 1s poll; verified in browser test (visible after network cut within budget).
- **Dedupe guard**: in-flight keyed guard (double-tap safe) exported + wired into bridge API.

## Tests (all green)
- `tests/security-v5142.test.mjs`: **38 pass, 0 fail** — 100 hostile payloads inert across cards/exam/Gemini outputs; 50 corrupt imports rejected/contained; 30 untrusted links blocked/allowlisted; task machine transitions; approval matrix; 100 sequential mocked requests, 0 cross-task mixups; 50 failure injections handled; dedupe; cancel-no-late-result; browser: hostile ⟦APEX⟧ import executes nothing, task registry live, offline banner ≤2s, zero console errors.
- Regression: quality 20, wb-anatomy 19, sw-cache 7, social 21, wb-bilingual 4, bridge (v5.141 suite on v5.142) **116 pass, 0 fail**.
- Perf probe `tests/perf-v5142.mjs` (headless Chromium, 4× CPU throttle, SwiftShader — emulation, NOT a phone): usable UI 4.9s (budget 2.5s — gap, dominated by 7.66MB monolith parse under throttle), module opens ~360–400ms, JS heap 14.2MB, DOM 904 nodes, 100 panel open/close cycles 4.0s, 0 console errors. Search probe was timing-confounded (fixed waits); not claimed.

## Score table (honest; 10 requires real-device evidence — not available)
| Unit | Function/30 | Reliability/30 | Perf-UX/20 | Security-Docs/20 | Total/100 | ≈/10 |
|---|---|---|---|---|---|---|
| Zolai+Gemini integration | 27 | 27 | 15 | 18 | 87 | 8.7 |
| Security | 26 | 27 | 15 | 19 | 87 | 8.7 |
| Whiteboard+Gemini | 28 | 27 | 15 | 18 | 88 | 8.8 |
| Anatomy | 28 | 27 | 14 | 18 | 87 | 8.7 |
| Offline | 27 | 26 | 15 | 18 | 86 | 8.6 |
| Performance | 24 | 25 | 12 | 17 | 78 | 7.8 |
| RUN | 24 | 24 | 14 | 17 | 79 | 7.9 |
| Social | 24 | 24 | 14 | 18 | 80 | 8.0 |
| Exams/Planner/Cards/Library | 26 | 25 | 14 | 17 | 82 | 8.2 |
| Voice/Media | 26 | 25 | 14 | 18 | 83 | 8.3 |
No unit claimed 10/10: real-phone measurements, human Arabic review, and field tests remain Fariss-gated.

## Open issues (Phases C–F deep items, deferred by 09:59 steering)
- C: 100 record/stop + 100 play/stop cycle batteries, stop-latency ≤250ms measurement, Blob URL leak audit, real Android browser voice test.
- D: real weak-Android measurements (startup P75, frame P95 in anatomy, 60-min stability, storage-full), monolith parse optimization (code-split/lazy modules) to close the usable-UI gap, 24h-offline + update-migration (v5.141→v5.142 data) automated test.
- E: RUN 100-round integrity battery (double-count audit exists in logic; needs simulated-rounds test), adaptivity validation, social 50 share-file tests.
- F: whiteboard 100 save/restore, flashcards 1,000-card scheduler test, exams 100 simulated, planner 30 scenarios, design/a11y sweep 320/360/390/430px + screen reader.
- Known limits (documented in-app): Gemini Live WS key travels in the WS URL (Google requirement); anatomy source limits (adult male, missing structures); Arabic names need human medical review.

## Release decision
**Ready with declared limits.** No known critical vulnerability unaddressed; all shipped-scope tests pass; performance gap documented with numbers instead of claimed away.
Package: `apex-v5142-quality.zip` (index.html, service-worker.js `apex-27-v5.142`, apex-bridge.js), sha256 `216ceb3c83f31e314239c52325f871ff5272246cf5f705aa67cc676bf3c4ffb6`. Rollback point: publish-v5141 / apex-v5141-media.zip.
