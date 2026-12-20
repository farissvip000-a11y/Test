# APEX v5.235 — muscles/Hill, blood journey, components, inside organs, design

Ten documented items:
1. **Synergists visible**: orange tint in the fragment shader (was bulge-only, no colour), roster named in the motion output (e.g. knee extension → tensor fasciae latae), antagonist named in blue.
2. **Contralateral limb fixed**: role muscles on the opposite side previously received rotation weight and moved; now weight and role are zero off-side.
3. **Hill direction corrected**: extension moves (knee/elbow) now shorten the agonist as joint angle falls — fiber length and fiber velocity are direction-aware (was inverted, eccentric force during concentric extension).
4. **Hill passive force**: parallel-elastic exponential force when stretched past optimal length; total force = active a·fL·fV + passive, shown in the output with fL/fV/passive/total.
5. **Collapsible panel**: studio panel + tool bar collapse to one tools row; collapsed by default on phone (≤480px), preference autosaved; 44px targets, aria-expanded.
6. **Framing**: fit distance accounts for nav/bar/studio overlay insets (head/feet never cropped); one-tap «⛶ تأطير النموذج» frame-all; motion camera pulled back on phone; card sits above exit/spotter row (no overlap, screenshot-inspected).
7. **Full blood journey**: 6 stations heart (right) → lungs → left heart/aorta → arteries/arterioles → capillaries → veins, each with numbers (SaO2 75→98%, PaO2 40→100, RV 25/5, aorta 120/80, CO ≈5 L/min), exam trap, progress bar/dots/play, real 3D part selected per station; capillaries/alveoli declared below model scale.
8. **Blood components**: plasma 55% / RBC 44% / WBC 0.7% / platelets 0.3% tube visual, counts, Hb ranges, lifespans, WBC differential, trap per component, self-test quiz with autosaved score.
9. **Inside organs + kidney function**: kidney 5 steps (GFR ≈125 mL/min ≈180 L/day, PCT ≈65%, loop of Henle, ADH/aldosterone, endocrine roles) with the real kidney selected in 3D; heart conduction, lung V/Q/surfactant, liver dual supply; microscopic structures declared, never faked.
10. **Design/autosave/ar-en**: glass bottom sheets with own scroll and safe areas, focus-visible, reduced-motion; interface Arabic/English only; progress autosaved on device; SW core now also autosaves heart/respiratory/urinary/digestive/arm-muscle LOD1 packs in idle after first download, so journey/organs work offline with no extra step.

Tests: `tests/v5235.test.mjs` phone e2e 390x844 PASS (model bright pixels 15079, panel collapsed default + toggle, frameAll == fitDist 3.740, 6 journey stations in order + autosaved, RBC 120 days, kidney GFR numbers + kidney selected in 3D, Hill direction/curves/passive, synergist roster, no horizontal overflow, zero browser errors). Regression `tests/anatomy-v5234.test.mjs` PASS. Screenshot inspected internally (not sent to Fariss).

## Comparison session (APEX v5.235 vs Astra, these features)
Based on the 2026-12-20 first-hand Astra evaluation already on record (not re-tested tonight — labelled honestly):
- Muscle synergist/antagonist roles + Hill force model: APEX ahead (Astra interaction strong, explanation shallow per that eval).
- Blood journey with Arabic numbers/traps + reference chapters: APEX ahead for Fariss; Astra general product polish still ahead.
- Blood components / kidney function in Arabic with declared model limits: APEX ahead; Astra deep terms not Arabized per that eval.
- Offline after first download + autosave: APEX ahead (Astra no practical offline per that eval).
- General visual polish/first-impression: Astra still ahead — not claimed otherwise.

Honest limit: Fariss real-phone rating is the gate; no 10/10 claimed. Publish status: see EVENT-REPORT-V5235.md.
