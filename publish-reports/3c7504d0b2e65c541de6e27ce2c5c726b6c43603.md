# APEX 10.20261231.12 trial — Live voice call with Muse/Zolai, not Gemini (Test only)

Fariss order 2026-12-31 14:17 CAT: «الاتصال بقول لي مفتاح جيمني وانا عايز انت»
(the .11 call asked for a Gemini key; he wants Zolai himself). **Test only —
Apexx untouched, stays on its previous build.**

## What changed
- The 📞 call button in the Zolai/Muse panel now opens a live voice call
  with Muse (Zolai) himself. It never opens Gemini Live and never asks
  for a Gemini key.
- Honest mechanics, stated inside the call UI: the Muse relay has no
  realtime audio channel, so Fariss's speech is recognised on-device
  (browser SpeechRecognition, Arabic ar-SA, continuous + interim), the
  TEXT travels through the Muse relay to Zolai (`api.ask`, visible in
  chat, 1.2s light poll during the call), and Zolai's reply is spoken
  sentence-by-sentence by the device voice (speechSynthesis, Arabic voice
  when present). Reply latency is Zolai's real turn time — not dressed
  up as instant streaming.
- Call stays open like a real call: listening resumes after each reply,
  greeting spoken on open, «اتكلم» interrupts Zolai mid-speech, end button
  closes cleanly.
- Data: text only, live meter in the call (bytes counted both ways);
  no raw audio upload, nothing like Gemini Live's ~6MB/min.
- Fallbacks, honest: no SpeechRecognition or mic denied -> typed line
  inside the call, Zolai still answers by voice; recognition errors do
  not spin a restart loop (4s guard).
- Settings wording updated: live call is with Muse/Zolai via relay,
  no Gemini key.

## Verification
- `tests/live-call-v10.test.mjs` PASS 6/6 (button -> Zolai call not
  Gemini, on-device Arabic recognition + relay ask, device-voice reply
  + interrupt, honest mechanics + meter, fallbacks, settings wording).
- `update-delivery-v10` PASS 29 at SW 10.20261231.12, `agent-in-core`
  PASS, `offline-boot` 7/7, precache gate PASS, syntax PASS.
- Shell ~146,928 bytes raw / 43,562 gz — light update, shell-only
  activation, anatomy/movement caches preserved.
- DEVICE UNVERIFIED: Fariss confirms 10.20261231.12 in About (Test),
  opens Zolai panel, taps 📞, talks, interrupts, checks the meter,
  and re-rates. Apexx untouched per his Test-only order.
