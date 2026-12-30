# APEX anatomy buttons cleanup — stage 4 — 2026-12-30 (trial, DEVICE UNVERIFIED)

Fariss order «انشر» 2026-12-30. Build 10.20261229.49 -> .50, Test only.
Apexx untouched. Zolai remains the only floating button. No patching, no
invented function. .45 phone-light, .46 muscle question, .47 atlas
closure, .48 skeleton merge and .49 Arabic guide preserved (regression
below). Fariss 9/10 for «الحركة المتناسقة» stands; no 10/10 claimed.

## Measured before (390x844 phone simulation)
- Drawers: systems 36 + layers 37 + tools 64 + more 7 = 144 buttons.
- Model stage: 67.4% portrait closed, 56% landscape closed.

## What changed (apex-anatomy-studio.js restructure)
- «المزيد» drawer deleted and merged into Tools (focus, colors, clip
  planes); tray is now 3: الأنظمة / الطبقات / أدوات. Duplicate plane
  buttons inside Tools deleted, one set remains.
- Systems classified under headings: أنظمة (13) / المناطق (packs +
  regions panel) / المفاصل (9 joints). The 8 Arabic zone shortcuts
  duplicated those exact destinations and were deleted. 36 -> 28.
- Layers: original layer bar (12 buttons) duplicated the layer chooser
  rows and was deleted; chooser is the one control. 37 -> 25.
- Tools duplicates deleted: الطبقات, المقطع+3 planes, الحركة المتناسقة
  (entry button exists), أزل/استعد الطبقات (peel lives in Layers),
  A/P/R/L/S/I cube (duplicates أمامي/خلفي/جانب/علوي). 64 -> 57 with the
  merged More controls included.
- 7 unverified tools hidden until verified, no confirmed function
  deleted: هيكل حي، قلب بشري ينبض، أشعة مشتقة + صورتك، علاج الضعيف،
  انعكاسات وفحص، مختبر طبي، اصنع تطبيقك. Two sit in the closed
  «🔒 قيد التحقق» group; five late-module chips are hidden in place
  (their modules re-add them if moved — proven in test).
- Screen use: compact section/search/tray rows, drawer max-height
  30dvh -> 26dvh, one drawer open at a time, names horizontal clamped
  to 2 lines, no overflow portrait or landscape.

## Measured after
- Drawers: systems 28 + layers 25 + tools 57 = 110 buttons (144 -> 110).
- Model stage: 67.9% portrait closed (was 67.4), 55.5% landscape
  closed (was 56 — honest: landscape chrome unchanged in effect).
  With a drawer open portrait: systems 47.9%, layers/tools 52.1%.

## Tests (phone simulation, zero new console errors)
- New anatomy-buttons-stage4 PASS: counts, tray 3, classification
  headings, 7 unverified hidden, one drawer at a time, stage, overflow.
- hbd-arabic-guide PASS, hbd-muscle-choice 18/18, hbd-phone-light
  19/19, hbd-motion-assembly 15/15, anatomy-atlas-motion-closed 24/24,
  precache gate PASS (142 entries, stale-hashes=0).

## Publish
- Build 10.20261229.50, Test only through the gate (zolai report +
  anchor/content PRs). Update download ~103 KB gz (index 42.0 +
  service worker 27.5 + apex-anatomy-studio 33.4 + build.json);
  anatomy packs unchanged, not re-downloaded.

## Fariss step
Update once, confirm build 10.20261229.50 in About: open التشريح —
tray should show 3 buttons only (no المزيد), الأنظمة classified
أنظمة/مناطق/مفاصل, أدوات without duplicates. Re-rate.
DEVICE UNVERIFIED until then.
