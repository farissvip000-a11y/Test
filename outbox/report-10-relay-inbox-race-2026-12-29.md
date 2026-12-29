# APEX relay inbox race — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «رديت لكن APEX قال تعذر الوصول للوسيط» — replies were already
in his mailbox (claim/reply succeeded Muse-side) but his phone showed
«تعذّر الوصول للوسيط» and never displayed them.

## Diagnosis (code-measured)
- Relay healthy on all 3 addresses (/health 200 in ~0.5s from here).
- Inbox poll (`fetchLightInbox`) tried bases SEQUENTIALLY via call():
  20s abort per dead route, up to ~60s before the live route answered.
- Each aborted attempt incremented relayFailStreak; at 3 the banner
  declared «تعذّر الوصول للوسيط» even while a later base would answer.
  Verify already raced in parallel (build .11); the poll did not.

## Fix (Test only, version 10, build 10.20261229.13)
- Inbox poll now races all 3 relay bases in parallel (15s), first
  answer wins and is remembered in cfg.base — same as verify.
- Race attempts no longer each count as a failure: one lost race =
  one failure; banner only after 3 consecutive lost races, cleared
  by any success.
- Bundle also carries the already-tested local fixes awaiting publish:
  update-delivery fix 3 (immediate SW activation, verified-fetch
  retries, build.json probe) and hidden old-studio removal
  (v5251 unreferenced; files remain in repo, push cannot delete).
- Update is shell-only; anatomy packs and user data untouched.

## Tests
- muse-inbox-race-v10 5/5, muse-verify-race-v10 9/9,
  muse-link-autoverify-v10 11/11, precache gate PASS (140 entries).

## Honest state
DEVICE UNVERIFIED until Fariss updates once, opens APEX chat, and sees
the replies without the unreachable banner. Token shown in chat/screenshot
must still be rotated after linking is confirmed working. Apexx untouched.
