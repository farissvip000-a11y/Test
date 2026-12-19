# APEX 27 — Round 2 build notes (ChatGPT eval round 2 → v5.136+)

Spec: CHATGPT-APEX-EVAL-ROUND2.md. Morning condition (Fariss): every aspect >9/10.
Baseline 2026-12-19 02:30 CAT: Node tests 38/38 pass. Root index.html = published v5.135 + RUN agent orientation/test-hook fixes (root is ahead; publish-v5135/ is the published snapshot). 44px touch targets confirmed: 10 in apex-design.css, 19 in index.html. CSP still has unsafe-inline/unsafe-eval. Anatomy agent found a critical GLB offset bug (parts at origin) and is rebuilding all 12 GLBs incl. bones — round-2 anatomy work must verify the rebuild before integrating/publishing.

## Teams
- A (P0): security + design system + docs/changelog — 48px everywhere, DOM audit incl. modals, WS token, CSP reduction, XSS/fuzz tests, ROUND2-CHANGELOG + doc set.
- B (P1): study engines — exams psychometrics/edge tests, planner TZ/conflicts/10k, FSRS reference comparison, library scale tests, whiteboard template medical self-review.
- C (P0/P1): media + offline + performance — audio resume tests, video WER/timing harness, headless perf measurements + budgets, lazy-load heavy modules, offline conflict/sync tests.
- D (P0): anatomy + social — bones integration after rebuild verification, FPS harness, label/search polish, social hardening + two-account test script + RLS table.
- RUN agent (separate): jump/roof fix + worlds/coins/gates on v5.135 — publish merges their final index.html diff; do not edit game renderer.

## Milestones
- 02:30 baseline recorded; teams dispatched.
