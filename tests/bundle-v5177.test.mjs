// v5.177 bundle: unicode-minus/percent/fraction/Greek/superscript short
// answers, صح/نعم synonyms, Arabic/English secret labels (quality +
// transport) + pin/otp fields, stem fixpoint + duals (hybrid + studio +
// wb), {name}/__name__/[الاسم هنا] placeholders (studio + bridge),
// tiff/jfif/m4v/flac source kinds, named/transparent contrast, cause/
// confidence typed forms, bracketed/plain timestamps, locator cite
// labels, named HTML entities, version/cache + boot budget.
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
const W = require('../wb-anatomy.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const size = (f) => statSync(new URL('../' + f, import.meta.url)).size;
const short = (a, s) => Q.gradeOne({ type: 'short', answers: [a] }, s).correct;

test('short: unicode minus, percent words, fractions, Greek, superscript', () => {
  assert.equal(short('-5', '−5'), true);
  assert.equal(short('10%', '10 percent'), true);
  assert.equal(short('10%', '١٠ بالمئة'), true);
  assert.equal(short('0.5', '½'), true);
  assert.equal(short('0.5', '1/2'), true);
  assert.equal(short('120/80', '1.5'), false); // BP is not a fraction
  assert.equal(short('alpha', 'α'), true);
  assert.equal(short('beta', 'β'), true);
  assert.equal(short('Ca2+', 'Ca²⁺'), true);
  assert.equal(short('x2', 'x²'), true);
  assert.equal(short('5 mcg', '5 µg'), true); // μ stays mc, not mu
  assert.equal(short('true', 'صح'), true);
  assert.equal(short('yes', 'نعم'), true);
  assert.equal(short('true', 'خطأ'), false);
});

test('secrets: كلمة المرور/الباسورد/otp/PIN/password is (quality+transport)', () => {
  for (const [s, leak] of [['كلمة المرور abc123', 'abc123'], ['الباسورد: xyz789', 'xyz789'],
    ['otp: 123456', '123456'], ['PIN: 1234', '1234'], ['password is hunter2', 'hunter2'],
    ['سرّي: abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  assert.equal(Q.redactSecrets('token count is 5'), 'token count is 5');
  assert.equal(Q.redactSecrets('الرمز الجيني BRCA1 مهم'), 'الرمز الجيني BRCA1 مهم');
  const deep = Q.redactDeep({ pin: '1234', otp: '123456', passcode: 'x', tokenCount: 5 });
  assert.deepEqual(deep, { tokenCount: 5 });
});

test('stem fixpoint + duals: hybrid + studio + wb 12/12', () => {
  const pairs = [['خلايا', 'الخلية'], ['وظائف', 'الوظيفة'], ['نتائج', 'النتيجة'],
    ['هرمونات', 'الهرمون'], ['فيتامينات', 'الفيتامين'], ['الكليتين', 'الكلية'],
    ['رئتين', 'الرئة'], ['عينين', 'العين'], ['يدين', 'اليد'], ['ضغوط', 'الضغط'],
    ['غدد', 'الغدة'], ['أنسجة', 'النسيج']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'خلايا').length, 0);
});

test('placeholders: {name}/__name__/[الاسم هنا]/(اسم الطالب)/%s', () => {
  for (const s of ['{name}', '__name__', '[الاسم هنا]', '(اسم الطالب)', '%s', 'اكتب اسمك هنا']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(50)).ok, false, s);
  }
  assert.equal(S.hasPlaceholder('[heart] pumps blood'), false);
});

test('normalizeSource: tiff/jfif image, m4v video, flac audio, epub/csv text', () => {
  assert.equal(S.normalizeSource({ title: 'a.tiff', text: 'hi' }).kind, 'image');
  assert.equal(S.normalizeSource({ title: 'a.jfif', text: 'hi' }).kind, 'image');
  assert.equal(S.normalizeSource({ title: 'a.m4v', text: 'hi' }).kind, 'video');
  assert.equal(S.normalizeSource({ title: 'a.flac', text: 'hi' }).kind, 'audio');
  assert.equal(S.normalizeSource({ title: 'a.epub', text: 'hi' }).kind, 'text');
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.tiff', text: 'hi' }).kind, 'pdf');
});

test('contrastRatio: named colours + transparent', () => {
  assert.ok(S.contrastRatio('navy', 'white') > 10);
  assert.ok(S.contrastRatio('grey', 'white') > 3 && S.contrastRatio('grey', 'white') < 4.5);
  assert.equal(S.contrastRatio('transparent', 'white'), 1);
  assert.equal(S.contrastRatio('banana', 'white'), null);
});

test('cause/confidence typed forms', () => {
  assert.equal(D.normalizeCause('جاوبت بسرعة'), 'rush');
  assert.equal(D.normalizeCause('استعجلت'), 'rush');
  assert.equal(D.normalizeCause('مشكلة ترجمة'), 'interpretation');
  assert.equal(D.normalizeCause('ما فهمت السؤال'), 'interpretation');
  assert.equal(D.normalizeCause('حفظ بدون فهم'), 'understanding');
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'أكيد' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'متأكد جدًا' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'مش متأكد' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'تخمين' }).grade, 'low');
  assert.deepEqual(D.normalizeConfidence({ confidence: '0.9' }), { value: 90, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({ confidence: '9/10' }), { value: 90, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({ confidence: '90%' }), { value: 90, grade: 'high' });
});

test('parseTimestamp: [02:03]/(2:03)/plain seconds/1m30', () => {
  assert.equal(D.parseTimestamp('[02:03]'), 123);
  assert.equal(D.parseTimestamp('(2:03)'), 123);
  assert.equal(D.parseTimestamp('90'), 90);
  assert.equal(D.parseTimestamp('1m30'), 90);
  assert.equal(D.parseTimestamp('banana'), null);
  assert.equal(D.parseTimestamp('99:99'), null);
});

test('citeLabel: locator-only citation gets a label', () => {
  assert.equal(D.citeLabel({ locator: { page: 3 } }), 'صفحة 3');
  assert.equal(D.citeLabel({ locator: { slide: 2 } }), 'شريحة 2');
  assert.equal(D.citeLabel({ locator: { startSec: 90 } }), 'عند 01:30');
  assert.equal(D.citeLabel({ label: 'x', locator: { page: 3 } }), 'x');
  assert.equal(D.citeLabel(null), '');
});

test('stripHtml: named entities decoded', () => {
  assert.equal(B.stripHtml('37&deg;C &plusmn; &micro;g &alpha; &mdash; heart'),
    '37°C ± µg α — heart');
});

test('version/cache 5.177 + boot budget 300KB', () => {
  assert.match(idx, /APP_VERSION = '5\.188'/);
  assert.match(sw, /apex-27-v5\.188/);
  assert.equal(D.VERSION, '5.188');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.188'), f);
  assert.ok(size('apex-studio.js') + size('apex-decisive.js') < 300000,
    'boot ' + (size('apex-studio.js') + size('apex-decisive.js')));
});
