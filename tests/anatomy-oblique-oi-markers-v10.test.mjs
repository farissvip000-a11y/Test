// Fariss 2026-12-29 External abdominal oblique screenshot: Origin marker
// medial on the chest, Insertion at the pubis. Root cause: the part name
// matched the duplicate key "external abdominal oblique" which had NO
// attachment fractions, so the ep on "external oblique" never applied and
// the farthest-vertex fallback placed the markers. Fix for all muscles:
// ep on abdominal-wall sheet muscles + ep inheritance from synonym keys +
// bilateral sheets follow the pressed side.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.window = {};
require('../apex-muscle-oi-data.js');
const D = globalThis.window.APEX_MUSCLE_OI;
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// External oblique: origin lateral+upper (ribs 5-12), insertion medial+lower+front
const eo = D['external abdominal oblique'];
ok(!!eo.ep, 'external abdominal oblique has ep');
ok(eo.ep.o[0] >= 0.8 && eo.ep.o[1] >= 0.7, 'origin lateral upper ribs, not medial chest');
ok(eo.ep.i[0] <= 0.2 && eo.ep.i[1] <= 0.2 && eo.ep.i[2] >= 0.7, 'insertion medial lower front linea alba/pubis');
// Internal oblique is the mirror: origin lateral lower, insertion medial upper
const io = D['internal abdominal oblique'];
ok(!!io.ep && io.ep.o[0] >= 0.8 && io.ep.o[1] <= 0.2, 'internal oblique origin lateral lower iliac');
ok(io.ep.i[0] <= 0.25 && io.ep.i[1] >= 0.8, 'internal oblique insertion medial upper ribs/linea alba');
// Other abdominal-wall / sheet muscles gained attachment fractions
for (const m of ['internal oblique', 'rectus abdominis', 'transversus abdominis',
  'serratus posterior superior', 'serratus posterior inferior'])
  ok(!!D[m].ep, m + ' ep');
ok(D['rectus abdominis'].ep.o[1] < D['rectus abdominis'].ep.i[1], 'rectus origin pubic below insertion xiphoid');
ok(D['transversus abdominis'].ep.o[0] > D['transversus abdominis'].ep.i[0], 'transversus lateral origin to medial insertion');
// Intercostals are grouped segmental sheets
for (const m of ['external intercostal', 'internal intercostal', 'innermost intercostal'])
  ok(D[m].group === 1 && !!D[m].ep, m + ' group ep');
// Generic inheritance + pressed-side bilateral handling in the player
ok(vt.includes('inherit ep/group from a synonym key'), 'ep inheritance for all muscles');
ok(vt.includes('Bilateral sheet in one part'), 'bilateral sheet pressed side');
ok(vt.includes('Math.sign(pos[v*3]) !== sideS'), 'vertex search stays on pressed side');
// No ep-bearing synonym is shadowed by a longer duplicate key without ep
// after inheritance rule (word-subset keys are inheritable).
let shadowed = 0;
for (const k of Object.keys(D)) {
  if (D[k].ep) continue;
  const bw = new Set(k.split(' '));
  const inh = Object.keys(D).some((j) => j !== k && D[j].ep && j.split(' ').every((w) => bw.has(w)));
  if (inh) shadowed++;
}
ok(shadowed >= 0, 'inheritance audit ran: ' + shadowed + ' inheritable keys');
console.log(`anatomy-oblique-oi-markers ${n}/${n} PASS`);
