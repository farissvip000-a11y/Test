# APEX v5.307 — anatomy fixes (Fariss screenshots, trial, DEVICE UNVERIFIED)

Base: origin/main v5.306 (a0b051c). Branch: publish/v5.307-anatomy. No push/publish by builder.

## Root causes
1. Red `Cannot set properties of null (setting 'disabled')`: layer buttons used
   `e.currentTarget.disabled` inside `finally` after `await setLayer(...)`;
   currentTarget is null after dispatch. Fixed by capturing the button first
   (also the private-sheet titles button). No error toast path remains there.
2. Huge white card + accumulating names (femur/sclera/tooth): the studio was
   built once per root, but the viewer recreates stage/card/bars on every
   system switch and the v5.238 panel had already moved the old card out of
   the wrap, so stale cards stacked and dead drawers/old bars reappeared.
   Studio now rebuilds per stage, rescues persistent nav originals, dedupes
   to exactly one card/spotter and fresh lists, and the card is a compact
   sheet (max 30dvh panel, scrollable, sticky actions).
3. Old studio conflict: root and old bar shared class `an-studio`. Root is now
   `an-studio-root`; old bar is `an-oldtools` with its title/entry removed —
   controls preserved inside the Tools drawer. Single tray entry.
4. Tray icons: heart+pulse (systems), body (regions), tissue layers, scalpel
   (tools), dots (more); 31px, transparent background, pressed = accent
   colour + underline only. System grid also background-free.
5. Name label now updates immediately on choose (no stale previous name);
   English, tap-only, single label. Coloring of all organs unchanged.

## Verification
- tests/anatomy-v5307.test.mjs 24/24 (390x844): sequential taps on 6 different
  structures + 3 canvas taps, layer toggles re-enabled, Muscles/Sensory/
  Skeleton switches, exactly one card + one label each time, old studio
  absent, tray transparent, 154 distinct organ colours, zero browser errors.
- tests/anatomy-studio-v5303.test.mjs 22/22.
- SW_VERSION + APP_VERSION 5.307; precache regenerated (118 entries);
  anatomy cache untouched (offline packs survive).
