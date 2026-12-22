# BUILD NOTES — Features 100 (local, DEVICE UNVERIFIED)

Fariss decision 2026-12-22: implement all 100 features except **67, 69, 70**
(excluded permanently, no code, test-asserted). Design prompt 93–100 in ONE
release batch. «لا تتوقف نهائي» — commit completed locally; parent publishes
through the gate. No push from here.

Base: v5.305 parity (`377d936`). Branch: `publish/v5.306-features100`.

## What changed
- New `apex-features100.js` (~59.6KB, ~20.6KB gz, deferred): pure-logic core +
  hideable «الميزات» hub UI. Implemented: 8–12, 18–22, 24, 28–29, 31–34,
  40–43, 45–46, 50–53, 55–58, 61, 64–66, 68, 71–78, 80, 82–85, 87–90, 92–100.
- Partial (labeled in code/registry): 44 apkg anki21b detection (no zstd
  unpack yet), 54 OCR on-demand gate (no engine), 79 voice state machine,
  81 local Gemini key shape check, 86 meshopt check.
- Waiting on Fariss: 91 sync choice, 81 new Gemini key on device, phone rating.
- `index.html`: deferred script tag. `scripts/gen-precache.mjs`: critical list.
  Precache regenerated: 118 entries.

## Evidence
- `tests/features100.test.mjs`: 68/68 pass (incl. 67/69/70 exclusion).
- `tests/parity-v5305.test.mjs`: 14/14 pass (no regression).
- `node --check apex-features100.js`: clean.

## Honest gaps
- Hub UI exposes a subset interactively (71, 72, 75, 82, 88–90, 94, 99, 100);
  the rest are tested core APIs awaiting wiring into their native screens by
  the owning teams (anatomy/mind/notes/cards/players/PPT).
- Version number is provisional — parent assigns final on gated publish,
  merging with buttons/PPT/anatomy teams.
- DEVICE UNVERIFIED: Fariss phone test + rating gate acceptance.
