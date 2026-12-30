/* Fariss 2026-12-30 stages 1+5: atlas joint motion (proven wrong —
   foot muscles flying with the arm, tearing 92/128) is closed from
   the student experience; muscle identity links into «الحركة
   المتناسقة» by exact name only, unmatched said plainly. */
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const vt = read('apex-vt.js'), idx = read('index.html'),
  gen = read('scripts/gen-precache.mjs'), hbd = read('apex-hbd-motion.js'),
  desc = read('apex-anatomy-describe.js');
// 1) old motion unreachable
ok(!idx.includes('apex-joint-motion.js'), 'index does not load joint-motion registry');
ok(!idx.includes('apex-motion-engine.js'), 'index does not load motion engine');
ok(!gen.includes('apex-joint-motion.js') && !gen.includes('apex-motion-engine.js'),
  'precache does not ship them');
for (const bad of ['data-play-action', 'data-move-id', 'data-motion-select',
  'شغّل الفعل', 'عضلات أثناء العمل', 'oiContract', 'applyMotionWeights',
  'ApexJointMotion', 'ApexMotionEngine', 'askOrPlay'])
  ok(!vt.includes(bad), 'viewer free of ' + bad);
ok(vt.includes('function startMuscleMotion() { return openHbdStudio(); }'),
  'compat entry only redirects');
ok(!desc.includes('شغّل الفعل'), 'describe card has no play-action');
// 2) identity link both ways, exact only
ok(vt.includes('افتحها في الحركة المتناسقة') && vt.includes('hbdContractFor(p, oi.k)'),
  'card identity link by proven OI key');
ok(hbd.includes('openForMuscle') && hbd.includes('غير موجودة في استوديو الحركة') &&
  !hbd.includes('غير مطابقة بالاسم'),
  'absent muscle said plainly with reason, no invented link');
ok(hbd.includes('افتحها في الأطلس') && hbd.includes('hasPartExact'),
  'reverse link only where exact atlas match proven');
ok(vt.includes('hasPartExact') && vt.includes('openPartByName'),
  'atlas exact-name jump helpers');
// 3) coverage counted, not claimed
const data = JSON.parse(read('anatomy/hbd/muscle-movements.json'));
const norm = (t) => String(t || '').toLowerCase().replace(/\((right|left)\)/g, '')
  .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const core = new Map();
for (const k of Object.keys(data.muscles)) core.set(norm(k), data.muscles[k].length);
for (const k of data.noMovement) core.set(norm(k), 0);
const oiSrc = read('apex-muscle-oi-data.js');
const D = new Function('window', oiSrc + ';return window.APEX_MUSCLE_OI;')({});
const keys = Object.keys(D);
const exact = keys.filter((k) => core.has(norm(k)));
const withMoves = exact.filter((k) => core.get(norm(k)) > 0);
const noMove = exact.filter((k) => core.get(norm(k)) === 0);
const unmatched = keys.filter((k) => !core.has(norm(k)));
const aliases = data.aliases || {};
const aliasResolved = unmatched.filter((k) => aliases[norm(k)]);
const byRel = {};
for (const k of aliasResolved) byRel[aliases[norm(k)].rel] = (byRel[aliases[norm(k)].rel] || 0) + 1;
const badTargets = Object.entries(aliases).flatMap(([k, v]) =>
  v.core.filter((c) => !core.has(norm(c))).map((c) => k + '->' + c));
console.log('OI keys', keys.length, 'exact', exact.length,
  'withMoves', withMoves.length, 'noMove', noMove.length,
  'aliasResolved', aliasResolved.length, JSON.stringify(byRel),
  'unresolved', unmatched.length - aliasResolved.length);
ok(keys.length === 259 && exact.length === 163 && withMoves.length === 130 &&
  noMove.length === 33, 'identity coverage 163/259 exact (130 moves, 33 none)');
ok(unmatched.length === 96 && aliasResolved.length === 96 &&
  byRel.synonym === 42 && byRel['part-of'] === 49 && byRel.split === 5 &&
  badTargets.length === 0,
  'all 96 formerly unmatched classified: 42 synonym, 49 part-of, 5 split, targets exist');
ok(aliases[norm('deltoid')].core.length === 3 &&
  aliases[norm('bucinator')].core[0] === 'Buccinator' &&
  aliases[norm('flexor accessorius')].core[0] === 'Quadratus plantae' &&
  aliases[norm('iliococcygeus')].core[0] === 'Levator ani' &&
  core.has(norm('biceps brachii')),
  'deltoid split into 3 heads, documented synonyms/part-of, biceps exact');
const names = JSON.parse(read('anatomy/names.json'));
const atlasEn = new Set(Object.values(names).map((v) => String(v.en || '').toLowerCase()));
const coreNames = [...Object.keys(data.muscles), ...data.noMovement];
const rev = coreNames.filter((k) => atlasEn.has(k.toLowerCase()));
console.log('reverse exact', rev.length, '/', coreNames.length);
ok(rev.length === 156, 'reverse coverage 156/395 exact');
// 4) screen use rules present
const ui = read('apex-ui-v5419.css');
ok(ui.includes('لازم نستفيد من') && ui.includes('-webkit-line-clamp:2'),
  'screen-use section + 2-line names');
ok(read('apex-v5234.css').includes('.an-spotter-toggle{position:static'),
  'spotter toggle in-flow, Zolai only floating');
console.log('anatomy-atlas-motion-closed PASS', n + '/' + n);
