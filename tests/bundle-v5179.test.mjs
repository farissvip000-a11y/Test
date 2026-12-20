// v5.193 bundle: British spellings/Arabic number words+ordinals/time units
// short answers, OTP-is/هو/CVV/api-key secrets (quality+transport) +
// cvv/otpCode fields, broken plurals التهابات/ألياف/مراحل… (hybrid +
// studio + wb), [topic]/[answer]/[your answer] placeholders (studio +
// bridge), epub/csv/xlsx source kinds (comment-swallowed), figure/table/
// paragraph/line + range cite labels, cause/confidence typed forms,
// &mu;/latin HTML entities, fmtMB KB precision, version/cache + boot.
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

test('short: British spellings fold to US', () => {
  for (const [a, s] of [['edema', 'oedema'], ['hemoglobin', 'haemoglobin'],
    ['tumor', 'tumour'], ['center', 'centre'], ['fiber', 'fibre'],
    ['anemia', 'anaemia'], ['leukocyte', 'leucocyte'], ['estrogen', 'oestrogen'],
    ['diarrhea', 'diarrhoea'], ['pediatric', 'paediatric'], ['fetus', 'foetus'],
    ['esophagus', 'oesophagus'], ['liter', 'litre']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('edema', 'banana'), false);
});

test('short: Arabic number words, ordinals, نصف/ربع, roman V/X', () => {
  assert.equal(short('1', 'الأول'), true);
  assert.equal(short('first', 'الأول'), true);
  assert.equal(short('second', 'الثاني'), true);
  assert.equal(short('third', 'الثالث'), true);
  assert.equal(short('5', 'خمسة'), true);
  assert.equal(short('10', 'عشرة'), true);
  assert.equal(short('2', 'اثنان'), true);
  assert.equal(short('half', 'نصف'), true);
  assert.equal(short('0.25', 'ربع'), true);
  assert.equal(short('type 5', 'type V'), true);
  assert.equal(short('stage 10', 'stage X'), true);
  assert.equal(short('5', 'six'), false); // wrong number stays wrong
  assert.equal(short('37°C', '37°F'), false);
});

test('short: Arabic units/time, trailing zeros, أيوه', () => {
  assert.equal(short('5 g', '٥ غرام'), true);
  assert.equal(short('5 g', '٥ جرام'), true);
  assert.equal(short('2 L', '٢ لتر'), true);
  assert.equal(short('3 days', '٣ أيام'), true);
  assert.equal(short('1 hour', 'ساعة'), true);
  assert.equal(short('2 hours', 'ساعتين'), true);
  assert.equal(short('2 weeks', 'أسبوعين'), true);
  assert.equal(short('30 minutes', '٣٠ دقيقة'), true);
  assert.equal(short('37', '37.0'), true);
  assert.equal(short('yes', 'أيوه'), true);
});

test('secrets: OTP is/هو/CVV/api-key/auth token (quality+transport)', () => {
  for (const [s, leak] of [['OTP is 123456', '123456'],
    ['رمز التحقق هو 123456', '123456'], ['كلمة المرور هي abc123', 'abc123'],
    ['CVV: 123', '123'], ['api-key abc123', 'abc123'],
    ['auth token: abc123', 'abc123'], ['كود الدخول 1234', '1234'],
    ['المفتاح السري: abc123', 'abc123'], ['my password abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s + ' => ' + Q.redactSecrets(s));
    assert.ok(!T.redact(s).includes(leak), 'T ' + s + ' => ' + T.redact(s));
  }
  for (const s of ['الرمز الجيني BRCA1 مهم', 'pass the exam', 'token count is 5',
    'السر مهم جدا', 'secret key is important', 'private key cryptography']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  assert.deepEqual(Q.redactDeep({ cvv: 'x', otpCode: 'x', pinCode: 'x', tokenCount: 5 }),
    { tokenCount: 5 });
});

test('broken plurals التهابات/ألياف/مراحل…: hybrid + studio + wb', () => {
  const pairs = [['التهابات', 'الالتهاب'], ['ألياف', 'الليفة'], ['أجهزة', 'الجهاز'],
    ['مراحل', 'المرحلة'], ['مخاطر', 'الخطر'], ['عوامل', 'العامل'], ['أسئلة', 'السؤال'],
    ['مراجع', 'المرجع'], ['مصادر', 'المصدر'], ['رسومات', 'الرسم'], ['جداول', 'الجدول'],
    ['لقاحات', 'اللقاح'], ['بطينات', 'البطين'], ['فقرات', 'الفقرة'], ['أنواع', 'النوع'],
    ['أشكال', 'الشكل'], ['أسباب', 'السبب']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'التهابات').length, 0);
});

test('placeholders: [topic]/[answer]/[student name]/[your answer]/<insert name>', () => {
  for (const s of ['[topic]', '[answer]', '[student name]', '[organ]', '[your answer]']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(50)).ok, false, s);
  }
  assert.equal(B.validateGeminiOutput('<insert name> ' + 'x'.repeat(50)).ok, false);
  assert.equal(S.hasPlaceholder('[heart] pumps blood'), false);
});

test('normalizeSource: epub/csv/xlsx/srt recognised, not unknown-defaulted', () => {
  for (const t of ['a.epub', 'a.csv', 'a.xlsx', 'a.srt', 'a.odt', 'a.rtf']) {
    const r = S.normalizeSource({ title: t, text: 'hi' });
    assert.equal(r.kind, 'text', t);
    assert.ok(r.warnings.some((w) => w.code === 'kind_inferred'), t);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.epub', text: 'hi' }).kind, 'pdf');
});

test('citeLabel: figure/table/paragraph/line + page/time ranges', () => {
  assert.equal(D.citeLabel({ locator: { figure: 2 } }), 'شكل 2');
  assert.equal(D.citeLabel({ locator: { table: 1 } }), 'جدول 1');
  assert.equal(D.citeLabel({ locator: { paragraph: 4 } }), 'فقرة 4');
  assert.equal(D.citeLabel({ locator: { line: 10 } }), 'سطر 10');
  assert.equal(D.citeLabel({ locator: { page: 3, pageEnd: 5 } }), 'صفحة 3–5');
  assert.equal(D.citeLabel({ locator: { startSec: 90, endSec: 120 } }), 'عند 01:30–02:00');
  assert.equal(D.citeLabel({ locator: { page: 3 } }), 'صفحة 3');
});

test('cause/confidence typed forms', () => {
  assert.equal(D.normalizeCause('confused'), 'understanding');
  assert.equal(D.normalizeCause('misunderstood'), 'understanding');
  assert.equal(D.normalizeCause('فهمت غلط'), 'understanding');
  assert.equal(D.normalizeCause('عدم تركيز'), 'rush');
  assert.equal(D.normalizeCause('عجلة'), 'rush');
  assert.equal(D.normalizeConfidence({ confidence: 'sure' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidence: 'certain' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidence: 'unsure' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidence: 'uncertain' }).grade, 'low');
});

test('stripHtml latin entities + fmtMB KB precision', () => {
  assert.equal(B.stripHtml('&mu; &eacute; &ccedil; &szlig; &aelig;'), 'μ é ç ß æ');
  assert.equal(B.fmtMB(1500), '1.5KB');
  assert.equal(B.fmtMB(51200), '50KB');
  assert.equal(B.fmtMB(500), '500B');
});

test('version/cache 5.193 + boot budget 300KB', () => {
  assert.match(idx, /APP_VERSION = '5\.193'/);
  assert.match(sw, /apex-27-v5\.193/);
  assert.equal(D.VERSION, '5.193');
  assert.equal(T.version, '5.193');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.193'), f);
  assert.ok(size('apex-studio.js') + size('apex-decisive.js') < 300000,
    'boot ' + (size('apex-studio.js') + size('apex-decisive.js')));
});
