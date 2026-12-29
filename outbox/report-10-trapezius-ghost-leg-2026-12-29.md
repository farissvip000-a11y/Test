# APEX trapezius ghost leg + Insertion fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss screenshot: Descending part of trapezius, scapular elevation —
grey ghost leg duplicated beside the body, Insertion marker in the
lower back.

## Root causes
- Scapular moves carry pack 'trunk', so motion region gating treated
  them as axial: whole-body shell (skin/fascia/region) parts took
  motion weights below the shoulder pivot and the leg skin rotated
  into a grey ghost duplicate while leg muscles stayed.
- Origin/Insertion drawn points used the farthest-vertex pair
  (proximal = higher). For descending trapezius the farthest lower
  vertex sits in the lower back; the real insertion (lateral third
  of clavicle) is superior-lateral.

## Fix (Test only, version 10, build 10.20261229.17)
- Combined publish: also carries pending update-delivery fix 4,
  cache-generation change and highlight fix (builds .14-.16,
  reports already in zolai), not yet on main.
- Motion region is by joint, not pack: scapula/shoulder/elbow/
  forearm/wrist/finger/thumb = arm region (leg excluded, hand
  included), hip/knee/ankle/foot/toe = leg region, axial shell
  gated near the pivot.
- Trapezius parts get their own Origin/Insertion/Action entries
  (descending: occiput/nuchal -> lateral third of clavicle,
  elevates; transverse: C7-T3 -> acromion/spine, retracts;
  ascending: T6-T12 -> medial spine of scapula, depresses) with
  anatomical endpoint fractions [medial->lateral, bottom->top,
  back->front]; drawn points anchor to the nearest real vertex of
  the attachment zone, side-aware.

## Tests
- anatomy-trapezius-ghost-leg 12/12 PASS (new).
- anatomy-oi-hand-panel 8/8, motion-geometry 48/48, oi-action 6/6
  (key count 249 -> 252 for the 3 trapezius parts).
- Syntax check apex-vt.js + apex-muscle-oi-data.js OK.

## Honest state
DEVICE UNVERIFIED until Fariss updates once, selects descending
trapezius, plays scapular elevation and confirms no ghost leg and
Insertion at the lateral clavicle. His 0/10 stands. Apexx untouched.
Anatomy packs and user data not re-downloaded.
