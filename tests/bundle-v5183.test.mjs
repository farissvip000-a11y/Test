// v5.190 bundle: British colour/metre/recognise/haematology, Arabic
// مئة/مئة وخمسون/إحدى وعشرون, directions وسطي/جانبي/أيمن/راحي/نفس الجانب,
// units مليلتر/بوصة/مليمتر زئبق/نانومول + h/min/s, session/api/otp-code/
// master-key/security-answer/مفتاح الوصول secrets (quality+transport) +
// redactDeep fields, duals حاجبان/فكان/وجنتين… (hybrid+studio+wb),
// insert-image/صورة هنا/dummy-text placeholders, rst/adoc/fasta/cif/
// parquet/sqlite source kinds, edition/module/term/year/image cite labels
// + page 3b/chapter range, careless/calculation causes, completely-sure/
// غير واثق confidence, &sigmaf;/&oline;/&Aacute; entities, ymdOf ISO
// datetime impossible date, version/boot.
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

test('short: British colour/metre/recognise/haematology fold', () => {
  for (const [a, s] of [['color', 'colour'], ['meter', 'metre'],
    ['recognize', 'recognise'], ['favor', 'favour'],
    ['hematology', 'haematology'], ['ameba', 'amoeba'],
    ['anesthetist', 'anaesthetist'], ['diarrheal', 'diarrhoeal'],
    ['celiac', 'coeliac'], ['hematuria', 'haematuria']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('color', 'banana'), false);
});

test('short: Arabic مئة/مئة وخمسون/ألف ومئة/إحدى وعشرون', () => {
  for (const [a, s] of [['100', 'مئة'], ['150', 'مئة وخمسون'],
    ['120', 'مئة وعشرون'], ['1100', 'ألف ومئة'], ['21', 'إحدى وعشرون'],
    ['22', 'اثنتان وعشرون'], ['25', 'خمسة وعشرون'], ['11', 'أحد عشر']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('150', 'مئة وستون'), false); // wrong compound stays wrong
  assert.equal(short('21', 'اثنتان وعشرون'), false);
});

test('short: directions وسطي/جانبي/أيمن/راحي/نفس الجانب', () => {
  for (const [a, s] of [['medial', 'وسطي'], ['lateral', 'جانبي'],
    ['right', 'أيمن'], ['left', 'أيسر'], ['above', 'فوق'], ['below', 'تحت'],
    ['palmar', 'راحي'], ['plantar', 'أخمصي'], ['rostral', 'منقاري'],
    ['ipsilateral', 'نفس الجانب'], ['contralateral', 'الجانب المقابل'],
    ['proximal', 'قريب'], ['anterior', 'أمامي']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('medial', 'جانبي'), false);
});

test('short: units مليلتر/بوصة/مليمتر زئبق/نانومول + h/min/s', () => {
  for (const [a, s] of [['5 ml', '٥ مليلتر'], ['1 inch', '١ بوصة'],
    ['1 lb', '١ رطل'], ['1 oz', '١ أونصة'], ['120 mmhg', '١٢٠ مليمتر زئبق'],
    ['5 nmol', '٥ نانومول'], ['5 umol', '٥ ميكرومول'], ['1 h', '١ ساعة'],
    ['30 min', '٣٠ دقيقة'], ['60 s', '٦٠ ثانية'], ['5 cm', '٥ سنتيمتر'],
    ['72 bpm', '٧٢ نبضة بالدقيقة']])
    assert.equal(short(a, s), true, a + '/' + s);
});

test('secrets: session/api/otp-code/master-key/مفتاح الوصول (Q+T)', () => {
  for (const [s, leak] of [['session token abc123', 'abc123'],
    ['api token abc123', 'abc123'], ['otp code 123456', '123456'],
    ['master key abc123', 'abc123'], ['signing key abc123', 'abc123'],
    ['auth key abc123', 'abc123'], ['access key abc123', 'abc123'],
    ['webhook secret abc123', 'abc123'],
    ['security answer abc123', 'abc123'], ['مفتاح الوصول abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s + ' => ' + Q.redactSecrets(s));
    assert.ok(!T.redact(s).includes(leak), 'T ' + s + ' => ' + T.redact(s));
  }
  for (const s of ['master key concept', 'security answer format',
    'مفتاح الوصول مهم', 'otp code length', 'session token expired',
    'swift code DEUTDEFF']) { // SWIFT/BIC is a public identifier, not a secret
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  assert.deepEqual(Q.redactDeep({ accessKey: 'x', authKey: 'x',
    masterKey: 'x', signingKey: 'x', securityAnswer: 'x',
    secretQuestion: 'x', swiftCode: 'x', clientId: 'x', keyCount: 3 }),
    { swiftCode: 'x', clientId: 'x', keyCount: 3 });
});

test('duals حاجبان/فكان/وجنتين…: hybrid + studio + wb', () => {
  const pairs = [['حاجبان', 'الحاجب'], ['جفنان', 'الجفن'],
    ['منخران', 'المنخر'], ['وركان', 'الورك'], ['إبهامان', 'الإبهام'],
    ['فكان', 'الفك'], ['خدان', 'الخد'], ['صدغان', 'الصدغ'],
    ['كوعان', 'الكوع'], ['رسغان', 'الرسغ'], ['كاحلان', 'الكاحل'],
    ['وجنتين', 'الوجنة'], ['شفتين', 'الشفة'], ['خصيتين', 'الخصية'],
    ['ركبتين', 'الركبة'], ['فخذين', 'الفخذ'], ['بطينين', 'البطين'],
    ['وركين', 'الورك'], ['عظام', 'العظم'], ['شرايين', 'الشريان']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'حاجبان').length, 0);
});

test('placeholders: insert-image/صورة هنا/dummy-text rejected (studio+bridge)', () => {
  for (const s of ['to be written', 'not yet available', 'insert image here',
    'add image here', '[image]', '[figure]', 'صورة هنا', 'الشكل هنا',
    'أضف صورة', 'أدرج صورة', 'غير متوفر حاليا', 'لم يضف بعد',
    'awaiting content', 'content pending', 'image placeholder',
    'figure placeholder', 'placeholder image', 'dummy text', 'نص وهمي']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, false, s);
  }
  for (const s of ['image of the heart', 'صورة القلب',
    'dummy variable in statistics', 'قيد المراجعة', 'نسخة تجريبية من التطبيق']) {
    assert.equal(S.hasPlaceholder(s), false, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, true, s);
  }
});

test('normalizeSource: rst/adoc/fasta/cif/parquet/sqlite recognised', () => {
  for (const t of ['a.rst', 'a.adoc', 'a.fasta', 'a.cif', 'a.parquet',
    'a.sqlite']) {
    const r = S.normalizeSource({ title: t, text: 'hi' });
    assert.equal(r.kind, 'text', t);
    assert.ok(r.warnings.some((w) => w.code === 'kind_inferred'), t);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.rst', text: 'hi' }).kind, 'pdf');
});

test('citeLabel: edition/module/term/year/image + page 3b/chapter range', () => {
  assert.equal(D.citeLabel({ locator: { edition: 2 } }), 'طبعة 2');
  assert.equal(D.citeLabel({ locator: { module: 3 } }), 'وحدة تعليمية 3');
  assert.equal(D.citeLabel({ locator: { term: 1 } }), 'فصل دراسي 1');
  assert.equal(D.citeLabel({ locator: { semester: 2 } }), 'فصل دراسي 2');
  assert.equal(D.citeLabel({ locator: { year: 2026 } }), 'عام 2026');
  assert.equal(D.citeLabel({ locator: { month: 5 } }), 'شهر 5');
  assert.equal(D.citeLabel({ locator: { hour: 2 } }), 'ساعة 2');
  assert.equal(D.citeLabel({ locator: { image: 4 } }), 'صورة 4');
  assert.equal(D.citeLabel({ locator: { audio: 3 } }), 'مقطع صوتي 3');
  assert.equal(D.citeLabel({ locator: { video: 2 } }), 'فيديو 2');
  assert.equal(D.citeLabel({ locator: { exercise: 6 } }), 'تمرين 6');
  assert.equal(D.citeLabel({ locator: { activity: 7 } }), 'نشاط 7');
  assert.equal(D.citeLabel({ locator: { case: 8 } }), 'حالة 8');
  assert.equal(D.citeLabel({ locator: { example: 9 } }), 'مثال 9');
  assert.equal(D.citeLabel({ locator: { definition: 2 } }), 'تعريف 2');
  assert.equal(D.citeLabel({ locator: { page: '3b' } }), 'صفحة 3b');
  assert.equal(D.citeLabel({ locator: { slide: '3b' } }), 'شريحة 3b');
  assert.equal(D.citeLabel({ locator: { chapter: '3-4' } }), 'فصل 3–4');
  assert.equal(D.citeLabel({ locator: { appendix: 'B' } }), 'ملحق B');
});

test('cause/confidence: careless/calculation/سهو, completely-sure/غير واثق', () => {
  for (const s of ['careless mistake', 'silly mistake', 'calculation error',
    'time management', 'سهو', 'نفد الوقت'])
    assert.equal(D.normalizeCause(s), 'rush', s);
  for (const s of ['لم أقرأ الخيارات', 'did not read options',
    'language difficulty', 'صعوبة اللغة'])
    assert.equal(D.normalizeCause(s), 'interpretation', s);
  for (const s of ['خلط بين المفاهيم', 'conceptual error',
    'misunderstood concept'])
    assert.equal(D.normalizeCause(s), 'understanding', s);
  assert.equal(D.normalizeCause('did not study'), 'knowledge');
  for (const s of ['completely sure', '100% sure', 'quite confident'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'high', s);
  for (const s of ['غير واثق', 'not confident at all', 'very unsure', 'شك كبير'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'low', s);
  assert.equal(D.normalizeConfidence({ confidence: 'fairly sure' }).grade, 'mid');
});

test('stripHtml sigmaf/oline/Aacute entities + ymdOf ISO impossible date', () => {
  assert.equal(B.stripHtml('&sigmaf; &thetasym; &piv; &oline; &frasl;'),
    'ς ϑ ϖ ‾ ⁄');
  assert.equal(B.stripHtml('&Aacute; &Atilde; &Euml; &Igrave; &THORN;'),
    'Á Ã Ë Ì Þ'); // capitals keep case (was encoded / lowercased)
  assert.equal(B.stripHtml('&aacute; &atilde; &euml; &igrave; &thorn;'),
    'á ã ë ì þ');
  assert.equal(B.stripHtml('&Agrave; &agrave;'), 'À à');
  assert.equal(B.ymdOf('2026-02-30T10:00:00'), ''); // was fabricated 2026-03-02
  assert.equal(B.ymdOf('2026/02/30'), '');
  assert.equal(B.ymdOf('2026-02-28T10:00:00'), '2026-02-28');
  assert.equal(B.ymdOf('2026/02/28'), '2026-02-28');
  assert.equal(B.ymdOf('2024-02-29'), '2024-02-29');
});

test('version/cache 5.190 + boot budget 300KB raw and gzip', () => {
  assert.match(idx, /APP_VERSION = '5\.190'/);
  assert.match(sw, /apex-27-v5\.190/);
  assert.equal(D.VERSION, '5.190');
  assert.equal(T.version, '5.190');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.190'), f);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = ['apex-studio.js', 'apex-decisive.js']
    .reduce((n, f) => n + gzipSync(readFileSync(new URL('../' + f, import.meta.url))).length, 0);
  assert.ok(raw < 300000, 'boot raw ' + raw);
  assert.ok(gz < 300000, 'boot gz ' + gz);
});
