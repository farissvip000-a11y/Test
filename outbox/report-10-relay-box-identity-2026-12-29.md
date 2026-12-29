# APEX relay structural fix — fixed box identity (trial, DEVICE UNVERIFIED)

Fariss: «اها الحل» after the relay structure inspection (network/Zain
excluded). Root causes: multiple mailboxes/orphans, wake signal keyed
by display name, hidden diagnostics, sequential Muse-side helper.

## Fix
- One device = one fixed box: the client generates its register
  identity (register_key + locally generated apex/muse tokens) once
  and persists it BEFORE sending; only token hashes leave the device.
  Every retry maps to the same box (relay dedupes by
  register_key_hash/apex_hash, duplicate returns the existing box).
- Re-register/family-redeem while configured is blocked in-client;
  a new box requires explicit unlink in settings first. No silent
  orphan generation.
- Fixed identity everywhere: box_id + non-secret box_fp fingerprint
  in register/me/messages/heartbeat; wake identity is the box
  fingerprint (?box_fp=) or the authenticated /v1/muse/wake-signal
  (box token), never the display name. Legacy name mode declares
  itself identity_mode=legacy-name.
- Visible diagnostics in link settings: build, box fingerprint,
  relay base, linked/online, last path + HTTP status/error, last
  success time. Every relay attempt records it.
- Muse-side helper races all three doors in parallel (15s cap); an
  HTTP refusal on one door no longer kills the call; new `wake`
  command uses the authenticated box wake signal.
- Relay worker: per-request CORS (module-global leaked headers
  across concurrent requests).

## Tests
- muse-box-identity-v10 8/8, muse-send-race-v10 6/6,
  muse-poll-5s-v10 15/15. Worker + client syntax OK, helper py_compile OK.
- muse-register-autoretry-v10 hangs after its first check in this
  environment (pre-existing; not claimed).

## Honest state
Test-only trial, displayed version 10. Relay worker code is ready in
apex-muse-relay/src/worker.js; until it is deployed to the three
Cloudflare doors, the live relay still runs the previous code
(heartbeat returns no box_fp, /v1/muse/wake-signal 404 — verified).
DEVICE UNVERIFIED until Fariss updates once, opens link settings,
sees the diagnostics line with his box fingerprint, and sends from
APEX with the reply landing. Apexx untouched. Anatomy packs and user
data untouched; shell-only update.
