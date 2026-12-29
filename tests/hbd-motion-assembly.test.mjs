import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// entry wired, invented layer gone from shell
const index = readFileSync(join(root, 'index.html'), 'utf8');
ok(index.includes('apex-hbd-motion.js'), 'hbd entry script');
ok(!index.includes('apex-msk-rig.js'), 'old invented movement entry removed');
const gen = readFileSync(join(root, 'scripts/gen-precache.mjs'), 'utf8');
ok(gen.includes("'./apex-hbd-motion.js'") && !gen.includes('apex-msk-rig'), 'precache list swapped');
// complete engine shipped
const hbd = join(root, 'anatomy/hbd');
for (const f of ['index.html', 'LICENSE-MIT.txt']) ok(existsSync(join(hbd, f)), f);
const assets = readdirSync(join(hbd, 'assets'));
ok(assets.filter(f => f.endsWith('.wasm')).length === 2, 'webgpu+webgl wasm');
ok(assets.some(f => f.startsWith('index-') && f.endsWith('.js')), 'app bundle');
const atlas = readdirSync(join(hbd, 'atlas'));
ok(atlas.includes('atlas.bin') && atlas.includes('content.bin'), 'atlas index');
ok(!atlas.some(f => f.startsWith('woman.') || f.startsWith('shape.')), 'female packs removed');
const figs = readdirSync(join(hbd, 'figures'));
ok(!figs.some(f => f.startsWith('female-')), 'female figures removed');
// joint/movement counts from shipped manifest (gzip)
import { gunzipSync } from 'node:zlib';
const man = JSON.parse(gunzipSync(readFileSync(join(hbd, 'atlas/atlas.bin'))).toString());
ok(man.joints.length === 135, '135 joints');
ok(man.dofs.length === 98, '98 dofs');
ok(man.systems.every(s => s.levels.every(l => s.key === 'woman' || existsSync(join(hbd, 'atlas', l.file)))), 'all male packs present');
// consent gate: no iframe src before press
const mod = readFileSync(join(root, 'apex-hbd-motion.js'), 'utf8');
ok(mod.includes("go.onclick") && mod.includes("f.src = SRC"), 'download only on press');
ok(mod.includes('CC BY-SA 4.0') && mod.includes('Z-Anatomy'), 'credit present');
console.log('hbd-motion-assembly PASS', n + '/' + n);
