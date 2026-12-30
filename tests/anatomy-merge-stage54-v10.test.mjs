// Stage .54 — performance budgets (deterministic, simulation-honest):
// download bytes, pixel caps, lazy bindings, render-on-demand.
// FPS/memory on Fariss's phone remain DEVICE UNVERIFIED; targets
// 30+ FPS, touch <100ms, memory <350MB are goals, not claims.
import { readFileSync, statSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const msk = readFileSync(root + 'apex-msk-rig.js', 'utf8');
const hbdSeed = readFileSync(root + 'anatomy/hbd/move.html', 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
const sz = f => statSync(root + f).size;
const mskBytes = sz('anatomy/msk/human-muscle-rig.male.meshopt.glb') +
  sz('anatomy/msk/human-muscle-rig.json') +
  sz('anatomy/msk/tendon-glide-paths.json') +
  sz('anatomy/msk/elongation-limits.json');
console.log('msk download bytes', mskBytes);
ok(mskBytes < 2.8e6, 'msk core <2.8MB before three.js');
ok(!msk.includes('vessel-bindings') && !msk.includes('canonical-registry'),
  'unused bindings not downloaded');
ok(msk.includes('state.playing || moved || state.dirty'), 'render on demand');
ok(/devicePixelRatio|1\.5/.test(hbdSeed), 'phone pixel cap in seed');
const shell = sz('index.html');
console.log('index bytes', shell);
ok(shell < 200000, 'shell light');
console.log(`stage54 ${pass}/${pass + fail} TARGETS device-unverified`);
process.exit(fail ? 1 : 0);
