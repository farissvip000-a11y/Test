// v5.162: offline no-AI quiz from cards + exam errors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../apex-decisive.js');
const cards = [
  { id: 'a', deckId: 'd1', type: 'basic', fields: { front: 'ما أكبر شريان؟', back: 'الأورطي', extra: 'مرجع تشريح' } },
  { id: 'b', deckId: 'd1', type: 'basic', fields: { front: 'ما صمام البطين الأيسر؟', back: 'الميترالي' } },
  { id: 'c', deckId: 'd1', type: 'basic', fields: { front: 'أين يصب الوريد الأجوف؟', back: 'الأذين الأيمن' } },
  { id: 'd', deckId: 'd2', type: 'basic', fields: { front: 'ما عظم الفخذ؟', back: 'أطول عظم' } },
  { id: 'e', deckId: 'd1', type: 'cloze', ord: 1, fields: { cloze: 'يضخ {{c1::البطين الأيسر}} الدم للأورطي' } },
  { id: 'f', deckId: 'd1', type: 'basic', occlusion: 1, fields: { front: '<img src="data:image/jpeg;base64,AA">', back: 'x' } },
];
const weak = [{ qid: 'q1', misses: 2, provenWeak: true, question: { id: 'q1', text: 'سؤال امتحان سابق؟', options: ['أ', 'ب', 'ج'], correct: 1, explanation: 'لأن ب' } }];

test('quiz mixes exam errors first, cards, cloze; distractors from own backs', () => {
  const q = D.buildOfflineQuiz({ cards, examWeak: weak, count: 10, seed: 's1' });
  assert.equal(q.aiUsed, false); assert.equal(q.offline, true);
  assert.equal(q.items[0].source, 'exam-error');
  assert.ok(q.sources.cards >= 3 && q.sources.cloze === 1);
  const backs = new Set(['الأورطي', 'الميترالي', 'الأذين الأيمن', 'أطول عظم', 'البطين الأيسر']);
  for (const item of q.items.filter((x) => x.source !== 'exam-error')) {
    assert.ok(item.options.length >= 3 && item.options.length <= 4);
    assert.ok(item.options.every((o) => backs.has(o)), 'no invented options');
    assert.equal(new Set(item.options).size, item.options.length);
  }
  assert.ok(!q.items.some((x) => x.cardId === 'f'), 'occlusion/image cards excluded');
});
test('seeded deterministic; grade counts and wrong list', () => {
  const a = D.buildOfflineQuiz({ cards, examWeak: weak, seed: 'day1' });
  const b = D.buildOfflineQuiz({ cards, examWeak: weak, seed: 'day1' });
  assert.deepEqual(a.items.map((x) => [x.id, x.options]), b.items.map((x) => [x.id, x.options]));
  const answers = {}; a.items.forEach((x, i) => { answers[x.id] = i === 0 ? (x.correctIndex + 1) % x.options.length : x.correctIndex; });
  const g = D.gradeOfflineQuiz(a, answers);
  assert.equal(g.done, true); assert.equal(g.correct, a.total - 1); assert.equal(g.wrong.length, 1);
});
test('empty pool explains honestly, never fabricates', () => {
  const q = D.buildOfflineQuiz({ cards: [cards[0]], examWeak: [], seed: 'x' });
  assert.equal(q.total, 0); assert.match(q.emptyReason, /لا نولّد أسئلة بـAI/);
});
test('wiring v5.162 inside exams, wrong answers feed error notebook', () => {
  assert.equal(D.VERSION, '5.196');
  const src = readFileSync(new URL('../apex-decisive.js', import.meta.url), 'utf8');
  assert.match(src, /mountOfflineQuiz\(host, data, state, save\)/);
  assert.match(src, /اختبار أوفلاين بلا AI/);
  assert.match(src, /سُجل في دفتر الأخطاء/);
  const slice = src.slice(src.indexOf('buildOfflineQuiz'), src.indexOf('trustAudit'));
  assert.doesNotMatch(slice, /fetch\(|gemini/i);
});
