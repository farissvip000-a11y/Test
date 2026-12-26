// v5.399 Fariss: «امسح الخرائط المعمولات كلهن» + «امسح اللعبتين»
// All already-made/generated mind maps are deleted on device once;
// empty Mind Studio + future generation remain, no seed maps return.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('../', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
const core = read('apex-core.js'), studio = read('mind-studio.html'),
  sw = read('service-worker.js'), gen = read('scripts/gen-precache.mjs'),
  manifest = JSON.parse(read('precache-manifest.json'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(core.includes('clearMadeMindMapsOnce'), 'one-time cleanup wired');
ok(core.includes("deleteDb('apex-mind-studio')") && core.includes("deleteDb('apex-mindmaps')"), 'both map DBs deleted');
ok(core.includes('APEX-mindmap-') && core.includes('.mind\\.json'), 'library map files matched');
ok(core.includes("j.kind !== 'mindmap'"), 'mindmap jobs removed');
ok(core.includes('apex.mindmaps.cleared.v5399'), 'flag only after success');
ok(!studio.includes('seedMaps'), 'no seed maps recreated');
ok(studio.includes('clearMadeMapsDirect'), 'direct studio open also clears');
ok(!existsSync(root + 'apex-mindmap.js'), 'legacy apex-mindmap.js deleted');
ok(!gen.includes('apex-mindmap.js'), 'precache generator drops legacy file');
ok(!manifest.some((e) => e.u.includes('apex-mindmap.js')), 'manifest drops legacy file');
ok(manifest.some((e) => e.u === './mind-studio.html'), 'empty Mind Studio kept');
ok(!manifest.some((e) => e.u === './apex-run.js'), 'RUN deleted later in v5.402 (supersedes v5.399 untouched)');
ok(manifest.filter((e) => e.g === 'anatomy').length === 40, 'anatomy 40 untouched');
ok(sw.includes("p.endsWith('/apex-mindmap.js')"), 'old cached legacy file pruned');
ok(!existsSync(root + 'apex-battle.js') && !existsSync(root + 'game'), 'both games still deleted');
console.log('remove-mindmaps-v5399', n + '/' + n, 'PASS');
