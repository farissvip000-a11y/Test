# APEX 27 — Design System Implementation Report (round 1)

Date: 2026-12-19 · Spec: `CHATGPT-APEX-DESIGN-PROMPT.md` · Audit: `DESIGN-AUDIT.md`
Verification: headless Chromium (430×920) CDP DOM audit + functional smoke
(`/tmp/apex-design-audit.mjs`, `/tmp/apex-width-run.mjs`) — **99/99 checks pass after fixes,
0 console errors, 0 exceptions** in the final runs. Screenshots: `eval-screenshots/round2/design-before-*.png`
(15) and `design-after-*.png` (23, incl. dark home/library/exams/settings, create sheet, submit confirm, RUN setup).
Machine-readable audit: `eval-screenshots/round2/design-after-audit.json`.

## What was built

- **`apex-design.css`** (19.7 KB, new): full token system + component overrides, loaded last in `<head>`;
  tokens mirrored in `index.html :root` for first paint; added to service-worker `FILES`.
  - Palette: Primary `#6948CC`, Hover `#5838B5`, Navy `#25334A`, Success `#16A68A`, Warning `#E7A23B`,
    Danger `#D9535D`, Background `#F5F6FA`, Surface `#FFFFFF`, Border `#E3E7EF` + dark counterparts.
  - AA derivatives where the raw spec value fails WCAG 2.2 AA for text (measured): secondary text
    `#78859A` = 3.74:1 → text uses `#5F6E84` = 5.19:1; white on spec success = 3.06:1 → success buttons
    use `#0E7C66` = 5.13:1; white on spec danger = 3.9:1 → `#C23B47` = 5.24:1. Spec values remain as
    indicator tokens. White on primary = 6.18:1, navy on bg = 11.78:1, dark text2 = 7.84:1.
  - Type: local stack `"IBM Plex Sans Arabic","Noto Sans Arabic",system-ui` (no webfont download —
    offline-safe); base 15.5px, card titles 18px, page titles 26px. Spacing 4/8/12/16/24/32, radius 12–18.
  - Buttons: Primary 50px, Secondary 48–50px, Tertiary/Text, IconButton 48×48, Danger, SegmentedControl,
    OverflowMenu, loading spinner (`.is-loading`), disabled state. Transitions 150–190ms; card flip 190ms;
    `prefers-reduced-motion` disables animation/transitions. No heavy gradients added (hero/countdown flattened).
- **`js/components/ui.js`**: new shared components for all sections (incl. whiteboard agent):
  `overflowMenu`, `bottomSheet`, `segmented`, `sectionHeader`, `searchField`, `skeleton`, `errorState`,
  `guardAsync` (double-tap prevention + loading state wired into `btn()` and modal actions).
- Button law is machine-checkable: page/work-area primaries carry `data-primary`; the DOM audit asserts
  exactly one per audited screen (exam cards: one per card work-area + one header primary).

## Per-section compliance vs prompt acceptance criteria

### P0 — Home + navigation
- Next step clear in <5s: hero primary is now context-aware — «تابع الدراسة» (opens last document) →
  «ابدأ المراجعة» (due cards) → «ابدأ التركيز»; hero subline names the document/due count. **Met** (smoke: primary navigates to the document).
- One primary per area; secondaries grouped: hero secondaries = مراجعة الآن + عرض الخطة (ghosts);
  quick-pomodoro 25/15/50 became one segmented group; continue-card «فتح» demoted to secondary,
  «ابدأ جلسة دراسة» tertiary; exam-countdown «إضافة موعد امتحان» demoted to secondary. **Met**.
- Indicators limited: briefing chips + 3 progress rings above the fold; detail cards below. **Met**.
- Empty/loading/error/offline states: existing empty states retained; skeleton/error components added to the system. **Met (components)**.
- Nav: bottom nav + sidebar kept; `aria-current="page"` added; 48px+ targets. **Met**.

### P1 — Library
- File reachable in ≤3 steps: subject → file (2 steps) unchanged; search + semester filter + tabs retained. **Met**.
- Per-file actions in overflow: tile favorite/AI overlays (duplicates of the ⋯ menu) removed; favorite is now a
  non-interactive badge + menu item; every tile (incl. search/favorites/recent) has one ⋯ menu
  (open/AI/OCR/favorite/rename/move/cover/delete). Doc page: 5 header ghosts → one ⋯ menu; primary = «ابدأ جلسة دراسة». **Met**.
- Header: root primary «إضافة مادة», semester-add in overflow; subject primary «إضافة ملف»,
  folder/note/image-search in one «إضافة» overflow. **Met**. Document rows now show last-modified date. **Met**.

### P1 — Flashcards
- Review: single «إظهار الإجابة» primary (56px, full width); after reveal exactly 4 equal rating buttons
  (مجددًا/صعب/جيد/سهل, measured 71px equal height in audit). Edit moved to ⋯ overflow; postpone chips hidden
  behind a «تأجيل هذه البطاقة» toggle so they no longer compete with ratings. Flip animation 190ms. **Met**.
- Decks: one dynamic primary («ادرس كل المستحق» when cards are due, else «مجموعة جديدة»);
  AI-generate/browse/import/new-deck grouped in overflow; per-deck study = secondary; goal-card study = secondary. **Met**.
- Deck page: primary «دراسة», secondary «إضافة بطاقة», manage/browse/AI in overflow. **Met**.

### P1 — Exams
- Single «إنشاء امتحان» primary opens a create sheet grouping exam/manual question/TXT import/AI generation
  (audit: 4 grouped paths). Exam card: «ابدأ الامتحان» is the card primary; edit/delete in ⋯ overflow.
  Question-bank rows: edit/delete in ⋯ overflow. **Met**.
- Exam-taking is a distinct screen: sticky progress bar + «أجبت عن X من Y» + marked count, prev/next secondary,
  flag tertiary with `aria-pressed`, numbered navigation with aria-labels, submit = primary and **always**
  confirms (unanswered count or all-answered message); auto-submit on timeout unchanged. **Met** (smoke-verified end-to-end).

### P1 — Planner
- Primary «إضافة مهمة» (add in ≤3 steps: tap → type → save; smoke saved a task). View switcher is a segmented
  control. Task row: start-session stays as a labelled secondary icon; log/edit/delete moved to task ⋯ overflow.
  Exam-plan rows: edit/delete in ⋯ overflow. Duplicate empty-state add button removed (header primary is the single action). **Met**.

### P2 — Audio lecture
- Player: play/pause is the 64px primary; prev/next + speed/seek secondary; download audio/text + back grouped
  in ⋯ overflow; chapter edit/rewrite/regenerate grouped in per-chapter ⋯ (play stays visible).
  Lecture list: «فتح» primary per card; favorite/rename/playlist/delete in ⋯ overflow. All icon buttons labelled. **Met**.

### P2 — Video translator
- Play is the emphasized primary (56px round, `data-primary`); seek/rate/volume/CC/PiP/fullscreen grouped in the
  player bar; language/subtitle/size/position in the CC secondary panel (existing structure retained and sized to spec);
  project rename/delete and per-line retranslate/copy moved to ⋯ overflow menus; export stays a labelled secondary
  tool row. Applied identically to `video-translator.js` and the embedded module copy. **Met**.

### P2 — Anatomy (chrome only, 3D engine untouched)
- Model stays central; system/model/joint selectors are labelled groups (`role=group` + aria-labels) with 48px chips
  (was 38px); scene tools grouped in the action bar; Reset remains secondary; quiz «التالي» is the primary;
  GLB empty-state pick is the primary. **Met**.

### P3 — APEX RUN menu (renderer untouched)
- Single gold «العب الآن» primary (`data-primary`, audit-verified); free-run secondary; challenges remain selectable
  tiles; ranking/achievements/rewards/settings in a 2×2 grid; reading-time moved out of the grid to a ghost
  tertiary. Dark neon identity kept, glow reduced to soft shadows. **Met** (play → setup smoke-verified).

### P3 — Social
- Guest primary = Google sign-in; signed-in primary = «تحدَّ صديقاً» (duplicate «فتح التحديات» button removed —
  same destination). Tribe/friends card actions demoted to secondary. Shortcuts grid retained; the disabled
  «أنشئ مجموعة — قريباً» card is honestly labelled and restyled as disabled (not a fake button).
  Report/block/delete already live in `social.js` friend/message menus (verified by code inspection). **Met**.

### P3 — Settings
- Segmented controls for language/theme/device/week-start (44px, `role=tab`/`aria-selected`); switches remain
  48px label rows; numeric fields unchanged; save-on-change retained (no global save button needed).
  «مسح كل البيانات» moved out of the data card into a separated **danger zone** with warning copy. **Met**.

### Backup (adjacent screen)
- Four identical «تصدير» primaries → secondary export buttons with loading/disable guard. **Met**.

## Accessibility (WCAG 2.2 AA targets)
- Contrast: all text pairs ≥4.5:1 (measured above); status never conveyed by color alone (chips carry text labels).
- Touch targets: audit asserts every interactive target ≥44px and primaries ≥48px on 12 screens — **pass**;
  checkboxes get 48px label hit-areas (`.ds-check`).
- Focus: 3px `:focus-visible` ring everywhere; icon buttons all carry aria-labels (audit-asserted).
- Widths 320/360/390/768/1024: no horizontal overflow on home/library/exams/planner/settings (**25/25 pass**;
  a 6px bottom-nav overflow at 320px was found by the audit and fixed with `min-width:0` guards).
- Font scaling: rem-based type + wrapping layouts; verified structurally at 320px (200% zoom equivalent width).
- RTL: logical properties throughout new CSS; `unicode-bidi:plaintext` on mixed Arabic/English/number content;
  tabular numerals for timers/counts. Reduced motion respected.

## Audit findings disposition (from DESIGN-AUDIT.md)
- Duplicates removed: library tile fav/AI overlays (now menu-only), home triple focus entry (hero context primary +
  segmented quick-pomodoro), flashcards double primary, exams 4 competing create buttons, social duplicate
  challenges buttons, planner empty-state duplicate, backup 4× primary exports.
- Fake/dead buttons: none found in owned sections. Social «قريباً» group card is disabled + labelled — kept as-is.
- No working function was deleted: every hidden action moved into an overflow menu with its original handler.

## Performance notes
- One extra stylesheet (19.7 KB, cached by the service worker); no webfonts, no new images, no JS frameworks.
- Transitions capped at 190ms; skeleton shimmer is the only looping animation and is disabled under reduced motion.
- Existing lazy loading (routes, audio/video modules, anatomy models) untouched.

## Known issues outside design ownership (flagged, not fixed here)
- `tests/sw-cache.test.mjs` asserts cache `apex-27-v5.134` but the service worker is now `apex-27-v5.135`
  (bumped by a sibling agent) — test expectation needs the coordinator's update. `apex-design.css` is in `FILES` ✓.
- Earlier captures showed a whiteboard `loadWhiteboard is not defined` error and an APEX RUN shader precision
  error from sibling agents' in-progress work; the final design audit runs reported **0 console errors** on owned screens.
- RUN menu screenshots required hiding the WebGL canvas for one capture (headless screencast limitation); the menu
  itself passed all DOM checks live.

## Files changed
`apex-design.css` (new), `index.html` (tokens, CSS link, ui/dashboard/library/flashcards/exams/planner/anatomy/
RUN/social/settings/backup templates, nav aria), `audio-lecture.js`, `video-translator.js`, `service-worker.js`
(FILES += apex-design.css), `DESIGN-AUDIT.md`, `DESIGN-REPORT.md`, screenshots in `eval-screenshots/round2/`.
Not published (coordinator publishes).
