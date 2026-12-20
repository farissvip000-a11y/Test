// v5.177 bundle: interleaved proto topic crash + 26s perf, examReport/
// gradeOfflineQuiz inherited/''/bool answers + proto topic pollution,
// calibration junk-evidence verdict, normalizeConfidence coercion/Arabic
// digits, spotterPlan slice-before-sort, dataLab %/scientific/Arabic
// decimal/ISO-date, occlusion dedupe collision, cloze c0, offline-quiz
// constructor option + colon answer + pool perf, itemAnalysis proto topic,
// mergeRecords toString/ISO stamps, stampFields string/junk, orderQueue
// ISO/bool seq, timingStats null/junk, FSRS helper coercion, anatomy
// proto subject crash, transitionXml constructor, attributionLabel
// inherited, stableStringify collisions, bytesFromBase64 urlsafe/junk,
// encodeWav16k null, version/cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../apex-quality.js');
const D = require('../apex-decisive.js');
const S = require('../apex-studio.js');
const B = require('../apex-bridge.js');
const T = require('../apex-zolai-transport.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const now = Date.now();

test('interleavedExam: proto/constructor topics do not crash', () => {
  const r = D.interleavedExam({ questions: [
    { id: 1, text: 'q one here', topic: '__proto__' },
    { id: 2, text: 'q two here', topic: 'constructor' },
  ] });
  assert.equal(r.questions.length, 2);
  assert.deepEqual(r.coverage.map((c) => c.selected), [1, 1]);
});

test('interleavedExam perf: 20k questions / 50 topics well under 1s', () => {
  const qs = Array.from({ length: 20000 }, (_, i) => ({ id: i, text: 'question heart ' + i, topic: 't' + (i % 50) }));
  const t = Date.now();
  const r = D.interleavedExam({ questions: qs, minutes: 180 });
  assert.equal(r.questions.length, 120);
  assert.ok(Date.now() - t < 1000, 'was ~26s in v5.170');
});

test('examReport: unanswered/bool/proto never grade correct or pollute', () => {
  const r = D.examReport({ questions: [
    { id: 1, type: 'mcq', options: ['a', 'b'], correct: 0, topic: '__proto__' },
    { id: '__proto__', type: 'mcq', options: ['a', 'b'], correct: 1, topic: 'x' },
    { id: 3, type: 'mcq', options: ['a', 'b'], correct: 1, topic: 'x' },
  ], answers: { 1: '', 3: true } });
  assert.equal(r.answered, 1);
  assert.equal(r.correct, 0);
  assert.equal(r.byTopic['__proto__'].total, 1);
  assert.equal({}.total, undefined);
  const ok = D.examReport({ questions: [{ id: 1, type: 'mcq', options: ['a', 'b'], correct: 1 }], answers: { 1: 1 } });
  assert.equal(ok.correct, 1);
});

test('gradeOfflineQuiz: inherited/empty/bool answers are not correct', () => {
  const r = D.gradeOfflineQuiz({ items: [
    { id: '__proto__', correctIndex: 0 }, { id: 2, correctIndex: 0 }, { id: 3, correctIndex: 1 },
  ] }, { 2: '', 3: true });
  assert.equal(r.correct, 0);
  assert.equal(r.done, false);
});

test('calibration: junk-confidence rows are not evidence', () => {
  const c = D.calibration(Array.from({ length: 12 }, () => ({ confidence: 'banana', correct: true })));
  assert.equal(c.n, 0);
  assert.match(c.verdict, /غير كافية/);
  const real = D.calibration(Array.from({ length: 12 }, () => ({ confidence: 90, correct: true })));
  assert.equal(real.n, 12);
  assert.doesNotMatch(real.verdict, /غير كافية/);
});

test('normalizeConfidence: bool/empty/array not coerced, Arabic digits read', () => {
  assert.equal(D.normalizeConfidence({ confidence: true }).value, 60);
  assert.equal(D.normalizeConfidence({ confidence: '' }).value, 60);
  assert.equal(D.normalizeConfidence({ confidence: [90] }).value, 60);
  assert.equal(D.normalizeConfidence({ confidence: '٩٠' }).value, 90);
  assert.equal(D.normalizeConfidence({ confidence: 90 }).value, 90);
});

test('spotterPlan: most-overdue beyond position 50 surfaces', () => {
  const cat = Array.from({ length: 60 }, (_, i) => ({ id: 's' + i }));
  const st = {}; cat.forEach((c, i) => { st[c.id] = { due: now + (60 - i) * 864e5 }; });
  const r = D.spotterPlan(cat, st);
  assert.equal(r.items.length, 50);
  assert.equal(r.items[0].id, 's59');
});

test('dataLab: %, scientific, Arabic decimal, ISO date not a value', () => {
  assert.equal(D.dataLab({ text: '50% 60% 70%' }).unit, '%');
  assert.deepEqual(D.dataLab({ text: '1.2e3 2.4e3' }).values, [1200, 2400]);
  assert.deepEqual(D.dataLab({ text: '٤٫٥ ٥٫٥ ٦٫٥' }).values, [4.5, 5.5, 6.5]);
  assert.deepEqual(D.dataLab({ text: '2026-12-19 values 10 20 30' }).values, [10, 20, 30]);
});

test('occlusionCard: different images with same prefix do not collide', () => {
  const r = [{ x: 0.1, y: 0.1, w: 0.2, h: 0.2 }];
  const a = D.occlusionCard({ imageDataUrl: 'data:image/png;base64,' + 'A'.repeat(300) + 'B'.repeat(100), rects: r });
  const b = D.occlusionCard({ imageDataUrl: 'data:image/png;base64,' + 'A'.repeat(300) + 'C'.repeat(100), rects: r });
  assert.notEqual(a.card.dedupeKey, b.card.dedupeKey);
});

test('clozeCardsFromHighlight: c0 is not a card', () => {
  const r = D.clozeCardsFromHighlight({ clozeText: '{{c0::heart}} and {{c1::lung}}' });
  assert.deepEqual(r.cards.map((c) => c.ord), [1]);
  assert.equal(D.clozeCardsFromHighlight({ clozeText: '{{c0::heart}} only' }).valid, false);
});

test('buildOfflineQuiz: constructor option kept, colon cloze answer whole', () => {
  const r = D.buildOfflineQuiz({ examWeak: [{ qid: 1, question: { text: 'Which term?', options: ['constructor', 'heart'], correct: 0 } }],
    cards: [
      { id: 1, fields: { front: 'What pumps blood?', back: 'heart' } },
      { id: 2, fields: { front: 'What breathes air?', back: 'lung' } },
      { id: 3, fields: { front: 'What filters blood?', back: 'kidney' } },
    ] });
  assert.ok(r.items.some((i) => i.stem === 'Which term?'));
  const cloze = D.buildOfflineQuiz({ cards: [
    { id: 1, type: 'cloze', fields: { cloze: 'Ratio is {{c1::1:2}} in the heart muscle' } },
    { id: 2, fields: { front: 'What pumps blood?', back: 'heart' } },
    { id: 3, fields: { front: 'What breathes air?', back: 'lung' } },
    { id: 4, fields: { front: 'What filters blood?', back: 'kidney' } },
  ] });
  const item = cloze.items.find((i) => i.cardId === 1);
  assert.ok(item && item.options[item.correctIndex] === '1:2');
});

test('buildOfflineQuiz perf: 1500 cards, count 10, well under 1s', () => {
  const cards = Array.from({ length: 1500 }, (_, i) => ({ id: i, fields: { front: 'Question number ' + i + ' about heart?', back: 'answer' + i } }));
  const t = Date.now();
  assert.equal(D.buildOfflineQuiz({ cards, count: 10 }).items.length, 10);
  assert.ok(Date.now() - t < 1000, 'was ~1.2s in v5.170');
});

test('itemAnalysis: proto topic does not pollute', () => {
  const r = Q.itemAnalysis([{ total: 1, detail: [{ qid: 1, points: 1, correct: true, topic: '__proto__' }] }]);
  assert.equal(r.weakTopics.length, 1);
  assert.equal(r.weakTopics[0].topic, '__proto__');
  assert.equal({}.n, undefined);
});

test('mergeRecords: toString field kept, ISO updated wins, junk stamps ignored', () => {
  assert.equal(Q.mergeRecords({ toString: 'mine', updated: 100 }, { updated: 200 }).toString, 'mine');
  assert.equal(Q.mergeRecords({ a: 1, updated: new Date(now).toISOString() }, { a: 2, updated: now - 1000 }).a, 1);
  const junk = Q.mergeRecords({ a: 1, updated: 'banana' }, { a: 2, updated: 'x' });
  assert.ok(junk.updated === undefined || Number.isFinite(junk.updated));
});

test('stampFields: bare string field and junk now do not throw/poison', () => {
  const r = Q.stampFields({ a: 1 }, 'a', now);
  assert.equal(r._fv.a, now);
  const j = Q.stampFields({ a: 1 }, ['a'], 'banana');
  assert.ok(Number.isFinite(j._fv.a) && Number.isFinite(j.updated));
});

test('orderQueue: ISO enqueuedAt ordered, bool seq does not jump queue', () => {
  const ids = Q.orderQueue([
    { id: 'iso', enqueuedAt: new Date(now - 864e5).toISOString() },
    { id: 'num', enqueuedAt: now },
    { id: 'bool', seq: true },
    { id: 'seq2', seq: 2 },
  ]).map((o) => o.id);
  assert.deepEqual(ids, ['seq2', 'iso', 'num', 'bool']);
});

test('timingStats: null/junk segments skipped, not NaN/throw', () => {
  const r = Q.timingStats([{ start: 0 }, null, { start: 'x' }], [{ start: 1 }, { start: 2 }, { start: 3 }]);
  assert.deepEqual(r, { pairs: 1, meanAbsMs: 1000, maxAbsMs: 1000, meanSignedMs: 1000 });
  assert.equal(Q.timingStats([null], [null]).pairs, 0);
});

test('FSRS helpers: bool/array coercion refused', () => {
  assert.equal(Q.normRetention(true), 0.9);
  assert.equal(Q.normRetention(0.9), 0.9);
  assert.equal(Q.retrievability(true, 5), 1);
  assert.equal(Q.retrievability(5, true), 0);
  assert.equal(Q.isLeech({ lapses: '9' }), false);
  assert.equal(Q.isLeech({ lapses: 9 }), true);
  assert.ok(Number.isFinite(Q.buryUntilTomorrow('banana')));
});

test('anatomy subject proto/constructor: unknown, no crash, no wrong organ', () => {
  assert.equal(S.normalizeAnatomySubject('__proto__'), null);
  assert.equal(S.normalizeAnatomySubject('constructor'), null);
  assert.equal(S.anatomyAsset('B', 'hero', '__proto__'), null);
  assert.equal(S.anatomySlide('B', { subject: 'constructor' }).images.length, 0);
  assert.ok(S.anatomyAsset('B', 'hero', 'heart'));
});

test('transitionXml constructor throws; attributionLabel inherited falls back', () => {
  assert.throws(() => S.transitionXml('constructor'));
  assert.match(S.transitionXml('fade'), /p:fade/);
  assert.equal(typeof B.attributionLabel('__proto__'), 'string');
  assert.equal(typeof B.attributionLabel('constructor'), 'string');
});

test('stableStringify: undefined/NaN/Date do not collide with null/{}', () => {
  assert.notEqual(B.stableStringify({ a: undefined }), B.stableStringify({ a: null }));
  assert.notEqual(B.stableStringify({ a: NaN }), B.stableStringify({ a: null }));
  assert.notEqual(B.stableStringify({ a: new Date(0) }), B.stableStringify({ a: {} }));
  assert.equal(B.stableStringify({ b: 1, a: 2 }), B.stableStringify({ a: 2, b: 1 }));
});

test('bytesFromBase64: urlsafe/no-pad decoded, junk empty; encodeWav16k null safe', async () => {
  assert.equal(new TextDecoder().decode(T.bytesFromBase64('aGVsbG8td29ybGQ')), 'hello-world');
  assert.equal(T.bytesFromBase64('!!!').length, 0);
  const blob = B.encodeWav16k(null);
  assert.equal(blob.size, 44);
});

test('version 5.177 wiring + all changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.195');
  assert.equal(T.version, '5.195');
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge', 'apex-zolai-transport'])
    assert.ok(idx.includes(m + '.js?v=5.195'), m);
  assert.ok(idx.includes("const APP_VERSION = '5.195'"));
  assert.ok(idx.includes("version: '5.195', policy: POLICY"));
  assert.match(sw, /const CACHE = 'apex-27-v5\.195'/);
  assert.ok(idx.includes('wb-anatomy.js?v=5.195'));
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
