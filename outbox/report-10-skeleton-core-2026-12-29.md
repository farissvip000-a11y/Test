# APEX anatomy skeleton core from scratch — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «ابدا» — start building the anatomy structure from scratch,
no patching, publish Test. Anatomy rating 0 stands until his device test.

## What was built (P0 foundation, honest stage)
- New `apex-skeleton-core.js`: ONE connected kinematic tree built from
  zero — 32 bones (pelvis→lumbar→thorax→neck→skull/mandible; per side
  clavicle→scapula→humerus→ulna→radius→carpals→hand and
  femur→patella/tibia→fibula/talus→foot), 21 joints with declared DOF.
- Hard anatomical ROM clamps are the ONLY pose path (AAOS where
  published; scapula/TMJ approximate, labelled): elbow cannot
  hyperextend, knee cannot exceed 135° — impossible poses are
  unrepresentable, no imaginary movement.
- Forward kinematics: distal bones follow proximal rigidly; trunk
  movement carries arms/head; leg untouched by arm movement.
- Shoulder elevation couples clavicle + scapula automatically
  (scapulohumeral rhythm: first 30° mostly glenohumeral, then ~2:1,
  scapula ~50–60° at 180° elevation) — clavicle never stays fixed
  while the shoulder moves.
- In-flow panel «هيكل الحركة» in the anatomy top bar (nothing floats
  except Zolai): front-view skeleton drawn from live FK positions,
  12 joint sliders with degree readouts, anatomical-position reset,
  honest stage label «مرحلة أولى».
- This skeleton is the foundation muscles/skin/fascia will bind to;
  Z-Anatomy atlas (3,398) and HBD movement core stay beside it.
  NOT a complete living model yet; no success claimed.

## Build
- Test only, displayed version 10, build 10.20261229.39.
- Shell ~43KB gz; skeleton module in optional precache (~5KB gz),
  fetched on Wi-Fi sync; anatomy packs/user data not re-downloaded.
- Apexx untouched.

## Tests
- anatomy-skeleton-core-v10 16/16 PASS (validate, ROM clamps,
  no hyperextension, scapula/clavicle coupling, distal following,
  leg untouched by arm, trunk carries head/hand).
- Precache gate PASS (144 entries, 100 referenced files listed).

## Honest state
DEVICE UNVERIFIED. Fariss: update once, confirm About shows
10.20261229.39, open Anatomy → «هيكل الحركة», raise the arm and
check clavicle+scapula move with the shoulder, bend elbow/knee to
their limits, then rate. Next stages: bind muscle tracks to this
skeleton, per-muscle movement choice, timing/roles.
