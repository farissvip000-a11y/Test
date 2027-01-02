# APEX Test — تخفيف مستهلكات البطارية والمعالج (2027-01-02)

Build: 10.20270102.5 (displayed 10), Test only, trial, DEVICE UNVERIFIED.
Apexx untouched at 10.20270101.18.
Fariss: «افحص ابيكس كله فحص دقيق تاني عشان تحدد الشئ البستهلك
البطارية والمعالج شنو» + «خفف كل شئ بتكتشفه».

Audit (code-measured, not his phone): biggest consumers = Bergamot
translation model 40.9MB CPU per sentence (fixed .4: one copy, queue,
no warmup), anatomy 3D render, PDF page raster, 62 boot scripts
5.19MB parse, relay poll every 5s visible + a sync localStorage diag
write on EVERY poll, ~10 always-on sync intervals (0.9-2.5s) doing
DOM scans forever, anatomy viewer + MSK rig rAF loops at 60fps even
fully idle, perpetual CSS orb/think animations, backdrop blur 10px,
FSRS patch-hunt interval running up to 30 minutes.

Lightened (no feature removed, no quality cut):
1. Relay: no poll while offline (radio wakeups); diag write throttled
   5s -> 60s (errors still immediate). 5s cadence kept as ordered.
2. Always-on sync backstops slowed (click/hashchange/visibility still
   mount instantly): ink 1.2->4s, summon 2->5s, video-link/pick-video
   1.5->4s, anatomy-complete 2.5->6s, overlay guard 0.9->2s (+hidden
   guard), viewer-instance watch 0.9->3s x2, due-card 5->15s.
3. Anatomy viewer idle: rAF 60fps -> 10 wakes/s when nothing moves;
   any drag/anim/heart/zoom resumes full rate. MSK rig idle -> ~7/s.
4. Video subtitle tick 150->250ms (both players).
5. FSRS patch hunt cap 1800 -> 180 tries (30min -> 3min).
6. Lite mode: perpetual orb/core/think animations off; modal
   backdrop blur 10->6px for all.

Tests: perf-battery 11/11 (new), perf-smooth 7/7, source-integrity,
precache, offline-boot, update-delivery (below). Shell ~44.3KB gz.
Model/data caches untouched, no redownload.
