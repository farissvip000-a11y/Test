# APEX musculoskeletal movement core — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss order: «اعمل الموسكلو سكليتن لانهو درسنا حاليا» + التناسق أهم شيء +
إعادة هيكلة من الصفر بدون حركات خيالية. Focus musculoskeletal now; other
systems searched later.

## What shipped (Test only, version 10, build 10.20261229.29)
- New «العضلي الهيكلي — Musculoskeletal» entry in the anatomy top bar
  (in-flow, nothing floats).
- Movement core = human-muscle-rig 1.2.0 male (328 structures, 118 joints,
  one skinned body), meshopt GLB 1.96MB + trimmed metadata 138KB, loaded
  on demand only after an explicit download tap showing ~2.0MB; then cached.
  Shell update itself is small; anatomy packs/user data not re-downloaded.
- Pose solver follows upstream six rules: ease joints, shoulder-elevation
  driver, scapulohumeral rhythm (clavicle + scapula turn with a raised arm,
  arm keeps its given direction), clavicle follow, rider (keeps) joints.
  Angles clamp to joint limits — impossible poses unrepresentable.
- 21 movements, ask-first menu («عايز ياتو حركة؟»): shoulder flex/abd/ext,
  scapular elevation, elbow flex/ext, pronation/supination, wrist flex/ext,
  hip flex/abd/ext, knee flex/ext, ankle dorsi/plantar, trunk flex/rotation,
  neck flex/rotation. Prime-mover groups highlighted red; side R/L toggle;
  play/pause/reset + scrub slider; time-based 2.5s movement.
- Layers: muscles / bones / connective / shell toggles + «العظام براها».
- Structure search (EN/Latin) with highlight + Origin/Insertion/Action from
  existing APEX OI data when matched.
- Z-Anatomy atlas (3,398) untouched for full exploration; Apexx untouched.
- Licence credit in panel + anatomy/LICENSES.md + anatomy/msk/NOTICE.md:
  human-muscle-rig © 2026 Robin Neubauer CC BY 4.0, adapted from
  BodyParts3D © DBCLS CC BY 4.0. Male model only (female stays cancelled).
- Note: build .28 (parallel publish) already referenced apex-msk-rig.js in
  index/SW precache but the file/assets were not in that publish (404);
  this publish completes it.

## Tests
- anatomy-msk-rig 97/97 PASS (328/118 counts, all 21 movements both sides
  unit quaternions, elbow/knee clamps, girdle+acromion rhythm within 0.02
  of upstream baked arms_overhead, clavicle follow, ease share).
- anatomy-msk-rig-phone-v10 PASS (390px headless: entry button, panel,
  on-demand load, 21 movement buttons, canvas, shoulder abduction to 90%
  screenshot — arm overhead, no tearing, zero console errors).
- Precache gate PASS (142 entries, anatomy 26).

## Honest state
DEVICE UNVERIFIED until Fariss updates once, About shows build
10.20261229.29, opens التشريح → العضلي الهيكلي, downloads once (~2MB),
plays shoulder abduction/flexion + elbow + knee and confirms: clavicle and
scapula move with the arm, no tearing/ghost, bones-alone works, then
re-rates. His anatomy 0/10 stands. Known limits: 328 structures (not the
full 3,398 atlas), no nerves/vessels/organs in this core, prime-mover
highlight is group-level, OI text only where APEX data matches the name.
