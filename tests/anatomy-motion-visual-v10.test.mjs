// Fariss 2026-12-29: angle changed but forearm did not bend visually,
// skin/fascia shell semi-opaque + static, side inverted, card hidden by
// saved explainOff, bone must turn with muscle.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const css238 = readFileSync(new URL('../apex-v5238.css', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(!vt.includes('limbGeo'), 'no limb motion weights in atlas (closed 2026-12-30)');
ok(vt.includes("region of .*skin") && vt.includes('return 8'), 'fascia/skin shell transparent by default');
ok(vt.includes('vst>7.5?0.12'), 'shell alpha low');
ok(!vt.includes('sideSign'), 'no atlas motion side (closed)');
ok(!vt.includes('startMuscleMotion(id'), 'no atlas motion to join skeleton to');
ok(vt.includes('افتحها في الحركة المتناسقة'), 'card links to coordinated studio');
ok(css238.includes(':not(:has(.an-card:not([hidden])))'), 'explainOff never hides tapped card');
console.log(`anatomy-motion-visual ${n}/${n} PASS`);
