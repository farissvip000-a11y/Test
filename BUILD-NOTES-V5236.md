# APEX v5.236 — weak systems, female path, honest downloads, list>400, display tools

Twelve documented items (strict-eval 6.8/10 + Astra comparison priorities):
1. **Lymphatic deep study**: 5 stations (route, thoracic/right ducts, node groups, spleen, thymus) with traps; declared limit — 3D has only spleen+thymus (3 elements), nodes/vessels taught as text, real inguinal nodes highlighted from lower-exact.
2. **Skin deep study**: 5 stations (layers, functions, glands/hair, receptors, dermatomes); declared surface-only model (3 elements).
3. **Joints deep study**: 5 stations (classification, synovial interior, knee cruciates/menisci, types, movements); real ACL/meniscus highlighted from lower-exact; declared general-section limit (35).
4. **Female coverage path**: 5 stations (uterus, ovaries/tubes, ligaments/uterine artery, breast, female pelvis) jumping to real HRA parts; declared 62 elements, not a complete body, light pack ≈0.31MB.
5. **Coverage truth fixed**: coverage.json was stale (2400 elements, "male only", "no female organs", "no cruciates/menisci"). Now 2462 elements, female-hra row (62/37 base), corrected joints/lymph/skin notes and 5 honest gaps.
6. **Honest downloads**: stated size = bytes actually fetched (LOD1+full; female light-only), "downloaded" only when every file cached, partial shown n/m with "complete download", per-file progress, failures toasted (were silent), device total + browser storage estimate, autosave/lazy explanation.
7. **List beyond 400**: parts list no longer dead-ends at 400 — header "showing X / N", "show 400 more" paging (verified 400→800 of 858 vessels), page resets on new search.
8. **Transparency**: opacity slider step 30%→5%; display-tools presets 15/40/70/100% for the current layer; preferences survive LOD-upgrade viewer restarts (previously reset silently).
9. **Explode surfaced**: display-tools sheet with slider + 0/50/100 presets and % readout, smooth animation, labels/tapping follow exploded parts; saved preference re-applied after viewer restart.
10. **Type-the-name fixed**: targets restricted to current layer (was cross-layer contamination), concept names accepted (ar/en), hint button (first letter + part-of chain, half points), weak parts return with 50% bias.
11. **Blood components deepened**: CBC interpretation trainer — 6 cases (iron vs B12, bacterial vs viral, platelets, secondary polycythemia, RDW vs thalassemia) with explanations, saved score, indices + hemostasis summary.
12. **Inside organs expanded + visual polish/labels**: brain, gut, eye, bone/muscle (3 stations each, declared microscopic limits, real 3D jumps); label pills readable (ellipsis, selected bilingual-width), 44px list rows/chips, focus-visible outlines, display slider styling. Arabic/English only; progress autosaved; SW core adds v5236 shell + coverage/manifest for offline honesty.

Tests: `tests/v5236.test.mjs` phone e2e 390x844 PASS (spleen/ACL/uterus selected in 3D, CBC saved, explode 0.5, opacity 40%, labels visible, list 400→800/858, downloads MB + female light-only, coverage 2462/62, type-game same-layer + hint + concept accepted, no overflow, zero browser errors). Regression `tests/v5235.test.mjs` PASS. Screenshot inspected internally (not sent to Fariss).

## Comparison session (APEX v5.236 vs Astra, these features)
Based on the 2026-12-20 first-hand Astra evaluation + strict eval already on record (not re-tested tonight — labelled honestly; last comparison APEX 21 / Astra 4 / tie 7):
- Weak-system honesty (declared 3-element lymph/skin with deep Arabic study): APEX ahead on transparency; Astra model completeness for lymph/skin still ahead where it has geometry.
- Female real parts + path in Arabic: APEX ahead for Fariss; not a complete female body — not claimed.
- Honest download sizes/partial state + offline autosave: APEX ahead (Astra no practical offline per eval).
- List completeness, explode/transparency/labels surfacing: gap narrowed; Astra general visual polish/first impression still ahead — not claimed otherwise.
- CBC trainer + inside-organs in Arabic with traps: APEX ahead for a medical student.

Honest limit: Fariss real-phone rating is the gate; no 10/10 claimed. Update online first (autosave), then test offline.
