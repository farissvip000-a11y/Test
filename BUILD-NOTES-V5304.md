# BUILD NOTES v5.304 — PPT Studio form layout device fix (trial, DEVICE UNVERIFIED)
Base: v5.303 (b0d2584). Fariss device screenshots: creation form was one long
column, advanced fields filled the screen, checkbox labels wrapped below boxes.
Fix: basics (source/count/language/professional/generate) on first screen,
advanced collapsed by default (template/theme/font/provider/pages/images/
anatomy inside), every checkbox glued beside its RTL/LTR text, phone 2-column
basics, tablet wide modal, sticky actions, stale v5.298 label removed.
SW_VERSION 5.304, apex-ai/apex-ppt-studio tags v5.304, APP_VERSION 5.304,
precache regenerated (115 entries). Anatomy hashes unchanged (cache reused),
no DB/schema change (user data preserved).
Evidence: tests/ppt-studio-v5298.test.mjs 60 PASS / 1 FAIL (embedded audio
actually plays — headless; all v5.304 device layout checks PASS at 390/834/320).
Update download ≈0.27 MB gz (changed precache entries + SW).
DEVICE UNVERIFIED: Fariss phone rating gates acceptance.
