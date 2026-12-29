# APEX anatomy remaining stages — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «اكمل المراحل المتبقية وما عايز قوالب» — complete the remaining
anatomy stages, templates forbidden. Anatomy rating 0 stands until his
device test. Test only, displayed version 10, build 10.20261229.41.
Apexx untouched. No templates anywhere in this build: every muscle
attachment is hand-authored data, labelled derived.

## Stages completed on the from-scratch skeleton core
- Stage 2 muscle tracks: 51 named muscles (24 per side + 3 trunk),
  each bound origin->via->insertion to real bones of the one tree,
  track bends around the crossed joint on the muscle's own side,
  shortening measured, belly thickens volume-preserving.
- Stage 3 movement choice: a muscle with several actions asks
  «عايز ياتو حركة؟» with every action as a button before playing;
  single-action muscles play directly. Existing movements only.
- Stage 4 timing + roles: one clock, phases setup/stabilize/main/
  hold/eccentric/rest, duration from range (~30°/s, never one fixed
  duration), minimum-jerk profile, per-muscle roles prime/synergist/
  antagonist/stabilizer with live activation colouring.
- Stage 5 skin/fascia: capsules follow the same bones; layer toggles
  skin/muscles/bones; nothing floats except Zolai.
- Root fix found by measurement: elbow/hip flexion swung backward;
  x-DOFs now apply forward, knee flexion stays backward. Hand moves
  forward in elbow flexion, foot backward in knee flexion.

## Measured (headless, not device)
- Elbow flexion 140°: biceps shortening +64.8%, brachialis +20.7%,
  triceps -29.1% (lengthens). Knee flexion 125°: biceps femoris
  +61.0%, rectus femoris -1.4%. Shoulder abduction 150°: deltoid
  +20.3%, clavicle+scapula coupled. Hip flexion: iliopsoas +48.1%,
  gluteus maximus -9.7%. Plantarflexion: gastrocnemius +15.5%,
  tibialis anterior -15.9%.
- Tests: living-stages 29/29, skeleton-core 16/16, precache gate PASS.
- Shell ~43KB gz; skeleton module ~11KB gz optional; anatomy packs
  and user data not re-downloaded.

## Honest limits
51 major muscles, not all 462 atlas muscles yet; attachment points
derived approximations, declared; 2D front view of the living core
beside the Z-Anatomy 3D atlas and HBD core. DEVICE UNVERIFIED.
Fariss: update once, confirm About 10.20261229.41, Anatomy ->
«هيكل الحركة», pick Biceps brachii, choose Elbow flexion, watch
roles/timing/shortening, then rate.
