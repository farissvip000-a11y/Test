# APEX v5.212 — leadership decision: 25-word rule abolished as splitter
1. MAX_SLIDE_WORDS 25 -> 70 soft budget.
2. Adaptive budget floor 70 for every mode.
3. Universal default cap in normalizeDeck (words/80, 8..60) even with no target.
4. Count cap is the law; word count never creates hundreds of slides.
5. Overflow preserved in speaker notes / optional appendix (v5.211).
6. Verbatim remains capped, no semantic dedupe.
7. Warning text renamed flexible budget, no 25-word claim.
8. Meeting documented in goal files.
9. Regression: 245-slide sources in verbatim/auto/exact modes.
10. Version/cache bump 5.212.
11. Exact-count and dedupe paths unchanged.
12. Visual gate still flags long bullets/small font.
