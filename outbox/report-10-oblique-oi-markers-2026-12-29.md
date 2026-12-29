# APEX External abdominal oblique Origin/Insertion markers fix — 2026-12-29 (trial, DEVICE UNVERIFIED)

Fariss screenshot: External abdominal oblique selected — Origin marker
medial on the chest, Insertion at the pubis.

## Root cause
The part name matched the duplicate OI key "external abdominal oblique",
which carried NO attachment fractions (ep). The ep on the synonym key
"external oblique" never applied (not a substring), so markers fell back
to the farthest-vertex pair and Origin landed medially on the chest.

## Fix (Test only, version 10, build 10.20261229.23, within the restructure)
- Attachment fractions added: external abdominal oblique (origin lateral
  upper ribs 5-12 -> insertion medial lower front linea alba/pubic),
  internal abdominal oblique + internal oblique (mirror: lateral lower
  iliac -> medial upper ribs/linea alba), rectus abdominis (pubic ->
  xiphoid), transversus abdominis (lateral -> linea alba), serratus
  posterior superior/inferior, and the three intercostals as grouped
  segmental sheets.
- For every muscle: ep/group inheritance from a synonym key whose words
  are a subset of the matched key (longest wins), so a duplicate key
  without fractions can never shadow them again.
- Bilateral sheet in one part (bbox crosses midline): medial/lateral and
  the vertex search follow the pressed side, never a near-zero centre.
- Rides with Motion Engine 2 restructure (.22). Apexx untouched. Anatomy
  packs and user data not re-downloaded; shell update only.

## Tests
- anatomy-oblique-oi-markers 19/19 PASS (new).
- anatomy-motion-engine2 57/57, latissimus-ghost-sheet 17/17,
  oi-action 6/6 PASS. Syntax OK. Precache gate PASS (141 entries,
  anatomy 26).

## Honest state
DEVICE UNVERIFIED until Fariss updates once, About shows build
10.20261229.23, selects External abdominal oblique and confirms Origin
sits laterally on the lower ribs and Insertion medially at the linea
alba/pubis, then re-rates. His 0/10 stands.
