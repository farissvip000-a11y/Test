# APEX 27 — Night cycles prompt (2026-12-19, نحو العالمية)

Authority: Fariss pre-authorized tonight's cycles; publish each cycle via SSH
(ssh.github.com:443) and verify GitHub Pages. Quota stop at 90%.
Gate: 10/10 within each cycle's scope before publishing. No images sent to
Fariss (internal visual check only). No unknown/unreviewed code: every
feature is deterministic, local, offline-first, textContent-only UI, and
never auto-approves medical content.

## Cycle 1 — v5.158: exam-load simulator + backlog relief
- Pure `examLoadSimulator`: day-by-day projection to exam date from real
  FSRS due dates/intervals, daily minutes, new/day; scenarios (pause new,
  half, current); recommended max new/day; overload days; honest
  assumptions (sec/review, sec/new, interval growth), no grade prediction.
- Pure `backlogReliefPlan`: spread overdue cards over N days under a daily
  cap, highest-risk first today; preview → explicit apply → undo snapshot.
  Never deletes, never touches suspended/buried/new cards.
- UI inside Today/Plan (no new navigation), Arabic RTL, accessible labels.

## Cycle 2 — v5.159: image occlusion + cloze from highlights
- Occlusion from the live BodyParts3D snapshot (or a local image): drag
  masks, label each, save an FSRS card (masked front / revealed back,
  BodyParts3D attribution, downscaled image, dedupe).
- Deterministic cloze proposal from a highlight's text (numbers/units,
  Latin terms, quoted/key Arabic terms), editable preview, referenced
  cards (doc/page/hlId), dedupe. Builds on the existing manual cloze flow.

## Cycle 3 — v5.160: offline quiz, no AI
- MCQ generated only from the student's own cards + exam errors:
  distractors from sibling card backs (same deck/tag preferred),
  cloze-to-MCQ, seeded deterministic order, immediate feedback with
  citation/extra, wrong answers feed the error notebook, resumable.

## Extras if quota remains
Safe .apkg import hardening, slide presenter mode, editable transcript
timestamps — only after cycles 1–3 are published and verified.

## Verification per cycle
Unit tests for the new pure logic + regression suites (decisive, sw-cache,
today/error), `node --check`, headless-Chromium internal screenshot of the
new panel (zero console errors), BUILD-NOTES-V51xx.md, version bump in
apex-decisive.js + index.html + service-worker.js, SSH push, Pages check.
