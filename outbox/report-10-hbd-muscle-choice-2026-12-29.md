# APEX coordinated movement — «عايز ياتو حركة؟» — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss condition: a muscle with several movements must ask
«عايز ياتو حركة؟» before playing. Proven gap: the Human-Body-Diagram
core is movement-first; selecting Biceps brachii shows a name card
only — no question, no action list, no contraction slider. Fariss
rated the coordinated movement 9/10 on his phone (only deduction:
heaviness/lag, addressed in build .45). This round adds the question
in the APEX wrapper; the core itself is untouched. Apexx untouched.
No 10/10 claim: rating is Fariss's after his phone test.

## Binding source (measured, no guessing)
- `scripts/build-hbd-muscle-movements.mjs` extracts the map from the
  shipped core bundle's own 59 movement definitions: each carries
  `work:{muscle:effort}` (muscles performing it) and `yield:[...]`
  (antagonists). A muscle's offered movements are exactly the
  movements whose work list names it, sorted by effort.
- Result `anatomy/hbd/muscle-movements.json` (30,846 B raw, ~6 KB gz):
  59 movements with Arabic labels, 159 muscles with driven movements
  (105 multi, 54 single), 236 core-named muscles with no driven
  movement — listed and said plainly in the UI, never invented.
- Whole muscles the core drives only as parts (Deltoid, Trapezius,
  Triceps brachii, Pectoralis major) are not falsely listed as
  movement-less; their parts are in the map.
- Biceps brachii offers exactly: Bend the elbow 100%, Turn the palm
  up 100%, Pull down from overhead 65%, Raise the arm forward 35%,
  Bring the arm across 25%. Straighten the elbow (antagonist-only)
  is never offered as its action.

## UI (wrapper only, core untouched)
- Panel head button «عضلة وحركاتها» opens an Arabic in-panel sheet:
  search over all 395 entries with movement counts.
- Multi-movement muscle: «العضلة دي عندها N حركات — عايز ياتو
  حركة؟» with one button per real movement (Arabic + English +
  effort %, labelled teaching estimate).
- Single-movement muscle: plays directly, no question.
- No-movement muscle: explicit «ما عندها حركة مشغّلة فيها، فما
  حنخترع ليها حركة».
- Choosing drives the core iframe (same origin): starts the core if
  needed, Move mode, opens the movement list, selects the movement,
  clicks the muscle in its list to highlight it and its role. On any
  failure it says so and names the manual steps instead of pretending.

## Tests
- New hbd-muscle-choice 18/18 (counts, biceps exact, antagonist
  excluded, wrapper strings, precache listing).
- Regression: hbd-motion-assembly 15/15, hbd-phone-light 19/19,
  skeleton-core 16/16, living-stages 29/29, motion-session 33/33,
  joint-motion 58/58, muscle-movement-choice 18/18, precache gate PASS.
- Browser E2E (Chromium 390x844, local tree, SwiftShader): chooser
  opened, Biceps brachii asked with its 5 real movements, choosing
  Bend the elbow played it in the core with Biceps brachii Shortening;
  Longus colli (single) played Lift the head forward with no question;
  Buccinator (none) said so plainly. DEVICE UNVERIFIED.

## Publish
- Build 10.20261229.45 -> .46, Test only through the gate.
- Shell update ~43 KB gz; new map ~6 KB gz precached for offline;
  anatomy packs, HBD assets and user data not re-downloaded.

## Fariss step
Update once, confirm build 10.20261229.46 in About, open Anatomy ->
«الحركة المتناسقة» -> «عضلة وحركاتها», search Biceps, answer
«عايز ياتو حركة؟», and re-rate toward 10/10.
