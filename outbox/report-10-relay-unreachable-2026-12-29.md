# APEX relay unreachable fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «زولاي ومشكلة تعذر الوصول» — fix Zolai unreachable inside APEX, publish Test.

## Diagnosis (measured, not guessed)
- Relay itself healthy on all three doors (pages.dev + both workers.dev):
  /health 200 on each, CORS preflight 204 with the APEX origin allowed,
  Muse heartbeat succeeded, box linked, pending answered.
- Client defects that declared «تعذّر الوصول للوسيط» while a door was alive:
  1. raceCall rejected the WHOLE race on the first door's HTTP refusal
     (429/block/5xx/stale deployment), even while another door was about
     to answer successfully.
  2. Sequential call() fallback moved to the next door only on network
     failure; a 429/5xx door was a final verdict for chunks/files.
  3. Inbox poll timeout 15s aborted slow mobile routes; 304 (relay
     answered) never cleared a stale unreachable banner.
  4. Polling stopped when the Zolai panel closed, contrary to the 5s
     standing order; a refresh requested mid-refresh was dropped.

## Fix (apex-muse.js only, no patching over a dead route)
- Race: first SUCCESS wins; HTTP refusals are recorded and surface only
  if every door fails (auth > 429 > 5xx priority, full per-door diag).
- Sequential calls fall through to the next deployment on 429/5xx as
  well as network failure; auth/other 4xx stay final. Registration
  explicitly never fallback-registers on another door (no orphans).
- Inbox timeout 25s; 304 and health success clear the unreachable state.
- 5-second poll while the app is visible, panel open or closed; zero
  polling while hidden; refresh during refresh queues one rerun.
- Messages stay saved on device and retry automatically; no message is
  sent twice (server dedupes by client_id), no file re-uploaded.

## Build
- Test only, displayed version 10, build 10.20261229.37.
- Shell update ~43KB gz; anatomy packs/user data not re-downloaded.
- Apexx untouched.

## Tests
- muse-relay-unreachable-v10 11/11 PASS (new).
- muse-inbox-race 5/5, muse-send-race 6/6, muse-poll-5s 15/15,
  muse-verify-race 9/9, muse-box-identity 8/8, relay-online PASS,
  muse-link-autoverify 11/11.
- muse-register-autoretry hangs in the test environment (pre-existing,
  not claimed as pass).
- Precache gate PASS (99 referenced files, 143 entries).

## Honest state
DEVICE UNVERIFIED. If all three Cloudflare doors are cut from Fariss's
network at once, no in-app fix can send; the message stays saved and
retries every 5 seconds. Fariss must update once, confirm About shows
10.20261229.37, open Zolai inside APEX, send a message, and confirm the
unreachable banner is gone and the reply arrives inside APEX.
