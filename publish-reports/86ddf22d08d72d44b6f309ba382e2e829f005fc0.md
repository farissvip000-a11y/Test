# APEX Motion Engine 2 — complete restructure from scratch — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss order: «مش العضلات إعادة هيكلة كاملة ترقيع ما بنفع أبدًا من الصفر»
(not the muscles — a complete restructure; patching never works; from zero).
Screenshots behind it: latissimus dorsi ghost sheet + wrong Insertion,
rotatores Origin at the shoulder / Insertion at the pelvis, body tearing
in trunk rotation. Fariss rating stands at 0/10 until he re-tests.

## What was deleted (not patched)
- The old movement engine in apex-vt.js: per-vertex Y-weight below a pivot,
  regex segment matching, shell/name gates (armShell/legShell/shellOk/
  regionOk/vSideOk/vLatOk), bbox-fraction pivots, and linear position
  blending mix(p, rp, w) that stretched sheets into ghost planes.
  All of it is removed; tests assert its absence.

## New engine (apex-motion-engine.js, Motion Engine 2)
1. Kinematic skeleton: 32 segments in a parent tree
   (pelvis→lumbar→thoracic→neck→head/jaw, girdle→upperArm→forearm→hand→
   fingers/thumb, thigh→shank→foot→toes). Joint centres are derived at
   runtime from the named bones of the Z-Anatomy model (humeral head,
   ulna top, radius bottom, femoral head, tibial plateau, vertebra
   levels), with measured rest constants as fallback.
2. Forward kinematics with quaternions. Anatomical coupling:
   scapulohumeral rhythm in abduction (scapula upwardly rotates ~1/3 of
   elevation), trunk/neck angle distributed over lumbar+thoracic /
   neck+head, finger MCP+IP and toe coupling, knee screw-home twist,
   pronation/supination about the forearm long axis carrying the hand.
3. Bone-capsule skinning: every part is classified to the segments it may
   follow — a trunk sheet can never join an arm movement, leg skin can
   never join scapular motion, rotatores are axial-only, bones are rigid
   to their segment, latissimus belly is penalised from the arm while its
   humeral tendon tip may follow. Per-vertex top-2 weights from distance
   to segment capsules (cached per part); the shader blends two rigid
   transforms (dual-quaternion), so nothing stretches.
4. Return movements pose the canonical degree of freedom at the current
   joint value: extension starts exactly at the flexion pose, adduction
   at the abduction pose — no impossible starting poses.
5. Labels, pins and Origin/Insertion markers follow the motion through
   the same skinning (anchorScreen transformPoint).

## Verification (machine, not Fariss)
- tests/anatomy-motion-engine2-v10.test.mjs: 57/57 PASS — all 64
  movements mapped to a DOF, anatomical directions both sides, return
  poses identical, ghost cases impossible by construction (latissimus
  belly stays, insertion tip follows; leg skin untouched by scapular
  elevation; hand carried by elbow flexion).
- Updated stale assertions in joint-motion / geometry-audit /
  latissimus-ghost / trapezius-ghost tests to the new engine; all pass.
  motion-realism-v5230 still fails a pre-existing version assertion
  (unrelated; its Hill-math checks now read apex-vt.js).
- Headless Chromium phone size (390x844): shoulder abduction 120° and
  elbow flexion 120° rendered coordinated (arm overhead, forearm up,
  no ghost sheet), segOn=1, no console errors. Screenshots inspected.
- Precache gate PASS (141 entries, anatomy 26). Shell-only update;
  anatomy packs and user data are not re-downloaded.

## Honest limits
- Joint centres/axes are derived from model geometry (labelled derived).
- One segment per finger group, not per finger; thumb one segment.
- Muscle belly bulge remains a documented estimate.
- DEVICE UNVERIFIED: Fariss must update once (build 10.20261229.22,
  displayed version 10), test movements on his phone and re-rate.
  Test only; Apexx untouched.
