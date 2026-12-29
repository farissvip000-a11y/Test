# APEX P0 canonical registry — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss order 22:12 CAT «ابدا التنفيذ الان»: execute P0 from ChatGPT master
directive (inventory, unify coordinates/IDs, test, publish Test if pass).
Anatomy rating 1 stands. Apexx untouched.

## Inventory (hash-verified)
- Local/published tree: build 10.20261229.43 (remote build.json confirmed).
- ChatGPT TENDON-INTEGRATED package (658 files): 634 byte-identical to
  local, 6 differing, 18 new. Differing: apex-msk-rig.js (binding loader +
  tendon diagnostics), service-worker/index/build/precache (its .46 bump,
  never published), anatomy/hbd/index.html — still BROKEN there
  (`body: her ? ...` with `her` deleted; local .43 correction kept,
  package file rejected again).
- New: 8 measured binding JSONs in anatomy/msk/ + tendon integrity test
  + audit reports (reports not shipped).

## P0 delivered
- One canonical frame: rig bind pose, metres, +Y up / +Z front / +X left;
  atlas transform canonical = (-x, y, z), no scale, landmark-verified in
  the binding files. Feet slightly below y=0 in both muscle and vessel
  data — frames verified consistent, not assumed.
- anatomy/msk/canonical-registry.json (generated deterministically by
  scripts/build-canonical-registry.mjs): 1,912 entities with canonical IDs
  — 118 joints, 212 muscles with geometry + 46 named no-geometry,
  818 vessels, 582 nerves, 136 organs. Every vessel/nerve/organ ID is a
  real atlas structure (3,398 atlas total). Muscle→atlas matching by
  deterministic name+side rules: 188/212 matched (incl. documented
  aliases and group-members); 24 unmatched = 12 rig aggregate pairs
  (deep hip rotators, erector spinae, thenar/hypothenar, interossei,
  pelvic floor, semispinalis capitis absent from atlas, etc.), listed
  with reasons — no forced/invented matches.
- Relations wired: muscle origin/insertion anchor joints, crossed joints,
  skin-node weight shares; vessel/nerve/organ nearest joints/segment and
  derived skin weights (labelled derived, not measured skinning).
- apex-msk-rig.js loads registry + 8 binding files on press with the
  model (~2.5MB once, honest size label, then anatomy runtime cache
  offline). Binding fetch failure degrades diagnostics only, never the
  model (ChatGPT version made it fatal — corrected). Tendon excursion /
  geometric elongation diagnostics live in applyPose, labelled geometric
  estimate, not physiological strain.
- Build 10.20261229.43 -> .44 (gen-precache, 144 entries, shell ~43KB gz;
  anatomy packs/user data not re-downloaded).

## Tests (machine, DEVICE UNVERIFIED)
- anatomy-p0-registry 6/6, anatomy-tendon-glide-integrity 4/4.
- Regression: msk-rig, hbd-assembly 15/15, skeleton-core 16/16,
  living-stages, scapula-deform, motion-engine2, motion-session,
  bilateral-skinning, deltoid-dq, joint-motion, muscle-movement-choice,
  precache-refs gate — all pass. check-precache PASS.

## Honest limits
- P0 is identity/frame unification + diagnostics. It does NOT make
  vessels/nerves/organs visibly move or deform, does not add collision
  or Hill-type forces, and does not change movement correctness.
  Fariss rating 1 stands until his device test of .44.
- Anatomy runtime cache is cache-first by bare filename: binding files
  are new names (fresh first fetch); future binding updates need a
  filename/hash change to reach installed devices.
- Next per master directive: P1 unified rig FK/IK + constraints proof
  on one joint (elbow) moving bone+muscle+tendon+vessel+nerve+skin
  together without separation/penetration, measured.
