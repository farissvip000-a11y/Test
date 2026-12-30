# APEX chat compact menu/quote + relay honesty + PDF preview — 2026-12-30 (trial, DEVICE UNVERIFIED)

Fariss screenshots 2026-12-30 05:51 + 05:54 CAT. Test only, Apexx
untouched, Zolai only floating button. No new registration, no new
orphan box, same stable mailbox.

## Measured before (390x844 phone simulation)
- Long-press menu 390x470 = 55.6% of screen, 8 items at 52px.
  Root: `.axd-chat>*{position:relative}` overrode the menu wrap's
  fixed positioning, so it became a flex item stretching under the
  composer; width was full-bleed min(480px,100%).
- Quote bar 61px tall.
- PDF in chat: card with no open button; viewer was a blob iframe
  (grey box, broken-file icon on Android Chrome — no PDF plugin),
  while APEX's own pdf.js reader renders the same file.
- Relay banner «تعذر الوصول للوسيط» while messages were arriving:
  3 parallel TLS handshakes to the 3 relay doors strangle a slow
  Zain link (~10KB/s in his screenshot), every door times out, and
  3 lost races declared unreachable with no retry countdown shown.
  Cause on his device is NOT proven beyond this mechanism; the
  status text now separates slow-but-alive from truly unreachable.

## What changed (apex-muse.js only)
- Menu: fixed !important wrap, content-sized sheet 300px wide,
  measured 300x417 = 38.0% of screen (8 items, 48px touch targets
  kept), inside viewport, no wasted space.
- Quote bar compact: 61px -> 39px, cancel button 32px.
- Relay: doors staggered 0/4/8s, first answer aborts losers (data
  guard), send race timeout 15s -> 20s, unreachable only after 3
  failures AND 90s with no relay answer; status shows
  «اتصال بطيء بالوسيط — آخر وصول قبل Xث» or «تعذّر الوصول» with a
  visible «إعادة المحاولة بعد Yث» countdown ticking every second.
  Same box/token, no re-registration.
- PDF: clear file card (name, size, PDF, «فتح» button); first-page
  thumbnail renders only when pdf.js is already on the device
  (loaded or SW-cached — no heavy download on mobile data);
  viewer renders the real page on canvas with السابق/التالي pager
  and «صفحة X من Y», pdf.js loads on his explicit press only;
  failure keeps the clear card + save, never a grey broken box.
  Broken images likewise fall back to a clear card with «فتح».

## Tests
- New tests/chat-compact-relay-pdf-v10.test.mjs PASS 390x844:
  menu 300x417/38.0%, quote 39px, PDF card + open button, viewer
  canvas 600x800 non-blank, «صفحة 1 من 1», zero console errors;
  relayStatusText unit cases (slow/dead/ok).
- muse-relay-unreachable 14/14, muse-send-race 6/6,
  muse-inbox-race 5/5, muse-poll-5s, relay-online, box-identity
  pass; precache gate PASS.

## Publish
- Build 10.20261230.14, Test only through the gate (zolai report
  + anchor/content PRs). Update download shell ~43KB gz + apex-muse.js ~62KB gz (~105KB total);
  anatomy packs unchanged, not re-downloaded.

## Fariss step
Update once, confirm the build in About, long-press a message
(menu should hug its content), quote a message (slim bar), open
the Sameh joints PDF in chat (first page real, pager works), and
watch the status line on Zain (slow + countdown, not a dead
banner while messages arrive). Re-rate. DEVICE UNVERIFIED until
then.
