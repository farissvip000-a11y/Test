# APEX v5.416 report (trial, DEVICE UNVERIFIED)
Fariss approved explicitly 2026-12-27: publish v5.416, after data-leak audit.
Players lag fix: lite mode auto on weak phones (no video filter/backdrop/
motion/shadows in players, PDF canvas budget halved, PPT margin 50%),
silent position saves every 10s, autosave badge at most once/30s and
hidden in all players, home reads light records.
Relay fix: navigator.onLine false-positive removed; relay tried for real,
outbox retry every 30s while visible, honest Arabic status.
Data-leak audit (measured, local Chromium + gzip server): idle 60s =
0 requests / 0 bytes; steady reload = service-worker.js check only;
library/home nav = 0 bytes; anatomy first open downloads packs only
when missing (cached = zero, hash reuse). Relay poll: 4s waiting,
60s panel idle, 15min background, ETag/304, stops when hidden.
Large optional/anatomy auto-download only on confirmed wifi/ethernet,
verify-only otherwise. Fixes in this batch: SW update check reuses
HTTP cache/304 (was ~24KB gz re-download every open), unversioned
asset revalidation at most once/day (was every hit), social chat/group
8s poll paused while hidden and mark-read only on new messages.
Evidence: data-leak-v5416, perf-autosave-v5416, players-lite-v5416 (7/7),
relay-online-v5416 PASS; precache 127, anatomy 40 unchanged, zero
anatomy re-download. SW 5.416.
DEVICE UNVERIFIED pending Fariss phone test/rating.
