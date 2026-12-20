// v5.177 bundle: Latin accent folding (normText/hybrid/snippet), Arabic
// definite-article short answers, hybrid stemming artery/arteries +
// كلية/الكلى, planner 12-hour times, systemTags Arabic plurals, dataLab
// BP/mean±SD/p-values/slash-dates/fractions, studio stem -ies/-es,
// placeholder citation variants, section/chapter locators, rgb() contrast,
// bridge secret stripping + shrinkToCap cap/perf, transport secret
// stripping, reply marker at body start, idFromTitle/normRepo tolerance,
// fileManifest no-sha collisions, version/cache.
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

test('normText/gradeOne: Latin accents fold, dose decimal intact', () => {
  assert.equal(Q.normText('café'), 'cafe');
  assert.equal(Q.gradeOne({ type: 'short', answers: ['café'] }, 'cafe').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['0.5 mg'] }, '0 5 mg').correct, false);
  assert.equal(Q.wordErrorRate('café heart', 'cafe heart').wer, 0);
});

test('gradeOne short/blank: definite article is not part of the answer', () => {
  assert.equal(Q.gradeOne({ type: 'short', answers: ['القلب'] }, 'قلب').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['قلب'] }, 'القلب').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['القلب'] }, 'الكبد').correct, false);
  assert.equal(Q.gradeOne({ type: 'blank', text: 'The [[القلب]] pumps' }, ['قلب']).correct, true);
});

test('hybridSearch: artery/arteries, كلية/الكلى, cafe/café all match', () => {
  assert.equal(Q.hybridSearch([{ id: 1, title: 'Arteries', body: 'x' }], 'artery').length, 1);
  assert.equal(Q.hybridSearch([{ id: 1, title: 'Artery', body: 'x' }], 'arteries').length, 1);
  assert.equal(Q.hybridSearch([{ id: 1, title: 'الكلى', body: 'ترشيح' }], 'كلية').length, 1);
  assert.equal(Q.hybridSearch([{ id: 1, title: 'Café physiology', body: 'x' }], 'cafe').length, 1);
  assert.equal(Q.hybridSearch([{ id: 1, title: 'Arteries', body: 'x' }], 'kidney').length, 0);
});

test('searchSnippet: cafe found inside café', () => {
  const r = Q.searchSnippet('The café heart pumps', 'cafe');
  assert.equal(r.found, true);
  assert.ok(r.segments.some((s) => s.hit && s.text === 'café'));
});

test('plannerConflicts: 12-hour AM/PM and Arabic صباحًا/مساءً', () => {
  const pm = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '9:00 PM', duration: 60 },
    { id: 2, date: '2026-12-19', start: '21:30', duration: 60 }]);
  assert.equal(pm.length, 1);
  assert.equal(pm[0].overlapMinutes, 30);
  const am = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '١٢:٠٠ صباحًا', duration: 60 },
    { id: 2, date: '2026-12-19', start: '00:30', duration: 60 }]);
  assert.equal(am.length, 1);
  const noon = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '12:00 PM', duration: 60 },
    { id: 2, date: '2026-12-19', start: '12:30', duration: 60 }]);
  assert.equal(noon.length, 1);
  const bad = Q.plannerConflicts([
    { id: 1, date: '2026-12-19', start: '13:00 PM', duration: 60 },
    { id: 2, date: '2026-12-19', start: '13:30', duration: 60 }]);
  assert.equal(bad.length, 0);
});

test('systemTags: Arabic plurals/definite and English plurals classify', () => {
  assert.deepEqual(
    D.systemTags('الكلى والشرايين والأوردة والعضلات والعظام والمفاصل والأعصاب والرئتين والغدد'),
    ['cardiovascular', 'respiratory', 'nervous', 'musculoskeletal', 'renal', 'endocrine']);
  assert.deepEqual(D.systemTags('arteries veins glands kidneys'),
    ['cardiovascular', 'renal', 'endocrine']);
  assert.deepEqual(D.systemTags('اوعية امعاء ريه'), ['cardiovascular', 'respiratory', 'digestive']);
  assert.deepEqual(D.systemTags('القلب والرئة'), ['cardiovascular', 'respiratory']);
  assert.deepEqual(D.systemTags('unrelated words here'), []);
});

test('dataLab: BP pairs, mean±SD, p-values, slash dates, fractions', () => {
  assert.deepEqual(D.dataLab({ text: '120/80 130/85 140/90' }).values, []);
  assert.deepEqual(D.dataLab({ text: '10 ± 2, 20 ± 3, 30 ± 4' }).values, [10, 20, 30]);
  assert.deepEqual(D.dataLab({ text: 'p<0.05 values 10 20 30' }).values, [10, 20, 30]);
  assert.deepEqual(D.dataLab({ text: '19/12/2026 values 10 20 30' }).values, [10, 20, 30]);
  assert.deepEqual(D.dataLab({ text: '1/2 3/4 1/4' }).values, [0.5, 0.75, 0.25]);
  assert.deepEqual(D.dataLab({ text: '10 20 30' }).values, [10, 20, 30]);
  assert.deepEqual(D.dataLab({ text: '-5 -2 3 7' }).values, [-5, -2, 3, 7]);
});

test('searchChunks: singular query matches plural library text', () => {
  const chunks = [{ id: '1', sourceId: 's', text: 'The arteries nerves muscles bones hormones classes', locator: { page: 1 } }];
  const r = S.searchChunks(chunks, 'artery nerve muscle bone hormone class');
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].matchedTerms.sort(), ['artery', 'bone', 'class', 'hormone', 'muscle', 'nerve']);
});

test('hasPlaceholder/stripPlaceholders: citation placeholder variants banned', () => {
  for (const x of ['[S1]', '[source]', '[Source 1]', '[citation needed]', '[ref]', '{{citation}}', '[insert name]']) {
    assert.equal(S.hasPlaceholder(x), true, x);
  }
  assert.equal(S.hasPlaceholder('normal [heart] text'), false);
  assert.equal(S.stripPlaceholders('Heart [source] pumps [citation needed] blood'), 'Heart pumps blood');
});

test('formatLocator: section/chapter locators are not "unspecified"', () => {
  assert.equal(S.formatLocator({ section: 'Heart' }), 'section Heart');
  assert.equal(S.formatLocator({ chapter: 2 }, 'ar'), 'فصل 2');
  assert.equal(S.formatLocator({ page: 3 }), 'p. 3');
  assert.equal(S.formatLocator({}), 'position unspecified');
});

test('contrastRatio: rgb()/rgba() colours judged, junk still null', () => {
  assert.equal(S.contrastRatio('rgb(0,0,0)', 'rgb(255,255,255)'), 21);
  assert.ok(S.contrastRatio('rgba(119,119,119,0.9)', '#888888') < 4.5);
  assert.equal(S.contrastRatio('rgb(999,0,0)', '#fff'), null);
  assert.equal(S.contrastRatio('red', '#fff'), 4); // v5.177: named colours judged
});

test('bridge shapeCtx/shapeReadResult/buildEnvelope: secrets stripped, lookalikes kept', () => {
  const ctx = B.shapeCtx({ subject: 'x', apiKey: 's', nested: { mailboxToken: 't', tokenCount: 3, keep: 1 },
    note: 'key AIzaSyABCDEFGHIJKLMNOPQRSTUVWXYZ123' });
  assert.deepEqual(ctx, { subject: 'x', nested: { tokenCount: 3, keep: 1 }, note: 'key [REDACTED]' });
  const read = B.shapeReadResult({ files: [{ name: 'a', githubToken: 'x' }] });
  assert.deepEqual(read.files, [{ name: 'a' }]);
  const env = B.buildEnvelope('hi', { apiKey: 'secret', subject: 'Anatomy' }, ['explanation']);
  assert.deepEqual(env.ctx, { subject: 'Anatomy' });
});

test('bridge caps hold and are fast on many-medium-fields payloads', () => {
  const t0 = Date.now();
  const ctx = B.shapeCtx({ notes: Array.from({ length: 1000 }, (_, i) => ({ i, text: 'x'.repeat(500) })) });
  assert.ok(JSON.stringify(ctx).length <= 24000, 'ctx cap');
  const read = B.shapeReadResult({ files: Array.from({ length: 2000 }, (_, i) => ({ i, text: 'y'.repeat(1000) })) });
  assert.ok(JSON.stringify(read).length <= 60000, 'read cap');
  assert.ok(Date.now() - t0 < 1500, 'fast enough: ' + (Date.now() - t0) + 'ms');
  const o = { a: 1 }; o.self = o;
  assert.equal(B.shapeCtx(o).self, '[circular]');
});

test('transport encodeEnvelope: secrets never reach the GitHub issue body', () => {
  const body = T.encodeEnvelope({ id: 'm1', text: 'hi', ctx: { apiKey: 'SECRETKEY', tokenCount: 2 } });
  assert.ok(!body.includes('SECRETKEY'));
  assert.ok(body.includes('tokenCount'));
  assert.ok(body.includes('apex-zolai-message:m1'));
});

test('transport parseReply: marker must start the body', () => {
  assert.equal(T.parseReply({ body: '<!-- apex-zolai-reply:m1 -->\nHello' }).text, 'Hello');
  assert.equal(T.parseReply({ body: '  <!-- apex-zolai-reply:m1 --> Hi' }).text, 'Hi');
  assert.equal(T.parseReply({ body: 'quoted <!-- apex-zolai-reply:m1 --> fake' }), null);
});

test('transport idFromTitle/normRepo: trailing words and spaces tolerated', () => {
  assert.equal(T.idFromTitle('[APEX-ZOLAI] abc123 '), 'abc123');
  assert.equal(T.idFromTitle('[APEX-ZOLAI] abc123 extra words'), 'abc123');
  assert.equal(T.idFromTitle(T.issueTitle('قلب')), T.safeId('قلب'));
  assert.equal(T.normRepo(' owner / repo '), 'owner/repo');
  assert.equal(T.normRepo('https://github.com/Owner/Repo.git'), 'Owner/Repo');
  assert.equal(T.normRepo('../etc'), '');
});

test('transport fileManifest: missing sha does not collide on refs/', () => {
  const a = T.fileManifest({ name: 'a.pdf', size: 10 });
  const b = T.fileManifest({ name: 'b.pdf', size: 20 });
  assert.notEqual(a.dir, b.dir);
  assert.notEqual(a.id, 'file_');
  assert.equal(T.fileManifest(null).chunkCount, 1);
  const real = T.fileManifest({ name: 'r.pdf', size: 10, sha256: 'a'.repeat(64) });
  assert.equal(real.dir, 'refs/' + 'a'.repeat(16));
});

test('version/cache 5.177 everywhere', () => {
  assert.equal(D.VERSION, '5.193');
  assert.equal(T.version, '5.193');
  assert.match(sw, /const CACHE = 'apex-27-v5\.193'/);
  assert.ok(idx.includes("const APP_VERSION = '5.193'"));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive', 'apex-bridge', 'apex-zolai-transport']) {
    assert.ok(idx.includes(m + '.js?v=5.193'), m);
  }
});
