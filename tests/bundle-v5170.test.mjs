// v5.177 bundle: 'constructor' option false-duplicate + repair drop,
// MCQ correct index out of range grading correct, itemAnalysis proto qid
// crash, FSRS grade coercion (true/[]/2.5) + Arabic-digit grade, FSRS
// reps/lapses junk + ISO lastReview/now, carry priority 'constructor',
// today-session duplicate ids, examWeakness __proto__ pollution,
// normalizeCause/anatomy-system inherited lookups, recordError ISO at +
// rankErrors NaN comparator, calibration invented low confidence,
// gradeSpotter NaN state, dataLab Arabic digits, curriculum-map indexing
// equivalence + speed, chunkSource explicit small cap, benchmark
// enoughSamples honesty, fmtMB/estimateUpload negative/Infinity,
// fileManifest null, version/cache.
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

test("validate/repair: option 'constructor' is not a duplicate", () => {
  const q = { type: 'mcq', text: 'Heart?', options: ['constructor', 'b'], correct: 0, topic: 't', difficulty: 'easy', explanation: 'e' };
  assert.equal(Q.validateExamQuestion(q).valid, true);
  assert.deepEqual(Q.repairExamQuestion(q).question.options, ['constructor', 'b']);
  assert.equal(Q.validateExamQuestion({ ...q, options: ['a', 'a'] }).valid, false);
});

test('gradeOne/scoreExam: correct index outside options never scores', () => {
  assert.equal(Q.gradeOne({ type: 'mcq', options: ['a', 'b'], correct: 99 }, 99).correct, false);
  assert.equal(Q.gradeOne({ type: 'mcq', options: ['a', 'b'], correct: -1 }, -1).correct, false);
  assert.equal(Q.gradeOne({ type: 'mcq', options: ['a', 'b'], correct: 1 }, 1).correct, true);
  assert.equal(Q.scoreExam([{ type: 'mcq', options: ['a', 'b'], correct: 99 }], [99]).percent, 0);
});

test('itemAnalysis: proto/constructor qids do not crash', () => {
  for (const qid of ['__proto__', 'constructor', 'toString']) {
    const r = Q.itemAnalysis([{ detail: [{ qid, points: 1, correct: true, topic: 'x' }] }]);
    assert.equal(r.items.length, 1);
    assert.equal(r.items[0].pValue, 1);
  }
});

test('fsrs grade: bool/array/fraction rejected, Arabic digit accepted', () => {
  for (const g of [true, [], [3], 2.5, 'constructor']) assert.throws(() => Q.fsrsSchedule({ state: 'new' }, g, now));
  assert.equal(Q.fsrsSchedule({ state: 'new' }, '٣', now).state, 'review');
  assert.equal(Q.fsrsSchedule({ state: 'new' }, '3', now).state, 'review');
  assert.equal(Q.fsrsSchedule({ state: 'new' }, 'good', now).state, 'review');
});

test('fsrs: junk reps/lapses and ISO lastReview/now normalised', () => {
  const r = Q.fsrsSchedule({ state: 'review', fsrs: { stability: 5, difficulty: 5, reps: 'x', lapses: 'banana', lastReview: new Date(now - 864e5).toISOString() } }, 3, now);
  assert.equal(r.fsrs.reps, 1);
  assert.equal(r.lapses, 0);
  assert.equal(r.fsrs.elapsedDays, 1);
  assert.ok(r.fsrs.retrievability > 0.9 && r.fsrs.retrievability < 1);
  assert.ok(Q.fsrsSchedule({ state: 'new' }, 3, new Date(now).toISOString()).due > now);
});

test("carryOverTasks: priority 'constructor' falls back, not undefined", () => {
  const [t] = Q.carryOverTasks([{ id: 1, date: '2026-01-01', priority: 'constructor' }], '2026-01-05');
  assert.ok(['high', 'med', 'low'].includes(t.priority));
});

test('today session: duplicate card ids produce one item each', () => {
  const s = D.buildTodaySession({ now, minutes: 30, cards: [
    { id: 1, state: 'review', due: now - 1 }, { id: 1, state: 'review', due: now - 1 },
    { id: 2, state: 'review', due: now - 1 }, { id: 3, state: 'new' }, { id: 3, state: 'new' },
  ] });
  assert.deepEqual(s.items.map((i) => i.id), ['due:1', 'due:2', 'new:3']);
  assert.equal(s.counts.due, 2);
  assert.equal(s.counts.fresh, 1);
});

test('examWeakness: __proto__ qid counted, Object.prototype untouched', () => {
  const w = D.examWeakness([{ ts: 1, detail: [{ qid: '__proto__', correct: false, answer: 0 }],
    snapshot: [{ id: '__proto__', text: 'Q?', options: ['a', 'b'], correct: 1 }] }], []);
  assert.equal(w.total, 1);
  assert.equal(w.items[0].qid, '__proto__');
  assert.equal({}.misses, undefined);
});

test('normalizeCause/anatomy system: inherited names are not values', () => {
  assert.equal(D.normalizeCause('constructor'), 'knowledge');
  assert.equal(D.normalizeCause('__proto__'), 'knowledge');
  assert.equal(D.normalizeCause('rush'), 'rush');
  assert.equal(D.recordError({ cause: 'constructor', title: 'q' }).causeAr, 'معرفة');
  assert.ok(!D.anatomyTouchCard({ ar: 'قلب', en: 'heart', system: '__proto__' }).explainEn.includes('undefined'));
});

test('recordError ISO at kept; rankErrors comparator never NaN', () => {
  assert.equal(D.recordError({ title: 'q', at: new Date(now - 864e5).toISOString() }).at, now - 864e5);
  assert.ok(Math.abs(D.recordError({ title: 'q' }).at - now) < 5000);
  const ranked = D.rankErrors([
    { id: 1, confidence: 'banana', at: 'banana' },
    { id: 2, confidence: 50, at: new Date(now).toISOString() },
    { id: 3, confidence: 90, at: now - 864e5 },
  ]);
  assert.deepEqual(ranked.map((e) => e.id), [3, 2, 1]);
});

test('calibration: missing/null/bool confidence is not low-confidence evidence', () => {
  const c = D.calibration([{ correct: true }, { confidence: null, correct: true },
    { confidence: true, correct: false }, { confidence: '90', correct: false }]);
  assert.equal(c.buckets[0].n, 0);
  assert.equal(c.buckets[3].n, 1);
  assert.equal(c.highConfidenceErrors, 1);
});

test('gradeSpotter: junk interval/reps cannot NaN the state', () => {
  const s = D.gradeSpotter({ a: { intervalDays: 'banana', reps: 'x' } }, 'a', 'good', now);
  assert.ok(Number.isFinite(s.a.intervalDays) && s.a.intervalDays >= 1);
  assert.ok(Number.isFinite(s.a.due) && s.a.due > now);
  assert.equal(s.a.reps, 1);
});

test('dataLab: Arabic-Indic digits are values, not insufficient data', () => {
  const r = D.dataLab({ text: 'الضغط ١٢٠ ثم ٨٠ mmHg' });
  assert.deepEqual(r.values, [120, 80]);
  assert.equal(r.unit, 'mmHg');
});

test('curriculum map: indexed relations match the old scan semantics', () => {
  const m = D.buildCurriculumMap({
    subjects: [{ id: 's1', name: 'cardio heart' }],
    topics: [{ id: 't1', name: 'heart', subjectId: 's1', docId: 'd1' }, { id: 't2', name: 'lung' }],
    cards: [{ id: 1, topicId: 't1' }, { id: 2, docId: 'd1' }, { id: 3, citation: { sourceId: 'd1' } }, { id: 4, topicId: 't2' }],
    questions: [{ id: 'q1', subjectId: 's1' }, { id: 'q2', sourceDocId: 'd1' }, { id: 'q3' }],
    proposals: [{ kind: 'anatomy', citation: { sourceId: 'd1' }, payload: { structureId: 'FJ1' } }],
  });
  assert.deepEqual(m.concepts[0].cardIds, [1, 2, 3]);
  assert.deepEqual(m.concepts[0].questionIds, ['q1', 'q2']);
  assert.deepEqual(m.concepts[0].anatomyStructureIds, ['FJ1']);
  assert.equal(m.concepts[0].subject, 'cardio heart');
  assert.deepEqual(m.concepts[1].cardIds, [4]);
  // legacy semantics kept: a question with no subjectId matches a topic
  // with no subjectId
  assert.ok(m.concepts[1].questionIds.includes('q3'));
});

test('chunkSource: explicit small maxChars respected, default unchanged', () => {
  const small = S.chunkSource({ text: 'word '.repeat(200) }, { maxChars: 50 });
  assert.ok(small.length > 1 && small.every((c) => c.text.length <= 50));
  const dflt = S.chunkSource({ text: 'word '.repeat(200) });
  assert.ok(dflt.every((c) => c.text.length <= 900));
});

test('benchmark: no scores means not enough samples', () => {
  assert.deepEqual(S.scoreBenchmark(S.createBenchmarkRun()).enoughSamples, { A: false, B: false });
});

test('fmtMB/estimateUpload: negative/Infinity never displayed', () => {
  assert.equal(B.fmtMB(Infinity), '0B'); // v5.186
  assert.equal(B.fmtMB(-5e6), '0B'); // v5.186 0 as 0B
  assert.equal(B.estimateUpload('audio', Infinity, 0, -60), 0);
  assert.equal(B.estimateUpload('text', -5, -5), 0);
  assert.equal(B.estimateUpload('audio', 0, 0, 60), 1920000);
});

test('fileManifest: null input does not throw', () => {
  assert.equal(T.fileManifest(null).chunkCount, 1);
});

test('version 5.177 wiring + all changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.186');
  assert.equal(T.version, '5.186');
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge', 'apex-zolai-transport'])
    assert.ok(idx.includes(m + '.js?v=5.186'), m);
  assert.ok(idx.includes("const APP_VERSION = '5.186'"));
  assert.ok(idx.includes("version: '5.186', policy: POLICY"));
  assert.match(sw, /const CACHE = 'apex-27-v5\.186'/);
  assert.ok(idx.includes('wb-anatomy.js?v=5.186'));
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
