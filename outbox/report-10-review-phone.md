# APEX version 10 — review screen phone + floaters + link (trial, DEVICE UNVERIFIED)

Fariss: «وعاين شاشة مراجعة بحجم الهاتف» + hide floating buttons + Muse link retry.
- Review (flashcards/review) literal Chromium phone 390/360/320/landscape, light+dark, seeded long cards: before 65 issues (split float covered back 88%, rate buttons off-screen right, list buttons off-screen left, Muse pill over show-answer); after fix 40/40 clean, covered/outside/clipped/overlap/textClip/numOut = 0.
- Fixes: apex-ui-v5419.css section 13 (min-width/max-width guards, card overflow-wrap, crumbs flex, hide Muse pill + split float on review, compact landscape), apex-core.js split button slot = .crumbs.
- Merged with floating-button hiding and Muse link fixes already in tree.
- Precache regenerated 147 entries, gate PASS. SW_VERSION '10'.
