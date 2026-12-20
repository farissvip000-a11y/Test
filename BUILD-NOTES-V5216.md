# APEX v5.216 — Private verbatim sheet + term-level anatomy sync (2026-12-20)

Fariss chose verbatim (نقل حرفي). The book is NOT published: the student
imports his own PDF on his device; everything below runs locally.

1. Private import card in Lower Limb index and inside every lesson:
   choose Sameh Doss PDF from the phone once (`application/pdf` picker).
2. Local validation before saving: 200MB cap, `%PDF-` magic check,
   PDF.js opens the file on-device and counts pages; password-protected
   or corrupt PDFs are rejected with a clear Arabic/English message.
3. Device-only storage: PDF Blob in the browser IndexedDB `blobs`
   store, metadata/highlights in localStorage; never added as a library
   document, never uploaded, published, sent to AI, or included in
   backups (explicitly excluded from backup collect/restore/delete).
4. Persistent-storage request (`navigator.storage.persist()`) so the
   browser is less likely to evict the private copy.
5. Verbatim viewer: existing PDF viewer shows the student's file as-is
   in original page order without abridgement; last page remembered,
   highlights saved locally, viewer disposed on exit.
6. Page sync: every sheet page 3–134 maps via the coverage register to
   its lesson(s); cover/index/appendix pages are labelled as outside
   the lessons. Lesson opens the sheet at its first page; sheet page
   opens its lesson(s).
7. Term-level sync: each page and each lesson lists its anatomical
   terms as chips matched to BodyParts3D by exact elementId/FMA only —
   no substring or first-match guessing.
8. Honest status per term, declared in the UI with counts per page:
   actual = the structure itself (253 links), proxy = nearest loaded
   stand-in, explicitly "not the structure itself" (59), absent = no
   model exists, disabled chip, text only (4 lessons). Nothing invented.
9. Tap a term → only that structure (all its element ids, both sides)
   is highlighted and camera-framed in 3D; the name still appears only
   after the student taps the part itself.
10. Cross-pack sync: a term whose structure lives in another pack
    (muscles/vessels/joints/nervous) switches pack and highlights on
    arrival via a pending-structure handoff.
11. Reverse sync: tapping a 3D part shows its Lower Limb lesson and,
    when the private sheet is imported, an "open sheet at page N"
    button — device text ↔ anatomy in both directions.
12. Replace/delete/recovery: replace file from phone (old Blob removed
    after the new save), delete private copy with confirmation
    (original file outside APEX unaffected), missing-Blob recovery
    clears metadata and offers re-import.
13. Critical fix found by headless testing: v5.215 had lost the anatomy
    toolbar/stage assembly line, leaving anatomy blank after load and
    the Lower Limb button unreachable; restored with lowerBtn in place.
14. Local consistency: explanation, 284 questions, 284 cards, tables,
    progress/mastery, search, and the private sheet all work on-device;
    lessons remain original rephrasing, the sheet remains the student's
    own verbatim copy — the two are labelled as such everywhere.
15. Tests: tests/private-sheet-v5216.test.mjs 39/39; lower-limb
    1792/1792; backup/CSP/SRI 3/3; 16 inline scripts syntax-clean.
    Headless Chromium (CDP + fetch interception) end-to-end: boot →
    anatomy toolbar → Lower Limb → import 5-page PDF → verbatim viewer
    → page 3 sync chip (hip bone, actual) → tap term → 2 parts
    highlighted, panel closed → delete → metadata gone. No app
    exceptions.
16. Cache/version bump v5.216 across shell, service worker
    (apex-27-v5.216), and lower-limb.json.

Honest limits: proven headlessly, not yet on Fariss's phone; his
real-device test with the actual 139-page Sameh Doss PDF is the final
proof. Proxy/absent structures are declared, never disguised.
