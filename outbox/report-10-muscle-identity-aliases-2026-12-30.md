# APEX muscle identity aliases — 96 unmatched classified — 2026-12-30 (trial, DEVICE UNVERIFIED)

Fariss report 2026-12-30 05:36 CAT: «العضلات الموجودة في التشريح العارض
الرئيسي في عضلات بقول لي غير مطابقة بالاسم». Root fix, no patching,
no invented link. Build 10.20261230.4, Test only. Apexx untouched. Zolai
remains the only floating button.

## Classification of all 96 (259 atlas OI keys: 163 exact before and after)
- 42 synonym (same muscle, other name/word order/spelling):
  bucinator -> Buccinator, flexor accessorius -> Quadratus plantae,
  splenius colli -> Splenius cervicis, external/internal abdominal
  oblique -> External/Internal oblique, gemellus superior -> Superior
  gemellus, rectus anterior capitis -> Rectus capitis anterior,
  abductor digiti minimi of hand -> ...of the hand, intercostal ->
  intercostals, levator nasolabialis -> Levator labii superioris
  alaeque nasi, occipitofrontalis -> Epicranius muscle, etc.
- 49 part-of (atlas part, core drives the whole; UI states it):
  semispinalis capitis/cervicis/thoracis -> Semispinalis,
  iliocostalis/longissimus/spinalis parts -> Iliocostalis/Longissimus/
  Spinalis, rotators -> Rotatores, intertransversarii variants ->
  Intertransversarii, levatores costarum breves/longi -> Levatores
  costarum, iliococcygeus/pubococcygeus/puborectalis/pubo-analis ->
  Levator ani, longus colli parts -> Longus colli, digastric bellies
  -> Digastric, thyro-arytenoid/cricothyroid parts, arytenoid parts
  -> Arytenoid muscles, adductor minimus -> Adductor magnus.
- 5 split (atlas whole, core parts; UI asks «عايز ياتو جزء؟»):
  deltoid (Front/Middle/Rear), trapezius (Upper/Middle/Lower),
  pectoralis major (Upper/Lower), triceps brachii (long/short heads),
  quadriceps femoris (Rectus femoris + 3 Vastus).
- 0 unresolved. 78/96 reach a driven core muscle; 18 reach a named
  core muscle with no driven movement (said plainly, as before).
- A name with no exact/synonym/part/whole now reads «غير موجودة في
  استوديو الحركة» with the reason, never «غير مطابقة بالاسم».
- Alias table lives in scripts/build-hbd-muscle-movements.mjs and is
  emitted into anatomy/hbd/muscle-movements.json (aliases), targets
  validated at build time. Chooser search also finds alias names.

## Tests
- anatomy-atlas-motion-closed 25/25 (259 keys: 163 exact + 96 alias
  resolved, 42/49/5 by relation, 0 unresolved, all targets exist).
- anatomy-atlas-motion-closed-phone PASS 390x844 (Biceps 5 movements,
  Deltoid asks «عايز ياتو جزء؟» Front/Middle/Rear then movement
  question, reverse link proven-only, zero console errors; tray loop
  updated for stage4's 3-button tray).
- hbd-muscle-choice 18/18, hbd-arabic-guide PASS, hbd-phone-light
  19/19, hbd-motion-assembly 15/15, anatomy-buttons-stage4 PASS,
  precache gate PASS.

## Publish
- Build 10.20261230.4, Test only through the gate (zolai report +
  anchor/content PRs), after stage4 build 10.20261230.1; first publish .3 was overwritten in build identity by a concurrent publish, re-bumped to .4 so the update actually reaches the phone.
- Update download ~86 KB gz (index 42.1 + service worker 27.5 +
  apex-hbd-motion 9.5 + muscle-movements 6.8 + build.json);
  anatomy packs unchanged, not re-downloaded.

## Fariss step
Update once, confirm build 10.20261230.4 in About, open Deltoid in the
atlas -> «افتحها في الحركة المتناسقة» -> «عايز ياتو جزء؟», and a
synonym/part muscle (e.g. Bucinator, Semispinalis capitis). Re-rate.
DEVICE UNVERIFIED until then.
