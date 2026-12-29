# APEX coordinated movement phone-light — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss device verdict 2026-12-29 23:24 CAT: «الحركة المتناسقة 9/10»,
only deduction: «تقيله شوية بس ما سلسة شديد وبحس التلفون معلق ولاغ
بسيط». Movement correctness accepted by Fariss; this round is
performance/smoothness only. Overall anatomy rating remains Fariss's.
Apexx untouched.

## Diagnosis (measured, no guessing)
- Auto quality already picks the lightest tier (0) on phones
  (coarse pointer + min screen < 700), so the heaviness is not the
  setting name: at tier 0 the render scale on a 390x844 DPR-2.75 phone
  is ~1.97, a 768x1661 canvas = 1,275,648 pixels per frame.
- Cold start downloads (local raw, no gzip): 4,614,054 bytes to ready,
  including both WASM engines when WebGPU exists but its adapter fails
  (webgl 2.56MB + webgpu 0.62MB), app bundle 504KB, first packs.
  Wire estimate on Pages (gzip): ~1.9MB to first movement, then
  progressive detail packs, cached offline after.
- Cache-keeping (keepAll) refetched every asked file 8s after load,
  competing with the first movements.
- Anatomy runtime cache is keyed by bare filename: an edited
  anatomy/hbd/index.html would never reach an installed phone.

## Change (no movement/layer/muscle removed, correctness untouched)
- New entry anatomy/hbd/move.html (fresh cache name; every hashed asset
  still hits the existing cache, zero asset re-download). index.html
  kept identical for direct visits.
- Phone-only pixel-ratio cap 1.5 in the entry, before the bundle loads:
  canvas 585x1266 = 740,610 pixels, 42% fewer pixels per frame.
- Detail seeds once to Lighter on phones when unset/Auto; a later
  Finest/Auto choice in Settings is never overridden (one-time flag).
- Cache-keeping deferred to idle/hidden or 60s, never mid-movement.
- Wrapper opens move.html; consent text states the light phone default
  and that detail can be raised in Settings.

## Before/after (Chromium 390x844, DPR 2.75, SwiftShader software GL)
Simulation only — absolute FPS does not represent Fariss's phone;
same-conditions relative change is the signal. Final smoothness
judgment is Fariss's device retest toward 10/10.
- Canvas: 768x1661 -> 585x1266 (-42% pixels), tier 0, quality light.
- Raise the arm to the side FPS: 0.31 -> 0.50 (software rendering).
- Walk FPS: 0.26 -> 0.48. Squat FPS: 0.27 -> 0.55.
- Cold ready: 17.2s -> 11.4s in contended simulation (noisy; an
  earlier baseline run was 6.0s, so no load-time claim beyond pixels).
- Download to ready unchanged (+1.6KB entry file).
- 59 movements present in picker; Raise/Walk/Squat run; zero console
  errors before and after.

## Tests
- hbd-phone-light 19/19 (new), hbd-motion-assembly 15/15,
  skeleton-core 16/16, living-stages 29/29, motion-session 33/33,
  joint-motion 58/58, precache gate PASS (144 entries).
- Build 10.20261229.44 -> .45; shell ~43KB gz; anatomy packs and user
  data not re-downloaded; HBD assets hit existing cache, only the new
  15KB entry (6.5KB gz) is fetched on first open.

## Fariss step
Update once, confirm build 10.20261229.45 in About, open Anatomy ->
«الحركة المتناسقة» -> «تشغيل نواة الحركة», try Raise/Walk/Squat and
re-rate smoothness toward 10/10. Detail can be raised in Settings
(Finest) if he prefers sharpness over smoothness.
