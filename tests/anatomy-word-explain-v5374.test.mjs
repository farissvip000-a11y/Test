// v5.374 Fariss: «عايز اضيف شرح ونص للمجسم» + «اربط الاستدعاء بكلمة محددة داخل PDF/PPT».
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ov = read('apex-anatomy-overlay.js'), vt = read('apex-vt.js'), lib = read('apex-library.js');
const idx = read('index.html'), sw = read('service-worker.js');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL') + ' ' + m); };

// explanation + text with the summoned model
ok(ov.includes("text: L('شرح', 'Explain')"), 'overlay has شرح button in the pill bar');
ok(ov.includes('شرح ونص المجسم'), 'overlay explanation panel titled شرح ونص المجسم');
ok(ov.includes('apex.axo.note.'), 'own text saved on-device per structure/part (overlay)');
ok(ov.includes('نسخ الشرح والنص'), 'copy explanation+text button (overlay)');
ok(ov.includes('أجزاء العظمة المسماة'), 'bone parts listed in explanation');
ok(vt.includes('an-explain') && vt.includes('شرح ونص المجسم'), 'main anatomy card has explanation+text section');
ok(vt.includes('apex.anatomy.note.'), 'own text saved on-device per structure/part (main viewer)');

// word-linked summon inside PDF/PPT
ok(ov.includes('function wireWordLink(root)'), 'word tap wired on reader roots');
ok(ov.includes("closest('.textLayer, .ppt-slide, .ocr-layer')"), 'word tap reads PDF textLayer + PPT slide + OCR layer');
ok(ov.includes('resolveWordContext(ctx.tokens, ctx.tapIdx)'), 'tapped word resolved in context, longest exact phrase');
ok(ov.includes('WORD_GENERIC'), 'generic words alone never summon');
ok(ov.includes('الكلمة المضغوطة داخل الملف'), 'explanation shows the tapped word + page/slide');
ok(lib.includes('summonSel') && lib.includes('summonP'), 'selection bars in PDF and PPT have summon action');
ok((lib.match(/🦴 استدعاء/g) || []).length >= 2, '🦴 استدعاء button in both selection bars');
ok(idx.includes('apex-anatomy-overlay.js?v=5.374') && idx.includes('apex-vt.js?v=5.374'), 'index busts anatomy files to 5.374');
ok(sw.includes("SW_VERSION = '5.374'"), 'SW 5.374');
ok(lib.includes('summonP(color)') && lib.includes('summonSel(color)'), 'highlighting a word summons its organ in PPT and PDF');
ok(ov.includes('onlyIfHit'), 'highlighting a non-anatomical word stays a plain highlight');
ok(ov.includes('axo-note-colors') && vt.includes('an-note-colors'), 'writing colours in explanation (overlay + main)');
ok(!lib.includes("dispatchEvent(new CustomEvent('apex:summon-anatomy'"), 'no lost summon event: direct API + lazy load');

// functional: resolve real words against the real index
const index = read('apex-anatomy-overlay-index.json');
const sandbox = { console, performance, URL, Map, Set, Promise,
  CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
  navigator: { onLine: true }, location: { href: 'https://example.test/' },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  sessionStorage: { getItem: () => null },
  fetch: async () => ({ ok: true, text: async () => index }),
  caches: { open: async () => ({ match: async () => null, put: async () => {} }), match: async () => null },
  MutationObserver: class { observe() {} },
  requestIdleCallback: (fn) => setTimeout(fn, 0),
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: (fn) => setTimeout(fn, 0), cancelAnimationFrame: clearTimeout };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
sandbox.document = { documentElement: { lang: 'ar' }, currentScript: { src: 'https://example.test/apex-anatomy-overlay.js' },
  readyState: 'loading', addEventListener: () => {}, querySelector: () => null, querySelectorAll: () => [],
  createElement: () => ({ style: {}, dataset: {}, append() {}, setAttribute() {} }),
  head: { appendChild() {} }, body: { append() {} } };
sandbox.addEventListener = () => {}; sandbox.dispatchEvent = () => true;
vm.createContext(sandbox); vm.runInContext(ov, sandbox);
const api = sandbox.ApexAnatomyOverlay;
const femur = await api.resolveWord('femur');
ok(femur && femur.item.en === 'femur', 'word femur -> femur model');
const right = await api.resolveWord('right femur');
ok(right && right.item.side === 'right', 'right femur -> right side');
const head = await api.resolveWord('head of femur');
ok(head && head.item.en === 'femur' && head.part === 'Head', 'head of femur -> femur + Head part');
const gt = await api.resolveWord('greater trochanter');
ok(gt && gt.item.en === 'femur' && gt.part === 'Greater trochanter', 'greater trochanter -> femur + part');
const alias = await api.resolveWord('shoulder blade');
ok(alias && alias.item.en === 'scapula', 'shoulder blade -> scapula');
const ar = await api.resolveWord('عظم الفخذ');
ok(ar && ar.item.en === 'femur', 'عظم الفخذ -> femur');
const generic = await api.resolveWord('head');
ok(generic === null, 'generic head alone summons nothing');

console.log(`\nanatomy-word-explain-v5374: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
