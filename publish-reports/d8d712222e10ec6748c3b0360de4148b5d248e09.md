# APEX merge stage .54 — performance — 2026-12-30 (trial, DEVICE UNVERIFIED)

Build 10.20261230.8, Test only, Apexx untouched.
Measured comparison: MSK press-download was ~8.7MB (9 binding JSONs
5.15MB parsed for counting only); now tendon+elongation only,
core bytes 2,718,334 + three.js ~1.46MB, size text corrected 2.5->3.9MB.
Render-on-demand (playing/controls/dirty), no idle RAF rendering.
HBD phone: DPR cap 1.5, Lighter default, canvas 585x1266 (-42% px),
cache-save deferred; known gap: core may still refine geometry
levels on Lighter (compiled core, documented, not hidden).
Atlas: LOD1 first, DPR governor; fps stat is CPU frame time, honest.
Targets 30+ FPS / touch <100ms / memory <350MB: NOT claimed —
simulation is SwiftShader, device verdict is Fariss's (9/10, heavy).
Offline: packs cached after first press, shell update ~43KB gz.
Test anatomy-merge-stage54 5/5, hbd-phone-light 19/19.
