# APEX v5.159 — image occlusion + cloze from highlights (night cycle 2)
- Image Occlusion inside Anatomy: load last BodyParts3D 3D snapshot
  (`__apexLast3dSnapshot`) or a local image, downscale to <=900px JPEG,
  drag mask rectangles, label each, save FSRS card to «إخفاء الصور».
  Masks are SVG rects (survive the review sanitizer, which strips inline
  styles); labels never leak on the front; back reveals + CC BY 4.0
  attribution; dedupe; oversized/bad images rejected.
- Cloze from highlights inside Brain: deterministic no-AI proposal
  (values+units, quoted/Latin terms, definitions, key words), editable
  preview, saved as referenced cloze cards (hlId/doc/page) in «تظليلات»,
  dedupe. Builds on the existing manual highlight->cloze flow.
- Visual check found/fixed a broken-image icon (hidden img vs CSS display).
- Tests: tests/occlusion-cloze-v5159.test.mjs (5); regression 41 pass;
  headless Chromium screenshots (anatomy + brain), zero console errors.
