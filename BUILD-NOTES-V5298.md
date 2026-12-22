# APEX v5.298 — PPT Studio Unified R2 (trial)

Base: live v5.297 (mindmap R2). **DEVICE UNVERIFIED** — Fariss has not tested
this build on his phone. No 10/10 claim. Trial until he rates it.

## Implemented

### One entry — PPT Studio
- Visible card on AI home: «PPT Studio — إنشاء وتحرير العروض» with
  «إنشاء عرض جديد» and «فتح محفوظ / متابعة التحرير». Not buried in collapsed
  AI tools. Old buried topic card removed (no duplicate entry).
- Library file action renamed «PPT Studio — شرائح من هذا الملف», routes into
  the same studio with the source preselected.
- Studio home: create from topic/file, blank deck (manual, offline),
  continue-editing drafts (continue/delete with confirm), library PPTX list
  (open reader / slides from this file).

### Creation form
- Essentials visible: source, topic, slide count, language, template, design,
  font size (85–180%, saved preference), generate.
- Advanced collapsed by default: provider/API, page range, extra instructions,
  verbatim, appendix, copy source images (+method/pages), logo, anatomy
  slide topic/angle, 3D screenshot.
- Anatomy topic/angle fields hidden until the anatomy checkbox is on.
- Progress + cancel only while generating (patch fix kept); duplicate submit
  guarded; failure restores the form; no field discarded basic↔advanced;
  API secrets never written into exports/metadata (tested).

### Professional mode (Fariss 2026-12-22 20:40 «لو عايز ابيكس يعمل ppt زي دي»)
Toggle «⭐ وضع احترافي (معيار الاجتماع)» in the form. When on it sets:
bilingual EN+AR, verbatim ON for file sources (EN literal, AR under it),
copy source images ON, template F (source-scene image generated per slide by
the writer, text over a clean area), font ≥145%, and bold body text applied
to every slide in the preview editor (editable, per-slide toggle in
advanced typography; exported as real `b="1"` runs — tested in PPTX XML).
**Honest limit:** there is NO AI photo-generation provider/key inside APEX
(Fariss declined an in-app image generator; his Gemini key is dead at
Google). So per-slide images are: copied source pictures when the source
file has them, otherwise the writer's generated source-scene image per
slide — professional layout, not AI photographs like NotebookLM's. The gap
is stated in-app when the toggle is switched on, never claimed otherwise.
Steps for Fariss: AI → PPT Studio → إنشاء عرض جديد → اختر الملف المصدر →
فعّل «وضع احترافي» → ولّد الشرائح → عدّل العنوان/النص/الخط في المعاينة →
تنزيل PPTX أو حفظ في المكتبة. Export works offline after generation.

### Real editor (preview = workspace, lazy module `apex-ppt-studio.js`)
- Select slide (chips + keep-checkbox), edit title AND body, speaker notes,
  add, duplicate, delete with confirm (last-slide guard), reorder up/down,
  undo/redo (50 snapshots), save draft, visual 16:9 preview.
- Font: global 85–180% persisted, A−/A+ with % shown; per-slide override
  70–160%; title and body independently adjustable; applied without
  regenerating and written into the exported PPTX (run sizes scaled,
  alignment, colors, bold). Overflow shows a warning badge + text instead
  of silent clipping.
- Advanced typography panel: alignment, body/title color, hierarchy sliders,
  bold toggle. Existing fonts only, no new library.
- Body editing maps per layout (title/keypoint/bilingual/steps/terms/
  compare/table/image/default) and preserves other fields.
- User-edited decks bypass generated-deck regrouping/dedupe/caps in
  `normalizeDeck` (`opts.userEdited`): edited/duplicated slides are never
  silently merged, split, or moved to notes. Generated decks keep all gates.

### Slide reader — 2 rows, no duplicates
- Row 1: prev, slide input, next, zoom-out, zoom %, zoom-in, fit (ملاءمة).
- Row 2 (default exactly 5): مصغرات، ملاحظات، قلم، بحث، المزيد ▾.
- More menu: AI explain, my notes (count), reading timer, note sheet,
  present, rotate slide, rotate all, reset slide, reset all, OCR, anatomy
  (single instance), motion toggle, download, hide tools, fullscreen
  (label switches to «✕ خروج من ملء الشاشة»), customize buttons.
- Pen/notes ×2 and anatomy ×2 duplicates removed (anatomy overlay no longer
  injects its bar into the PPT reader; PDF reader unchanged).
- Every toolbar button has aria-label/title; slide dominant at 390px.

### Button customization (Fariss condition 20:24)
- Customize sheet: hide/show each button, reorder with ↑/↓, pin favorites
  (pinned More items move into row 2), focus mode (hides floating buttons),
  reset-to-default one tap. Essential prev/next/more can never be hidden.
- Preferences saved per player in localStorage
  (`apex-btn-prefs:ppt-reader`), survive reload/update; structure reusable
  for other players (`ApexPptStudio.loadButtonPrefs/openButtonCustomizer`).

### Embedded media — «كل شئ حرفيا موجود في الشرائح» (20:32)
Root-cause fix: real PPTX puts `a:videoFile`/`a:audioFile`/`p14:media`
inside `p:nvPr`; the old reader searched only direct children of `p:pic`,
so embedded media was effectively never found.
- Supported: embedded audio + video (browser-playable codecs) with a clear
  in-slide play button, bytes unpacked from the PPTX zip on press (offline),
  native controls; poster image; GIF (animated); external hyperlinks (real
  `<a>`); internal slide-jump hyperlinks; speaker notes.
- Labelled, never silent: missing embedded file, unplayable codec
  (e.g. wmv/avi), OLE objects without preview, unsupported image format —
  all render a ⚠ placeholder. External media opens as a link (needs net).
- Media pauses when navigating away from its slide.

### Animations/transitions — «حركة برضو» (20:33)
- Slide transitions played via WAAPI with the file's duration:
  fade/dissolve, push/cover/pull/wipe (translate), split (clip),
  circle/diamond/plus/wedge (clip circle), zoom (scale) — approximations.
- Entrance animations play as sequential fade+rise groups with file duration.
- Unsupported transition types (e.g. blinds) show as fade + labelled badge;
  emphasis/motion-path animations are counted and labelled, not played.
- Toggle in More menu («الحركات والانتقالات»), persisted
  (`apex-ppt-motion`); animations stop on navigation/toggle-off/destroy.
- Present mode keeps entr/exit steps; exit button labelled «✕ إنهاء».

### Offline / data safety
- Drafts in localStorage (max 30; image data stripped on save, meta kept —
  known limit: draft reopen loses embedded picture bytes).
- Open/edit/save/reopen/export offline (tested with network emulated off).
- Saving to library or over a draft with the same name asks first; a new
  copy is added, the old file is never silently overwritten.
- Library records/notes/annotations untouched; mindmap + anatomy regression
  suites pass (below). Anatomy/living caches and SW handshake untouched
  (`ANATOMY_CACHE='apex-anatomy-bp3d-v2'`, `LIVING_KEEP` unchanged).

## Automated / browser-verified (headless Chromium 390×844)
- `tests/ppt-studio-v5298.test.mjs`: **53 PASS / 0 FAIL**, zero new console
  errors. Covers entry, form basic/advanced + conditional anatomy,
  professional toggle, editor add/title+body edit/duplicate/reorder/
  delete-confirm/undo/redo, font persist + % + overflow warning, offline
  draft save/list/reopen, bold toggle, export download + saved PPTX unzip/XML
  (edited title/body present, `b="1"` bold runs, no API secret), reader
  exactly 2 rows + composition + no duplicates + accessible names, embedded
  video/audio play buttons + **actually playing** offline, GIF, hyperlink,
  speaker notes, More menu contents, slide-2 transition/entrance animation
  running, slide-3 unsupported transition + OLE labelled, motion toggle off
  persisted + no animation after navigation, button hide/pin/reorder/focus/
  persist-after-reload/reset.
  Fixture PPTX is generated in-test with real embedded WebM video, WAV
  audio, GIF, poster, hyperlink, notes, fade transition + entrance
  animation, blinds transition, OLE object.
- `tests/mindmap-r2-v5297.test.mjs`: **59 PASS / 0 FAIL** (regression).
- `tests/anatomy-studio-phone-e2e.mjs`: **PASS** 390×844 (smoke).
- `tests/v5290-ppt.test.mjs`: FAILS identically on the v5.297 base
  (stale assumption: JSZip inline in index.html; it lives in
  `apex-vendor.js` now) — pre-existing, not a regression of this build.

## Sizes (raw / gzip-9, before → after)
| file | before | after |
|---|---|---|
| index.html | 118959 / 34698 | 118959 / 34704 |
| apex-ai.js | 346863 / 107967 | 360054 / 112022 |
| apex-library.js | 499385 / 150403 | 517293 / 155355 |
| apex-pptx.js | 286565 / 182863 | 288307 / 183460 |
| apex-studio.js | 209558 / 62270 | 209852 / 62391 |
| apex-anatomy-overlay.js | 70907 / 21242 | 71152 / 21344 |
| apex-ppt-studio.js | — (new, lazy) | 27758 / 8494 |
| service-worker.js | 35624 / 12943 | 35749 / 12985 |
| precache-manifest.json | 15614 / 6448 | 18462 / 6530 |
| scripts/gen-precache.mjs | 5626 / 2129 | 5925 / 2210 |

- Update download (changed precached files + SW, gzip): **≈577 KiB**.
  Anatomy cache survives; only the small shell is replaced.
- Initial bundle increase: entry/form/reader code lives in already-critical
  files (+~9.0 KiB gzip across index/ai/library). The editor module
  (8.5 KiB gzip) is lazy-loaded on first use and precache-optional — honest
  nonzero, not claimed as zero. No new libraries.
- Precache regenerated with `scripts/gen-precache.mjs` (its stale lists were
  updated to the current manifest first): 113 entries, all hashes verified,
  only `./apex-ppt-studio.js` added, none removed, anatomy entries identical.

## Known limits
- DEVICE UNVERIFIED: real phone (touch, performance, codecs, fullscreen)
  not tested. Headless Chromium only.
- Professional mode images are source pictures or generated source-scenes,
  not AI photographs (no image provider/key in APEX — see above).
- Draft save strips embedded image data (meta kept); reopening a draft may
  lose picture bytes. Library-saved PPTX keeps everything.
- Motion is approximation: entrance = fade+rise regardless of preset;
  emphasis/motion-path labelled, not played; exotic transitions fade+label.
- Media codecs limited to what the phone browser can play; others labelled.
- Editor module is precache-optional: first open needs one successful fetch
  (the update download includes it); after that it is offline.
- `APP_VERSION` in `apex-study.js` is still stale at 5.290 (pre-existing;
  not bumped to avoid adding ~317 KB to the update). Studio form shows
  v5.298. Fix in a round that already touches apex-study.js.
- Reader tools start hidden on phones (existing behavior); «أدوات PPT ▾»
  shows the 2 rows.

## What Fariss should test / rate on his phone
1. Update to v5.298, open AI → PPT Studio card visible without digging.
2. Create from a lecture file with «وضع احترافي» on; rate the slides vs the
   meeting standard (image per slide, EN verbatim + AR under, bold text).
3. Edit a slide title + body, change font A−/A+, per-slide font, undo/redo,
   download PPTX and open it in another app.
4. Open a PPTX with embedded video/audio: play inside the slide, offline.
5. Watch a deck with transitions/animations; toggle motion off in More.
6. Customize reader buttons (hide/pin/reorder/focus/reset), reload, confirm
   prefs survived. Rate buttons distraction.
7. Confirm mindmap + anatomy still fine, offline open still works.
