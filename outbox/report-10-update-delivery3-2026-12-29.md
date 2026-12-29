# APEX update delivery fix 3 — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «ما وصلني لسه» — build 10.20261229.10 was live on Pages but had
not reached his phone; build .11 merged the same minute he reported it.

## Diagnosis (code-measured, not guessed)
- Banner-hold deadlock: the new worker parked in `waiting` for a banner
  tap; its 90s self-activate `setTimeout` ran outside `waitUntil`, so the
  browser could kill the worker before it fired — phone stays on the old
  build indefinitely.
- All-or-nothing install: flat 15s fetch timeout and NO retry on
  hash/HTTP failure. Right after a publish, Pages edges can serve the new
  SW script beside a still-old precache file -> hash mismatch -> whole
  install rolled back until some later check happened to retry.
- Navigation race loss was permanent on slow links: the 1.8s race
  abandoned the fresh-shell fetch, so it was never stored; every open
  lost the same race and booted the old shell.
- An open/resumed PWA never re-navigates, so discovery depended on
  visibility/online checks throttled to 60s with a ~26KB SW-script
  download each time.

## Fix (Test only, version 10, build 10.20261229.12)
- Install activates immediately (`skipWaiting`), no banner hold; page
  accepts instantly and defers only the reload during exam/recording.
- `fetchVerified`: timeout scales with file size (cap 90s); hash/HTTP
  failures retry 3x with cache-busting query + backoff; only verified
  bytes are ever stored; only the failed file is refetched.
- Navigation keeps the fresh-shell fetch alive in background and stores
  it, so the next open boots the new index whose inline head script
  forces SW check + skip-waiting; head also accepts updatefound installs.
- Tiny `build.json` (~42B) precached in shell and written by
  gen-precache on every bump; open app probes it every 3 min and only
  pays the SW-script check when the build actually changed.
- Update download ~160KB gzip (index 42KB + apex-core 91KB + SW 27KB);
  anatomy packs and user data untouched.

## Tests
- update-delivery-v10 PASS 20 (build .12, no hold, probe, retry,
  background shell, build.json precached + matching).
- precache gate PASS; precache-refs-gate PASS (140 entries, anatomy 26,
  stale hashes 0).
- sw-cache: fresh install + light update + critical rollback pass;
  optional-missing assertion is pre-existing stale (install defers
  optional since v5.364, so optionalMissing stays empty by design).

## Honest state
DEVICE UNVERIFIED. Fariss closes/reopens APEX once (or taps
Settings > About > check for update), then the new build should land
without a banner tap. His rating 0/10 stands until he re-tests anatomy.
Apexx untouched.
