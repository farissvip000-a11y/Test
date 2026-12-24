// v5.349 Fariss: «الخريطة الذهنية عايز زولاي او جيمني يولدو لي خريطة من
// المصدر البرسلو ليهم حسب الوصف العايزو انا» — mind map generation by
// Muse or Gemini from the source + his description, landing as a real
// editable map in Mind Studio.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const gen = readFileSync(root + 'apex-generate.js', 'utf8');
const studio = readFileSync(root + 'mind-studio.html', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const core = readFileSync(root + 'apex-core.js', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// kind registered in the one generation center, provider per feature
ok(gen.includes("mindmap: { icon: '🧠', ar: 'خريطة ذهنية'"), 'mindmap kind tile');
ok(gen.includes("feature: 'mindmap'"), 'provider choice saved per mindmap feature');
ok(gen.includes("'ppt', 'cards', 'questions', 'mindmap', 'audio'"), 'mindmap in ORDER');
ok(gen.includes("mindmap: { muse: 'text', gemini: 'inline-text' }"), 'both providers wired honestly');
ok(gen.includes('حسب وصف المستخدم التالي حرفيًا'), 'prompt: his description is the binding spec');
ok(gen.includes('من المصدر المرفق'), 'prompt: from the sent source');
ok(gen.includes('أعد JSON فقط'), 'prompt: strict JSON only');
ok(gen.includes('اكتب وصفك للخريطة'), 'description box placeholder for mindmap');
ok(gen.includes("if (kind === 'mindmap') work = work.then"), 'engine finishes mindmap into studio');
ok(gen.includes("indexedDB.open('apex-mind-studio', 1)"), 'saves into Mind Studio IDB');
ok(gen.includes('افتح الخريطة في Mind Studio'), 'open-in-studio result button');
ok(gen.includes("location.hash = '#/mindstudio'"), 'navigates inside APEX, never leaves');

// Mind Studio entry + receiving the generated map
ok(studio.includes('data-act="genMap"'), 'studio home generate button');
ok(studio.includes('✨ توليد بزولاي / Gemini'), 'button names both providers');
ok(studio.includes('gen.open("mindmap",{})'), 'opens center on mindmap kind');
ok(studio.includes('apex-mindmap-generated'), 'studio listens for generated map');
ok(studio.includes('apex.mindmap.openId'), 'studio opens requested map on load');

// versions
ok(sw.includes("SW_VERSION = '5.349'"), 'SW 5.349');
ok(idx.includes('apex-generate.js?v=5.349'), 'cache-bust generate 5.349');
ok(core.includes('mind-studio.html?v=5.349'), 'cache-bust studio 5.349');

// functional: parse + build a real studio map from provider JSON
const slice = gen.slice(gen.indexOf('var MM_PALETTE'), gen.indexOf('function saveStudioMap'));
const L = (a) => a;
const { parseMindMap, buildStudioMap } = eval(slice + '\n;({ parseMindMap, buildStudioMap })');
const parsed = parseMindMap('```json\n{"title":"القلب","root":{"text":"Heart القلب","children":[' +
  '{"text":"Chambers","children":[{"text":"Atria","children":[]},{"text":"Ventricles","children":[]}]},' +
  '{"text":"Valves","children":[{"text":"Mitral","children":[]}]}]}}\n```');
ok(parsed.title === 'القلب' && parsed.nodeCount === 6, 'parses fenced JSON, counts nodes');
const map = buildStudioMap(parsed, 'muse');
ok(map.roots.length === 1 && Object.keys(map.nodes).length === 6, 'studio map node graph built');
const rootNode = map.nodes[map.roots[0]];
ok(rootNode.children.length === 2 && rootNode.parent === null, 'root branches wired');
const branch = map.nodes[rootNode.children[0]];
ok(branch.parent === rootNode.id && branch.children.length === 2, 'parent/children consistent');
ok(branch.color !== map.nodes[rootNode.children[1]].color, 'main branches get distinct colors');
ok(map.schema === 2 && map.source === 'ai-generate-muse', 'studio schema + provenance');
assert.throws(() => parseMindMap('لا خريطة هنا'), /JSON/); n++;
assert.throws(() => parseMindMap('{"title":"x","root":{"text":"وحيد","children":[]}}'), /فروع/); n++;

// Fariss follow-up: assistant never floating, writing line above bottom bar
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
ok(ai.includes('واجهة المساعد ما تكون طافية نهائيًا وسطر الكتابة فوق'), 'rule recorded');
ok(ai.includes('.apex-assistant-page{border-radius:0!important;box-shadow:none!important'), 'no floating card');
ok(ai.includes('.apex-assistant-page .axd-gem-adv{position:static!important'), 'settings in flow, never absolute');
ok(ai.includes('height:calc(var(--axd-vvh,100dvh) - var(--bottom-h,68px)'), 'assistant ends above bottom bar on phones');
ok(ai.includes('body:has(.apex-assistant-page) #zb-boot-fab'), 'floaters hidden while assistant open');
ok(idx.includes('apex-ai.js?v=5.349'), 'cache-bust ai 5.349');

// Fariss follow-up: small draggable Zolai pill, never conflicts with bottom bar
const muse = readFileSync(root + 'apex-muse.js', 'utf8');
const css33 = readFileSync(root + 'apex-v5333.css', 'utf8');
ok(muse.includes('small floating pill, draggable'), 'draggable pill recorded');
ok(muse.includes('min-height:44px;height:44px'), 'small 44px pill');
ok(muse.includes('touch-action:none'), 'drag does not scroll page');
ok(muse.includes('fabBottomLimit'), 'clamped above bottom bar');
ok(muse.includes('apex.muse.fabPos'), 'position persists');
ok(muse.includes('Date.now() - fabDraggedAt < 350'), 'drag never opens chat');
ok(!css33.includes('#amr-fab{bottom:'), 'old pinning removed');
ok(css33.includes('body.apex-mindstudio-open #amr-fab{display:none!important}'), 'hidden in Mind Studio');
ok(idx.includes('apex-muse.js?v=5.349'), 'cache-bust muse 5.349');

// Fariss: one APEX map with every button, auto fullscreen, bring-back-bar
const amap = readFileSync(root + 'apex-map.js', 'utf8');
const core2 = readFileSync(root + 'apex-core.js', 'utf8');
ok(amap.includes('ألغِ الكل: خريطة واحدة مركزها APEX'), 'one-map rule recorded');
ok(amap.includes("['APEX 27', 'APEX 27', null,"), 'center is APEX');
for (const r of ['home','library','flashcards','mindstudio','anatomy','exams','ai','settings','backup','social','planner','notes','pomodoro','stats','search','profile','lectures','audiolec','videotr','brain','today'])
  ok(amap.includes("route('" + r + "')"), 'map node route ' + r);
ok(amap.includes("gen('mindmap')") && amap.includes("gen('ppt')"), 'generate kinds are branches');
ok(amap.includes('requestFullscreen'), 'auto fullscreen on open');
ok(amap.includes('إرجاع الشريط'), 'bring-back-bar button');
ok(amap.includes('body.apex-map-open #bottomnav'), 'bottom bar hidden while map open');
ok(core2.includes('window.ApexMap.open()'), 'bottom bar opens the map instead of More');
ok(idx.includes('apex-map.js?v=5.349'), 'map script loaded');

console.log('mindmap-generate-v5349', n + '/' + n, 'PASS');
