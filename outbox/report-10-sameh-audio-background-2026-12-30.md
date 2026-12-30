# APEX Sameh Doss audio 1-14 background player — 2026-12-30 (trial, DEVICE UNVERIFIED)

Build 10.20261230.18, Test only, Apexx untouched, Zolai only floating button.
Fariss: «الصوت عايز يشتغل في الخلفية» + «قصدي صوت يكون شغال واطلع افتح ملف تاني».

Coordination note: builds .16 (merge stage 58) and .17 (move button),
published by other lanes from the shared tree during this work, already
carried this feature's index/SW/precache references but NOT
apex-sameh-audio.js or the audio asset, so the entry could not appear.
This .18 publish ships the missing module + asset on top of .17 without
reverting either (their files synced from remote main first; the first
.17 attempt conflicted with the move-button publish and its PR was
closed unmerged).

## What was built (apex-sameh-audio.js, new)
- Entry card in-flow at top of home and library: «شرح سامح دوز — Upper
  Limb ص1-14», 24:37, 5.99MB, resume point when saved. No floating button.
- Full-screen player: play/pause, ±10s, draggable seek bar with times,
  speeds 0.75/1/1.25/1.5/2, chapter jumps ص1-3 0:00, ص4-6 5:09,
  ص7-9 10:40, ص10-11 15:51, ص12-14 19:12 (current chapter highlighted),
  download button with size shown before download, delete-download.
- ONE real <audio> element (preload=none, no WebAudio) living in the mini
  bar OUTSIDE #view, so navigating inside APEX and opening another file
  (sheet/PDF/PPT) never destroys it — audio keeps playing.
- Mini player: in-flow grid row of #app between #main and #bottomnav
  (desktop: content column under #main) — title, chapter+time, progress
  line, play/pause, expand to full player, close. It covers no content
  (measured stack main/mini/bottomnav with 0 overlap at 390x844).
- Position + speed saved locally (localStorage), restored on reopen;
  saved on pause/seek/visibilitychange/pagehide and every 5s while playing.
- Background outside the app: MediaSession metadata (title/artist/album)
  + play/pause/seekbackward/seekforward/seekto/stop handlers +
  setPositionState + playbackState. No wake lock on purpose (screen must
  be able to turn off); visibilitychange saves position and refreshes
  MediaSession, never pauses. HONEST LIMIT, also shown in the player:
  a PWA cannot guarantee full background playback on every phone/browser;
  it continues as far as the phone browser allows. DEVICE UNVERIFIED
  until Fariss tests minimise/screen-off on his Infinix NOTE 50 Pro.

## Data guard / offline mechanism
- audio/sameh-doss-1-14.opus (5,990,916 bytes = 5.99MB, 24:37) ships in
  the Test repo as an on-demand asset. It is NOT in precache (verified:
  0 references in precache-manifest.json) and src is set only on Fariss's
  play/seek press, so opening APEX/the player downloads 0 audio bytes
  (measured opusHits=0 before press in the phone test).
- «نزّل للاستماع دون اتصال 5.99MB» downloads once with % progress into
  Cache Storage 'apex-sameh-audio-v1'; SW keeps that cache across updates
  (added to activate keep-set) and serves it range-aware (206 slices) so
  seeking works offline; on cache miss the SW goes to network and never
  auto-caches. Playback before download streams and the player says so.
  Downloaded playback uses the cached blob, so it works even before the
  SW controls the page.

## Tests (390x844 headless Chromium, real opus file)
- tests/sameh-audio-background-v10.test.mjs PASS: entry card + size,
  0 audio bytes before press, download press cached exact 5,990,916
  bytes, play + chapter jump to ص7-9 (640s) + speed 1.5, MediaSession
  metadata/playing, mini 61px in-flow (mainBottom=miniTop,
  miniBottom=navTop), audio kept playing with mini shown across real
  route navigation home->library->flashcards and with pdf-viewer /
  ppt-viewer surfaces open, mini pause saved position+rate, reload
  showed resume 10:51 and played offline from cache (audio network cut)
  at saved position with rate 1.5 restored, zero console errors.
  Reader-surface step used pdf/ppt viewer shells in #view (layout +
  continuity), route navigation was real; opening a real library doc
  remains part of Fariss's device test.
- Regression: no-floating-buttons-phone PASS (all screens, Zolai only
  floater); precache gate PASS (98 referenced files listed);
  precache-refs-gate PASS (refs=135 precached=143 stale-hashes=0).

## Publish
- Build 10.20261230.18 through the gate (zolai report, then anchor PR,
  then content PR; no direct push). Update download ~78KB gz total
  (index ~42.2KB gz + service-worker ~28.0KB gz + new module ~7.9KB gz;
  anatomy/critical packs unchanged and reused). The 5.99MB audio is NOT
  part of the update — it downloads only on Fariss's download press.

## Fariss step
Update once, confirm build 10.20261230.18 in About, open the Sameh card
on home/library, press «نزّل للاستماع دون اتصال 5.99MB», play, go back
(mini bar under the content), open a sheet/PDF/PPT and check the sound
continues, then minimise APEX / turn the screen off and check the media
notification controls. Re-rate. DEVICE UNVERIFIED until then.
