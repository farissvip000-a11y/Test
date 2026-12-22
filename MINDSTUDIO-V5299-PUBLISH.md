# APEX v5.299 — Mind Studio trial + update-stuck fix (publish runbook)

Base: origin/main 3cf30b6 = live v5.298 (PPT Studio already published, PR #110;
live SW_VERSION verified 5.298 on 2026-12-22 ~21:00 CAT). No renumbering needed:
this release is v5.299, after v5.298. /tmp/apex-pptstudio untouched.

## Prepared (branch publish/v5.299-mindstudio, local commit, NOT pushed)
- Update-stuck fix applied verbatim from ~/workspace/your_files/update-fix/:
  apex-core.js («لاحقًا» re-shows banner after 10 min; waiting worker on fresh
  open self-activates after 8s if banner still up) + service-worker.js
  (held worker self-activates after 90s). SW_VERSION 5.298 -> 5.299.
- APP_VERSION label 5.290 -> 5.299 (apex-study.js); index.html cache-bust
  apex-core/apex-study -> ?v=5.299.
- Mind Studio slot: nav entry «Mind Studio تجريبي» (More > Learn + sidebar;
  bottom bar unchanged), lazy route #/mindstudio rendering an iframe of
  mind-studio.html only on visit (zero boot cost), full-screen link included.
- mind-studio.html = single DROP POINT (placeholder now). Precached as
  OPTIONAL via scripts/gen-precache.mjs (idle download, offline after).
- Precache regenerated: 114 entries (shell 2 / critical 39 / optional 33 /
  anatomy 40). node --check OK on apex-core/apex-study/service-worker.

## When the model file arrives (only remaining step)
1. Replace mind-studio.html with the exported model file (self-contained
   HTML, offline-capable, no external deps). Nothing else changes.
2. node scripts/gen-precache.mjs . ./service-worker.js  (rehash)
3. Update-path test v5.298 -> v5.299 (adapt tests/update-path-v5264 pattern;
   also assert held-worker 90s self-activate + banner re-show) + sw-cache.
4. Gate publish: zolai report BEFORE Test, push branch, PR to main,
   report-gate check green, merge, verify live SW_VERSION=5.299 byte-wise,
   then tell Fariss: open APEX connected, wait, banner «حدّث الآن»
   (or it self-activates <=90s), then More > «Mind Studio تجريبي».
   DEVICE UNVERIFIED until Fariss rates on his phone.

## Update size (from live v5.298, hash-diff of precache)
Must-download shell+critical: index.html + apex-core.js + apex-study.js
= 217,160 B gz (~0.21 MB) + service-worker.js itself. Optional idle:
mind-studio.html (placeholder 860 B gz; final = model file size).
Anatomy cache untouched (0 changed). From Fariss's v5.290 phone the delta
is larger (all files changed since 5.290), still shell/critical only —
anatomy packs hash-reused.

## Final (2026-12-22 ~21:10 CAT)
Model file dropped in: mind-studio.html = apex-mind-studio.html 67,359 B raw,
sha256 7853ec5ce7f9603d621beab8975b2e1631e39895e3705d7a2a1191b9439db319,
precache rehashed (114 entries, mind-studio optional). node --check OK.
tests/update-path-v5299.test.mjs (adapted from v5264; no v5.290 test existed):
16/16 PASS incl. held-worker 90s self-activate, banner re-show, anatomy/living
survive, light-update reuse. tests/sw-cache.test.mjs is stale since v5.264
(count assertions) and fails on the v5.298 base too — pre-existing, documented.
