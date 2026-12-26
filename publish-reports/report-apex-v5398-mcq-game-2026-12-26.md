# APEX v5.398 — APEX MCQ 3D game (trial, DEVICE UNVERIFIED)

Fariss ordered publish of the MCQ 3D game build (Test-v5398-mcq-game).

Built: 🏰 «أسئلة 3D» button beside APEX BATTLE (sidebar + bottom bar)
opens APEX MCQ — معركة المعرفة 3D in an in-app overlay iframe
(game/index.html). Real 3D (Three.js 0.160, vendored in game/vendor/):
castle knight vs 6 rotating enemies + bone-colossus boss every
5 stages, 25 stages / 5 medical worlds, correct answer = hero attack,
wrong/timeout = enemy attack + instant explanation, 48-question
built-in medical bank plus Fariss's own IndexedDB question banks
(mcq+tf) when same-origin, progress/coins/level in localStorage.
Models: 8 GLB in game/models/opt/ (vinish.dev, CC BY 4.0, credited
in-game). Nothing downloads before the first tap.

Data safety: all 16 game files (12.11MB raw / 9.31MB gz) are
`optional` in precache-manifest.json — auto-download only on known
Wi-Fi/ethernet; verify-only (zero bytes) on cellular/unknown/saveData.
If played before the Wi-Fi pack lands, files load lazily on demand
(hero + stage enemy only, ~4.8MB first battle) after a one-time
confirm on known cellular, then runtime-cached hash-verified.
Anatomy: 40 precache entries, hashes byte-identical to v5.397 —
zero anatomy re-download on update. Shell update download is only
index.html + apex-core.js (~132KB gz) + service-worker/precache.

Tests: mcq-game-v5398 30/30 PASS, battle-game-v5397 15/15 PASS.
Precache regenerated: 145 entries (was 129), all 145 hashes/sizes
verified against local files; game group = 16/16 optional.
SW_VERSION 5.398. DEVICE UNVERIFIED until Fariss updates once to
5.398 and plays 🏰 أسئلة 3D on his phone.
