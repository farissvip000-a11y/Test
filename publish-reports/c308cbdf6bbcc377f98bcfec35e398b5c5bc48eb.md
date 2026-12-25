# APEX v5.378 publish report — 2026-12-25

Fariss ordered: «انشر» (publish v5.378). Trial publish, DEVICE UNVERIFIED until Fariss tests on his device.

## Carried
- v5.377: explanation fold = permanent off until user turns it on («عند طي الشرح تاني ما تظهر او الغيها نهائي الي يشغلها المستخدم»). Fold saves explainOff, sync suppresses all explanation candidates, CSS hides panel; only «☰ تشغيل الشرح» re-enables. Same rule for summoned overlay explanation over PDF/PPT (shared pref key); word/highlight summon no longer auto-opens it.
- v5.378: generation reply reception after update. Cause: ask()/resume polled full message history with every attachment body joined every few seconds; with accumulated files each poll was several MB and never finished on mobile data, so an already-answered reply (18m, 13 parts) was never seen. Fix: light poll (messages?light=1 + ETag/304), file downloads once via resumable chunks with live status «وصل رد زولاي ✅ — تنزيل الملف… n/total», call timeout covers body read, chunk timeout 120s, no background full-history fetch unless chat actually open (data-leak fix). Resume still zero re-send and zero file re-upload — Fariss absolute rule preserved.

## Verification (local, before publish)
- generate-reply-receive-v5378 15/15, explain-fold-off-v5377 9/9, generate-resume 10/10, generate-timer 8/8, file-ref 12/12, freeze-data 23/23, fullscreen-clean 18/18, anatomy-word-explain 27/27.
- node --check apex-muse.js clean. precache 127 entries, SW 5.378, anatomy cache preserved by hash.
- Changed vs live v5.376: 25 files (apex-muse.js, apex-anatomy-overlay.js, apex-v5238.js/css, index.html, service-worker.js, precache-manifest.json, tests incl. 2 new).
- Known pre-existing: anatomy-one-label 33/36 and split-flex 13/16 (old design text checks, present in base, not new breakage).

## Gate
Report deposited in zolai first, then anchor PR, then content PR merge to Test main, then live Pages/SW verification. DEVICE UNVERIFIED.
