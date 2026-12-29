# APEX atlas motion closed + identity link + screen use — stages 1+5 — 2026-12-30 (trial, DEVICE UNVERIFIED)

Fariss order «نفذ» 2026-12-30, stages 1+5 of the anatomy-viewer merge
plan, plus «ولازم نستفيد من الشاشة والمساحات». Build 10.20261229.46
-> .47, Test only. Apexx untouched. Zolai remains the only floating
button. No patching, no invented movement or link. The .45 phone-light
and .46 «عضلة وحركاتها» question are preserved.

## Stage 1 — wrong atlas motion closed
- Deleted from the student experience: the muscle-card «شغّل الفعل»
  button and its movement-choice box, the fascia «حرّك عضلة» play,
  describe-card play, Tools/lab «عضلات أثناء العمل» entries (now
  «الحركة المتناسقة» opening the studio), the whole
  startMuscleMotion player (select/slider/readout), applyMotionWeights
  segment skinning, oiContract, and the pending-motion replay.
  startMuscleMotion() remains only as a redirect to the studio.
- index.html no longer loads apex-joint-motion.js or
  apex-motion-engine.js, and precache no longer ships them (files stay
  in the repo as reference data only, unreachable from the UI).
- Muscle cards, Origin/Insertion/Action text and drawn points, search,
  layers/peeling, quiz and neighbours are untouched.

## Stage 5 — identity link, exact name only
- Muscle card button «افتحها في الحركة المتناسقة» opens the studio on
  the «عضلة وحركاتها» sheet with that muscle preselected (proven OI
  key, so atlas heads/parts resolve to their muscle) and asks
  «عايز ياتو حركة؟» from anatomy/hbd/muscle-movements.json.
- Coverage counted: 259 OI keys, 163 exact core matches (130 with
  driven movements, 33 named with none — said plainly), 96 unmatched
  (e.g. Deltoid: core drives Front/Middle/Rear deltoid only) — the
  sheet says «غير مطابقة بالاسم الدقيق… فما حنخترع ليها ربط» and
  offers the manual list. No invented link.
- Reverse «افتحها في الأطلس» appears only where an exact atlas name
  match is proven: 156/395 core names.

## Screen use (390x844 measured before/after, Chromium simulation)
- Portrait stage: closed 572px/67.7% -> 604px/71.6%; drawer open
  368/43.6% -> 401/47.5%; muscle card open 314/37.3% -> 347/41.1%.
- Landscape 844x390: closed 207/53.1% -> 218/56.0%; drawer
  141/36.0% -> 152/39.0%.
- In-flow bars slimmed to the touch floor (section 60->44, search
  56->54, tray 68->60 portrait); one drawer at a time; coverPx over
  the model = 0 in every state, portrait and landscape; the spotter
  toggle no longer floats over the model (moved into the section
  bar); names horizontal, max 2 lines; no horizontal overflow.

## Tests
- New anatomy-atlas-motion-closed 24/24 (unreachability, identity
  coverage counts, screen rules) and phone E2E PASS (390x844 +
  844x390, drawers one at a time, coverPx 0, Biceps card -> studio
  question with its 5 movements, Deltoid unmatched said plainly,
  reverse link only where proven, motionState on=0/segOn=0, zero
  console errors).
- hbd-muscle-choice 18/18, hbd-motion-assembly 15/15,
  hbd-phone-light 19/19, muscle-movement-choice 18/18,
  joint-motion 59/59, oi-action 6, describe 11, peel-tiers 50,
  complete 28, precache gate PASS (143 entries, stale hashes 0),
  calm-bar phone PASS, action-play phone PASS (zero play buttons).
- Obsolete atlas-engine tests updated to the closure contract
  (engine2 57/57, geometry 48/48, session 33/33, defects 12/12,
  visual 7/7, ghost-leg 12/12, ghost-sheet 17/17, rotatores 24/24,
  oi-hand 8/8, card-skin PASS). Pre-existing unrelated failures
  remain in stale version-assert tests and muscles-rebuild rectus
  sheet assert (present before this round).

## Publish
- Build 10.20261229.47, Test only through the gate (zolai report +
  anchor/content PRs). Changed precache files total ~276 KB gz
  (index 42 KB, apex-vt 190 KB, describe 24 KB, rest small);
  anatomy packs unchanged — not re-downloaded; two optional motion
  files removed from precache.

## Fariss step
Update once, confirm build 10.20261229.47 in About, open a muscle in
the atlas, press «افتحها في الحركة المتناسقة», answer
«عايز ياتو حركة؟», and re-rate. DEVICE UNVERIFIED until then.
