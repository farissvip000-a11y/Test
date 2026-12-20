# APEX v5.217 — Book titles verbatim on-device + measurement gate 10/10 (2026-12-20)

Emergency meeting (chair/quality, red team, research/anatomy) reviewed
v5.216 at 7.9/10 with named gaps; this release closes them and adds the
measurement gate Fariss ordered. Goal: read Sameh Doss with the book's
own titles, from anatomy, verbatim local text.

1. Book titles verbatim: headings extracted ON-DEVICE from the student's
   own PDF text layer (large-font lines; the book has no embedded
   outline), stored privately, never published or backed up.
2. "📑 عناوين الكتاب كما هي (N)" index in the sheet view: searchable,
   tap a title to jump to its page; lazy extraction for v5.216 imports.
3. Lesson view shows the sheet's verbatim titles on that lesson's pages;
   tap opens the sheet at that page.
4. Page-identity calibration (chair gap #1): explicit warning when the
   imported file is not 139 pages; page-offset stepper in the sheet
   view persisted per file; lesson/part jumps honour the offset.
5. Highlights are tied to file identity: replacing the file clears the
   old file's highlights instead of applying them to the new file.
6. No silent partial highlight (chair gap #2): highlight toast reports
   n/m parts; multi-pack lessons announce other-pack structures;
   cross-pack pending structure expires after 2 minutes.
7. Phone storage safety (chair gap #3): quota estimate checked before
   saving; persist() result shown honestly on the card; delete is
   verified (Blob re-read) before announcing success.
8. Honest UI (chair gap #5): term toast no longer repeats the name;
   proxy warning is visible text, not title-only; absent chip explains
   itself on tap; sync chips are 44px touch targets.
9. Reverse sync complete: tapping a 3D part lists ALL linked lessons,
   each with lesson + sheet-page buttons (offset-aware).
10. Measurement gate tests/local-consistency-gate-v5217.test.mjs:
    10 measurable criteria (coverage 132/132, lesson/page consistency
    both ways, 142/284/284 content, 312 exact-id term links, honest
    absent, private import, backup exclusion, verbatim titles,
    bidirectional sync, toolbar reachability) — GATE 10/10 required
    before release; the test fails the build below 10.
11. Tests: private-sheet 51/51, gate 10/10, lower-limb 1792/1792,
    16 inline scripts clean. Headless Chromium e2e: import → titles
    extracted (5/5) → verbatim viewer → page-3 sync chip → highlight
    2 parts → delete verified. No app exceptions.
12. Cache/version bump v5.217 (shell, service worker apex-27-v5.217,
    lower-limb.json).

Honest limits: gate 10/10 is measured on data/code/headless flow, not
a claim of medical perfection; Fariss's phone test with the real
139-page file remains the final proof. Proxy (59) and absent (4)
structures remain declared, never disguised.
13. Design fixes from lead-designer review (first pass 3.6/10 on blocked
    screenshots): study panel is now full-screen on phone (was a 190px
    strip), sync map sticky and visible while reading, PDF viewer no
    longer auto-fullscreens over the sync/titles on phone, 904px
    horizontal overflow fixed (grid minmax(0,1fr)), English button no
    longer wraps. Re-evaluation requested before presentation.
