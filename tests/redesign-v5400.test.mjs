// v5.400 Fariss: mature unified redesign; library file cards wide
// horizontal, name max 2 lines clean clamp; no button/feature removed;
// both games + made maps stay deleted.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('../', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
const css = read('apex-v5400.css'), index = read('index.html'),
  sw = read('service-worker.js'), study = read('apex-study.js'),
  manifest = JSON.parse(read('precache-manifest.json'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(index.includes('apex-v5400.css?v=5.400'), 'redesign layer linked');
ok(index.indexOf('apex-v5400.css') > index.indexOf('apex-v5333.css'), 'loads after v5333');
ok(sw.includes("SW_VERSION = '5.400'"), 'SW 5.400');
ok(study.includes("APP_VERSION = '5.400'"), 'APP_VERSION 5.400');
ok(manifest.some((e) => e.u === './apex-v5400.css' && e.g === 'critical'), 'precached critical');
ok(manifest.filter((e) => e.g === 'anatomy').length === 40, 'anatomy 40 untouched');
// library: wide horizontal cards, one column on phone
ok(css.includes('body[data-v33-route="library"]'), 'library scoped');
ok(/grid-template-columns:minmax\(0,1fr\)!important/.test(css), 'phone one wide column');
ok(css.includes('.doc-card{display:flex!important;flex-direction:row!important'), 'horizontal card');
ok(css.includes('flex:0 0 72px'), 'cover is side thumb');
// name: max 2 lines, clean ellipsis, never letter-broken
ok(css.includes('-webkit-line-clamp:2'), 'name clamp 2');
ok(css.includes('word-break:normal!important'), 'no letter breaking');
ok(!/\.doc-card[^{]*\{[^}]*overflow-wrap:anywhere/.test(css), 'no anywhere on doc-card');
// unified surfaces present
for (const sel of ['#bottomnav button.active', '#agc-panel .agc-head', '.axc-b',
  '.fc-card', '.q-opt.sel', '.ds-danger-zone', '#sidebar', '.axh-hero'])
  ok(css.includes(sel), 'surface styled: ' + sel);
// deletions stay deleted
ok(!existsSync(root + 'apex-battle.js') && !existsSync(root + 'game'), 'games stay deleted');
ok(!existsSync(root + 'apex-mindmap.js'), 'legacy mindmap stays deleted');
console.log('redesign-v5400', n + '/' + n, 'PASS');
