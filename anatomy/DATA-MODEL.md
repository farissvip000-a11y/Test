# Data Model — APEX Anatomy (BodyParts3D v2)

## Source

- BodyParts3D 4.0, © The Database Center for Life Science (DBCLS), CC BY 4.0.
- Official archives: IS-A element set (2,234 elements) and PART-OF element set
  (1,258 elements), OBJ meshes at the official 99% polygon reduction.
- Geometry is published as meshopt GLB (LOD1 first, LOD0 progressive). Names and
  ontology live in independent JSON (`names.json`, `concepts.json`) keyed by
  element id (FJ####) and FMA id; GLB nodes carry only the element id.

## Elements vs concepts (2,224 vs 1,655)

- **Element** = one geometry mesh (FJ####). **Concept** = one FMA class.
- 1,415 concepts have exactly 1 element. **240 concepts have multiple elements
  (809 elements total; max 14 per concept)** because:
  - bilateral pairs (right/left) share one FMA concept (e.g. both optic nerves);
  - segmented geometries (bronchial-tree segments, vessel subdivisions) share
    the concept of their parent structure.
- The IS-A ontology file references 2,905 FMA concepts; **1,251 of them have no
  published geometry** (pure classes such as "anatomical entity", spaces, and
  groupings). They appear only as IS-A class labels, never as tappable parts.
- PART-OF ontology file: 1,258 elements / 1,368 concepts.

## Excluded source elements (11 of 2,234)

| Element(s) | Reason |
|---|---|
| FJ1763, FJ1811 (subdivision of subarachnoid space) | Cavity/space geometry, not a solid part; publishing it as a solid would mislead. |
| FJ2090, FJ2093, FJ2094, FJ2127, FJ2197, FJ2203, FJ2318, FJ2346 (set of perforating / dorsal digital arteries) | Duplicate group geometries whose member arteries are already published individually. |
| FJ1752 (interventricular foramen) | **Published in v2** (nervous pack) — was unclassified in v1. |

Published total: 2,224 elements / 1,655 concepts.

## Relation provenance

Every link in an element's part-of chain carries one provenance value:

| Provenance | Meaning | Links |
|---|---|---|
| `official_partof` | The element belongs to the official PART-OF set and this parent is the minimal strict-superset concept in the official element sets. | 1,258 |
| `derived_transitive` | Ancestor reached by transitive closure over official relations (parent-of-parent in the official sets). | 4,645 |
| `browsing_derived` | Display grouping only (system/region/body anchors appended so every chain reaches the body root). Not an official anatomical relation. | 3,532 |

Rules enforced by the builder and tests:

- IS-A (classification) is stored in `classes`/`isA` and is **never** used to
  fabricate a part-of link; the UI labels it «تصنيف» separately. Browsing
  anchors that coincide with an element's IS-A classes are dropped from its
  chain. 13 official/derived links coincide with IS-A membership (dual
  membership inherent to BodyParts3D: the element is both a member of the
  concept's geometry set and a part of it, e.g. segment of hindbrain →
  medulla oblongata); these come from the PART-OF sets, not from IS-A.
- Bilateral IS-A concepts are not used as part-of parents.
- Every chain terminates at FMA20394 (human body); the browsing tail is tagged
  `browsing_derived`, never upgraded silently.
- System anchor concepts without geometry (FMA75192 muscular system,
  FMA7490 joint, FMA78499 sensory system) are browsing anchors only.
- `concepts.json` mirrors the same provenance per concept (`partOfProvenance`).

## Coverage gaps (source limits, shown in-app)

- Joints: no cruciate ligaments or menisci in BodyParts3D (35 tendon/laryngeal
  elements only).
- Lymphatic: spleen + thymus lobes only; no nodes/vessels/tonsils.
- No female genital organs (adult male reference model).
- Skin: 3 surface elements.
- Per-system counts, triangle totals and notes: `coverage.json` (rendered by
  the in-app «عن البيانات والتغطية» panel).

## Geometry budgets (LOD0, deputy ranges)

skeleton ≤400k, muscles ≤450k, joints ≤200k, cardiovascular ≤280k,
nervous ≤250k, digestive ≤180k, respiratory ≤160k, urinary ≤160k,
lymphatic ≤140k, sensory ≤100k. Decimation uses sqrt-weighted per-element
shares with landmark floors (tiny elements keep full detail) so foramina,
bifurcations, thin nerves and tendon insertions survive reduction.
Deviation evidence: `bp3d/geom-qa-r2.json` (per-element mean/P95/max mm on
landmark classes vs the official source meshes).
