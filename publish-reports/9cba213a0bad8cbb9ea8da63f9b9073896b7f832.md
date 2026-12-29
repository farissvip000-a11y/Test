# APEX skeleton merged into coordinated movement — stage 2 — 2026-12-30 (trial, DEVICE UNVERIFIED)

Fariss order «نفذ» 2026-12-30, stage 2 of the anatomy-viewer merge.
Build 10.20261229.47 -> .48, Test only. Apexx untouched. Zolai remains
the only floating button. No patching, no invented movement. The .45
phone-light, .46 «عضلة وحركاتها» question and .47 atlas closure +
identity link are preserved.

## Alternative proven first (390x844 phone simulation, before deletion)
- In «الحركة المتناسقة»: Bones layer alone pressed
  (Skin/Fat/Fascia/Muscles/Joints/Vessels/Nerves/Organs/Lymph all
  false, Bones true); bones visible alone: non-background 13.6% of the
  model region, bone ivory 7.2%, red prime-mover highlight only ~1%.
- Move representative movements play while bones-only, angle readout
  moving: Raise the arm to the side 118->158°, Shrug 10->12°,
  Bend the elbow 0->39°, Bend the knee 0->57°, Walk playing
  (pixel change 14-51% per movement).
- Clavicle and Scapula findable by search (ClavicleBone, ScapulaBone)
  and labelled; the arm raise carries clavicle/scapula with the arm
  (core scapula gliding, Fariss rated this studio 9/10 on device).
- Only after that proof was anything deleted.

## Deleted from the roots (not hidden)
- apex-skeleton-core.js (35,683 bytes: «هيكل الحركة» panel, living
  stages, muscle plans) deleted from the repository.
- Its loader line removed from index.html; its precache entry removed
  (143 -> 142 entries; the stable optional cache prunes the old file
  on activation, zero re-download).
- tests/anatomy-skeleton-core-v10 and anatomy-living-stages-v10
  rewritten to the deletion contract (7/7, 3/3).
- New tests/anatomy-skeleton-merged-phone-v10 proves the alternative
  and the absence on a phone simulation.

## Bars and model area (390x844 / 844x390, measured)
- Top bar buttons: 2 («الحركة المتناسقة» + «هيكل الحركة») -> 1
  («الحركة المتناسقة» only, plus search). Tray stays 4.
- Model stage unchanged in area (the deleted button lived inside the
  existing 54px top bar; the bar now has room to breathe): portrait
  settled 390x604 = 71.6%, landscape 844x218 = 56.0%, drawer open
  portrait 401px/47.5% landscape 152px/39.0%; coverPx over the model
  = 0, one drawer at a time, no horizontal overflow.

## Tests
- anatomy-skeleton-merged-phone PASS (bones alone, 5 movements,
  clavicle/scapula search+label, entry absent, zero new console
  errors; known pre-existing .47 shape-pack 404 x4 reported, not new).
- anatomy-atlas-motion-closed-phone PASS (identity link .47 intact:
  Biceps card -> «عايز ياتو حركة؟» 5 movements, Deltoid unmatched said
  plainly, reverse link only where proven), calm-bar-phone PASS
  (topButtons=1).
- hbd-muscle-choice 18/18, hbd-motion-assembly 15/15,
  hbd-phone-light 19/19, atlas-motion-closed 24/24, complete 28,
  peel-tiers 50, describe 11, latin 50, muscle-movement-choice 18/18,
  card-skin PASS, no-hidden-studio 34/34, precache gate PASS
  (142 entries, stale hashes 0).

## Publish
- Build 10.20261229.48, Test only through the gate (zolai report +
  anchor/content PRs, one file deleted in the same commit).
- Update download: index.html 42.3 KB gz + build.json + service
  worker ~27.5 KB gz; anatomy packs unchanged — not re-downloaded;
  one optional file removed and pruned on device.

## Fariss step
Update once, confirm build 10.20261229.48 in About: «هيكل الحركة» is
gone from the bar; bones are inside «الحركة المتناسقة» (Bones layer,
then Move). Re-rate. DEVICE UNVERIFIED until then.
