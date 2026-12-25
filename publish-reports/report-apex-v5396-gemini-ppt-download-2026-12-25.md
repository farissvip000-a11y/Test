# APEX v5.396 — Gemini PPT download/save failure (trial, DEVICE UNVERIFIED)

Fariss: «قصدي جيمني» — the Gemini-generated PPT file did not
download/save and only a red notice showed (not a Zolai file).

Diagnosis (v5.395 code): Gemini decks are built in PPT Studio
(apex-ai.js preview). Build/save/download failures surfaced as a vague
red toast with raw English detail; build failure was misreported as
save failure; the v5.272 double-tap guard stayed busy up to 120s after
an error, silently swallowing retry taps; async download claimed
«تم تنزيل الملف» after a programmatic click the browser may drop;
missing-citation and studio-load warnings were red errors although
the file still builds/saves.

Fix: phase/cause classified in Arabic (build vs library-save vs
storage-full vs studio-load vs exact-count gate vs connection) with a
working «إعادة المحاولة»/«إعادة الحفظ» that reuses the generated
slides and built file — never regenerates with Gemini, never spends
the key again. Busy guard cleared on every error path. Async-built
download requires a fresh tap and says «بدأ تنزيل» honestly.
Non-blocking warnings are warn, not err. Auto-save (v5.394) kept.

Tests: gemini-ppt-download-v5396 23/23 (simulated quota failure then
retry-save success, generation/build once), gemini-ppt-autosave-v5394
19/19, precache regenerated 128 entries. DEVICE UNVERIFIED.
