# Anatomy model licenses

The 3D anatomy models in this folder (`*.glb`) and the name index (`names.json`) are derived from:

- **Z-Anatomy** — an open-source anatomical atlas by Gauthier Kervyn and contributors.
  Licensed under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**.
  Source: https://github.com/LluisV/Z-Anatomy (official FBX exports, PC-Version).
- Z-Anatomy is itself derived from **BodyParts3D**, © The Database Center for Life Science (DBCLS),
  licensed under CC BY-SA 2.1 Japan.
- The part-of / is-a hierarchy and FMA concept mapping (`hierarchy.json`, and the `fma` / `parent` /
  `classes` fields in `names.json`) are derived from the BodyParts3D ontology files
  `partof_element_parts.txt` and `isa_element_parts.txt` (BodyParts3D © DBCLS, CC BY-SA),
  supplied by the project owner on 2026-12-19. Concepts were matched to model structures by name;
  Arabic concept names were translated for APEX 27.

## What was changed for APEX 27

- Meshes were decimated, merged per anatomical structure, recolored with per-structure vertex colors,
  and compressed (meshopt + quantization) so each body system loads quickly on phones.
- Every structure keeps its anatomical name; Arabic translations were added in `names.json`.
- No structure was renamed to a different anatomical identity.

## License terms (summary)

You may share and adapt these models for any purpose, including commercially, provided you:

1. Give appropriate credit (Z-Anatomy / BodyParts3D, as above) and indicate changes were made.
2. Distribute any adapted material under the same CC BY-SA 4.0 license.

Full license text: https://creativecommons.org/licenses/by-sa/4.0/

These models are for education only and are not a medical diagnostic tool.
