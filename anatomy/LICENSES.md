# Anatomy data licenses

## BodyParts3D (primary anatomical source)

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

Z-Anatomy is used only for the lower-limb exact pack below (owner order 2026-12-20: find exact matches).

## Z-Anatomy lower-limb exact pack (v5.221)

- Pack: `anatomy/lower-exact.glb` (+ `-lod1`): 176 structures (88 concepts x 2 sides) —
  peripheral nerves, joint capsules/ligaments/menisci, fascia/retinacula/bursae,
  gluteal/circumflex arteries, inguinal/popliteal lymph nodes, skin regions.
- Source: Z-Anatomy — The libre 3D atlas of anatomy, CC BY-SA 4.0
  (https://github.com/Z-Anatomy/Models-of-human-anatomy), derived from BodyParts3D
  © The Database Center for Life Science. Geometry obtained from the CC BY-SA 4.0
  converted GLB packs published at humanbodyatlas.com (SHA-256 verified against its
  sources page), extracted and adapted by APEX 27.
- Attribution: "BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan"
  and "Z-Anatomy - The libre 3D atlas of anatomy - CC-BY-SA 4.0".
- Modifications: subset extraction, node renaming to ZA ids, alignment transform into
  the BodyParts3D frame (mirror x, y-0.06m, z+0.10m; landmark residual ~1-2cm),
  per-category vertex colors, simplification, meshopt compression.
- ShareAlike: `lower-exact.glb` and `lower-exact-lod1.glb` are distributed under
  CC BY-SA 4.0. Application code is separate.
- Build script: `bp3d/build_lower_exact.mjs`. Audit: `anatomy/lower-audit.json`.

<!-- Female HRA pack removed entirely by owner order 2026-12-22 (v5.293). -->

## Z-Anatomy full model (owner order 2026-12-28, Test only)
- All system packs except sensory are now Z-Anatomy geometry: 3,163 structures
  (muscles 683, skeleton 277, joints/ligaments 413, nervous 582, vessels 655,
  organs split digestive/respiratory/urinary/endocrine/heart, lymphatic 163, skin 254).
- Source: Z-Anatomy — The libre 3D atlas of anatomy, CC BY-SA 4.0
  (https://github.com/Z-Anatomy/Models-of-human-anatomy), derived from BodyParts3D
  © The Database Center for Life Science (CC BY-SA 2.1 Japan). Converted GLB packs
  obtained from humanbodyatlas.com (CC BY-SA 4.0, SHA-256 verified vs its sources page).
- Attribution: "BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan"
  and "Z-Anatomy - The libre 3D atlas of anatomy - CC-BY-SA 4.0".
- Modifications by APEX 27: split per system/region, alignment transform into the
  existing viewer frame, simplification (phone LOD1 + tablet full tiers),
  meshopt compression + quantization, Arabic names added.
- ShareAlike: these GLB packs are distributed under CC BY-SA 4.0. App code is separate.
- Sensory pack remains BodyParts3D CC BY 4.0 as above.


## human-muscle-rig musculoskeletal movement core (v10, 2026-12-29)

- Pack: `anatomy/msk/human-muscle-rig.male.meshopt.glb` + trimmed metadata
  `anatomy/msk/human-muscle-rig.json` + `anatomy/msk/NOTICE.md`.
- human-muscle-rig © 2026 Robin Neubauer, licensed under CC BY 4.0
  (https://creativecommons.org/licenses/by/4.0/). Adapted from BodyParts3D,
  © The Database Center for Life Science licensed under CC Attribution 4.0
  International (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/).
- Release 1.2.0 male archive SHA-256 verified:
  12df58cd3180083eba23397c30db46a4d25d173e62f3bf89624a073a59fe68f8.
- Modifications by APEX 27: metadata trimmed to structures/joints/groups/
  drivers/palette/patches/stand pose; Arabic movement UI and pose solver
  written by APEX following upstream integration rules. Male model only.
