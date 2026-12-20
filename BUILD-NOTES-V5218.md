# APEX v5.218 — Red-team/research/designer fixes (2026-12-20)

Meeting reports received in full: red team (privacy not 10/10),
research/anatomy (data clean, display flaws), lead designer 5.6/10.
This release implements their fixes; designer re-evaluation pending
before final presentation to Fariss.

1. Prefix exclusion `apex.lower.privateSheet.*` in all backup paths
   (collect / replace-drop / restore-write), replacing the fragile
   enumerated key list the red team caught missing titles at first.
2. Viewer derivatives excluded: stats records keyed by the private doc
   id (OCR verbatim text, ink, sheets, rotation) are filtered out of
   full backups and purged on private-sheet delete.
3. Private Blob flagged `private:true` at save; backup blob collection
   explicitly filters private blobs, not just unreferenced ones.
4. Replace-restore preserves the private sheet Blob (metadata already
   survived; the file itself no longer gets wiped by clearStore).
5. Highlight→card/question conversion from the private sheet now warns
   explicitly that text leaves privacy into cards/backups/exports.
6. Sync counts labelled by unit (actual/proxy links vs absent lessons);
   proxy wording no longer claims "exact part".
7. Highlight unhides parts (visible=true) so a hidden/isolated part
   actually shows; layer switching remaps highlight by part name.
8. Technical ids (FJ/elementId) removed from student-facing toast and
   sync explanation; status shown in plain Arabic/English.
9. Sheet layout: titles index below the viewer, compact sticky sync
   map, compact PDF toolbar (wide page input, no vertical letter
   break), tools strip hidden in private sheet, safe bottom padding
   so floating buttons do not cover content.
10. Anatomy toolbar is one horizontal scroll row; the 3D stage and the
    highlighted structure are visible immediately after tapping a term
    (verified in headless screenshot: hip bones highlighted).
11. lower-limb.json internal version aligned to 5.218.
12. Tests: private-sheet 57/57, measurement gate 10/10 (strengthened
    privacy criteria), lower-limb 1792/1792, backup 3/3, headless e2e
    import→titles→sync→highlight→delete OK.

Honest limits: designer unanimity (10/10) not yet granted; Fariss's
phone test with the real 139-page file remains final proof.
