// v5.167 twelve-item bundle: redactSecrets offset leak, planner next-day
// spillover, carry-over date validation, merge/queue offline guards, FSRS
// mirror, searchChunks perf, cited-excerpt Arabic pages, anatomy Arabic
// aliases, clip/stripHtml, salvageJson trailing commas, inverted rect,
// SW optional copy-from-old-cache, version/cache.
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

test('redactSecrets: secret not at offset 0 no longer leaks whole input', () => {
  const goog = 'AIza' + 'B'.repeat(35);
  const gh = 'ghp_' + 'A'.repeat(36);
  const pat = 'github_pat_' + 'C'.repeat(40);
  const jwt = 'eyJ' + 'a'.repeat(20) + '.' + 'b'.repeat(20) + '.' + 'c'.repeat(20);
  for (const secret of [goog, gh, pat, jwt]) {
    const out = Q.redactSecrets('prefix ' + secret + ' suffix');
    assert.ok(!out.includes(secret), 'leaked: ' + secret.slice(0, 6));
    assert.ok(out.startsWith('prefix ') && out.endsWith(' suffix'), out);
  }
  assert.equal(Q.redactSecrets('plain study text'), 'plain study text');
  assert.ok(!Q.redactSecrets('Bearer ' + 'x'.repeat(20)).includes('x'.repeat(20)));
});

test('planner: cross-midnight session conflicts with next-day early event', () => {
  const r = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '23:00', end: '01:00', title: 'night' },
    { id: 2, date: '2026-12-20', start: '00:30', end: '01:30', title: 'early' }]);
  assert.equal(r.length, 1);
  assert.equal(r[0].date, '2026-12-20');
  assert.equal(r[0].overlapMinutes, 30);
  // same-day behaviour unchanged, no self-conflict
  assert.equal(Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '23:00', end: '01:00' }]).length, 0);
});

test('carryOverTasks: non-padded date carried, invalid date rejected', () => {
  const r = Q.carryOverTasks([
    { id: 1, date: '2026-12-9' }, { id: 2, date: '2026-13-40' },
    { id: 3, date: 'garbage' }, { id: 4, date: '2026-12-19' }], '2026-12-19');
  assert.equal(r.length, 1);
  assert.equal(r[0].id, 1);
  assert.equal(r[0].overdueDays, 10);
  assert.equal(r[0].carriedFrom, '2026-12-09');
});

test('offline merge/queue: __proto__ safe, NaN seq last, id types distinct', () => {
  const m = Q.mergeRecords(JSON.parse('{"__proto__":{"polluted":1},"id":1}'), { id: 1 });
  assert.equal({}.polluted, undefined);
  assert.equal(Object.getPrototypeOf(m), Object.prototype);
  assert.deepEqual(Q.orderQueue([{ id: 'a', seq: NaN }, { id: 'b', seq: 1 }]).map((x) => x.id), ['b', 'a']);
  assert.equal(Q.orderQueue([{ id: 1 }, { id: '1' }]).length, 2);
  assert.equal(Q.orderQueue([{ id: 1 }, { id: 1 }]).length, 1); // true dup still deduped
});

test('FSRS: top-level stability/difficulty mirror the scheduled values', () => {
  const c = Q.fsrsSchedule({ state: 'review', stability: -5, difficulty: 99,
    fsrs: { state: 'review', stability: 10, difficulty: 5, reps: 3, lastReview: 1700000000000 } },
    3, 1700000000000);
  assert.equal(c.stability, c.fsrs.stability);
  assert.equal(c.difficulty, c.fsrs.difficulty);
  assert.ok(c.stability > 0 && c.difficulty >= 1 && c.difficulty <= 10);
});

test('searchChunks: same results, deferred snippet/citation only for top hits', () => {
  const chunks = [
    { id: '1', sourceId: 's', text: 'القلب والعضلات الهيكلية تضخ الدم', locator: { page: 2 } },
    { id: '2', sourceId: 's', text: 'الكبد يفرز العصارة', locator: { page: 3 } }];
  const r = S.searchChunks(chunks, 'قلب عضلة');
  assert.equal(r.length, 1);
  assert.equal(r[0].matchedTerms.length, 2);
  assert.ok(r[0].snippet.includes('القلب'));
  assert.ok(r[0].label.includes('2'));
  assert.equal(S.searchChunks(chunks, 'كلية').length, 0);
});

test('cited excerpt: Arabic-Indic page, normalised query, no surrogate cut', () => {
  const r = S.buildCitedExcerpt(
    '[صفحة ١] الكبد كبير هنا نص طويل للتمويه [صفحة ٧] القلب يضخ الدم', 'القَلْب');
  assert.equal(r.excerpts.length, 1);
  assert.equal(r.excerpts[0].page, 7);
  assert.equal(r.excerpts[0].citation, 'صفحة 7');
  assert.ok(!r.excerpts[0].text.includes('[صفحة'));
  const cut = S.buildCitedExcerpt('😀'.repeat(400), 'x', { maxChars: 501 });
  assert.ok(!/[\uD800-\uDBFF]$/.test(cut.excerpts[0].text));
  assert.equal(S.buildCitedExcerpt('[page 0] heart pumps blood', 'heart').excerpts[0].page, null);
});

test('anatomy: Arabic subject names resolve, unknown still gets no image', () => {
  assert.equal(S.anatomyAsset('B', 'hero', 'القلب').subject, 'heart');
  assert.equal(S.normalizeAnatomySubject('الجمجمة'), 'skull');
  assert.equal(S.normalizeAnatomySubject('العمود الفقري'), 'spine');
  assert.equal(S.normalizeAnatomySubject('Heart'), 'heart');
  assert.equal(S.anatomyAsset('B', 'hero', 'liver'), null); // v5.165 rule kept
  assert.equal(S.anatomySlide('B', { subject: 'القلب' }).images.length > 0, true);
});

test('zolai text: clip never splits emoji, stripHtml drops script/entities', () => {
  assert.equal(B.clip('a😀b', 2), 'a');
  assert.equal(B.clip('abcdef', 3), 'abc');
  assert.equal(B.stripHtml('<script>evil()</script>القلب &amp; الدم'), 'القلب & الدم');
  assert.equal(B.stripHtml('<style>.x{}</style><p>a&nbsp;b</p>'), 'a b');
});

test('salvageJson: trailing commas repaired, string contents untouched', () => {
  assert.deepEqual(B.salvageJson('{"a":"x,}","b":[1,2,],}'), { a: 'x,}', b: [1, 2] });
  assert.deepEqual(B.salvageJson('prefix {"a":1,} suffix'), { a: 1 });
  assert.deepEqual(B.salvageJson('```json\n{"a":1,}\n```'), { a: 1 });
  assert.equal(B.salvageJson('not json'), null);
});

test('occlusion rect: inverted rect flips instead of collapsing to a sliver', () => {
  assert.deepEqual(D.normalizeRect({ x: 0.8, y: 0.8, w: -0.5, h: -0.3 }),
    { x: 0.3, y: 0.5, w: 0.5, h: 0.3, label: '' });
  const n = D.normalizeRect({ x: 0.95, y: -1, w: 0.5, h: 0 });
  assert.ok(n.w >= 0.02 && n.x + n.w <= 1.0001);
});

test('SW: optional files copied from previous cache, not re-downloaded', () => {
  assert.match(sw, /const CACHE = 'apex-27-v5.205'/);
  assert.ok(sw.includes('oldCaches'));
  assert.ok(sw.includes("oc.match(f, { ignoreSearch: true })"));
  assert.ok(sw.includes('await cache.addAll(CRITICAL.map')); // v5.205: reload-Requests, shell fresh + no HTTP-cache staleness
});

test('version 5.168 wiring + changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.205');
  assert.equal(T.version, '5.205'); // transport updated in v5.167
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge'])
    assert.ok(idx.includes(m + '.js?v=5.205'), m);
  assert.ok(idx.includes('apex-zolai-transport.js?v=5.205'));
  assert.ok(idx.includes("const APP_VERSION = '5.205'"));
  assert.ok(idx.includes('wb-anatomy.js?v=5.205'));
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
