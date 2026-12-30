# APEX merge stage .51 — identity stabilization — 2026-12-30 (trial, DEVICE UNVERIFIED)

ChatGPT round-2 notes implemented above build .50 (10.20261230.4 with
the 96-alias identity fix integrated, not duplicated). Build
10.20261230.5, Test only, Apexx untouched, Zolai only floating button.

- Canonical identity map emitted into anatomy/hbd/muscle-movements.json
  by scripts/build-hbd-muscle-movements.mjs: 491 unique ids
  (muscle:<slug>), exact + synonym/part-of/split relations with coreIds.
  Atlas<->HBD linking is by canonical id, not display text alone.
- Side carried: (right)/(left) parsed, shown Arabic-first in the
  chooser, same id both sides.
- Atlas state snapshot on openForMuscle, restored on panel close
  (selection + camera), so return loses nothing.
- Unsupported muscle: honest «غير موجودة في استوديو الحركة» with
  reason; vague «غير مطابقة بالاسم» gone.
- Test tests/anatomy-merge-stage51-v10.test.mjs 92/92: 20 atlas
  muscles (20 multi-action incl. Deltoid/Trapezius/Pectoralis major/
  Triceps splits, right/left cases), zero identity swaps, zero old
  motion engine in index.html. Regressions: hbd-muscle-choice 18/18,
  atlas-motion-closed 25/25, precache gate PASS.
- Update: shell gz ~43KB + hbd-motion + muscle-movements.json gz
  ~15KB; anatomy packs unchanged.
Fariss step: update once, confirm 10.20261230.5 in About, open a
right/left muscle in atlas -> HBD -> close -> same selection/camera.
DEVICE UNVERIFIED until then.
