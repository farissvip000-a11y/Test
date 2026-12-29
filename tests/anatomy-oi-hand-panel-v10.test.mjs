// Fariss 2026-12-29 screenshots: Origin/Insertion strips covered the
// model (RTL canvas fillText ran left of the box), hand floated detached
// during elbow flexion (skin/region/nail parts had no motion weights and
// the arm region cut excluded the hand centre), motion panel heading
// duplicated (panel bar copied the card title).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const v238 = readFileSync(new URL('../apex-v5238.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// OI labels: LTR text inside the pill, offset clear of the point
ok(vt.includes("ctx.direction = 'ltr'; ctx.textAlign = 'left'"), 'OI canvas text LTR inside box');
ok(vt.includes('(dx / m) * 42'), 'OI boxes offset clear of muscle');
// Hand moves with forearm: shell names + geometric distal segment + region cut
ok(!vt.includes('limbGeo'), 'hand no longer needs motion weights (atlas motion closed)');
ok(!vt.includes('legName'), 'no arm-region motion cut (closed)');
ok(vt.includes('oiEndpoints'), 'OI endpoints still drawn');
ok(vt.includes('data-hbd-link'), 'identity link instead of atlas motion');
// Panel heading once
ok(!v238.includes('ui.panelTitle.textContent = titleText'), 'panel bar does not copy card title');
ok(v238.includes("ui.panelTitle.textContent = L('الشرح', 'Explanation')"), 'panel bar keeps its own title');
console.log(`anatomy-oi-hand-panel ${n}/${n} PASS`);
