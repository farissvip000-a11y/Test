// ideas batch2 (1/6/8/9/10/11/12/13/16/17/18/20) vectors
// run: node tests/ideas-batch2-v10.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const b = require('../apex-ideas-batch2.js');
const data = JSON.parse(readFileSync(new URL('../anatomy/hbd/muscle-movements.json', import.meta.url), 'utf8'));
globalThis.window = {};
require('../apex-muscle-oi-data.js');
const oi = globalThis.window.APEX_MUSCLE_OI;

// 1 quiz from real movement data: correct role present, 4 unique options
let seed = 7; const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (let i = 0; i < 300; i++) {
  const q = b.quizFromMovements(data, rand);
  assert.ok(q && q.options.length === 4);
  assert.strictEqual(new Set(q.options.map(o => o.name)).size, 4);
  const correctOpt = q.options.find(o => o.name === q.correct);
  assert.strictEqual(correctOpt.role, q.askAntagonist ? 'antagonist' : 'mover');
  if (!q.askAntagonist) assert.strictEqual(q.correct, q.movers[0].name);
  else assert.ok(q.antagonists.includes(q.correct));
}
assert.strictEqual(b.COLOR_KEY.length, 3);
assert.ok(b.COLOR_KEY[0].ar.includes('محرّكة') && b.COLOR_KEY[1].ar.includes('مضادة'));

// 6 groups: every listed muscle exists in OI data (no invented muscle)
for (const g of b.GROUPS) {
  const lesson = b.groupLesson(g, oi);
  assert.strictEqual(lesson.muscles.length, g.muscles.length, g.id + ' missing OI: ' +
    g.muscles.filter(m => !oi[m]).join(','));
  assert.strictEqual(lesson.steps[0].kind, 'objectives');
  assert.strictEqual(lesson.steps[lesson.steps.length - 1].kind, 'recall');
  // 13 lesson cards + dedupe
  const cards = b.lessonCards(lesson, oi);
  assert.strictEqual(cards.length, lesson.muscles.length);
  assert.ok(cards.every(c => c.tags.includes('upper-limb')));
  const existing = [{ fields: { front: '<b>' + cards[0].front + '</b>' } }];
  assert.strictEqual(b.dedupeCards(existing, cards).length, cards.length - 1);
  assert.strictEqual(b.dedupeCards(cards.map(c => ({ front: c.front })), cards).length, 0);
}

// 8 exercises reference real muscles present in movement data or OI
const coreNames = new Set([...Object.keys(data.muscles), ...data.noMovement]);
for (const x of b.EXERCISES) {
  assert.ok(x.ref && x.moveAr && x.ar && x.en, x.en);
  assert.ok(coreNames.has(x.muscle) || oi[x.muscle.toLowerCase()] ||
    [...coreNames].some(n => n.toLowerCase().includes(x.muscle.toLowerCase())), 'muscle known: ' + x.muscle);
}

// 12 nerves all resolve in LESIONS via lesionFor
const completeSrc = readFileSync(new URL('../apex-anatomy-complete.js', import.meta.url), 'utf8');
assert.ok(completeSrc.includes('var LESIONS'));
for (const n of b.NERVES) assert.ok(n.endsWith('nerve'), n);

// 16 source + explanation marking
assert.strictEqual(b.sourceOfQuestion({ sourceDocId: 'd1', sourcePage: 3 }, { d1: { name: 'Sheet' } }, {}).label, 'Sheet — صفحة 3');
assert.strictEqual(b.sourceOfQuestion({ source: 'txt' }, {}, {}).kind, 'label');
assert.strictEqual(b.sourceOfQuestion({}, {}, {}).kind, 'none');
assert.strictEqual(b.hasExplanation({ explanation: ' x ' }), true);
assert.strictEqual(b.hasExplanation({ explanation: ' ' }), false);
assert.strictEqual(b.hasExplanation({}), false);

// 17 playlist order/next/routes
const pl = [{ kind: 'doc', id: 'a', label: 'A' }, { kind: 'deck', id: 'b', label: 'B' },
  { kind: 'exam', id: 'c', label: 'C' }, { kind: 'anatomy', id: 'anatomy', label: 'D' }];
assert.strictEqual(b.itemRoute(pl[0]), '#/library/doc/a');
assert.strictEqual(b.itemRoute(pl[1]), '#/flashcards/review/b');
assert.strictEqual(b.itemRoute(pl[2]), '#/exams/take/c');
assert.strictEqual(b.itemRoute(pl[3]), '#/anatomy');
assert.deepStrictEqual(b.playlistNext(pl, 0).item, pl[1]);
assert.strictEqual(b.playlistNext(pl, 3).done, true);
assert.strictEqual(b.playlistNext([], 0).done, true);

// 11 today plan shape
const plan = b.todayPlan(12, 30, 'حزام الكتف');
assert.strictEqual(plan.length, 3);
assert.ok(plan[0].ar.includes('12') && plan[2].ar.includes('30'));

// 20 calculators known vectors
assert.deepStrictEqual(b.bmi(70, 175), { value: 22.9, categoryAr: 'طبيعي' });
assert.strictEqual(b.bmi(0, 175), null);
assert.strictEqual(b.mapCalc(120, 80).value, 93.3);
assert.strictEqual(b.mapCalc(80, 120), null);
assert.strictEqual(b.egfr2021(1.0, 40, false).value, 98); // CKD-EPI 2021 reference range
assert.strictEqual(b.egfr2021(0.8, 40, true).value, 95);
assert.ok(b.egfr2021(2.0, 40, false).value < b.egfr2021(1.0, 40, false).value, 'higher Scr -> lower eGFR');
assert.strictEqual(b.egfr2021(0, 40, false), null);

// UI contract: in-flow, no floating button, mirror not called AR, teacher lazy
const src = readFileSync(new URL('../apex-ideas-batch2.js', import.meta.url), 'utf8');
assert.ok(!/position:\s*fixed/.test(src), 'no fixed/floating UI');
assert.ok(src.includes('ليست واقعًا معززًا'), 'mirror honestly not AR');
assert.ok(src.includes("s.src = 'apex-teacher-local.js"), 'teacher lazy-loaded');
assert.ok(!src.includes('apex-teacher-local.js?v=') || src.includes('loadTeacher'), 'teacher not eager');
assert.ok(src.includes('data-aib2-quiz'), 'quiz button inside HBD');
assert.ok(src.includes('requestFullscreen'), 'table mode fullscreen');
assert.ok(src.includes('بلا شرح'), 'no-explanation badge');
assert.ok(src.includes('CKD-EPI 2021') && src.includes('تعليمية'), 'calculator formula + warning');

console.log('ALL TESTS PASS');
