# APEX coordinated movement Arabic guide — stage 3 — 2026-12-30 (trial, DEVICE UNVERIFIED)

Fariss order «نفذ» + «اسرع» 2026-12-30, stage 3 of the anatomy-viewer
merge. Build 10.20261229.48 -> .49, Test only. Apexx untouched. Zolai
remains the only floating button. No patching, no invented movement or
name. The .45 phone-light, .46 «عضلة وحركاتها» question, .47 atlas
closure + identity link and .48 skeleton merge are preserved.

## What was arabized (APEX wrapper, Arabic first, English beside)
- New «دليل عربي» button in the «الحركة المتناسقة» panel head, beside
  «عضلة وحركاتها». One sheet, in-flow, names horizontal, no overflow
  at 390x844.
- The four modes as Arabic buttons that drive the core by its own
  labels: الاستكشاف Explore / الحركة Move / الدم Blood / الإشارات
  Signals, each with a one-line Arabic explanation.
- All 59 movements in Arabic (existing extracted labels), grouped by
  11 Arabic regions (الرقبة، لوح الكتف، الكتف، المرفق والساعد، الرسغ
  واليد، الجذع والتنفس، الورك، الركبة، الكاحل والقدم، الفك والحلق،
  الجسم كله), English name beside each; tapping one plays it in the
  core (same proven drive path as the muscle question).
- The 10 layers Arabic-first with English beside (الجلد Skin، الدهن
  Fat، اللفافة Fascia، العضلات Muscles، العظام Bones، المفاصل Joints،
  الأوعية Vessels، الأعصاب Nerves، الأعضاء Organs، اللمفي Lymph) and
  how to peel / bones-only.
- The five muscle roles Arabic-first (تقصير Shortening، تثبيت Holding،
  إطالة متحكّمة Lengthening، تمدد Stretching، راحة Resting) with
  meanings and the honest effort disclaimer (educational estimate, not
  a measurement).
- Speed / weight / side / phases / pause explained Arabic-first
  (السرعة ¼×/½×/1×، الوزن No weight/Light/Heavy، الجهة Left/Right،
  Move/Hold/Return), and core messages translated (Movements, Search
  the body, Settings Lighter/Finest, Lets go and is stretched, loading
  percent, offline cache).

## What could not be arabized from the wrapper (documented, not hidden)
- The core UI text itself (mode tabs, movement list, layer names, role
  labels, muscle/bone names, descriptions) lives inside the compiled
  core bundle (anatomy/hbd/assets/index-*.js + WASM). Database names
  were not changed, per order. The wrapper arabizes around it: Arabic
  mode/movement buttons drive the core, and everything seen inside is
  pre-explained in the guide. Arabic search/cards remain in the APEX
  atlas, linked by exact name only.

## Tests (phone simulation 390x844, zero new console errors)
- New tests/hbd-arabic-guide-v10 PASS: head buttons, 4 modes, 59
  Arabic movements, roles/layers/controls/regions complete, no
  horizontal overflow; tapping «ثني المرفق» drove the core to
  Bend the elbow and closed the sheet; tapping الاستكشاف drove the
  core to Explore; muscle question «عايز ياتو حركة؟» preserved.
- hbd-muscle-choice 18/18, hbd-motion-assembly 15/15,
  hbd-phone-light 19/19, anatomy-atlas-motion-closed 24/24,
  precache gate PASS (142 entries).

## Publish
- Build 10.20261229.49, Test only through the gate (zolai report +
  anchor/content PRs).
- Update download ~78 KB gz (index 42.1 + service worker 27.5 +
  apex-hbd-motion 8.8 + build.json); anatomy packs unchanged, not
  re-downloaded.

## Fariss step
Update once, confirm build 10.20261229.49 in About: open «الحركة
المتناسقة» then «دليل عربي», tap an Arabic movement and a mode.
Re-rate. DEVICE UNVERIFIED until then.
