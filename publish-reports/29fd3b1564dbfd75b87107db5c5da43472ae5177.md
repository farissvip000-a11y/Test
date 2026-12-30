# APEX search/card/type root fixes — 2026-12-30 (trial, DEVICE UNVERIFIED)
Build 10.20261230.19, Test only. Live browser on .16 confirmed Fariss: search gave
no suggestions, HBD button covered, card overlapped/clipped, muscles
typed «ضلع». Causes: studio made .an-list static in-flow (suggestions
buried under stage), panel absolute over card, /rib|costa/ matched
sternocostal. Fixes: suggestions fixed overlay z90 below search,
one sheet at a time (prev build), HBD link sticky full-width 48px,
rib regex word-boundary + muscle-layer type عضلة wins. Move button
«حرّك العضلة» plays selected muscle immediately (build .17).
Test search-card 5/5. Same-step browser retest required by parent;
Fariss device verdict pending, no success claimed.
