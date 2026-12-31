# APEX 10.20261231.11 trial — Live voice call, instant streaming (Test only)

Fariss orders 2026-12-31: «عايزين ننتقل لي مباشر» / live voice like a normal
call, instant streaming reply with no waiting / «اعمل الصوت المباشر في Test فقط».
Compressed with a data counter. **Test only — Apexx untouched.**

## What was built
- One-tap 📞 call button in the Zolai/Muse panel header («اتصال صوتي مباشر»)
  opening the full-screen live call immediately (`APEX_LIVE.call`).
- The call bypasses the Muse voice-message redirect (`forceLive`): no
  record-send-wait-reply cycle; audio streams both ways over one WebSocket
  (Gemini Live engine already in APEX, student's own key, ephemeral token).
- Instant start: microphone and socket connect **in parallel** (neither waits
  for the other); call-mode context trimmed to 6k chars for fast setup.
- Streamed uplink in 40ms frames (was 80ms batches); end-of-speech silence
  300ms (was 500ms); thinking state after 450ms of silence.
- Local barge-in: speaking over the reply stops playback immediately on
  device, without waiting for the server interrupt event.
- Compressed/data: VAD silence gate sends nothing while silent; live MB
  meter up/down with user limit warn/stop (ApexVoiceSaver) stays wired.
  Honest floor: Gemini Live protocol is raw PCM both ways, so while both
  sides talk it can reach ~6MB/min; silence costs ~0. Push-to-talk Opus
  (~0.09MB/min) remains the data-saver alternative.
- Honest limit: the Muse relay has no realtime audio channel, so a true
  full-duplex Muse/Zolai voice stream is not possible today; the instant
  streaming call runs on the Gemini Live engine and is labelled as the
  doctor/live call in-app, never claimed as Muse streaming.

## Verification
- `tests/live-call-v10.test.mjs` PASS 6/6 (button, no-wait bypass, parallel
  start, 40ms/300ms, barge-in, VAD+meter wiring).
- `gemini-live-fixes-v5419` ALL PASS (17), `live-fixes-v10` ALL PASS,
  `update-delivery-v10` PASS 29 at SW 10.20261231.11, precache gate PASS.
- Syntax check PASS for apex-voice.js and apex-muse.js.
- Headless browser smoke could not run in this sandbox (isolated browser
  cannot reach the local server or files) — stated, not faked.
- Shell ~146,928 bytes raw / 43,562 gz — light update.
- DEVICE UNVERIFIED: Fariss confirms 10.20261231.11 in About (Test),
  opens Zolai panel, taps 📞, talks and interrupts, checks the MB counter,
  and re-rates. Apexx stays on its previous build per his Test-only order.
