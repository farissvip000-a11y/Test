# P1+P2 + labels/summon parallel merge — APEX Test build 10.20261230.23 (trial)

DEVICE UNVERIFIED. Fariss ordered: «اسرع انت» + «كمل لي p2 عشان اجربهن سوا»,
then merge parallel labels/summon results before publishing P1/P2 together.
Test only; Apexx untouched. Displayed version stays 10.

## P1 (report-p1-cycle5-2026-12-30.md)
- Movement button dead/freeze root fixes: stale open flag, chooser
  replace, single-flight play, staged Arabic progress + cancel,
  cached Arabic-names map, card movement button at top, tapped
  head/part resolves to driving core part, Arabic status bar.
- Highlight alone never summons; explicit 🦴 only. Per-side bone-part
  index; whole muscle carried as parts summons all matching parts.
- Search/label/card/drawer defects; identity exceptions registry
  (anatomy/identity-exceptions-p1.json); elbow anatomical review.

## P2 (report-10-p2-cycle5-2026-12-30.md)
- Field-weighted search + inverted index, regions, no ambiguous
  duplicates, HBD Arabic/English muscle search, region filter RTL,
  dictionary reverse Arabic + announced correction, Arabic errors,
  ≥44px touch, unclipped panels, label cleared with card.

## Parallel merge (labels + summon)
- ONE naming function `nameFor(en, ar, side)` in
  apex-identity-search.js: pill = short main name only, one line
  (Pectoralis major); card title fixed `Main — Part · يمين Right /
  يسار Left`; vt pill, vt card, overlay picker rows and gate all
  derive from it. No per-surface variants.
- 569/3,398 entries whose Arabic field is only the English fallback
  announce «لا يوجد اسم عربي موثّق بعد — يظهر الاسم الإنجليزي كما هو»
  (arMissing counted exactly 569 in test) — never a faked translation.
- ONE systems table `ApexIdentitySearch.SYSTEMS` (13): vt names,
  studio drawer (via nav) and overlay chips/labels read it; overlay
  local SYS_LABELS deleted.
- ONE summon gate `showSummonGate` + pure `summonGateDecision`:
  highlight alone never summons; word tap = confirm sheet with
  explicit 🦴 استدعاء (not direct summon); saved-for-page restore =
  explicit picker row (never automatic); term-lens 🦴 and library 🦴
  are explicit but ambiguity goes to options; quick chips via gate.
- Side written in the text is trusted; side only in surrounding
  context is unreliable -> options with the context side first,
  labelled «حسب السياق — أكّد بنفسك». Never a guessed side/part.

## Tests
- tests/anatomy-labels-summon-merge-v10.test.mjs 13/13.
- tests/anatomy-p2-cycle5-v10.test.mjs PASS (3,398-label audit).
- tests/anatomy-summon-explicit-p1.test.mjs 24/24 (context-hint rule).
- tests/anatomy-summon-context-p1.test.mjs updated to hint rule.
- P1/P2 suites per their reports (headless 390x844, not device).

## Build / update size
- Build 10.20261230.23 (above .22), precache regenerated
  (gen-precache): shell gz 43,314; critical gz 1,521,051;
  optional gz 2,718,449; anatomy gz 8,278,283.
- Changed precache entries vs .22: 11, gz 643,305 bytes
  (~0.64MB) + service-worker gz 28,052. Anatomy packs unchanged
  except names.json; no pack re-download.
