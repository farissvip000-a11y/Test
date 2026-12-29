# APEX Human-Body-Diagram movement assembly — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «ركب Human-Body-Diagram كامل كمعمارية حركة مع Z-Anatomy، بدون ترقيع، وانشر Test»
and «الترقيع ممنوع», target 100/100, current rating 0 stands.

## What was assembled (whole, not patched)
- Complete Human-Body-Diagram engine shipped inside APEX at
  `anatomy/hbd/` (Rust/WASM, WebGPU 0.62MB + WebGL2 fallback 2.56MB):
  135 joints, 98 DOFs, 59 movements, scapula gliding on the ribs,
  muscles on bone-held tracks bending around joints, volume-preserving
  shortening/thickening, per-muscle work/yield roles with timing bursts,
  joint pivot/axis/range inspection, layers skin→bone.
- The invented 21-movement human-muscle-rig layer is removed from the
  shell (`apex-msk-rig.js` no longer loaded; entry replaced by
  `apex-hbd-motion.js`). No patched weights, no imaginary movement.
- Z-Anatomy atlas (3,398 named structures, Arabic, offline, PDF/PPT
  summon) untouched beside it; both derive from Z-Anatomy/BodyParts3D.
- Male body only: female switch, keyboard toggle, `woman.*`/`shape.*`
  packs and female figures removed from the shipped copy (Fariss
  cancelled the female model). Settings female text removed.
- Entry «الحركة المتناسقة» in the anatomy top bar (nothing floats;
  Zolai only). Panel opens inside APEX; nothing downloads until Fariss
  presses «تشغيل نواة الحركة» (~2MB start, finer detail progressive,
  then cache/offline). Credit shown in-panel before download.
- Licences: engine code MIT © 2026 Farzam Karimi (LICENSE-MIT.txt
  shipped); model CC BY-SA 4.0 adapted from Z-Anatomy by Gauthier
  Kervyn and contributors, built on BodyParts3D © DBCLS CC BY 4.0.
  CC BY-SA share-alike applies to the adapted model as shipped.

## Build
- Test only, displayed version 10, build 10.20261229.36.
- Shell update ~43KB gz; anatomy packs/user data not re-downloaded.
- New movement core on press only: 96 files, ~25MB total in repo
  (all LODs), progressive per-system download on device.

## Tests
- hbd-motion-assembly 15/15 PASS (entry wired, old layer removed,
  both WASM engines, 135 joints/98 DOFs from shipped manifest,
  female packs/figures absent, consent gate, credit).
- precache gate PASS (99 referenced files listed).
- Upstream HBD test suite on this VM: 88 pass; 1 timing test failed
  (search keystroke 2.16s on shared VM) and tool.test timed out —
  not claimed as pass.
- Local HTTP check: entry, hbd index and atlas.bin all 200.

## Honest state
DEVICE UNVERIFIED. Fariss rating 0 stands until he updates once,
About shows 10.20261229.36, opens anatomy → «الحركة المتناسقة»,
presses run, tests movements (shoulder/clavicle/scapula together,
elbow, knee, trunk, walking) and re-rates. Apexx untouched.
