import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const v238 = readFileSync(new URL('../apex-v5238.js', import.meta.url), 'utf8');
const studio = readFileSync(new URL('../apex-anatomy-studio.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// skin/fascia shell precomputed once, transparent state, slider capped
ok(vt.includes("p._shell = (layer === 'skin'"), 'shell flag precomputed');
ok(vt.includes("if (p._shell && p.i !== hover"), 'shell transparent in stateOf');
ok(vt.includes("curSys === 'skin' ? 0.3 : 1"), 'skin opacity slider capped 0.3');
ok(!vt.includes("parts.some(p=>{const st=stateOf(p)"), 'no second full state scan for ghost');
// ghost pass selective
ok(vt.includes('ghostBatches.filter'), 'ghost batches selective');
ok(vt.includes('seg.st === 2 || (seg.st >= 6 && seg.st <= 8)'), 'ghost segments only');
// label layout cache, phone DPR light start, fast adapt
ok(vt.includes('d._labKey !== key'), 'label size cached');
ok(vt.includes("innerWidth < 760 ? 1.25"), 'phone DPR starts light');
ok(vt.includes('++slowFrames > 6'), 'fast DPR adapt');
// no full GPU rebuild when colours match
ok(vt.includes('Math.abs(c[0]-p.color[0])>0.004'), 'color mode rebuild guard');
// observer churn guards
ok(v238.includes("closest('.an-stage,.an-tray,.an-drawer')"), 'panel sync ignores stage churn');
ok(studio.includes("classList.contains('anatomy-route')"), 'studio interval route-guarded');
ok(vt.includes('const visBatches = batches.filter'), 'visBatches defined before use');
ok(vt.includes('const bindBatch = (b) =>'), 'bindBatch defined before use');
console.log(`anatomy-perf-buttons-v10 PASS ${n}/${n}`);
