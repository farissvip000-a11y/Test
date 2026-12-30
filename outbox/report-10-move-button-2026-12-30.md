# APEX move-button root fix — 2026-12-30 (trial, DEVICE UNVERIFIED)
Build 10.20261230.17, Test only, Apexx untouched.
Fariss device: «العضلات ما بتحركن بعد ضغط زر حركة» + «لازم يعمل حركة»
+ «ما عجبني» panel overlap. Root cause: stage .57 move mode only
searched for an entry button outside the anatomy root and clicked it
if found — a tab, not a movement; consent/chooser stops remained.
Fix: mode relabelled «حرّك العضلة»; press reads selected atlas muscle
and calls APEX_HBD.playForMuscle: panel opens, core auto-starts
(consent click), muscle matched (case/order/head-insensitive),
strongest real movement plays immediately (Lower pectoralis -> hug),
named in status; no-movement muscles said plainly, never invented.
One sheet at a time: drawer hides explanation panel, move hides card;
panel/drawer static in-flow, card buttons full opacity >=44px, no clip.
Tests move-button 8/8, stage57 9/9, pectoralis-match 12/12.
Fariss rating is the verdict; device movement unproven until he tests.
