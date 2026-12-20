# APEX v5.234 — Anatomy fullscreen rebuild (design 0 -> fix)

1. **Root cause**: GLSL `float ghost = bool` + `motAct` precision mismatch broke program linking — model drew zero pixels. Fixed; shader errors now logged; pixel-verified.
2. Fullscreen anatomy (100dvh), app chrome + all floaters hidden, exit chip.
3. Studio navy backdrop; camera fit with overlay insets (head/feet visible).
4. Panels = bottom sheets with own scroll; card above bars; cube fully visible.
5. Spotter/Occlusion = on-demand sheet, never squeezes model; atomic reset (timer/name/station), grade advances.
6. null/undefined display guard (lt + DOM scrubber).
7. Jaw joint: keywords + auto-open skull pack fallback.
8. Quiz isolated to current system, same-group distractors (no layer contamination).
9. Search counter includes cross-system hits; quality labels Arabic; date input LTR.
10. Blood journey bottom sheet over visible model; capture never hangs disabled; lymph/skin labelled "⚠ 3 only".

Tests: anatomy-v5234 phone e2e 390x844 PASS (stage 844/844, pixels >20k, jaw selects, quiz clean, zero errors). Internal screenshot inspected.
Honest limit: Fariss real-phone rating is the gate; no 10/10 claimed.
