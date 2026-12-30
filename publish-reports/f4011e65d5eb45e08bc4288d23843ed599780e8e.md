# APEX merge stage .58 — identity audit 491 — 2026-12-30 (trial, DEVICE UNVERIFIED)
Build 10.20261230.16, Test only, Apexx untouched.
Audit scripts/audit-identity-58.mjs over 491 identities
(395 exact/42 synonym/49 part-of/5 split): orphan core targets 0,
duplicate identity ids 0, provenance missing 0, bilateral capable
469/469 pass after fixes, transitions 20/20 stable x3.
Fixes shipped: exact-key identity wins over normalized synonym,
requested identity id carried, restoreSaved() wired into panel open
(saved muscle restored after reload, was saved never read).
Remaining documented errors 6: 4 sensory atlas duplicate records
(runtime dedupe, raw data), 2 atlas orphans Calcaneal tendon +
Lateral femoral intermuscular septum (non-muscle, no core identity,
said plainly). Gaps 3 documented: 239/395 no exact atlas return,
180/491 no OI origin (confident-only policy), iliocostalis colli
one side. Full audit: outbox/report-10-merge-stage58-audit-2026-12-30.md
