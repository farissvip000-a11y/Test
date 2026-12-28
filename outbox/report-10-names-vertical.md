# APEX version 10 — vertical names fix (trial, DEVICE UNVERIFIED)

Fariss explicit order: «انشر».

- Root cause: hourly SW update-check throttle kept device on pre-fix shell after same-day publishes; `.grow` name columns could shrink to one-letter width outside cards.
- Fix: `apex-ui-v5419.css` section 18 (name column min 120px, rows wrap, no letter-by-letter breaking, horizontal writing), `apex-core.js` SW check throttle 1h -> 5min, `service-worker.js` precache hashes regenerated (147 entries, gate PASS 90 referenced).
- Evidence: phone portrait 48 cases vertical=0 outside=0 clipped=0 textClip=0 numOut=0; precache gate PASS.
- Version displayed: 10. Anatomy cache untouched, user data untouched.
- DEVICE UNVERIFIED until Fariss updates and confirms names horizontal on his phone.
