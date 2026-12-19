// v5.174 bundle: invented proto/constructor citations validating, camelCase
// secret fields surviving redactDeep/stripOpenSecrets, dataLab thousands/
// clock/range, MM:SS beyond 59 minutes, retime null segment, trustAudit ISO
// export age, examWeakness ISO ts/bool answer, normalizeRect bool/Infinity,
// presenter bool delta, scoreExam inherited qid, itemAnalysis null row/junk
// points, tf Arabic + mcq [true] + uppercase type + decimal dose normText,
// sanitizeSettings leadMin 0/reviewAt/Arabic ints, fsrsIntervalLabel ISO now,
// planner duration bool/Arabic, carryOver Arabic done/junk count, WER banded
// perf with exact counts, studio kind lookups/page numbers, bridge media/
// want/plan proto + impossible plan date + dedupe proto keys, safeId
// Arabic-only collisions, version/cache.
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
const bridge = readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');
const transport = readFileSync(new URL('../apex-zolai-transport.js', import.meta.url), 'utf8');
const now = Date.now();

test('validateCitation: proto/constructor source is invented, real still passes', () => {
  for (const id of ['__proto__', 'constructor', 'toString']) {
    const r = S.validateCitation({ sourceId: id, locator: { page: 1 }, label: 'x' }, { sources: [], chunks: [] });
    assert.equal(r.valid, false, id);
    assert.equal(r.errors[0].code, 'unknown_source');
  }
  const reg = { sources: [{ id: 'snell' }], chunks: [{ id: 'c1', sourceId: 'snell', locator: { page: 3 } }] };
  assert.equal(S.validateCitation({ sourceId: 'snell', chunkId: 'c1', locator: { page: 3 }, label: 'Snell' }, reg).valid, true);
  assert.equal(S.validateCitation({ sourceId: 'snell', chunkId: '__proto__', locator: { page: 3 }, label: 'x' }, reg).valid, false);
  assert.equal(S.validateCitation({ sourceId: 'snell', chunkId: 'c1', locator: { page: true }, label: 'x' }, reg).valid, false);
});

test('redactDeep/stripOpenSecrets: camelCase secret fields dropped, lookalikes kept', () => {
  const out = Q.redactDeep({ mailboxToken: 'a', githubToken: 'b', apiToken: 'c', refreshToken: 'd',
    tokenCount: 7, secretary: 's', nested: { clientSecret: 'x', keep: 1 } });
  assert.deepEqual(Object.keys(out).sort(), ['nested', 'secretary', 'tokenCount']);
  assert.deepEqual(out.nested, { keep: 1 });
  const stripped = S.stripOpenSecrets({ mailboxToken: 'a', githubToken: 'b', apiToken: 'c', tokenCount: 3, keep: 1 });
  assert.deepEqual(stripped, { tokenCount: 3, keep: 1 });
  const proto = Q.redactDeep(JSON.parse('{"__proto__":{"polluted":1},"a":2}'));
  assert.deepEqual(Object.keys(proto).sort(), ['__proto__', 'a']);
  assert.equal({}.polluted, undefined);
});

test('dataLab: thousands commas, clock times and ranges are not values', () => {
  assert.deepEqual(D.dataLab({ text: '1,200 2,400 3,600' }).values, [1200, 2400, 3600]);
  assert.deepEqual(D.dataLab({ text: '12:30 13:45 values 10 20 30' }).values, [10, 20, 30]);
  assert.deepEqual(D.dataLab({ text: '5-10 20-30 40-50' }).values, [5, 10, 20, 30, 40, 50]);
  assert.deepEqual(D.dataLab({ text: '-5 -2 3 7' }).values, [-5, -2, 3, 7]);
  assert.deepEqual(D.dataLab({ text: '19-12-2026 values 10 20 30' }).values, [10, 20, 30]);
});

test('parseTimestamp/parseTranscript: MM:SS beyond 59 minutes', () => {
  assert.equal(D.parseTimestamp('75:30'), 4530);
  assert.equal(D.parseTimestamp('90:00'), 5400);
  assert.equal(D.parseTimestamp('99:99'), null);
  assert.equal(D.parseTimestamp('1:75:30'), null);
  assert.equal(D.parseTimestamp('1:02:03'), 3723);
  const tr = D.parseTranscript('[75:30] heart pumps\n[76:00] lung breathes');
  assert.equal(tr.valid, true);
  assert.deepEqual(tr.segments.map((x) => x.startSec), [4530, 4560]);
});

test('retimeTranscript: null segment and bool startSec do not throw or invent', () => {
  const r = D.retimeTranscript([null, { startSec: true, text: 'a' }, { startSec: 90, text: 'b' }], {});
  assert.deepEqual(r.segments.map((x) => x.startSec), [0, 0, 90]);
});

test('trustAudit: ISO lastExportAt gives honest age and reminder', () => {
  const fresh = D.trustAudit({ records: [], lastExportAt: new Date(now - 864e5).toISOString(), now });
  assert.equal(fresh.exportAgeDays, 1);
  assert.equal(fresh.exportReminder, false);
  const stale = D.trustAudit({ records: [], lastExportAt: new Date(now - 30 * 864e5).toISOString(), now });
  assert.equal(stale.exportAgeDays, 30);
  assert.equal(stale.exportReminder, true);
  const junk = D.trustAudit({ records: [], storage: { usage: true, quota: Infinity } });
  assert.equal(junk.storage.usage, 0);
  assert.equal(junk.storage.quota, 0);
});

test('examWeakness: ISO ts, bool answer, bool limit', () => {
  const r = D.examWeakness(
    [{ ts: new Date(now).toISOString(), detail: [
      { qid: 1, correct: false, answer: true },
      { qid: 2, correct: false, answer: 0 },
    ] }],
    [{ id: 1, text: 'q one' }, { id: 2, text: 'q two' }]);
  assert.deepEqual(r.items.map((i) => i.qid), ['2']);
  assert.ok(Number.isFinite(r.items[0].lastTs) && r.items[0].lastTs > 0);
  const capped = D.examWeakness(
    [{ ts: now, detail: [{ qid: 2, correct: false, answer: 0 }, { qid: 3, correct: false, answer: 1 }] }],
    [{ id: 2, text: 'q two' }, { id: 3, text: 'q three' }], { limit: true });
  assert.equal(capped.items.length, 2);
});

test('normalizeRect: bool/Infinity do not jump the mask, Arabic numeric read', () => {
  assert.equal(D.normalizeRect({ x: true, y: 0, w: 0.5, h: 0.5 }).x, 0);
  assert.equal(D.normalizeRect({ x: 0, y: 0, w: Infinity, h: 0.5 }).w, 0.02);
  assert.equal(D.normalizeRect({ x: '٠٫٥', y: 0, w: 0.25, h: 0.5 }).x, 0.5);
  assert.deepEqual(D.normalizeRect({ x: 0.1, y: 0.1, w: 0.2, h: 0.2 }), { x: 0.1, y: 0.1, w: 0.2, h: 0.2, label: '' });
});

test('presenter: bool delta/current do not move, real delta does', () => {
  const s = D.presenterSession({ outline: 'A\nB\nC' });
  assert.equal(D.presenterMove(s, true).current, 0);
  assert.equal(D.presenterMove(s, 1).current, 1);
  assert.equal(D.presenterSession({ outline: 'A\nB', current: true }).current, 0);
  assert.equal(D.formatTimestamp(true), '00:00');
  assert.equal(D.formatTimestamp(90), '01:30');
});

test('scoreExam: constructor/__proto__ qid answer is null, not inherited', () => {
  const r = Q.scoreExam([
    { id: 'constructor', options: ['a', 'b'], correct: 0 },
    { id: '__proto__', options: ['a', 'b'], correct: 0 },
  ], {});
  assert.deepEqual(r.detail.map((d) => d.answer), [null, null]);
  assert.equal(r.score, 0);
  const ok = Q.scoreExam([{ id: 'constructor', options: ['a', 'b'], correct: 0 }], { constructor: 0 });
  assert.equal(ok.score, 1);
});

test('itemAnalysis: null detail row and junk points do not throw or poison', () => {
  const r = Q.itemAnalysis([
    { detail: [null, { qid: 1, points: 5, correct: true, topic: 'x' }] },
    { detail: [{ qid: 1, points: NaN, topic: 'x' }] },
    { snapshot: 'junk', detail: [{ qid: 1, points: 0.5, topic: 'x' }] },
  ]);
  assert.equal(r.items.length, 1);
  assert.ok(r.items[0].pValue >= 0 && r.items[0].pValue <= 1);
});

test('exam validation/grading: Arabic tf, [true] mcq, uppercase type, decimal dose', () => {
  const tf = { text: 'Heart pumps blood', type: 'tf', correct: 'صح', explanation: 'x', difficulty: 'easy', topic: 'heart' };
  assert.equal(Q.validateExamQuestion(tf).valid, true);
  assert.equal(Q.repairExamQuestion(tf).question.correct, true);
  const mcq = { text: 'Heart pumps?', type: 'mcq', options: ['a', 'b'], correct: [true], explanation: 'x', difficulty: 'easy', topic: 'heart' };
  assert.equal(Q.validateExamQuestion(mcq).valid, false);
  assert.equal(Q.gradeOne({ type: 'SHORT', answers: ['heart'] }, 'heart').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['0.5 mg'] }, '0 5 mg').correct, false);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['0.5 mg'] }, '0.5 mg').correct, true);
});

test('sanitizeSettings: leadMin 0, real reviewAt, Arabic-digit ints', () => {
  const r = Q.sanitizeSettings({ dailyStudyGoalMin: '١٢٠', textScale: '1.15',
    notif: { leadMin: 0, reviewAt: '25:99' } });
  assert.equal(r.dailyStudyGoalMin, 120);
  assert.equal(r.textScale, 1.15);
  assert.equal(r.notif.leadMin, 0);
  assert.equal(r.notif.reviewAt, '');
  assert.equal(Q.sanitizeSettings({ notif: { reviewAt: '٩:٣٠' } }).notif.reviewAt, '09:30');
  assert.equal(Q.sanitizeSettings({ dailyStudyGoalMin: true }).dailyStudyGoalMin, 120);
});

test('fsrsIntervalLabel: ISO now is not NaNy', () => {
  const label = Q.fsrsIntervalLabel({ stability: 5, difficulty: 5, reps: 1, state: 'review' }, 3, new Date(now).toISOString());
  assert.doesNotMatch(label, /NaN/);
  assert.match(label, /^\d/);
});

test('planner/carryOver: duration bool/Arabic, Arabic done, junk carryCount', () => {
  const boolDur = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '09:00', duration: true },
    { id: 2, date: '2026-12-19', start: '09:00', end: '10:00' }]);
  assert.equal(boolDur.length, 0);
  const arDur = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '09:00', duration: '٦٠' },
    { id: 2, date: '2026-12-19', start: '09:30', end: '10:00' }]);
  assert.equal(arDur.length, 1);
  const carried = Q.carryOverTasks([
    { id: 1, date: '2026-12-18', carryCount: 'x' },
    { id: 2, date: '2026-12-18', status: 'منجز' },
    { id: 3, date: '2026-12-18', carryCount: true },
  ], '2026-12-19');
  assert.deepEqual(carried.map((t) => [t.id, t.carryCount]), [[1, 1], [3, 1]]);
});

test('wordErrorRate: exact counts and lecture-scale perf', () => {
  assert.deepEqual(Q.wordErrorRate('the heart pumps blood', 'the heart pump blood'),
    { wer: 0.25, substitutions: 1, deletions: 0, insertions: 0, refWords: 4, distance: 1 });
  assert.equal(Q.wordErrorRate('a b c', 'a x b c y').distance, 2);
  const ref = Array.from({ length: 6000 }, (_, i) => 'w' + (i % 500));
  const hyp = ref.slice();
  for (let i = 0; i < 12; i++) hyp[250 + i * 500] = 'different' + i;
  const t = Date.now();
  const r = Q.wordErrorRate(ref.join(' '), hyp.join(' '));
  assert.equal(r.substitutions, 12);
  assert.equal(r.distance, 12);
  assert.ok(Date.now() - t < 250, 'was ~0.5s full-matrix in v5.171');
});

test('timingStats: empty-string start is not 0, Arabic-digit start counts', () => {
  const r = Q.timingStats([{ start: '' }, { start: '١٢' }], [{ start: 5 }, { start: 12.5 }]);
  assert.equal(r.pairs, 1);
  assert.equal(r.meanAbsMs, 500);
});

test('studio kinds/locators: proto kind rejected, Arabic page read, bool page dropped', () => {
  assert.equal(S.normalizeSource({ kind: '__proto__', text: 'heart pumps blood' }).kind, 'text');
  assert.equal(S.normalizeSource({ kind: 'pdf', pages: [{ text: 'page text', page: '٧' }] }).units[0].page, 7);
  assert.equal(S.linkProposal({ kind: 'constructor' }).errors[0].code, 'unknown_proposal_kind');
  assert.equal(typeof S.linkProposal({ kind: 'constructor' }).kind, 'string');
  const out = S.buildStudioOutput({ kind: '__proto__', chunks: [] });
  assert.equal(typeof out.kind, 'string');
  assert.equal(out.valid, false);
  assert.equal(S.validateStudioOutput({ kind: '__proto__', externalSend: false,
    items: [{ text: 'hello', citation: { sourceId: 's', locator: { page: 1 } } }] }).valid, false);
  assert.equal(S.validateStudioOutput({ kind: 'summary', externalSend: false, items: [null] }).valid, false);
  assert.equal(S.formatLocator({ page: true }), 'position unspecified');
  assert.equal(S.formatLocator({ page: '٣' }), 'p. 3');
  assert.equal(S.formatTime(true), '0:00');
});

test('deckVarietyAudit: proto/constructor layouts counted honestly', () => {
  const r = S.deckVarietyAudit([{ layout: '__proto__', title: 'a' }, { layout: 'constructor', title: 'b' }, { layout: 'constructor', title: 'c' }]);
  assert.equal(r.distinctLayouts, 2);
  assert.equal(r.layouts['__proto__'], 1);
  assert.equal(r.layouts.constructor, 2);
});

test('bridge: media/want/plan proto lookups and impossible plan date rejected', () => {
  assert.equal(B.validateMediaList([{ kind: '__proto__', url: 'media/x.mp4' }]).items.length, 0);
  assert.equal(B.validateMediaList([{ kind: 'constructor', url: 'media/x.mp4' }]).items.length, 0);
  assert.equal(B.validateMediaList([{ kind: 'video', url: 'media/x.mp4' }]).items.length, 1);
  assert.equal(B.validateGeminiTask({ prompt: 'hi', want: '__proto__' }).data.want, 'explanation');
  assert.deepEqual(B.validateWant(['__proto__', 'constructor', 'cards']), ['cards']);
  assert.equal(B.validateProposal({ type: 'set_plan', days: [{ date: '2026-02-30', blocks: [{ type: 'cards', min: 30 }] }] }, '2026-12-19').ok, false);
  assert.equal(B.validateProposal({ type: 'set_plan', days: [{ date: '2026-12-20', blocks: [{ type: '__proto__', min: 30 }] }] }, '2026-12-19').ok, false);
  assert.equal(B.validateProposal({ type: 'set_plan', days: [{ date: '2026-12-20', blocks: [{ type: 'cards', min: 30 }] }] }, '2026-12-19').ok, true);
});

test('bridge: task transition/dedupe/snapshot proto and null safety', async () => {
  assert.equal(B.canTaskTransition('__proto__', 'queued'), false);
  assert.equal(B.canTaskTransition('queued', 'analyzing'), true);
  const g = B.makeDedupeGuard();
  assert.equal(g.isBusy('constructor'), false);
  assert.equal(g.isBusy('__proto__'), false);
  let ran = 0;
  await g.run('constructor', () => { ran++; });
  assert.equal(ran, 1);
  assert.equal(B.shapeSnapshot(null).due, 0);
  assert.equal(B.fmtDuration(true), '0:00');
});

test('safeId: Arabic-only ids are distinct, punctuation still empty', () => {
  const a = T.safeId('قلب'), b = T.safeId('رئة');
  assert.ok(a && b && a !== b);
  assert.equal(T.safeId('قلب'), a);
  assert.equal(T.idFromTitle(T.issueTitle('قلب')), a);
  assert.equal(T.safeId('!!!'), '');
  assert.equal(T.safeId('..'), '');
  assert.equal(T.safeId('msg-1'), 'msg-1');
  assert.deepEqual(T.planFileChunks(true, true), [{ index: 0, offset: 0, length: 0 }]);
});

test('version 5.174 wiring + all changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.174');
  assert.equal(T.version, '5.174');
  assert.match(sw, /const CACHE = 'apex-27-v5\.174'/);
  assert.ok(idx.includes("const APP_VERSION = '5.174'"));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive', 'apex-bridge', 'apex-zolai-transport']) {
    assert.ok(idx.includes(m + '.js?v=5.174'), m);
  }
  assert.ok(bridge.includes("version: '5.174'"));
  assert.ok(transport.includes("version: '5.174'"));
  assert.ok(idx.includes('pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
