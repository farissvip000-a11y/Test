// v5.196 bundle: Arabic units/degrees/roman/ordinal short answers,
// api-key/verification-code/session secrets (quality+transport) +
// sessionId/cookie fields, broken plurals فحوصات/تحاليل/كسور… (hybrid +
// studio + wb), [your name]/[الاسم]/{0}/%1$s placeholders (studio +
// bridge), avif/dcm/wmv source kinds, extended named contrast, cause/
// confidence typed forms, Arabic-unit timestamps, chapter/section cite
// labels, named HTML entities + &Delta; case, version/cache + boot.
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

test('short: Arabic units, degrees, minus/plus, roman, ordinal, verb forms', () => {
  assert.equal(short('5 mg', '٥ ملغ'), true);
  assert.equal(short('5 ml', '٥ مل'), true);
  assert.equal(short('37°C', '37 degrees'), true);
  assert.equal(short('37°C', '٣٧ درجة'), true);
  assert.equal(short('37°C', '37°F'), false); // wrong unit stays wrong
  assert.equal(short('-5', 'minus 5'), true);
  assert.equal(short('5', '+5'), true);
  assert.equal(short('type 2', 'type II'), true);
  assert.equal(short('stage 3', 'stage III'), true);
  assert.equal(short('1st', 'first'), true);
  assert.equal(short('2nd', 'second'), true);
  assert.equal(short('false', 'غلط'), true);
  assert.equal(short('increase', 'increased'), true);
  assert.equal(short('decrease', 'decreased'), true);
});

test('secrets: api key/verification code/session/cookie/pass (quality+transport)', () => {
  for (const [s, leak] of [['api key: abc123', 'abc123'], ['private key: abc123', 'abc123'],
    ['secret key abc123', 'abc123'], ['verification code 123456', '123456'],
    ['login code 123456', '123456'], ['2FA code 123456', '123456'],
    ['one-time code: 123456', '123456'], ['session=abc123', 'abc123'],
    ['cookie: abc123', 'abc123'], ['pass: abc123', 'abc123'], ['pwd: abc123', 'abc123'],
    ['passwd abc123', 'abc123'], ['كلمة سر: abc123', 'abc123'], ['السر: abc123', 'abc123'],
    ['رمز الدخول 1234', '1234']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  assert.ok(!T.redact('sk-abcdef123456').includes('abcdef'));
  // innocent lookalikes stay readable
  for (const s of ['token count is 5', 'الرمز الجيني BRCA1 مهم', 'pass the exam',
    'private key cryptography', 'secret key is important']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  const deep = Q.redactDeep({ sessionId: 'x', cookie: 'x', bearer: 'x', secretKey: 'x',
    'كلمة_المرور': 'x', tokenCount: 5 });
  assert.deepEqual(deep, { tokenCount: 5 });
});

test('broken plurals فحوصات/تحاليل/كسور…: hybrid + studio + wb', () => {
  const pairs = [['فحوصات', 'الفحص'], ['تحاليل', 'التحليل'], ['فطريات', 'الفطر'],
    ['كسور', 'الكسر'], ['جروح', 'الجرح'], ['حروق', 'الحرق'], ['بكتيريا', 'بكتيري'],
    ['أورام', 'الورم'], ['مناعة', 'مناعي']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'كسور').length, 0);
});

test('placeholders: [your name]/[الاسم]/{0}/%1$s/[date]/ادخل الاسم', () => {
  for (const s of ['[your name]', '[الاسم]', '<الاسم>', '[placeholder]', '{insert}',
    '%1$s', '{0}', '[date]', '[التاريخ]', 'ادخل الاسم', 'أدخل اسمك', '[name here]',
    '(your name here)']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(50)).ok, false, s);
  }
  assert.equal(S.hasPlaceholder('[heart] pumps blood'), false);
});

test('normalizeSource: avif/ico/dcm/nii image, wmv/flv/mpeg video', () => {
  for (const t of ['a.avif', 'a.ico', 'a.dcm', 'a.nii'])
    assert.equal(S.normalizeSource({ title: t, text: 'hi' }).kind, 'image', t);
  for (const t of ['a.wmv', 'a.flv', 'a.mpeg', 'a.mpg'])
    assert.equal(S.normalizeSource({ title: t, text: 'hi' }).kind, 'video', t);
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.dcm', text: 'hi' }).kind, 'pdf');
});

test('contrastRatio: extended named colours judged, banana null', () => {
  assert.ok(S.contrastRatio('crimson', 'white') > 4);
  assert.ok(S.contrastRatio('darkblue', 'white') > 10);
  assert.ok(S.contrastRatio('lightgrey', 'white') < 2);
  assert.ok(S.contrastRatio('rebeccapurple', 'white') > 7);
  assert.equal(S.contrastRatio('banana', 'white'), null);
});

test('cause/confidence typed forms', () => {
  assert.equal(D.normalizeCause('تشتت'), 'rush');
  assert.equal(D.normalizeCause('حساب غلط'), 'rush');
  assert.equal(D.normalizeCause('ضغط الوقت'), 'rush');
  assert.equal(D.normalizeCause('تشابه'), 'understanding');
  assert.equal(D.normalizeCause('قلة مذاكرة'), 'knowledge');
  assert.deepEqual(D.normalizeConfidence({ confidence: 'عالية' }), { value: 90, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({ confidence: 'منخفضة' }), { value: 30, grade: 'low' });
  assert.deepEqual(D.normalizeConfidence({ confidence: 'high' }), { value: 90, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({ confidence: '٧/١٠' }), { value: 70, grade: 'mid' });
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'ثقة عالية' }).grade, 'high');
});

test('parseTimestamp: Arabic units, decimal minutes, t=/@', () => {
  assert.equal(D.parseTimestamp('90 ثانية'), 90);
  assert.equal(D.parseTimestamp('2 دقيقة'), 120);
  assert.equal(D.parseTimestamp('1.5m'), 90);
  assert.equal(D.parseTimestamp('t=90'), 90);
  assert.equal(D.parseTimestamp('@90'), 90);
  assert.equal(D.parseTimestamp('banana'), null);
  assert.equal(D.parseTimestamp('99:99'), null);
});

test('citeLabel: chapter/section/timestamp/sourceTitle', () => {
  assert.equal(D.citeLabel({ locator: { chapter: 2 } }), 'فصل 2');
  assert.equal(D.citeLabel({ locator: { section: '2.1' } }), 'قسم 2.1');
  assert.equal(D.citeLabel({ locator: { timestamp: 90 } }), 'عند 01:30');
  assert.equal(D.citeLabel({ locator: { time: 90 } }), 'عند 01:30');
  assert.equal(D.citeLabel({ sourceTitle: 'x', locator: { page: 3 } }), 'x');
  assert.equal(D.citeLabel(null), '');
});

test('stripHtml: named entities + &Delta; keeps capital', () => {
  assert.equal(B.stripHtml('&Delta; &sigma; &omega; &rsquo; &rarr; &sup2; &frac12; &reg;'),
    'Δ σ ω ’ → ² ½ ®');
  assert.equal(B.stripHtml('&delta;'), 'δ');
});

test('version/cache 5.196 + boot budget 300KB', () => {
  assert.match(idx, /APP_VERSION = '5\.196'/);
  assert.match(sw, /apex-27-v5\.196/);
  assert.equal(D.VERSION, '5.196');
  assert.equal(T.version, '5.196');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.196'), f);
  assert.ok(size('apex-studio.js') + size('apex-decisive.js') < 300000,
    'boot ' + (size('apex-studio.js') + size('apex-decisive.js')));
});
