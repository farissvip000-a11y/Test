# APEX cache generation change — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «غير الكاش غير كل شيء» / «ما اتحدث».

## Fix (Test only, version 10, build 10.20261229.15)
- New cache generation: apex2-shell/critical (build-versioned),
  apex2-optional-v2, apex2-meta-v2. Activate deletes every old
  apex-*/apex2-* cache except anatomy packs, share inbox, living.
  User data (localStorage/IndexedDB) and anatomy packs untouched;
  hash-verified reuse from old generation, zero re-download of packs.
- Asset URLs in index.html build-stamped (?v=10.20261229.15) by
  gen-precache every publish — HTTP cache can no longer serve stale JS.
- Install downloads required shell+critical in 6 parallel lanes.
- Navigation never stores a different build's index into the current
  shell cache (mixed-build poisoning removed).
- Includes delivery fix 4 (probe immediate/no onLine gate, About build
  stamp, install-error record).

## Tests
- update-delivery-v10 PASS 20 + cache-generation PASS.
- precache gate PASS (140 entries, anatomy 26).

## Honest state
DEVICE UNVERIFIED until Fariss opens APEX and About shows build
10.20261229.15. Apexx untouched.
