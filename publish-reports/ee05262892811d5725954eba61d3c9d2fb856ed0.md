# APEX bilateral-part skinning + abdominal markers fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss screenshots: Rectus femoris hip flexion deformed with the shank
detached below the pelvis; deltoid abduction with shards across the
opposite shoulder; abdominal Origin/Insertion markers wrong/reversed.

## Root causes
- Bilateral parts (trapezius, latissimus, whole-body skin/fascia sheets)
  are ONE model part spanning both sides, classified by part centre:
  every vertex took one side, so the opposite half followed the moving
  girdle as shards, and whole-body skin classified axial stayed behind
  as a detached shank during hip flexion.
- Leg chain included pelvis, letting leg vertices blend to the static
  pelvis during hip movement.
- Rectus femoris had no attachment fractions, so markers fell back to
  the farthest-vertex pair.

## Fix (Test only, version 10, build 10.20261229.26, within restructure)
- Per-vertex side: skinVertex remaps R/L segment suffixes to the
  vertex's own side for bilateral parts, for every muscle/part.
- Generic skin/fascia (no region word) may follow every segment;
  capsule distance decides, trunk skin stays axial, shank skin follows
  the shank. Region-named skin keeps its region chain.
- Leg chain excludes pelvis; hip muscles keep pelvis+thigh explicitly.
- Rectus femoris attachment fractions (ASIS high -> patella low-front);
  abdominal ep verified (rectus origin pubic below insertion xiphoid,
  external oblique lateral ribs -> medial linea alba).
- Apexx untouched. Anatomy packs and user data not re-downloaded;
  shell update only.

## Tests
- anatomy-bilateral-skinning 13/13 PASS (new): left/right trapezius
  follow own girdle, shank skin follows shank and rises in hip flexion
  101deg, opposite trapezius still in shoulder abduction 180, trunk
  skin axial, leg chain excludes pelvis, OI fractions.
- anatomy-motion-engine2 57/57, deltoid-dq-skinning 15/15,
  oblique-oi-markers 19/19 PASS. Precache gate PASS (141 entries).

## Honest state
DEVICE UNVERIFIED until Fariss updates once, About shows build
10.20261229.26, plays rectus femoris hip flexion and deltoid abduction
and confirms: no detached shank, no shards, abdominal markers correct.
His 0/10 stands.
