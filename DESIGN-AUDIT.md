# APEX 27 — Design Audit (Phase 0, round 1)

Date: 2026-12-19 · Agent: design-system implementation · Spec: `CHATGPT-APEX-DESIGN-PROMPT.md`
Method: headless Chromium 430×920 (DSF 2) via CDP Fetch interception (`/tmp/apex-shots.mjs before`,
extended by `/tmp/apex-design-shots.mjs`), seeded data (1 subject, 1 PDF doc, 3 questions, 1 exam,
1 task, 1 deck + 1 due card). Inventory: `eval-screenshots/round2/buttons-before-inventory.json`.
Backup of pre-design `index.html`: `/tmp/index-before-design.html`.

Pre-existing console issues observed during capture (not design-owned; concurrent agents):
- `ReferenceError: loadWhiteboard is not defined` on whiteboard home (whiteboard agent area).
- One `SyntaxError: Unexpected token ')'` exception during boot capture (needs owner check).

## Button inventory per screen (visible, seeded state)

Counts exclude bottom-nav (7) + floating Pomodoro bubble + its hidden panel buttons (2).

| Screen | Visible actions (excl. nav) | Primaries competing | Small targets (<48px) | Notes |
|---|---|---|---|---|
| Home | 9 | 3 (ابدأ التركيز، إضافة موعد امتحان، فتح) + 3 secondary pomodoro | none <44 | Hero primary is "start focus", not study continuation; exam-countdown card has a full-width primary; continue card adds فتح + ابدأ جلسة |
| Library root | 2 header + per-tile ⋯ | 1 (إضافة مادة) ✓ | tile ⋯ 44×44 | Semester add is a second header ghost (rare → overflow) |
| Library subject | 4 header | 1 (إضافة ملف) ✓ | tile ⋯ 44, fav 32×32, AI 32×32 | Folder/note/image-search all header ghosts; fav+AI overlays duplicate docMenu items (AI + favorite both in ⋯ menu) |
| Library item (doc) | 5 header ghosts + study card 2 | 1 (ابدأ جلسة دراسة) ✓ | — | AI/lecture/record/favorite/save-copy all prominent ghosts → overflow per spec |
| Flashcards decks | 4 header + study-all + per-deck study | 2 (مجموعة جديدة + ادرس كل المستحق) | per-deck study 44 | AI-gen/browse/import/new-deck all header buttons |
| Flashcards review | show-answer 1; after reveal: 4 rates + 6 postpone + edit | 1 ✓ | postpone chips 44, edit 44 | Edit prominent; postpone row competes with rating row |
| Exams home | 4 header | 1 (إنشاء امتحان) ✓ | card edit/delete 44 | AI/import/add-question header ghosts (spec: group into create flow); per-card edit+delete icons prominent |
| Exam taking | 4 options + prev/next/flag/submit + qnum | submit green (ok) | qnum 36×36 ✗ | No progress bar / answered count header; submit confirm only when unanswered |
| Planner | add-task + 4 tabs + prev/next/today + per-task 4 icons | 1 (إضافة مهمة) ✓ | tabs 40px, task icons 44, 3 task icons lack aria-label | Task actions (play/log/edit/delete) all visible icons → overflow except start |
| Audio lecture list | new (pri) + 2 backup | 1 ✓ | list buttons 40px min-height | Per-lecture: open/fav/rename/playlist/delete all visible → overflow |
| Audio player | play + prev/next + chapters + downloads | 1 (play) ✓ | chapter buttons 40px | Download audio/text + back all same level as run controls |
| Video translator | (empty state captured) | — | — | Player: play primary exists; language/subtitle/export grouping to verify in code |
| Anatomy | 17 chips + GLB pick | 1 (GLB pick, empty state) | chips 38px ✗ | Two chip rows (systems + joints) undifferentiated; scene tools grouped in bar (ok), reset is secondary ✓ |
| RUN menu | play gold + free-run + 6 tiles + 5 nav + close | 1 (العب الآن gold) ✓ | none <48 | Already close to spec; glow on gold+primary both strong; reading-time full-width btn in nav grid |
| Social (signed out) | 3 top + Google sign-in + 6 shortcuts | sign-in primary ✓ | shortcuts 80px ✓ | One shortcut disabled "قريباً" (fake/dead-looking, honestly labelled) |
| Settings | seg chips + test-notif + backup + wipe | backup primary next to danger | chips 40px ✗ | Danger (مسح كل البيانات) sits beside normal backup button — must separate into danger zone |
| Backup | 4× تصدير + choose file | 4 identical primaries ✗ | — | Four export buttons same label/style (different scopes) — demote to secondary list rows |

## Duplicates found

1. Library tile: favorite star + AI button overlay duplicate `docMenu` items (favorite, AI) on the same tile. → Remove overlays; keep ⋯ menu (functions preserved).
2. Home: "ابدأ التركيز" (hero) vs quick-pomodoro 25/15/50 buttons vs floating Pomodoro bubble — three entries to focus. → Hero becomes study continuation; quick pomodoro becomes segmented secondary inside its card; bubble stays (global utility, not screen action).
3. Flashcards decks: "ادرس كل المستحق" + per-deck "دراسة" + header "مجموعة جديدة" — two primaries. → One page primary (study-all when due, else new deck); per-deck study becomes card-level secondary.
4. Exams header: create exam + add question + import + AI-gen = 4 create paths at same level. → Single "إنشاء امتحان" primary opening a create sheet grouping all four.
5. Doc view: favorite in header + favorite in tile menu (different screens, acceptable); header save-copy vs download inside viewers (contextual, acceptable).
6. Backup screen: 4× "تصدير" identical primaries. → Secondary rows with scope labels.

## Fake / dead buttons

- Social "أنشئ مجموعة — قريباً" is disabled and labelled coming-soon (honest, not fake). Keep, restyle as disabled card.
- No other dead buttons found in seeded capture: every visible button maps to a real handler in code review (library/exams/flashcards/planner/settings/RUN/audio).
- Whiteboard home error (`loadWhiteboard`) is a concurrent-agent breakage, not a design fake; flagged for coordinator.

## Accessibility findings (before)

- Touch targets: anatomy chips 38px, exam qnum 36px, settings chips 40px, tabs 40px, `.btn.small` 36px height, tile fav/AI 32px — all below 48px law.
- Icon buttons without aria-label: planner task icons (title only), library folder/doc ⋯ (no label), view toggles (title only).
- Secondary text `#718096` on white ≈ 4.0:1 — fails WCAG AA 4.5:1 for normal text. Spec token `#78859A` also fails; will use AA-darkened derivative for text while keeping token name.
- Focus-visible ring exists (quality agent) but inconsistent on chips/qnum/anatomy buttons.
- No horizontal overflow at 430px in capture; 320px to be verified by DOM audit after redesign.

## Plan (P0→P3 per prompt)

Design system file `apex-design.css` (tokens, buttons, components) loaded last + token mirror in
index `:root` for first paint; shared helpers in `js/components/ui.js` (`overflowMenu`, `bottomSheet`,
`segmented`, `sectionHeader`, `searchField`, `skeleton`, `errorState`, async double-tap guard on
`btn`/modal actions). Then per-section template edits enforcing: one primary per work-area,
secondaries grouped, rare actions in ⋯ overflow. No function deleted; hidden actions move to menus.
