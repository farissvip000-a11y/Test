/* P1 Fariss: highlighting alone NEVER summons; explicit request only,
   with exact part/side matching. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const lib = read('apex-library.js'), ov = read('apex-anatomy-overlay.js'), lens = read('apex-term-lens.js');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL') + ' ' + m); };

const applyBody = lib.slice(lib.indexOf('function applyHl'), lib.indexOf('function summonSel'));
ok(!applyBody.includes('summonSel('), 'PDF highlight apply does not summon');
ok(!lib.includes('saveHl(); summonSel(color)'), 'no auto-summon after PDF highlight save');
ok(!lib.includes('drawPage(pg); summonP(color)'), 'no auto-summon after PPT highlight');
ok(!/recolor\(color\) \{[^}]*summonSel/.test(lib), 'PDF recolour does not summon');
ok(!/recolorP\(color\) \{[^}]*summonP/.test(lib), 'PPT recolour does not summon');
ok((lib.match(/🦴 استدعاء/g) || []).length >= 2, 'explicit summon button remains in PDF+PPT bars');
ok(ov.includes('selNow && !selNow.isCollapsed'), 'overlay word-tap bails while a highlight selection exists');
ok(lens.includes('if (s && !s.isCollapsed) return; // selection bar handles highlighted words'),
  'term-lens tap bails while highlighted; bar buttons are explicit');

/* functional exact part/side resolution against the real index */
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
for (const [q, en, side, part] of [
  ['right femur', 'femur', 'right', null],
  ['left femur', 'femur', 'left', null],
  ['head of right femur', 'femur', 'right', 'Head'],
  ['greater trochanter of left femur', 'femur', 'left', 'Greater trochanter'],
]) {
  const hit = await api.resolveWord(q);
  if (en) ok(hit && hit.item.en.toLowerCase() === en && hit.item.side === side && (hit.part || null) === part,
    `${q} -> ${en}/${side}/${part} (got ${hit && hit.item.en}/${hit && hit.item.side}/${hit && hit.part})`);
  else console.log('INFO', q, '->', hit && hit.item.en, hit && hit.item.side);
}
ok((await api.resolveWord('head')) === null, 'generic word alone resolves to nothing');
for (const [q, minParts] of [['pectoralis major', 4], ['right pectoralis major', 2], ['biceps brachii', 4], ['deltoid', 4]]) {
  const hit = await api.resolveWord(q);
  ok(hit && hit.fjs && hit.fjs.length >= minParts,
    q + ' summons all its parts (' + (hit && hit.fjs && hit.fjs.length) + '), not one head');
  if (q.startsWith('right')) ok(hit && hit.item.side === 'right', q + ' side=right');
}

/* ambiguity: no side in text or context -> explicit options, never a guess */
{
  const amb = await api.resolveWord('femur');
  ok(amb && amb.ambiguous && amb.options.length === 2, 'femur without side -> 2 explicit options (got ' + JSON.stringify(amb && amb.options && amb.options.map(o=>o.label)) + ')');
  const ctxR = await api.resolveWord('femur', 'the right thigh bone articulates with the pelvis');
  ok(ctxR && ctxR.ambiguous && /حسب السياق/.test(ctxR.options[0].label) && /Right/.test(ctxR.options[0].label),
    'femur + right context -> options, context side labelled hint first (never guessed)');
  const ctxL = await api.resolveWord('head of femur', 'في الجهة اليسار يتصل الرأس بالحُق');
  console.log('INFO arabic-left context ->', ctxL && ctxL.item.en, ctxL && ctxL.item.side, ctxL && ctxL.part, 'ambiguous', !!(ctxL && ctxL.ambiguous));
  const ambM = await api.resolveWord('pectoralis major');
  ok(ambM && ambM.ambiguous && ambM.options.length === 3, 'pectoralis major without side -> left/right/both options');
  const ctxM = await api.resolveWord('pectoralis major', 'the right pectoral region');
  ok(ctxM && ctxM.ambiguous && ctxM.options.length === 3 && /حسب السياق/.test(ctxM.options[0].label),
    'pectoralis major + right context -> left/right/both options, hint first');
  ok(ov.includes('showAmbiguous') && ov.includes('data-axo-option'), 'ambiguous summon shows explicit option buttons');
  ok(lib.includes('ctxOf(txt)') && lib.includes('context,'), 'PDF/PPT explicit summon passes surrounding context');
}
console.log(`\nanatomy-summon-explicit-p1: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
