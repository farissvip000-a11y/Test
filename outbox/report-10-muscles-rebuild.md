# APEX v10 — muscles rebuilt complete + action button fix (trial, DEVICE UNVERIFIED)

Fariss 2026-12-28: action-play button never appeared; muscles deformed with
very many missing triangles; all muscles complete, no patching; search
everything; inspect all anatomy.

Root causes found by literal phone probe + geometry audit:
1. Anatomy boot crash: quality tier (weak/mid/strong) used as QUALITY key
   (low/med/high) -> labels of undefined -> module died, no card/button.
2. Origin/Insertion/Action + play button buried ~1400px down a 2795px card.
3. Muscle GLBs had NO NORMAL attribute; destructive decimation to 446,461
   tris (23% of 1,912,594 raw), leg mean deviation 5.19mm max 22.4mm.
4. Derived abdomen patch sheets (rectus etc.) — removed, absence declared.

Fix: rebuilt all 8 muscle packs from original BodyParts3D 4.0 OBJ (CC BY 4.0)
with authored normals; elements <=4500 tris raw 100%; giant sheets
deviation-gated point-to-surface (mean <=0.5mm, p95 <=1mm; measured mean
~0.1mm). LOD0 935,942 tris, every primitive has NORMAL. OI + play button at
card top (probe: y=557 in 844px viewport, was 1659), duplicate OI removed.
Absent from BodyParts3D source, declared, never invented: rectus abdominis,
internal oblique, transversus abdominis, latissimus dorsi, masseter,
temporalis, quadratus lumborum, pyramidalis, cremaster.

Tests: anatomy-muscles-rebuild-v10 4/4, abdomen-gap PASS, anatomy-oi-action
5/5, phone probe errors []. One-time anatomy re-download ~9.2MB total packs.
DEVICE UNVERIFIED until Fariss updates and rates.
