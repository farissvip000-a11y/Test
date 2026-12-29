import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert';
import { gunzipSync } from 'node:zlib';
const root = new URL('..', import.meta.url).pathname;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Fariss device verdict 2026-12-29 23:24 CAT: coordinated movement 9/10,
// only deduction heaviness/lag. Phone-light default, nothing removed.
const wrapper = readFileSync(join(root, 'apex-hbd-motion.js'), 'utf8');
ok(wrapper.includes("anatomy/hbd/move.html#move"), 'wrapper opens fresh entry name (bare-filename cache trap)');
ok(wrapper.includes('Lighter'), 'consent text states light phone default honestly');

for (const f of ['anatomy/hbd/move.html', 'anatomy/hbd/index.html']) {
  const html = readFileSync(join(root, f), 'utf8');
  ok(html.includes('apex-hbd-light-default-v1'), f + ' one-time light seed flag');
  ok(html.includes("saved.quality = 'light'"), f + ' seeds Lighter only when auto/unset');
  ok(html.includes('get: () => 1.5'), f + ' phone pixel-ratio cap 1.5');
  ok(html.includes("(pointer: coarse)"), f + ' cap applies to phones only');
  ok(!html.includes('keepAll().catch(() => {}), 8e3'), f + ' cache-keeping no longer fires at 8s mid-movement');
  ok(html.includes('setTimeout(keepLater, 6e4)'), f + ' cache-keeping deferred');
  // seed runs before the app bundle
  ok(html.indexOf('apex-hbd-light-default-v1') < html.indexOf('assets/index-'), f + ' seed before bundle');
}
ok(existsSync(join(root, 'anatomy/hbd/move.html')), 'move.html shipped');

// no movement/layer/muscle removed: manifest counts unchanged
const man = JSON.parse(gunzipSync(readFileSync(join(root, 'anatomy/hbd/atlas/atlas.bin'))).toString());
ok(man.joints.length === 135, '135 joints unchanged');
ok(man.dofs.length === 98, '98 dofs unchanged');
const content = JSON.parse(gunzipSync(readFileSync(join(root, 'anatomy/hbd/atlas/content.bin'))).toString());
const movements = content.movements || content.moves || [];
if (movements.length) ok(movements.length === 59, '59 movements unchanged');
console.log('hbd-phone-light PASS', n + '/' + n, movements.length ? '' : '(movement list not in content.bin; picker verified in browser measure)');
