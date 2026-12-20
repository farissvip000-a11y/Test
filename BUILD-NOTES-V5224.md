# APEX v5.224 — deputy gates treatment (Fariss order after deputy 5.5/10)

Deputy rated anatomy feature 5.5/10 on evidence, not execution. Treatment = evidence + honest re-grading + gaps fixed. No 10/10 claimed.

10 items:
1. Page-by-page matching report `anatomy/lower-page-audit.json` (139 pages, metadata only: chars/words/hash/lessons/status; no book text in repo) + generator `tools/build-lower-page-audit.py`. Covered printed pp.3–134, zero uncovered content pages, image-only pp.1+139.
2. In-app audit button in sheet ⋯: summary + current page row (chars, lessons, hash), cached offline.
3. Semantic audit of 138/142: referential integrity 385/385 pieces in names+GLB, but count overstated — honest recount **133 actual / 8 proxy / 1 absent**.
4. Fixed wrong mapping 13.11 fibular artery→vein: now declared proxy (artery has no licensed mesh).
5. Removed 3 veins from artery lesson 13.4; added exact circumflex arteries to 13.3; partial gaps declared (obturator/profunda trunk absent).
6. Added available-but-unused exact structures: crural fascia (10.1), dorsal venous arch (14.1), all toe phalanges (1.21).
7. Re-graded named-structure-no-mesh lessons to proxy: 2.4, 3.7, 6.4, 6.5 (plus 13.11).
8. Offline core now includes lower-limb/audit/page-audit JSON + muscles-leg/cardio/joints/nervous LOD1 sync packs.
9. SW: anatomy JSON network-first with cache fallback (was cache-first forever = stale data); models stay cache-first.
10. Sheet place/fidelity saves show autosave pill; semantic guard test (no artery lesson links vein as actual) + deputy-gates tests 11/11; phone e2e split-sheet PASS.

Honest limits: Fariss real phone + real 139-page file still the final proof; proxy/absent remain declared, not hidden; human medical review still pending.
Extra audit fixes: lymphatic/skin LOD1 in offline core; cover page cancels pending sync; setLayer LOD1 fallback; sheet view persists across kill/reload; same-book re-import preserves lastPage; fidelity char-count method labelled (pdftotext vs pdf.js).
