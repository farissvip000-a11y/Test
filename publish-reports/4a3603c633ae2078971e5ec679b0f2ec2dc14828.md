# APEX Muse generation no-reply fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss: «ماف رد لشنو» — generation PPT job sat 7m13s «بانتظار رد Muse
داخل APEX», another job died «انتهت مهلة المهمة (3 دقيقة)».

## Diagnosis (measured)
- The stuck task DID reach the relay (sent 14:15 CAT, attachment saved
  server-side) and was claimed; no reply had landed by 14:29 CAT.
  Relay healthy, box linked, heartbeat OK.
- Client defects that made it look dead and then threw the reply away:
  1. Local job deadline (PPT 12 min, others 15) was SHORTER than the
     relay wait in runMuse (30 min). Local cancel does not cancel the
     relay task — it only discarded a reply still coming.
  2. Waiting status was a bare «بانتظار رد…» with no state: Fariss
     could not tell queued-on-relay from claimed-and-working.
  3. A job that hit the local deadline was never resumed, so a reply
     landing later never reached the generation center/library.

## Fix (apex-generate.js + apex-muse.js only)
- Deadlines aligned: file kinds (ppt/video/image/audio/video-translate)
  30 min = relay wait; text kinds 20 min.
- Waiting status is honest and live: «الطلب وصل الوسيط وبانتظار
  استلام…» vs «استلمها زولاي وبيشتغل عليها الآن…» + elapsed minutes.
- Late replies are recovered: a local-deadline-failed Muse job resumes
  polling the SAME client_id for up to 2h (zero re-send, zero file
  re-upload), rechecked every minute while the app is open, and the
  result commits to the library without regenerating.

## Build
- Test only, displayed version 10, build 10.20261229.38.
- Shell update ~43KB gz; anatomy packs/user data not re-downloaded.
- Apexx untouched.

## Tests
- muse-generate-no-reply-v10 8/8 PASS (new).
- muse-relay-unreachable-v10 11/11, muse-poll-5s-v10 15/15 PASS.
- Old string tests generate-resume-v5366 (8/10) and
  generate-reply-receive-v5378 (10/15) fail on stale literals from
  earlier builds (SW 5.386, old call signatures) — pre-existing,
  not claimed as pass.

## Honest state
DEVICE UNVERIFIED. The stuck generation task itself still needs its
file built and replied inside APEX; this build stops APEX from
hiding its state or discarding its late reply. Fariss must update
once, confirm About shows 10.20261229.38, and watch the generation
status line state claimed/working with elapsed time.
