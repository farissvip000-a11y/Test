# APEX 10.20261231.13 trial — Voice chat with Zolai, no Gemini key asked (Test only)

Fariss screenshot 2026-12-31 14:40 CAT: doctor voice screen said
«المحادثة الصوتية تحتاج مفتاح Gemini. أضفه في إعدادات الذكاء الاصطناعي.»
Correction: «لا تحذف Gemini نهائياً، فقط لا يطلب مفتاحه في المحادثة
الصوتية وتبقى مع زولاي» — Gemini stays in APEX; only the voice chat
must not ask for its key and must stay with Zolai/Muse. **Test only —
Apexx untouched.**

## Root cause
The 📞 call in the Zolai panel was fixed in .12, but the separate
«الدكتور» voice screen (apex-voice.js, opened from AI page / reader
dock / explain) still ran the Gemini Live engine and demanded a Gemini
key when none was saved.

## What changed
- `apex-voice.js` public entry `APEX_LIVE.open/call` now always opens
  the Zolai/Muse call (`ApexMuseRelay.startZolaiCall`), waiting briefly
  for the deferred relay script; honest fallback notice (no key ask) if
  it never loads. The Gemini-key demand notices are removed (both the
  engine nokey branch, now rerouted to Zolai, and the open() say-check).
- Study context is preserved: reader position (file/page) and the
  caller's `getContext()` text are passed into the Zolai call and
  included in the relay prompt, so Zolai answers about the open sheet.
- `apex-muse.js` `startZolaiCall(opts)` accepts that context.
- Gemini is NOT deleted: generation/tutor/settings and the Gemini Live
  engine code remain untouched; only the voice-chat entry no longer
  uses or asks for it.

## Verification
- New `tests/voice-zolai-no-gemini-key-v10.test.mjs` PASS 4/4 (no key
  demand, every voice entry -> Zolai, context passed, Gemini kept).
- `live-call-v10` PASS 6/6, `update-delivery-v10` PASS 29 at
  SW 10.20261231.13, `offline-boot` 7/7, `agent-in-core` PASS,
  precache gate PASS, syntax PASS.
- Shell 146,928 raw / 43,561 gz — light shell-only update, anatomy /
  movement caches and user data preserved.
- DEVICE UNVERIFIED: Fariss confirms 10.20261231.13 in About (Test),
  opens the doctor voice chat, talks with Zolai, no Gemini key asked,
  and re-rates. Apexx untouched per Test-only order.
