// v5.165 twelve-item bundle: dead-sprites boot cut, Arabic library search
// stemming, no wrong-organ anatomy image, honest citation locators,
// nested-locator PDF units, FSRS migration state/ease, planner midnight +
// invalid clock, calibration derivation, transport traversal guards,
// chunkText byte accuracy + speed, Zolai honesty, version/cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../apex-quality.js');
const D = require('../apex-decisive.js');
const S = require('../apex-studio.js');
const B = require('../apex-bridge.js');
const T = require('../apex-zolai-transport.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const size = (f) => statSync(new URL('../' + f, import.meta.url)).size;
const byteLen = (s) => new TextEncoder().encode(s).length;

test('boot perf: dead APEX_SPRITES block gone, index shrank ~926KB', () => {
  assert.ok(!idx.includes('window.APEX_SPRITES={'));
  assert.ok(size('index.html') < 4500000, String(size('index.html')));
  // game entry points remain (GLB/procedural character path)
  assert.ok(idx.includes('window.apexRunOpen'));
  assert.ok(idx.includes('charInit'));
});

test('library search: bare Arabic query matches definite/plural text', () => {
  const chunks = [{ id: '1', sourceId: 's', text: 'القلب والعضلات الهيكلية تضخ الدم', locator: { page: 2 } }];
  const r = S.searchChunks(chunks, 'قلب عضلة');
  assert.equal(r.length, 1);
  assert.equal(r[0].matchedTerms.length, 2);
  assert.equal(S.searchChunks([{ id: '2', sourceId: 's', text: 'الكلى ترشح الدم', locator: { page: 1 } }], 'كلية').length, 1);
  assert.equal(S.searchChunks(chunks, 'كبد').length, 0); // no false match
});

test('anatomy: unknown subject gets no wrong-organ image', () => {
  assert.equal(S.anatomyAsset('B', 'hero', 'liver'), null);
  assert.equal(S.anatomyAsset('B', 'hero').subject, 'rotator-cuff'); // omitted = default
  assert.equal(S.anatomyAsset('B', 'hero', 'heart').subject, 'heart');
  const slide = S.anatomySlide('B', { subject: 'liver' });
  assert.deepEqual(slide.images, []);
  assert.ok(slide.warnings.some((w) => w.code === 'unknown_anatomy_subject'));
});

test('citation locator: page 0/negative never renders as a real page', () => {
  assert.equal(S.formatLocator({ page: 0 }), 'position unspecified');
  assert.equal(S.formatLocator({ page: -3 }), 'position unspecified');
  assert.equal(S.formatLocator({ slide: 0 }), 'position unspecified');
  assert.equal(S.formatLocator({ page: 3 }), 'p. 3');
  const cit = S.makeCitation({ id: 'c', sourceId: 's', sourceTitle: 'T', locator: { type: 'page', page: 0 } });
  assert.ok(!cit.label.includes('p. 0'));
  assert.equal(cit.locator.page, undefined);
});

test('PDF units: nested locator page survives chunking', () => {
  const chunks = S.chunkSource({ id: 'd', title: 'T', kind: 'pdf',
    units: [{ text: 'heart pumps blood here', locator: { page: 7 } }] });
  assert.equal(chunks[0].locator.page, 7);
  assert.equal(chunks[0].locator.type, 'page');
  const src = S.normalizeSource({ id: 'd2', title: 'T', kind: 'pdf', pages: ['page one text', 'page two text'] });
  assert.deepEqual(S.chunkSource(src).map((c) => c.locator.page), [1, 2]);
});

test('FSRS migration: legacy interval card is review, float ease scaled', () => {
  const now = 1700000000000;
  const c = Q.migrateCardToFsrs({ id: 1, interval: 30, ease: 2.5, reps: 8 }, now);
  assert.equal(c.fsrs.state, 'review');
  assert.equal(c.fsrs.difficulty, 5); // 2.5 float == 2500 per-mille
  assert.equal(Q.migrateCardToFsrs({ id: 2 }, now).fsrs.state, 'new');
  assert.equal(Q.migrateCardToFsrs({ id: 3, interval: 10, ease: 1300, reps: 5, state: 'review' }, now).fsrs.difficulty, 9.8);
});

test('planner: cross-midnight conflicts found, invalid clock rejected', () => {
  const night = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '23:00', end: '01:00', title: 'night' },
    { id: 2, date: '2026-12-19', start: '23:30', end: '23:45', title: 'x' }]);
  assert.equal(night.length, 1);
  assert.equal(night[0].overlapMinutes, 15);
  assert.equal(Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '25:99', end: '26:00' },
    { id: 2, date: '2026-12-19', start: '09:00', end: '10:00' }]).length, 0);
  // back-to-back still not a conflict
  assert.equal(Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '09:00', end: '10:00' },
    { id: 2, date: '2026-12-19', start: '10:00', end: '11:00' }]).length, 0);
});

test('calibration: high-confidence errors derived, NaN confidence = mid', () => {
  assert.equal(D.calibration([{ confidence: 95, correct: false }]).highConfidenceErrors, 1);
  assert.equal(D.calibration([{ confidence: 95, correct: true }]).highConfidenceErrors, 0);
  assert.deepEqual(D.normalizeConfidence({ confidence: NaN }), { value: 60, grade: 'mid' });
  assert.deepEqual(D.normalizeConfidence({ confidenceGrade: 'HIGH' }), { value: 90, grade: 'high' });
});

test('zolai transport: dot-segment repo/id cannot traverse paths', () => {
  assert.equal(T.normRepo('../x'), '');
  assert.equal(T.normRepo('a/..'), '');
  assert.equal(T.normRepo('-o/r'), '');
  assert.equal(T.normRepo('owner/repo'), 'owner/repo');
  assert.equal(T.safeId('..'), '');
  assert.equal(T.safeId('.'), '');
  assert.equal(T.safeId('msg-1'), 'msg-1');
});

test('chunkText: byte budget honoured for 3-4 byte scripts, no split pairs', () => {
  for (const txt of ['漢'.repeat(5000), '😀'.repeat(3000), 'القلب '.repeat(2000)]) {
    const chunks = B.chunkText(txt, 3000);
    assert.ok(chunks.length > 1);
    for (const c of chunks) assert.ok(byteLen(c) <= 3000, String(byteLen(c)));
    assert.equal(chunks.join('').replace(/ /g, ''), txt.replace(/ /g, ''));
  }
});

test('zolai honesty: ymdOf invalid, Gemini non-string rejected', () => {
  assert.equal(B.ymdOf(NaN), '');
  assert.match(B.ymdOf(1700000000000), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(B.validateGeminiOutput({ text: 'hi' }).ok, false);
  assert.equal(B.validateGeminiOutput('hi').ok, true);
});

test('version 5.165 wiring + changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.166');
  assert.equal(T.version, '5.165');
  assert.match(sw, /const CACHE = 'apex-27-v5\.166'/);
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge'])
    assert.ok(idx.includes(m + '.js?v=5.166'), m);
  assert.ok(idx.includes('apex-zolai-transport.js?v=5.165')); // unchanged in v5.166
  assert.ok(idx.includes("const APP_VERSION = '5.166'"));
  // unchanged modules keep their cache (no forced re-download on Fariss data)
  assert.ok(idx.includes('wb-anatomy.js?v=5.164'));
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
