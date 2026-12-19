// v5.168 bundle: hybridSearch limit 0 + repeat-search cache, repair
// duplicate options, planner negative duration/durationMin, Arabic-digit
// WER, fuzzy transposition, benchmark null/partial crash, calibration
// clamp, gradeSpotter junk grade + __proto__ id, transcript out-of-order,
// error id/guid collisions, empty mechanism lab, shapeCtx/shapeReadResult
// cap bypass + circular, attribution mislabel, version/cache.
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

test('hybridSearch explicit limit 0/-3 returns []', () => {
  assert.deepEqual(Q.hybridSearch([{ text: 'heart' }], 'heart', { limit: 0 }), []);
  assert.deepEqual(Q.hybridSearch([{ text: 'heart' }], 'heart', { limit: -3 }), []);
  assert.equal(Q.hybridSearch([{ text: 'heart' }], 'heart', { limit: 1 }).length, 1);
});

test('hybridSearch repeat cache: same results, stale text re-indexed', () => {
  const items = Array.from({ length: 300 }, (_, i) => ({ title: 'doc ' + i, text: 'القلب يضخ الدم '.repeat(100) }));
  const a = Q.hybridSearch(items, 'القلب');
  const b = Q.hybridSearch(items, 'القلب');
  assert.deepEqual(b.map(r => [r.item.title, r.score]), a.map(r => [r.item.title, r.score]));
  items[0].text = 'الكبد '.repeat(100);
  assert.equal(Q.hybridSearch([items[0]], 'الكبد').length, 1);
  assert.equal(Q.hybridSearch([items[0]], 'القلب').length, 0);
});

test('repairExamQuestion dedupes duplicate options, correct remapped', () => {
  const r = Q.repairExamQuestion({ text: 'What is the heart?', options: ['Pump', 'pump', 'Lung'], correct: 1, explanation: 'x' });
  assert.deepEqual(r.question.options, ['Pump', 'Lung']);
  assert.equal(r.question.correct, 0); // pointed at the dropped duplicate
  assert.equal(Q.validateExamQuestion(r.question).valid, true);
});

test('planner: negative duration invents no 23h conflict; durationMin honoured', () => {
  assert.deepEqual(Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '10:00', duration: -60, title: 'a' },
    { id: 2, date: '2026-12-19', start: '09:30', duration: 60, title: 'b' }]), []);
  assert.equal(Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '10:00', durationMin: 120, title: 'a' },
    { id: 2, date: '2026-12-19', start: '11:00', durationMin: 60, title: 'b' }]).length, 1);
});

test('WER folds Arabic-Indic digits; fuzzy covers 5-letter transposition', () => {
  assert.equal(Q.wordErrorRate('الجرعة ٥ ملغ', 'الجرعة 5 ملغ').wer, 0);
  assert.ok(Q.fuzzyTokenScore('heart', 'haert') > 0);
  assert.equal(Q.hybridSearch([{ title: 'heart' }], 'haert').length, 1);
});

test('scoreBenchmark/benchmarkPacket survive null/partial runs', () => {
  for (const run of [null, undefined, {}, { scores: { A: {} }, samples: {} }, { scores: 'x' }]) {
    const r = S.scoreBenchmark(run);
    assert.equal(r.superiorityClaim, false);
    assert.equal(r.winner, null);
    assert.equal(r.complete.A, false);
  }
  assert.match(S.benchmarkPacket(null), /Run: unassigned/);
  assert.match(S.benchmarkPacket({ id: 'r1' }), /Run: r1/);
});

test('calibration clamps out-of-range confidence into buckets', () => {
  const c = D.calibration([{ confidence: 150, correct: true }, { confidence: -20, correct: false }]);
  assert.equal(c.buckets[3].n, 1); assert.equal(c.buckets[3].accuracy, 100);
  assert.equal(c.buckets[0].n, 1); assert.equal(c.buckets[0].accuracy, 0);
});

test('gradeSpotter: junk grade is a no-op; __proto__ id stored as data', () => {
  assert.deepEqual(D.gradeSpotter({}, 'x', 'banana', 1000), {});
  const s = D.gradeSpotter({}, '__proto__', 'good', 1000);
  assert.deepEqual(Object.keys(s), ['__proto__']);
  assert.equal({}.polluted, undefined);
  assert.equal(D.gradeSpotter({}, 'heart', 'good', 1000).heart.reps, 1);
});

test('parseTranscript flags decreasing timestamps invalid', () => {
  const bad = D.parseTranscript('[00:30] a\n[00:10] b');
  assert.equal(bad.valid, false);
  assert.equal(bad.errors[0].reason, 'out-of-order');
  assert.equal(D.parseTranscript('[00:10] a\n[00:30] b').valid, true);
});

test('error ids/guids do not collide for id-less distinct errors', () => {
  assert.notEqual(D.recordError({ title: 'A', at: 1 }).id, D.recordError({ title: 'B', at: 1 }).id);
  assert.equal(D.recordError({ title: 'A', at: 1 }).id, D.recordError({ title: 'A', at: 1 }).id);
  const g1 = D.errorToCard({ title: 'A' }, { text: 'q1?', options: ['a'], correct: 0 }).guid;
  const g2 = D.errorToCard({ title: 'B' }, { text: 'q2?', options: ['a'], correct: 0 }).guid;
  assert.notEqual(g1, g2);
});

test('empty mechanism lab does not auto-pass', () => {
  assert.equal(D.checkMechanismOrder({ steps: [] }, []).correct, false);
  assert.equal(D.checkMechanismOrder(null, []).correct, false);
});

test('shapeCtx/shapeReadResult caps hold for unknown fields; circular safe', () => {
  assert.ok(JSON.stringify(B.shapeCtx({ notes: 'y'.repeat(100000) })).length <= 24000);
  assert.ok(JSON.stringify(B.shapeReadResult({ notes: 'x'.repeat(100000) })).length <= 60000);
  assert.ok(JSON.stringify(B.shapeReadResult({ text: 'x'.repeat(100000) })).length <= 60000);
  assert.ok(JSON.stringify(B.shapeCtx({ items: Array.from({ length: 5000 }, (_, i) => ({ id: i })) })).length <= 24000);
  const o = { a: 1 }; o.self = o;
  assert.equal(B.shapeCtx(o).self, '[circular]');
  // known-field shaping unchanged
  assert.ok(JSON.stringify(B.shapeCtx({ transcript: { text: 'y'.repeat(100000) } })).length <= 24000);
});

test('attribution: gemini/system not labelled as local logic', () => {
  assert.match(B.attributionLabel('gemini'), /Gemini/);
  assert.equal(B.attributionLabel('system'), 'نظام APEX');
  assert.equal(B.attributionLabel('zolai'), 'من زولاي');
  assert.equal(B.attributionLabel('local'), 'منطق APEX المحلي');
});

test('version 5.168 wiring + changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.169');
  assert.equal(T.version, '5.169'); // transport unchanged this cycle
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge'])
    assert.ok(idx.includes(m + '.js?v=5.169'), m);
  assert.ok(idx.includes('apex-zolai-transport.js?v=5.169'));
  assert.ok(idx.includes("const APP_VERSION = '5.169'"));
  assert.match(sw, /const CACHE = 'apex-27-v5\.169'/);
  assert.ok(idx.includes('wb-anatomy.js?v=5.164'));
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
