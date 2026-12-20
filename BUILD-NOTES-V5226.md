# APEX v5.226 — Anatomy Studio: beat Astra everywhere (Fariss order)

Goal: surpass Astra's human-body-3d (rated 8/10 interactive, 6.5/10 medical
reference in our hands-on test) on every axis, keeping APEX's verbatim local
reference + offline + deep Arabic.

10 items:
1. Ghosting + camera fly-to by default on every part choice/search/label tap.
2. Fuzzy search Arabic/English/Latin (exact > prefix > subsequence >
   edit-distance): "kidny" finds kidney — Astra returns no results.
3. Explode slider kept + per-layer opacity slider (shader states 6/7/8).
4. Peel-layer + restore-layers buttons (consistent state, unlike Astra).
5. Axial section plane with level slider, clipped in render AND picking pass.
6. Zoom-tier smart labels (far = few large, near = more) + orientation compass.
7. Deep part card: spatial neighbours (clickable), system/side/FMA, source
   attribution, lower-limb lesson + verbatim sheet page link, quiz-on-it.
8. Type-the-name game (ar/en, fuzzy-graded, +100, autosaved score, offline).
9. Guided lesson (5 largest visible structures, prev/next, ends in quiz) +
   patient-case game from lesson clinical/trap sections, linked to lesson
   and private verbatim sheet page.
10. Version v5.226 everywhere; tests/anatomy-studio-v5226 23/23 (fuzzy unit
    tests run the shipped functions); phone e2e 390x844 PASS (290 parts,
    fuzzy kidny=2 hits, neighbours, clip, opacity, explode, all games open,
    zero browser errors).

Honest limits: no male/female switch (BodyParts3D is one male model; no
licensed female pack in repo — not faked); Fariss real-phone test is final
proof; no 10/10 claimed; human medical review pending.
