// v5.181 bundle: British dyspnoea/haemoptysis…, Arabic fractions/numbers/
// anatomy sides, ملليغرام/ملم زئبق, verification-is/رمز التأكيد/card/IBAN
// secrets (quality+transport) + redactDeep fields + passcode-length
// over-redaction, broken plurals محاليل/صفائح/تجاويف… (hybrid+studio+wb),
// bare XXX/TBD/<placeholder> bridge placeholders, htm/xml/odp source kinds,
// appendix/slide-range/figure-2a cite labels, cause/confidence typed
// forms, fmtMB TB, &euro;/&Prime; entities, version/cache + boot budget.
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

test('short: British dyspnoea/haemoptysis/coeliac… fold to US', () => {
  for (const [a, s] of [['dyspnea', 'dyspnoea'], ['tachypnea', 'tachypnoea'],
    ['apnea', 'apnoea'], ['orthopnea', 'orthopnoea'], ['hemoptysis', 'haemoptysis'],
    ['melena', 'melaena'], ['celiac', 'coeliac'], ['cesarean', 'caesarean'],
    ['maneuver', 'manoeuvre'], ['aluminum', 'aluminium'], ['sulfur', 'sulphur'],
    ['hematuria', 'haematuria'], ['leukopenia', 'leucopenia'],
    ['ischemic', 'ischaemic'], ['hemostasis', 'haemostasis'], ['cecum', 'caecum'],
    ['anesthesia', 'anaesthesia']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('dyspnea', 'banana'), false);
});

test('short: Arabic fractions/numbers/negative, anatomy sides, units', () => {
  assert.equal(short('1/3', 'ثلث'), true);
  assert.equal(short('0.75', 'ثلاثة أرباع'), true);
  assert.equal(short('1/2', '1⁄2'), true);
  assert.equal(short('11', 'أحد عشر'), true);
  assert.equal(short('20', 'عشرون'), true);
  assert.equal(short('100', 'مائة'), true);
  assert.equal(short('-5', 'ناقص خمسة'), true);
  assert.equal(short('male', 'ذكر'), true);
  assert.equal(short('female', 'أنثى'), true);
  assert.equal(short('male', 'أنثى'), false); // wrong side stays wrong
  assert.equal(short('right', 'يمين'), true);
  assert.equal(short('left', 'يسار'), true);
  assert.equal(short('anterior', 'أمامي'), true);
  assert.equal(short('posterior', 'خلفي'), true);
  assert.equal(short('upper', 'علوي'), true);
  assert.equal(short('lower', 'سفلي'), true);
  assert.equal(short('5 mg', '٥ ملليغرام'), true);
  assert.equal(short('120 mmHg', '120 ملم زئبق'), true);
});

test('secrets: verification-is/رمز التأكيد/card/IBAN (quality+transport)', () => {
  for (const [s, leak] of [['verification code is 123456', '123456'],
    ['كود التأكيد 123456', '123456'], ['رمز التأكيد هو 123456', '123456'],
    ['رمز الأمان 1234', '1234'], ['كود الأمان: 1234', '1234'],
    ['card number 4111111111111111', '4111111111111111'],
    ['رقم البطاقة 4111111111111111', '4111111111111111'],
    ['IBAN: SD123456789', 'SD123456789'],
    ['access token: abc123', 'abc123'], ['refresh token abc123', 'abc123'],
    ['client secret: abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s + ' => ' + Q.redactSecrets(s));
    assert.ok(!T.redact(s).includes(leak), 'T ' + s + ' => ' + T.redact(s));
  }
  for (const s of ['security code concept', 'passcode length is 4',
    'verification code expired', 'access token count', 'card number concept',
    'iban format explained', 'الرمز الجيني BRCA1 مهم']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  assert.deepEqual(Q.redactDeep({ verificationCode: 'x', securityCode: 'x',
    cardNumber: 'x', iban: 'x', passwordHint: 'x', tokenCount: 5, secretary: 'x' }),
    { tokenCount: 5, secretary: 'x' });
});

test('broken plurals محاليل/صفائح/تجاويف…: hybrid + studio + wb', () => {
  const pairs = [['محاليل', 'المحلول'], ['صفائح', 'الصفيحة'], ['تجاويف', 'التجويف'],
    ['قنوات', 'القناة'], ['فتحات', 'الفتحة'], ['جدران', 'الجدار'], ['أسطح', 'السطح'],
    ['حواف', 'الحافة'], ['زوايا', 'الزاوية'], ['فروع', 'الفرع'], ['جذور', 'الجذر'],
    ['سيقان', 'الساق'], ['رؤوس', 'الرأس'], ['أعناق', 'العنق'], ['أجسام', 'الجسم'],
    ['ذيول', 'الذيل'], ['أجنحة', 'الجناح'], ['قرون', 'القرن'], ['حبال', 'الحبل'],
    ['شرائط', 'الشريط'], ['أكياس', 'الكيس'], ['جيوب', 'الجيب'], ['ثقوب', 'الثقب'],
    ['شقوق', 'الشق'], ['أخاديد', 'الأخدود']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'حواف').length, 0);
});

test('placeholders: bare XXX/TBD/<placeholder> rejected by bridge too', () => {
  for (const s of ['XXX', 'TBD', '<placeholder>']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, false, s);
  }
  assert.equal(B.validateGeminiOutput('todo list for study ' + 'x'.repeat(60)).ok, true);
});

test('normalizeSource: htm/xml/odp/pages/djvu recognised, not unknown', () => {
  for (const [t, kind] of [['a.htm', 'web'], ['a.xml', 'text'], ['a.yaml', 'text'],
    ['a.odp', 'pptx'], ['a.key', 'pptx'], ['a.ods', 'text'], ['a.pages', 'docx'],
    ['a.djvu', 'text'], ['a.mobi', 'text'], ['a.azw3', 'text'], ['a.oga', 'audio']]) {
    const r = S.normalizeSource({ title: t, text: 'hi' });
    assert.equal(r.kind, kind, t);
    assert.ok(r.warnings.some((w) => w.code === 'kind_inferred'), t);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.htm', text: 'hi' }).kind, 'pdf');
});

test('citeLabel: appendix/slide range/figure 2a/chapter 3.2', () => {
  assert.equal(D.citeLabel({ locator: { appendix: 1 } }), 'ملحق 1');
  assert.equal(D.citeLabel({ locator: { slide: 3, slideEnd: 5 } }), 'شريحة 3–5');
  assert.equal(D.citeLabel({ locator: { figure: '2a' } }), 'شكل 2a');
  assert.equal(D.citeLabel({ locator: { chapter: '3.2' } }), 'فصل 3.2');
  assert.equal(D.citeLabel({ locator: { slide: 3 } }), 'شريحة 3');
});

test('cause/confidence typed forms', () => {
  assert.equal(D.normalizeCause('mixed up'), 'understanding');
  assert.equal(D.normalizeCause('did not read'), 'interpretation');
  assert.equal(D.normalizeCause('ما شفت السؤال'), 'interpretation');
  assert.equal(D.normalizeCause('قراءة سريعة'), 'rush');
  assert.equal(D.normalizeCause('not studied'), 'knowledge');
  assert.equal(D.normalizeConfidence({ confidence: 'hesitant' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidence: 'very sure' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidence: 'almost sure' }).grade, 'mid');
  assert.equal(D.normalizeConfidence({ confidence: 'ما متأكد' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidence: 'not sure' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidence: 'confident' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidence: 'ثقة متوسطة' }).grade, 'mid');
});

test('stripHtml currency/Prime entities + fmtMB TB', () => {
  assert.equal(B.stripHtml('&euro; &pound; &yen; &cent; &Prime; &prime;'), '€ £ ¥ ¢ ″ ′');
  assert.equal(B.fmtMB(1024 * 1024 * 1024 * 1024), '1TB');
  assert.equal(B.fmtMB(1536 * 1024 * 1024), '1.5GB');
});

test('version/cache 5.181 + boot budget 300KB', () => {
  assert.match(idx, /APP_VERSION = '5\.181'/);
  assert.match(sw, /apex-27-v5\.181/);
  assert.equal(D.VERSION, '5.181');
  assert.equal(T.version, '5.181');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.181'), f);
  assert.ok(size('apex-studio.js') + size('apex-decisive.js') < 300000,
    'boot ' + (size('apex-studio.js') + size('apex-decisive.js')));
});
