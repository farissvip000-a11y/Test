# APEX old-browser conflict root fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «دا المتصفح القديم بتعارض مع الحالي» (screenshot: old anatomy UI
v5.254 label under the current app).

## Diagnosis (root, not patch)
- SW navigation was network-first and served a fresh index.html even when
  its apex-build differed from the controlling worker's SW_VERSION, while
  modules were served hash-verified from the OLD build's caches: fresh
  shell + old modules = old/current conflict on device.
- Three competing controllerchange handlers (index head, index bottom
  floating banner, apex-core) with different guards; one showed a floating
  update button, one could reload mid-exam.
- Duplicate SW registration (head + apex-core).
- Activate deleted old cache generations only when verifyRequired()
  passed; on failure old+current coexisted.
- Stable optional cache kept every file forever; removed modules kept
  serving under the current shell.
- living-trial branch served unverified copies from ANY cache
  (caches.match(request)), old generations included.

## Fix (Test only, version 10, build 10.20261229.35)
- Navigation: network shell served/cached only when its build equals
  SW_VERSION; otherwise the consistent cached shell serves until the new
  worker activates and controllerchange reloads. First install unchanged.
- One controllerchange owner (index head), 30s timestamp guard, deferred
  during exam/recording. Floating banner handler and apex-core reload
  handler deleted; apex-core reuses the head registration.
- Activate always deletes old apex-/apex2- generations; anatomy, share,
  meta, living and user data survive.
- Optional cache pruned to exactly the current manifest on activation.
- No unverified any-cache serving in the living branch.
- Bundles the parallel .33 motion-session shell already in the tree.
- Shell-only update (~43KB gz shell); anatomy packs/user data untouched.

## Tests
- old-browser-conflict-v10 PASS 12/12 (new).
- update-delivery-v10 PASS 19; precache gate PASS (143 entries).
- sw-cache.test.mjs still fails on pre-existing v5.264 expectations
  (apex-shell- names) — unrelated, not claimed.

## Honest state
DEVICE UNVERIFIED until Fariss updates once, About shows
10.20261229.35, and the old UI no longer appears/conflicts. Apexx untouched.
