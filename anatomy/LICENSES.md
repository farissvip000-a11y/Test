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

## Human Reference Atlas female pack (v5.232)

- Pack: `anatomy/female-hra.glb` (735,792 B) + `anatomy/female-hra-lod1.glb`
  (328,752 B, lazy — not in the service-worker core cache; downloaded only when
  the female system is opened, then autosaved on device): 62 real female-specific
  structures — reproductive tract and its ligaments, uterine arteries/veins,
  mammary gland, and female pelvis bones (ilium/ischium/pubis/sacrum/coccyx).
- Source: Human Reference Atlas / HuBMAP, *3D Reference Organ Set for Female
  v1.5* (VH_F United), Kristen Browne and Heidi Schlehlein; Visible Human Female
  (U.S. National Library of Medicine). DOI 10.48539/HBM352.BTSQ.586.
  Original GLB: https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb
- License: Creative Commons Attribution 4.0 International (CC BY 4.0) —
  https://creativecommons.org/licenses/by/4.0/
- Modifications: subset extraction (62 of 888 source meshes), meshoptimizer
  simplification (~15% full / ~5% lod1 of source triangles), quantization,
  per-category vertex colours, meshopt compression. No anatomical reshaping.
  Build script: `bp3d/build_female_hra.mjs`. Audit: `anatomy/female-hra-audit.json`.
- Honest scope: this is NOT a complete female body. No openly licensed complete
  female body of BodyParts3D completeness exists in checked sources; female
  trunk/arm muscles and most female organs beyond the list above are absent and
  declared in-app, not disguised with reshaped male geometry.
