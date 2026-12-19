// v5.169 bundle: gradeOne junk TF/MCQ coercion + empty blank, ISO
// due/buried, stamp/complete __proto__, orderQueue junk enqueuedAt,
// examWeakness limit 0, relief inherited-id due wipe, correctAnswerText
// string-false, spotter NaN fields, retime junk edit, searchChunks repeat
// cache, benchmark __proto__ pollution + partial run, stale open-export
// appVersion, reversed locator range, cited-excerpt explicit cap,
// stableStringify circular, ymdOf(null), planFileChunks invalid chunk
// size, safeId separator collisions, version/cache.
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

test('gradeOne: junk TF answer never grades as false; Arabic صح/خطأ work', () => {
  assert.equal(Q.gradeOne({ type: 'tf', correct: false }, 'banana').correct, false);
  assert.equal(Q.gradeOne({ type: 'tf', correct: false }, 0).correct, false);
  assert.equal(Q.gradeOne({ type: 'tf', correct: false }, 'False').correct, true);
  assert.equal(Q.gradeOne({ type: 'tf', correct: true }, 'صح').correct, true);
  assert.equal(Q.gradeOne({ type: 'tf', correct: 'false' }, 'خطأ').correct, true);
  assert.equal(Q.gradeOne({ type: 'tf', correct: 'banana' }, false).correct, false);
});

test('gradeOne/validate: boolean/array MCQ index is not a choice', () => {
  const q = { type: 'mcq', options: ['a', 'b'], correct: 0 };
  assert.equal(Q.gradeOne(q, []).correct, false);
  assert.equal(Q.gradeOne({ ...q, correct: 1 }, true).correct, false);
  assert.equal(Q.gradeOne({ ...q, correct: 1 }, [1]).correct, false);
  assert.equal(Q.gradeOne({ ...q, correct: 1 }, '1').correct, true);
  assert.equal(Q.gradeOne({ ...q, correct: 1 }, '١').correct, true);
  assert.equal(Q.validateExamQuestion({ type: 'mcq', text: 'Heart question?', options: ['a', 'b'], correct: true, topic: 'cardio', difficulty: 'easy', explanation: 'e' }).valid, false);
});

test('gradeOne blank: empty alternative does not auto-pass empty answer', () => {
  assert.equal(Q.gradeOne({ type: 'blank', text: 'The [[ ]] pumps' }, ['']).correct, false);
  assert.equal(Q.gradeOne({ type: 'blank', text: 'The [[heart]] pumps' }, ['heart']).correct, true);
  assert.equal(Q.gradeOne({ type: 'blank', text: 'The [[heart]] pumps' }, ['']).correct, false);
});

test('ISO due/buriedUntil honoured in isBuried, today session and backlog', () => {
  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  assert.equal(Q.isBuried({ buriedUntil: iso(now + 864e5) }, now), true);
  assert.equal(Q.isBuried({ buriedUntil: iso(now - 864e5) }, now), false);
  const today = D.buildTodaySession({ now, minutes: 30, cards: [
    { id: 1, state: 'review', due: iso(now - 864e5) },
    { id: 2, state: 'review', due: now - 864e5, buriedUntil: iso(now + 864e5) },
    { id: 3, state: 'review', due: 'banana' },
  ] });
  assert.equal(today.counts.due, 1);
  const cards = Array.from({ length: 70 }, (_, i) => ({ id: i, state: 'review', due: iso(now - 1728e5) }));
  const plan = D.backlogReliefPlan({ cards, now, dailyCap: 60 });
  assert.equal(plan.totalOverdue, 70);
  assert.equal(typeof plan.updates[0].fromDue, 'number');
});

test('stampFields/completeSessionItem: __proto__ stored as data', () => {
  const r = Q.stampFields({}, ['__proto__', 'x'], 123);
  assert.deepEqual(Object.keys(r._fv).sort(), ['__proto__', 'x']);
  assert.equal(r._fv['__proto__'], 123);
  const p = D.completeSessionItem({ id: 's' }, '__proto__', {});
  assert.deepEqual(Object.keys(p.done), ['__proto__']);
  assert.equal({}.polluted, undefined);
});

test('orderQueue: junk enqueuedAt does not pin op first', () => {
  const out = Q.orderQueue([
    { id: 'a', seq: 1, enqueuedAt: 'bad' },
    { id: 'b', seq: 1, enqueuedAt: 5 },
    { id: 'c', seq: 1, enqueuedAt: 1 },
  ]).map((o) => o.id);
  assert.deepEqual(out, ['c', 'b', 'a']);
});

test('examWeakness explicit limit 0 returns none', () => {
  const attempts = [{ ts: 1, detail: [{ qid: 'q1', correct: false, answer: 1 }], snapshot: [{ id: 'q1', text: 'Heart?' }] }];
  assert.equal(D.examWeakness(attempts, [], { limit: 0 }).total, 0);
  assert.equal(D.examWeakness(attempts, [], { limit: 1 }).total, 1);
});

test('relief: inherited-id cards and missing target due never wipe due', () => {
  const cards = [{ id: 'toString', due: 111 }, { id: 'constructor', due: 222 }, { id: 1, due: 333 }];
  assert.deepEqual(D.applyReliefToCards(cards, { updates: [{ id: 9, toDue: 5 }] }).map((c) => c.due), [111, 222, 333]);
  assert.equal(D.applyReliefToCards(cards, { updates: [{ id: 1 }] })[2].due, 333);
  assert.equal(D.undoRelief(cards, { updates: [{ id: 1 }] })[2].due, 333);
  assert.equal(D.applyReliefToCards(cards, { updates: [{ id: 1, toDue: 999 }] })[2].due, 999);
  assert.equal(D.applyReliefToCards([{ id: '1', due: 1 }], { updates: [{ id: 1, toDue: 999 }] })[0].due, 1);
});

test('correctAnswerText: string false is خطأ, boolean MCQ index is not option 1', () => {
  assert.equal(D.correctAnswerText({ type: 'tf', correct: 'false' }), 'خطأ');
  assert.equal(D.correctAnswerText({ type: 'tf', correct: true }), 'صح');
  assert.equal(D.correctAnswerText({ type: 'mcq', options: ['a', 'b'], correct: true }), '');
  assert.equal(D.correctAnswerText({ type: 'mcq', options: ['a', 'b'], correct: '1' }), 'b');
});

test('spotterPlan: junk due/interval/reps normalise to finite, ISO due kept', () => {
  const plan = D.spotterPlan([{ id: 'a' }, { id: 'b' }], {
    a: { due: 'x', intervalDays: 'y', reps: NaN },
    b: { due: new Date(5000).toISOString(), intervalDays: 3, reps: 2 },
  });
  assert.deepEqual(plan.items.map((i) => [i.id, i.due, i.intervalDays, i.reps]),
    [['a', 0, 0, 0], ['b', 5000, 3, 2]]);
});

test('retimeTranscript: junk edit flagged invalid, original kept', () => {
  const bad = D.retimeTranscript([{ startSec: 10, text: 'a' }], { 0: 'banana' });
  assert.equal(bad.valid, false);
  assert.equal(bad.segments[0].startSec, 10);
  assert.match(bad.problems[0].reason, /طابع غير صالح/);
  assert.equal(D.retimeTranscript([{ startSec: 10, text: 'a' }], { 0: '' }).valid, true);
  assert.equal(D.retimeTranscript([{ startSec: 10, text: 'a' }], { 0: '00:20' }).segments[0].startSec, 20);
});

test('searchChunks repeat cache: same scores, stale text re-indexed, constructor token', () => {
  const chunks = Array.from({ length: 300 }, (_, i) => ({
    id: 'c' + i, sourceId: 's', sourceTitle: 'القلب', index: i,
    text: 'القلب يضخ الدم عبر الأورطي '.repeat(50), locator: { page: i + 1 },
  }));
  const a = S.searchChunks(chunks, 'القلب الأورطي');
  const b = S.searchChunks(chunks, 'القلب الأورطي');
  assert.deepEqual(b.map((r) => [r.chunkId, r.score]), a.map((r) => [r.chunkId, r.score]));
  chunks[0].text = 'الكبد ينتج العصارة '.repeat(50);
  assert.equal(S.searchChunks([chunks[0]], 'الكبد').length, 1);
  assert.equal(S.searchChunks([chunks[0]], 'الأورطي').length, 0);
  const ctor = [{ id: 'x', sourceId: 's', text: 'constructor constructor heart', locator: { page: 1 } }];
  const hit = S.searchChunks(ctor, 'constructor');
  assert.equal(hit.length, 1);
  assert.ok(Number.isFinite(hit[0].score));
});

test('recordBenchmarkScore: __proto__ label rejected, partial run repaired', () => {
  const run = S.createBenchmarkRun({});
  const bad = S.recordBenchmarkScore(run, '__proto__', S.BENCHMARK_TASKS[0].id, {}, 3);
  assert.equal(bad.valid, false);
  assert.equal(Object.prototype[S.BENCHMARK_TASKS[0].id], undefined);
  assert.equal(S.recordBenchmarkScore(null, 'A', S.BENCHMARK_TASKS[0].id, {}, 3).valid, false);
  const partial = S.recordBenchmarkScore({ scores: { A: {} } }, 'A', S.BENCHMARK_TASKS[0].id, {}, 3);
  assert.equal(partial.samples.A[S.BENCHMARK_TASKS[0].id], 3);
});

test('open export appVersion is live, never stale hardcoded', () => {
  assert.equal(S.buildOpenExport({ stores: {} }).appVersion, 'unknown');
  assert.equal(S.buildOpenExport({ stores: {}, appVersion: '5.169' }).appVersion, '5.169');
  assert.ok(idx.includes('window.ApexDecisive.VERSION'));
  assert.ok(!idx.includes("appVersion: '5.153'"));
});

test('formatLocator: reversed time range drops end; buildCitedExcerpt honours explicit cap', () => {
  assert.equal(S.formatLocator({ startSec: 100, endSec: 50 }), 'at 1:40');
  assert.equal(S.formatLocator({ startSec: 50, endSec: 100 }), 'at 0:50–1:40');
  const big = 'heart '.repeat(500);
  assert.ok(S.buildCitedExcerpt(big, 'heart', { maxChars: 100 }).totalChars <= 100);
  assert.deepEqual(S.buildCitedExcerpt(big, 'heart', { maxChars: 0 }).excerpts, []);
  assert.equal(S.buildCitedExcerpt(big, 'heart').maxChars, 6000);
});

test('stableStringify/proposalFingerprint survive circular; ymdOf(null) is empty', () => {
  const o = { a: 1 }; o.self = o;
  assert.equal(B.stableStringify(o), '{"a":1,"self":"[circular]"}');
  const shared = { x: 1 };
  assert.equal(B.stableStringify({ p: shared, q: shared }), '{"p":{"x":1},"q":{"x":1}}');
  assert.match(B.proposalFingerprint(o), /^prop_/);
  assert.equal(B.ymdOf(null), '');
  assert.equal(B.ymdOf(undefined), '');
  assert.match(B.ymdOf(1700000000000), /^\d{4}-\d{2}-\d{2}$/);
});

test('planFileChunks: invalid chunk size cannot hang or fraction offsets', () => {
  assert.deepEqual(T.planFileChunks(10, -5), [{ index: 0, offset: 0, length: 10 }]);
  assert.deepEqual(T.planFileChunks(3, 0.5), [{ index: 0, offset: 0, length: 3 }]);
  assert.deepEqual(T.planFileChunks(5, 2).map((c) => c.length), [2, 2, 1]);
  assert.equal(T.fileManifest({ sha256: 'a'.repeat(64), size: 10, chunkBytes: -5 }).chunkBytes, T.FILE_CHUNK_BYTES);
});

test('safeId: separator variants distinct, clean ids and round-trip stable', () => {
  const ids = [T.safeId('a/b'), T.safeId('a b'), T.safeId('ab')];
  assert.equal(new Set(ids).size, 3);
  assert.equal(T.safeId('msg-1'), 'msg-1');
  assert.equal(T.safeId('..'), '');
  assert.equal(T.idFromTitle(T.issueTitle('a/b')), T.safeId('a/b'));
  assert.equal(T.safeId(T.safeId('a/b')), T.safeId('a/b'));
});

test('version 5.169 wiring + all changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.169');
  assert.equal(T.version, '5.169');
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge', 'apex-zolai-transport'])
    assert.ok(idx.includes(m + '.js?v=5.169'), m);
  assert.ok(idx.includes("const APP_VERSION = '5.169'"));
  assert.ok(idx.includes("version: '5.169', policy: POLICY")); // Zolai gate identity was stuck at 5.154
  assert.match(sw, /const CACHE = 'apex-27-v5\.169'/);
  assert.ok(idx.includes('wb-anatomy.js?v=5.164'));
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
