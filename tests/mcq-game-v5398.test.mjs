// v5.398 APEX MCQ 3D integration: game/ in-app overlay beside BATTLE,
// lazy on first tap, optional precache (Wi-Fi auto / verify-only cellular).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
const core = read('apex-core.js'), index = read('index.html'), sw = read('service-worker.js');
const gen = read('scripts/gen-precache.mjs');
const gameJs = read('game/game.js'), gameHtml = read('game/index.html');
const manifest = JSON.parse(read('precache-manifest.json'));
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

// exactly the 8 used models, nothing else
const models = readdirSync(root + 'game/models/opt').filter((f) => f.endsWith('.glb')).sort();
ok(JSON.stringify(models) === JSON.stringify(['bone-colossus.glb', 'castle-knight.glb', 'ghost-knight.glb', 'giant-spider.glb', 'mummy.glb', 'skeleton-warrior.glb', 'vampire.glb', 'zombie.glb']), 'exactly 8 models');
for (const f of ['game/index.html', 'game/game.js', 'game/questions.js', 'game/vendor/three.module.js', 'game/vendor/GLTFLoader.js', 'game/vendor/SkeletonUtils.js', 'game/vendor/BufferGeometryUtils.js', 'game/vendor/meshopt_decoder.module.js'])
  ok(existsSync(root + f), 'exists ' + f);

// relative paths resolve inside game/ (no escaping to APEX root)
ok(!gameJs.includes("'../") && !gameHtml.includes('"../'), 'no ../ paths in game');
ok(gameJs.includes("from './vendor/three.module.js'"), 'three import relative');
ok(gameJs.includes("const MODEL_BASE = './models/opt/';"), 'MODEL_BASE relative');
ok(gameHtml.includes('"three": "./vendor/three.module.js"'), 'importmap relative');

// button beside BATTLE in sidebar + bottom bar
ok(core.includes("battleBtn('nav-item'),\n    mcqBtn('nav-item'),"), 'sidebar button beside BATTLE');
ok(core.includes("mcqB.id = 'apex-mcq-btn'"), 'bottom button beside BATTLE');
ok(core.includes('window.apexMcqOpen'), 'button calls loader');

// lazy loader: overlay iframe, explicit game/index.html, close returns
ok(index.includes('window.apexMcqOpen=function()'), 'loader defined');
ok(index.includes("fr.src='game/index.html'"), 'iframe explicit index.html (SW standalone page)');
ok(!index.includes("fr.src='game/'"), 'no bare directory navigate');
ok(index.includes('apex-mcq-overlay') && index.includes('إغلاق والرجوع'), 'overlay + close');
ok(!/<script[^>]+src="game\//.test(index) && !index.includes('rel="preload" href="game/'), 'nothing game-related preloaded');

// loader behaviour in a fake DOM: open creates iframe, close removes overlay
const loaderSrc = index.match(/<script>(\/\* v5\.398 APEX MCQ[\s\S]*?)<\/script>/)[1];
const mkEl = () => ({ style: {}, children: [], removed: false,
  setAttribute() {}, append(...c) { this.children.push(...c); }, focus() {},
  remove() { this.removed = true; } });
let overlay = null;
const sandbox = { console, confirm: () => true,
  navigator: { connection: { type: 'wifi' } },
  localStorage: { getItem: () => null, setItem() {} },
  document: { getElementById: () => null, createElement: mkEl,
    body: { append(el) { overlay = el; }, appendChild(el) { overlay = el; } },
    addEventListener() {}, removeEventListener() {} } };
sandbox.window = sandbox; vm.createContext(sandbox); vm.runInContext(loaderSrc, sandbox);
ok(typeof sandbox.apexMcqOpen === 'function', 'apexMcqOpen exposed');
sandbox.apexMcqOpen();
const iframe = overlay && overlay.children.find((c) => c.src);
ok(!!iframe && iframe.src === 'game/index.html', 'open mounts game iframe');
const bar = overlay.children[0];
const closeBtn = bar.children.find((c) => typeof c.onclick === 'function');
closeBtn.onclick();
ok(overlay.removed === true, 'close removes overlay (back to APEX)');

// precache: game files optional only; anatomy untouched (40)
const gameEntries = manifest.filter((e) => e.u.startsWith('./game/'));
ok(gameEntries.length === 16, '16 game precache entries');
ok(gameEntries.every((e) => e.g === 'optional'), 'all game entries optional (Wi-Fi auto / verify-only cellular)');
ok(manifest.filter((e) => e.g === 'anatomy').length === 40, 'anatomy still 40');
ok(gen.includes("'./game/models/opt/castle-knight.glb'") && gen.includes("'./game/index.html'"), 'gen-precache registers game optional');
ok(sw.includes("'5.398'"), 'SW version 5.398');
ok(sw.includes('./game/models/opt/bone-colossus.glb'), 'SW precache injected with game');
console.log(`mcq-game-v5398 ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
