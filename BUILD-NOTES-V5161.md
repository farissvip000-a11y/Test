# APEX v5.161 — ten-item bundle (Fariss rule: >=10 fixes/additions per release)
1. .apkg zip-bomb caps: entry count, per-entry and total uncompressed size.
2. .apkg resource caps: collection DB 64MB, 100k notes/cards ceiling.
3. .apkg media budget: 128MB total, SVG media rejected for safety.
4. .apkg active-content strip before storage: script/iframe/object/embed/
   form/link/meta/base, on* handlers, javascript: URLs.
5. .apkg data-URI images allowlisted (png/jpeg/gif/webp, size-capped);
   other data: URIs dropped.
6. .apkg crash fix: malformed %-encoding in image names no longer aborts
   the whole import; field/tag/deck-name length caps added.
7. .apkg import preview: counts, duplicates skipped and warnings shown
   with explicit confirmation before any write.
8. Slide presenter mode (Studio): outline -> fullscreen stage, next-slide
   preview, presenter notes, timer, progress, keyboard navigation.
9. Editable transcript timestamps: parse [mm:ss], edit per segment,
   monotonic-order validation, corrected export + copy.
10. Spotter grade buttons Arabic (من جديد/صعب/جيد/سهل) instead of English.
- Tests: tests/bundle-v5161.test.mjs (4); regression 45 pass; headless
  Chromium screenshot, zero console errors.
