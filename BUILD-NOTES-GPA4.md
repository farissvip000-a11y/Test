# APEX 27 — GPA4 upgrade build notes

2026-12-19 00:25 — Inspect done: bundle modules (__d/__r), router ROUTES, nav MAIN/MORE, IndexedDB stores + kv, ai-generate callModel/extractJson, Gemini TTS pattern, SRS + stats-calc + academic-core briefing, planner tabs.
- 2026-12-19 00:31 CAT — Whiteboard player done: wblesson module (JSON lesson schema + normalizer, canvas progressive drawing, Gemini TTS + speechSynthesis fallback, play/pause/replay/speed/transcript, mini-quiz, built-in demo lesson القلب والدورة الدموية, stub hook for tests).
- 2026-12-19 00:31 CAT — Exports done: print/PDF view (print stylesheet), Word .doc blob download, flashcards printable sheet (lesson + deck exports, client-side only).
- 2026-12-19 00:32 CAT — Planner done: exam-plan tab (exams CRUD, auto daily plan from due/new cards + weak topics, weak-point banner + Notification reminder, weekly XP chart from local history), day-view exam banner, cache bumped v5.132 -> v5.133.
- 2026-12-19 00:32 CAT — Syntax check passed: all 11 inline scripts node --check OK.
- 2026-12-19 00:41 CAT — Image generator done: imggen module (keyless Pollinations flux, 4 style presets + none, 3 sizes, progress/elapsed/cancel/retry, PNG download via canvas conversion, save-to-library via repo.addDocumentFromFile as image doc, last-12 history in blobs+kv, optional Gemini gemini-2.5-flash-image route with Pollinations fallback, lesson quick-action button in whiteboard player).
- 2026-12-19 00:47 CAT — Image generator removed per owner decision: module, route, nav entry, i18n keys, CSS and lesson quick-action deleted; verified zero traces (remaining "Pollinations" mentions are the app's pre-existing text-AI provider).
- 2026-12-19 00:48 CAT — Tests passed: full headless suite re-run after removal — 33 assertions green, zero page errors, zero non-benign console errors; screenshots recaptured.
- 2026-12-19 00:49 CAT — ZIP ready: APEX27-GPA4-upgrade.zip (index.html + service-worker.js + CHANGELOG-GPA4.txt + BUILD-NOTES-GPA4.md).
