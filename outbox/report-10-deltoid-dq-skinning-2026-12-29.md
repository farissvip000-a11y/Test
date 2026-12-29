# APEX deltoid motion tearing fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss video: Clavicular part of deltoid, shoulder flexion — body sheets
torn across the torso, hand detached from the arm.

## Root cause
The vertex shader blended two segment transforms by nlerp of quaternions
plus lerp of plain translations, and aligned signs with
`if(dot(qa,qb)<0){qb=-qb;tb=-tb;}`. Negating the plain translation is
wrong: near 180deg shoulder flexion dot(qa,qb) crosses 0, so some blended
vertices (pectoralis/latissimus/trunk skin weighted thoracic+upperArm)
flipped across the body while their neighbours did not — torn sheets and
a detached-looking hand. Verified numerically: girdle/upperArm dot = 0.000
at 180deg flexion.

## Fix (Test only, version 10, build 10.20261229.25, within restructure)
- True dual-quaternion skinning in the vertex shader: sign alignment
  negates the whole dual quaternion (real+dual), blend is rigid screw
  motion, so blended vertices cannot tear from neighbours at any angle.
- Same DQ math in apex-motion-engine.js transformPoint (labels/anchors
  follow the identical skinning), exported as blendTransforms.
- Apexx untouched. Anatomy packs and user data not re-downloaded;
  shell update only.

## Tests
- anatomy-deltoid-dq-skinning 15/15 PASS (new): shader has no tb=-tb,
  DQ endpoints exact, blend continuous at flex/abd 180 and ext 60,
  blended vertex inside body envelope, deltoid insertion overhead,
  hand overhead with arm, pectoralis belly not flung.
- anatomy-motion-engine2 57/57, motion-geometry-audit 48/48,
  latissimus-ghost-sheet 17/17, oblique-oi-markers 19/19 PASS.
- Precache gate PASS (141 entries). Syntax OK.
- Honest: anatomy-rotatores-axial test still asserts deleted old-engine
  strings and fails pre-existing since the restructure; not claimed.

## Honest state
DEVICE UNVERIFIED until Fariss updates once, About shows build
10.20261229.25, selects deltoid, plays shoulder flexion to the end and
confirms: no torn sheets, hand stays attached overhead, clavicle/scapula
move with the shoulder. His 0/10 stands.
