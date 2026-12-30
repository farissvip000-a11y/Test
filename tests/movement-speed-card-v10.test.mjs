// movement-speed-card-v10: Fariss 2026-12-30 «الحركة محتاجة دقيقة
// عشان تظهر» + «بطاقة العضلات وين». Root causes pinned here:
// 1) HBD first-frame assets were not precached (~1MB gz cold download
//    on Zain) and the SW anatomy branch could not reach the critical
//    cache where precached HBD files live.
// 2) keepAll cache-save was delayed 60s; closing earlier lost it.
// 3) drive retries waited 5s/4s between lost clicks.
// 4) fresh muscle card landed inside a drawer-held hidden panel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(appDir, p), 'utf8');
const man = JSON.parse(read('precache-manifest.json'));
for (const u of [
  './anatomy/hbd/assets/engine_bg-lWqXnqou.wasm',
  './anatomy/hbd/assets/engine_bg-rMZDt2_L.wasm',
  './anatomy/hbd/assets/engine-5qqNZYVV.js',
  './anatomy/hbd/assets/engine-COnwUBSy.js',
  './anatomy/hbd/atlas/atlas.bin',
  './anatomy/hbd/atlas/content.bin',
  './anatomy/hbd/atlas/muscle.2.e889f5d7.bin',
]) {
  const e = man.find((x) => x.u === u);
  assert.ok(e, u + ' precached');
  assert.equal(e.g, 'critical', u + ' critical');
}
const sw = read('service-worker.js');
assert.match(sw, /aEntry\.g !== 'anatomy'/, 'SW anatomy branch checks precache group cache');
for (const p of ['anatomy/hbd/move.html', 'anatomy/hbd/index.html']) {
  assert.ok(!read(p).includes('setTimeout(keepLater, 6e4)'), p + ' keepAll not delayed 60s');
}
const ident = read('apex-identity-search.js');
assert.ok(!ident.includes('waitFor(navButtons, 5000)'), 'no 5s list retry wait');
assert.ok(!ident.includes('verifiedNow() ? true : null; }, 4000)'), 'no 4s verify retry wait');
const hbd = read('apex-hbd-motion.js');
assert.match(hbd, /prewarm/, 'core prewarms while choosing movement');
const chrome = read('apex-v5238.js');
assert.match(chrome, /_cardSig/, 'fresh card signature wins over drawer-held panel');
const studio = read('apex-anatomy-studio.js');
assert.ok(!studio.includes('data-stage-mode=explore] .apex238-panel{max-height:20dvh}'),
  'explore card panel not squeezed to 20dvh');
console.log('movement-speed-card-v10 PASS');
