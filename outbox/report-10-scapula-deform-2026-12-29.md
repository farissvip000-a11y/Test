# APEX scapula deformation fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss screenshot 20:04: Subscapularis card, arm overhead, scapula torn
into white fragments detached from its muscles — «الحصل لاقاك زول اللوح
عمل كدا». Anatomy rating 1 stands until his device test. Test only,
displayed version 10, build 10.20261229.42. Apexx untouched.

## Measured root causes (not guessed)
1. Clavicle + scapula were ONE rigid 'girdle' segment rotating 60deg
   about the glenoid at full abduction. The clavicle's sternal end left
   the sternum (x 0.02->0.087, y 0.645->0.470) and the scapula inferior
   angle jutted to x 0.386 in air, posterior z -0.15.
2. The girdle skinning capsule was the clavicle line only, so vertices
   of subscapularis/infraspinatus on the scapula plate weighted to
   upperArm (0.79-0.85) instead of the scapula they sit on.
3. Capsule scoring clamped at a floor inside fat axial capsules, tying
   trapezius/serratus/rhomboid/scapular-region vertices sitting ON the
   scapula to thorax/ribs — the sheets stayed behind while the bone
   rotated away. Neighbour step along subscapularis origin->insertion
   at 180deg abduction was 0.066 (12x rest step): a tear cliff.

## Fix (structural, no patching over)
- Clavicle and scapula are separate segments: thoracic -> clavicle
  (sternoclavicular joint) -> scapula (acromioclavicular joint) ->
  humerus. 34 segments; shader arrays resized, sizes derived from
  SEGMENTS.length.
- Scapulohumeral rhythm split anatomically: clavicle elevates 22deg
  about the SC joint (medial end fixed on sternum, measured exact) with
  slight protraction; scapula upwardly rotates 38deg about the AC joint
  with an anterior glide so the inferior angle wraps the thorax
  (x 0.271, z -0.044 at 180deg abduction) instead of jutting out.
  Elevation stays in-plane: measured humerus rotation = announced
  angle exactly (abd/flex 180.000).
- Scapula capsule set covers the plate (medial border, spine->acromion,
  lateral and superior borders, from the measured Z-Anatomy scapula
  bbox); rotator cuff origins weight to scapula, insertions to humerus;
  deltoid clavicle+scapula+humerus; trapezius/serratus/rhomboid/
  levator/pec-minor insertions weight to scapula.
- Soft capsule falloff replaces the clamp: distance discriminates
  inside capsules and the blend spreads across the tendon.
  Subscapularis neighbour step at 180deg: 0.066 -> 0.0108.

## Tests
- New anatomy-scapula-deform 47/47 (chain, AC joint intact, sternal end
  fixed, inferior angle on thorax, origin/insertion weights, continuity,
  return-move pose equality, both sides, abd/flex/uprot).
- motion-engine2 57/57, motion-session 33/33, deltoid-dq 15/15,
  bilateral-skinning 13/13, geometry-audit 48/48, joint-motion 58/58,
  skeleton-core 16/16, living-stages 29/29, trapezius-ghost-leg 12/12,
  latissimus-ghost-sheet 17/17, precache gate PASS (144 entries).
- Honest failures, pre-existing and unrelated (stale string asserts,
  absent before this change too): anatomy-motion-defects (pre-line),
  anatomy-motion-visual (limbGeo). Not claimed as passing.
- Shell ~43KB gz; anatomy packs and user data not re-downloaded.

## Honest limits
Derived joint centres/axes labelled derived; scapular glide is a
documented approximation, not measured scapulothoracic kinematics.
DEVICE UNVERIFIED. Fariss: update once, confirm About 10.20261229.42,
open Anatomy, raise the arm (shoulder abduction / Subscapularis action)
and check the scapula stays one bone with its muscles, then rate.
