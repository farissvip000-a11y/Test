# APEX Muse link fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «اتصرف بس» — fix APEX Muse linking without Vercel and without VPN.

## Diagnosis (measured)
- Relay healthy on all 3 Cloudflare addresses (/health 200, CORS ok).
- Fariss's messages DID reach the relay (orphan_pending rose 2 -> 4):
  the Zain->Cloudflare route is intermittent, not dead.
- The muse token saved in the Secure Vault does NOT match the current
  box: heartbeat/claim via custom.apex-relay surrogate returned 401
  unauthorized (after fixing Cloudflare 1010 UA block in the helper).
  Muse cannot claim/read/reply until Fariss re-saves the CURRENT muse
  token from APEX into the secure box (reconnect). No token was used
  from chat/screenshots.
- Device defect: verify tried bases sequentially (20s each, up to 60s
  silence) then bare «شبكة». The raceCall fix was lost before publish
  (test existed, code did not: 1 pass / 8 fail before this fix).

## Fix published to Test
- raceCall(): /v1/me verification races all 3 bases in PARALLEL (25s),
  first HTTP answer wins and is remembered in cfg.base.
- HTTP refusal surfaces immediately as box/token issue with diagnosis.
- All-network failure shows per-address diagnosis + /health probe.
- No content-type header on bodyless requests (lighter preflight).
- Muse side: custom.apex-relay connector + bin/relay.py helper
  (heartbeat/claim/reply via Secure Vault surrogate, browser UA).
- Tests: muse-verify-race-v10 9/9, muse-link-autoverify-v10 11/11,
  muse-register-autoretry-v10 15/15, precache gate PASS.

## Remaining (honest)
- Fariss one step: re-save current muse token in secure box; then
  claim+reply to his 4 pending messages happens immediately.
- Token shown in his screenshot must be rotated after linking works.
- DEVICE UNVERIFIED until he updates once and verify succeeds.
