// v5.198 bundle: maximised/maximising/maximisation British,
// مئة وواحد وعشرون/ألفان وأربعة وعشرون/ثلاثة ارباع Arabic numbers,
// session_id + رمز تسجيل الدخول + كلمة المرور الجديدة secrets
// (quality+transport), email/fullName/medicalRecord fields in
// redactDeep, باحثون/فائزون/والدون search (hybrid+studio+wb),
// click-to-edit/N/A/لا يوجد عنوان placeholders (studio+bridge),
// lock/env/dockerfile source kinds, annotation/window/screen cite
// labels, مريض/قلة نوم/traffic causes, almost-certainly/احتمال
// ضعيف confidence, version/boot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../apex-quality.js');
const D = require('../apex-decisive.js');
const S = require('../apex-studio.js');
const B = require('../apex-bridge.js');
const T = require('../apex-zolai-transport.js');
const W = require('../wb-anatomy.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const size = (f) => statSync(new URL('../' + f, import.meta.url)).size;
const short = (a, s) => Q.gradeOne({ type: 'short', answers: [a] }, s).correct;

test('short: maximised/maximising/maximisation fold', () => {
  for (const [a, s] of [['maximized', 'maximised'],
    ['characterized', 'characterised'], ['emphasized', 'emphasised'],
    ['prioritized', 'prioritised'], ['standardized', 'standardised'],
    ['maximizing', 'maximising'], ['minimizing', 'minimising'],
    ['utilizing', 'utilising'], ['hospitalizing', 'hospitalising'],
    ['recognizing', 'recognising'], ['organizing', 'organising'],
    ['maximization', 'maximisation'], ['emphasization', 'emphasisation'],
    ['minimization', 'minimisation'], ['utilization', 'utilisation'],
    ['organized', 'organised']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('maximize', 'maximisex'), false);
});

test('short: Arabic مئة وواحد وعشرون/ألفان وأربعة وعشرون/ثلاثة ارباع', () => {
  for (const [a, s] of [['121', 'مئة وواحد وعشرون'],
    ['122', 'مئة واثنان وعشرون'], ['125', 'مئة وخمسة وعشرون'],
    ['221', 'مئتان وواحد وعشرون'], ['2024', 'ألفان وأربعة وعشرون'],
    ['0.75', 'ثلاثة ارباع'], ['0.8', 'أربعة اخماس'],
    ['101', 'مئة وواحد'], ['110', 'مئة وعشرة'],
    ['1001', 'ألف وواحد'], ['115', 'مئة وخمسة عشر']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('121', 'مئة وواحد'), false);
});

test('secrets: session_id + رمز تسجيل الدخول + كلمة المرور الجديدة (Q+T)', () => {
  for (const s of ['session_id abc123', 'session abc123',
    'رمز تسجيل الدخول abc123', 'كلمة المرور الجديدة abc123',
    'كلمة المرور الحالية abc123', 'رمز الدخول المؤقت abc123',
    'session id abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
  for (const s of ['session_id expired', 'session 2024',
    'رمز تسجيل الدخول منتهي', 'كلمة المرور الجديدة مطلوبة',
    'session expired']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: email/fullName/medicalRecord dropped', () => {
  const fields = ['email', 'username', 'fullName', 'medicalRecord',
    'nationalNumber', 'occupation', 'employer', 'schoolName',
    'universityId'];
  const obj = { courseId: 1, lessonId: 2, score: 5, title: 'x',
    latitude: 1, longitude: 2, accountId: 3, deviceId: 5,
    passportExpiry: '2030', bankName: 'b' };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['courseId', 'lessonId', 'score', 'title',
    'latitude', 'longitude', 'accountId', 'deviceId',
    'passportExpiry', 'bankName'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: باحثون/فائزون/والدون plurals (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['باحثون', 'الباحث'], ['لاعبون', 'اللاعب'],
    ['فاعلون', 'الفاعل'], ['واصلون', 'الواصل'], ['فائزون', 'الفائز'],
    ['بائعون', 'البائع'], ['لاجئون', 'اللاجئ'], ['والدون', 'الوالد'],
    ['فلاحون', 'الفلاح'], ['محامون', 'المحامي']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: click-to-edit/N/A/لا يوجد عنوان (studio+bridge)', () => {
  for (const s of ['click to edit', 'tap to edit', 'edit title',
    'add subtitle', 'لا يوجد عنوان', 'N/A', 'untitled', 'FIXME']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['click to edit the chart', 'edit title of the book',
    'add subtitle to the video', 'لا يوجد عنوان واضح للمقال',
    'N/A means not applicable', 'untitled analysis is clear'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: lock/env/dockerfile kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['lock', 'env', 'gitignore', 'dockerfile',
    'makefile', 'license', 'readme', 'cfg', 'mjs']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  for (const n of ['Dockerfile', 'Makefile', 'LICENSE', 'README'])
    assert.equal(kind(n).kind, 'text', n);
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.lock' }).kind, 'pdf');
  for (const e of ['zip', 'wasm', 'exe', 'bak', 'tmp'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: annotation/window/screen labels', () => {
  const cases = { annotation: 'تعليق توضيحي 3', window: 'نافذة 3',
    screen: 'شاشة 3', subheading: 'عنوان فرعي 3', page: 'صفحة 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { annotation: 0 } }), '');
});

test('normalizeCause: مريض/قلة نوم/traffic + life', () => {
  for (const c of ['مريض', 'صداع شديد', 'ضغط نفسي', 'اكتئاب',
    'قلة نوم', 'لم أنم', 'إرهاق ذهني', 'مشاكل عائلية',
    'ظروف صعبة', 'انشغلت', 'تأخرت', 'زحمة مرور', 'نمت زيادة',
    'جوع شديد', 'ألم شديد', 'حمى شديدة', 'sleepless', 'insomnia',
    'migraine', 'fever', 'traffic', 'overslept', 'كسول'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
});

test('normalizeConfidence: almost-certainly/احتمال ضعيف grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['almost certainly', 'شبه مؤكد', 'مؤكد تقريبا',
    'أظن بقوة', 'certain'])
    assert.equal(g(c), 'high', c);
  for (const c of ['احتمال ضعيف', 'probably not', 'unsure'])
    assert.equal(g(c), 'low', c);
  for (const c of ['احتمال كبير', 'probably', 'maybe', '50/50'])
    assert.equal(g(c), 'mid', c);
});

test('version 5.198 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.199');
  assert.equal(T.version, '5.199');
  assert.ok(idx.includes("APP_VERSION = '5.199'"));
  assert.ok(sw.includes('apex-27-v5.199'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.199'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
