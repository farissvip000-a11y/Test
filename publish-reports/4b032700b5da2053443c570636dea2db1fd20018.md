# Anatomy + movement comprehensive audit — Fariss 2026-12-29
Fariss rated anatomy/movement 0/10: detached floating hand, hand moving
inside the body, Origin/Insertion bars covering the model, duplicated
movement panel, «وكل الحركات فيهن غلط في اي عضله», then ordered:
«اعمل مراجعة كل شئ والتحريك كلهن يكونن بهندسة صفر خطا» and
«اختبر كل شئ اي شئ غير حقيقي صلحه». Test only, version 10,
build 10.20261229.10. Apexx untouched.

Unreal/wrong things found and fixed:
- 12 return movements had reversed sign (elbow extension, shoulder
  adduction, scapular depression/retraction/downward rotation, finger
  adduction, thumb extension/adduction, hip adduction, toe adduction,
  jaw closing/retraction): they started in an opposite posture, e.g.
  forearm backward inside the body. Sign now matches the forward move;
  from/to animate back to neutral.
- Motion weights were part-level: parts crossing the midline dragged
  trunk and opposite-side vertices. Now per-vertex same-side gating;
  arm vertices must be lateral to the trunk, leg vertices inside the
  leg band. Whole distal segment (bone+muscle+fascia+skin regions+
  nails) moves together — detached hand fixed.
- Pivot was the agonist bounding-box fraction (fingertip for finger
  muscles). Now the joint bone: humerus (elbow/shoulder), radius
  (wrist), metacarpal (fingers), femur (hip/knee), tibia (ankle).
- Origin/Insertion label bars: RTL canvas drew text outside the
  green/red bars, leaving empty strips over the model. Canvas forced
  LTR/left, boxes offset farther from the muscle.
- CRITICAL: the published perf PR #549 deleted the visBatches and
  bindBatch definitions while keeping their uses — every anatomy frame
  threw ReferenceError (blank/hanging model). Definitions restored;
  regression assertions added.
- Unreal claims corrected: «محاكاة واقعية» -> «محاكاة تعليمية تقريبية»;
  joint-angle heading no longer claims all ROM is AAOS (source shown
  per movement: AAOS or approximate); activation labelled estimated;
  peel heading «طبقات عمق حقيقية» -> classified/approximate.
- Precache gate was blind to dynamic LOD1 anatomy entries and the
  generator dropped apex-v5251.css/js from critical; both fixed,
  141 entries, stale hashes 0. Generator bumps build before hashing
  and syncs index apex-build meta.
- Hidden old studio top strip (fold/views/model-only, display:none yet
  built every entry) deleted; explanation panel remains.
- Names/pack loading: 15s timeout + retry-not-poison for names.json;
  pack fetch aborts only on 20s silence, never mid-progress.

Tests (machine, phone-size Chromium where stated):
motion-geometry-audit 48/48, oi-hand-panel 8/8, motion-visual 7/7,
joint-motion 58/58, motion-defects 12/12, oi-action 6/6, card-skin
PASS, complete 28 PASS, layer-audit 286/286, packs-loading 26/26,
anatomy-max 103/103, perf-buttons 14/14, precache gate PASS 141,
update-delivery PASS 12, action-play phone PASS, joint-motion phone
PASS (64 movements), calm-bar phone PASS, tools-cleanup phone PASS
(8 visible), no-floating phone PASS (only Zolai floats),
pixel phone PASS: 13 systems render, one label after tap, layers
hide/show 683->0->683, peel 150 superficial then restore 683,
saved view restore, 3 section planes, 0 errors.
3,398 named structures, 462/462 real muscles Origin/Insertion/Action,
64 movements / 22 joint groups, 195/256 entries real joint movement,
61 honest belly contraction. Axes geometry-derived approximate;
derived brain/radiology/sections labelled derived, not real imaging.

Update download: changed shell/critical/optional files about 297KB
gzip plus service worker; anatomy packs unchanged, user data kept.
DEVICE UNVERIFIED until Fariss updates once, tests movement on his
phone and re-rates; his 0/10 stands until he changes it. No claim of
zero error or 10/10 from machine tests.
