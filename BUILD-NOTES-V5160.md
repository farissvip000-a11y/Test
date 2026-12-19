# APEX v5.160 — offline no-AI quiz (night cycle 3)
- `buildOfflineQuiz`: exam-error questions first, then MCQ from the
  student's own basic/cloze cards; distractors only from sibling card
  backs (same deck/tag, similar length); seeded deterministic daily quiz;
  occlusion/image cards excluded; empty pool explains honestly.
- UI inside Exams: daily 10-question quiz + new round, immediate feedback
  with explanation/citation, resumable answers, wrong answers recorded
  into the error notebook. No AI, no network.
- Tests: tests/offline-quiz-v5160.test.mjs (4); regression 41 pass;
  headless Chromium screenshot, zero console errors.
