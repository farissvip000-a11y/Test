# Anatomy data licenses

## BodyParts3D (sole anatomical source)

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

- Source: BodyParts3D 4.0, DBCLS (Database Center for Life Science, Japan)
- Official download: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- License: Creative Commons Attribution 4.0 International (CC BY 4.0) — https://creativecommons.org/licenses/by/4.0/
- Downloaded: 2026-12-19. Archives used: `isa_BP3D_4.0_obj_99.zip` (2,234 element OBJ meshes) and `partof_BP3D_4.0_obj_99.zip` (1,258 elements), plus the official ontology files `partof_element_parts.txt` (17,944 part-of relations) and `isa_element_parts.txt` (29,550 is-a relations) mapping FMA concept IDs to element files.
- Note: some OBJ file headers still carry an older license comment; DBCLS states the distributed data is now CC BY 4.0.

## Modifications made by APEX 27

- Element OBJ meshes converted to glTF binary (GLB), grouped per anatomical system, with per-part vertex colors.
- Coordinate transform only (axis remap to glTF Y-up, mm → m); no anatomical reshaping.
- Triangle reduction (quadric simplification) to per-system budgets with sampled deviation measurement recorded in `manifest.json`; LOD1 variants at ~38% triangles.
- Meshopt compression + quantization (gltfpack).
- Arabic names are APEX 27 translations (dictionary + reviewed overrides + machine-suggested entries flagged `machine_suggested` in `names.json`); they are not part of BodyParts3D and are not medically certified.
- 8 aggregate "set of …" elements whose individual members exist as separate elements, and 2 non-structural space elements, are excluded from geometry (records retained in the build report).

Z-Anatomy is NOT used in this build (removed at the owner's direction).
