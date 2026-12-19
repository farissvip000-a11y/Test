# APEX 27 — Implementation Roadmap

Round 1 (v5.134) shipped: quality module + wiring, security hardening,
offline contract tests, audio/video surgical fixes, social client
hardening, APEX RUN availability, design polish, docs. Below is the
ranked backlog that follows from the round-1 audits — ordered by
student-visible value per unit of risk.

## P0 — before the next public round

1. **Supabase live verification.** Run SUPABASE-TEST-CHECKLIST.md against
   the real project (two accounts). Social is the only feature whose
   safety cannot be proven from the client; RLS gaps would expose other
   students' data. Owner: Fariss + agent session.
2. **Item-analysis threshold tuning.** Discrimination needs ≥10 attempts
   per question; with real usage, check the threshold feels right and
   surface "review this question" flags for negative-discrimination items
   directly in the bank list, not only on result screens.
3. **FSRS parameter fitting.** Round 1 ships fixed FSRS-lite parameters
   (S0 = 0.4/1.1/2.4/5.0, growth 1.35/2.1/3.0). After ~100 reviews,
   fit per-student parameters from the `reviews` log (stability/difficulty
   are already recorded) and offer a retention target setting (85–95%).

## P1 — security & platform

4. **Externalise the bundle** so CSP can drop `'unsafe-inline'` and
   `'unsafe-eval'`: emit `app.js`/`styles.css` with a build script, keep
   `index.html` as a thin shell. This is the single biggest security and
   caching win available; do it when a build step is introduced, not by
   hand-editing the bundle.
5. **Gemini Live ephemeral tokens.** Replace the `?key=` WebSocket URL
   with short-lived tokens. Needs a tiny token-minting endpoint (e.g. a
   Supabase Edge Function holding the key server-side, or per-student
   keys minted by Google's auth-token API from a trusted context).
6. **Session-only key storage option** (sessionStorage) for shared
   devices, plus a visible "key is stored on this device only" explainer.
7. **Single version source.** Generate the SW cache name, `APP_VERSION`
   and lazy `?v=` strings from one constant at publish time; round 1
   aligned them manually at 5.134.

## P2 — learning features

8. **Retire SM-2 from queue ordering.** `buildQueue` and maturity labels
   still read legacy intervals; switch ordering to FSRS due/retrievability
   once migrated cards dominate, keeping SM-2 only as import fallback.
9. **Weak-topic drills.** Weak topics from item analysis should one-tap
   into a focused exam or a filtered flashcard session (topic field now
   exists on every saved question).
10. **Exam analytics screen.** Per-exam p-value/discrimination table with
    "retire/repair question" actions, using the same `itemAnalysis`.
11. **Planner auto-scheduling.** Carry-over exists; next: propose slots
    for carried tasks that respect conflicts (`plannerConflicts` is the
    primitive) instead of piling them at 09:00.
12. **Library (6.5 → higher).** Round 1 focused on exams/planner/security;
    library next: faster full-text search over extracted text, page-level
    mastery heat on document cards, bulk metadata editing.

## P3 — robustness

13. **DOM-level tests.** Pure-logic coverage is strong now; add a small
    headless suite (boot, exam flow, review flow, planner banners) to CI
    alongside `node --test`.
14. **Backup restore drill.** Automated round-trip test: seed stores →
    buildBackup → restore into a fresh DB → assert equality (the format
    code is already pure enough to test in Node).
15. **Audio/video**: persist VT chunk audio to IndexedDB so a killed tab
    resumes mid-transcription without re-reading the file; add a
    storage-quota preflight (`navigator.storage.estimate`) before large
    generations.
16. **Social**: move remaining client-trusted counters (XP, challenge
    scores) behind RPCs that recompute from source rows; add rate limits
    on report/friend-request RPCs.
