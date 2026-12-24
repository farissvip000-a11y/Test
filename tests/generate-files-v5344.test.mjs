// v5.344: Fariss — floating generate button still visible (not "moved")
// and no generated file of any kind reached him. FAB removed entirely;
// Muse tasks carry [APEX-GENERATE kind=..] marker; text-only reply is a
// generic honest failure for every file kind.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const gen = readFileSync(root + 'apex-generate.js', 'utf8');
const muse = readFileSync(root + 'apex-muse.js', 'utf8');
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(!gen.includes("fab.id = 'agc-fab'"), 'no FAB created');
ok(!gen.includes('#agc-fab{position:fixed'), 'no FAB CSS');
ok(gen.includes("old.remove()"), 'stale FAB removed on mount');
ok(gen.includes("'[APEX-GENERATE kind=' + kind"), 'marker on Muse tasks');
for (const k of ['ppt','audio','image','video','video-translate','transcribe'])
  ok(gen.includes(k + ':') || gen.includes("'" + k + "':"), 'kind ' + k);
ok(ai.includes('مركز التوليد — كل شيء في زر واحد'), 'center inside file AI menu');
ok(muse.includes('expectFile') && muse.includes('نصًا بلا ملف — لم يُبنَ الملف المطلوب'), 'generic no-file failure');
ok(idx.includes('apex-generate.js?v=5.344') && idx.includes('apex-muse.js?v=5.344'), 'cache-bust');
ok(sw.includes("SW_VERSION = '5.344'"), 'SW bumped');
ok(!idx.includes('aiFab.id'), 'AI floating button deleted');
ok(idx.includes('floating AI button DELETED'), 'deletion noted');
console.log('generate-files-v5344', n + '/' + n, 'PASS');
