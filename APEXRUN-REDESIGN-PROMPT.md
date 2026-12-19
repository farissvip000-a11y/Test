# APEX RUN Redesign — Implementation Prompt

Goal: rebuild APEX RUN's visuals to a bright, high-quality subway-runner look with original assets only (no Subway Surfers assets/characters), inside the existing single-file WebGL1 renderer of APEX 27 (`Test/index.html`, APEX RUN inline section). Keep all quiz gameplay intact.

## Character (replace the ball)
- Articulated human runner built from existing meshes (box/sphere/cyl): head + cap + simple face, torso in medical scrubs/jacket colored by the selected skin, upper/fore arms, thigh/shin legs, shoes, glowing backpack.
- Animation: run cycle (opposite arm/leg swing + bob), jump tuck, slide lean-back, lane-change lean, landing squash, hurt blink, shield bubble, blob shadow that follows the standing surface (ground or train roof).
- Collision stays compatible with `ballBox()` (height 1.7, slide 0.95). Keep `drawBall()` call sites; skins become outfit colors.

## Trains (replace bus/ambulance)
- Detailed original trains: front cab with windshield, glowing headlights (glow grows as the train nears), warning stripes; 2–4 carriages with emissive windows, doors, roof AC units, side stripe; bogies with rotating wheels; couplers; slight sway. Several bright liveries.
- Movement: standing trains plus oncoming trains that truly approach (`o.z -= o.vz*dt` already moves them toward the player; verify sign and tune).
- Ramps up to train roofs with roof-running: `groundYAt(x,z)` returns ramp height on the ramp and roof height (3.0) over the train; landing on the roof, running on it, falling off the end, and side collision below roof height must all work. Jump apex (17²/2·44 ≈ 3.28) plus the ramp makes roofs reachable. Coins line the roof of ramp trains. If roof physics cannot be made stable, fall back to lane-blocker trains and report it.

## Track & colors
- World 0 becomes a bright daytime subway: blue sky, grey ballast, sleepers, shiny rails per lane, platform kerbs with safety lines, colorful buildings/signs.
- Other worlds keep working; answer-gate labels stay high-contrast.

## Must not break
Quiz flow and gates, hearts, power-ups, combo/score, world switching every 5 questions, seeded daily/weekly/monthly/friend modes, settings/skins, pause, results/review, `window.ApexRun.__t` test hooks. No per-frame allocations in new draw code; respect quality/lowPerf.

## Verification
1. Extract APEX RUN script, `node --check`.
2. Serve locally, headless-browser smoke test: home demo renders runner + trains with zero console errors; start a run with seeded sample questions; exercise lane/jump/slide, ramp→roof run→fall off, train side collision, one gate answer, pause, results. Screenshot home + gameplay.
3. Fix failures, retest. Only then zip: modified `index.html`, this prompt, `CHANGELOG-APEXRUN.txt`. Verify `unzip -t`, record sha256 + size. No GitHub push.
