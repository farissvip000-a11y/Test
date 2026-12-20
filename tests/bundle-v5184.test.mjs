// v5.196 bundle: British neighbour/labour/theatre/sulphate, Arabic
// ستمئة/ألف وخمسمئة/مئة وواحد/اثنتا عشرة, في نفس الجانب/أوسط, units
// مليغرام/ديسيلتر/هرتز/باسكال/سعرة, consumer/api-secret/gpg-key/
// db-password/id-token/confirmation-code/passcode/مفتاح التشفير secrets
// (quality+transport) + innocent secret-management, plurals أشواك/أنياب/
// جماجم… (hybrid+studio+wb), content-to-follow/جدول هنا/dummy-content
// placeholders, avro/fastq/qmd/toml/dicom source kinds, session/lecture/
// chart/book cite labels + page iv/A1, misread-stem/rushed/تسرعت causes,
// extremely-confident/very-uncertain confidence, &upsih;/&ETH;/&iacute;
// entities, ymdOf invalid time, version/boot.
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

test('short: British neighbour/labour/theatre/sulphate fold', () => {
  for (const [a, s] of [['neighbor', 'neighbour'], ['labor', 'labour'],
    ['theater', 'theatre'], ['sulfate', 'sulphate'],
    ['minimize', 'minimise'], ['maximize', 'maximise'],
    ['counseling', 'counselling'], ['traveling', 'travelling'],
    ['practice', 'practise'], ['license', 'licence'],
    ['offense', 'offence'], ['skeptic', 'sceptic'], ['mold', 'mould'],
    ['plow', 'plough'], ['enroll', 'enrol'], ['fulfill', 'fulfil'],
    ['skillful', 'skilful'], ['artifact', 'artefact'], ['aging', 'ageing'],
    ['judgment', 'judgement']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('neighbor', 'banana'), false);
  assert.equal(short('labor', 'labourer'), false); // wrong word stays wrong
});

test('short: Arabic ستمئة/ألف وخمسمئة/مئة وواحد/اثنتا عشرة', () => {
  for (const [a, s] of [['600', 'ستمئة'], ['700', 'سبعمئة'],
    ['800', 'ثمانمئة'], ['900', 'تسعمئة'], ['1500', 'ألف وخمسمئة'],
    ['101', 'مئة وواحد'], ['110', 'مئة وعشرة'], ['12', 'اثنتا عشرة'],
    ['11', 'إحدى عشرة'], ['300', 'ثلاثمئة'], ['500', 'خمسمئة'],
    ['1100', 'ألف ومئة']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('600', 'سبعمئة'), false);
  assert.equal(short('1500', 'ألف وستمئة'), false);
});

test('short: في نفس الجانب/أوسط + units مليغرام/هرتز/باسكال/سعرة', () => {
  for (const [a, s] of [['ipsilateral', 'في نفس الجانب'],
    ['contralateral', 'في الجانب المقابل'], ['middle', 'أوسط'],
    ['5 mg', '٥ مليغرام'], ['5 dl', '٥ ديسيلتر'], ['5 cl', '٥ سنتيلتر'],
    ['5 hz', '٥ هرتز'], ['5 khz', '٥ كيلوهرتز'], ['5 pa', '٥ باسكال'],
    ['5 kpa', '٥ كيلوباسكال'], ['5 cal', '٥ سعرة'],
    ['5 kcal', '٥ سعرة حرارية'], ['5 g', '٥ غرام'], ['5 l', '٥ لتر']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('ipsilateral', 'في الجانب المقابل'), false);
});

test('secrets: consumer/api-secret/gpg-key/confirmation-code (Q+T)', () => {
  for (const [s, leak] of [['consumer secret abc123', 'abc123'],
    ['signing secret abc123', 'abc123'], ['api secret abc123', 'abc123'],
    ['app secret abc123', 'abc123'], ['gpg key abc123', 'abc123'],
    ['client key abc123', 'abc123'], ['db password abc123', 'abc123'],
    ['id token abc123', 'abc123'], ['csrf token abc123', 'abc123'],
    ['xsrf token abc123', 'abc123'],
    ['confirmation code 123456', '123456'], ['access code 1234', '1234'],
    ['passcode 1234', '1234'], ['مفتاح التشفير abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  for (const s of ['consumer secret concept', 'api secret management',
    'app secret rotation', 'gpg key format', 'client key concept',
    'db password policy', 'id token format', 'csrf token protection',
    'confirmation code length', 'access code format', 'passcode length',
    'مفتاح التشفير مهم', 'swift code DEUTDEFF']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
});

test('plurals أشواك/أنياب/جماجم…: hybrid + studio + wb', () => {
  const pairs = [['أشواك', 'الشوكة'], ['أنياب', 'الناب'],
    ['أضراس', 'الضرس'], ['قواطع', 'القاطع'], ['أشعار', 'الشعر'],
    ['أظلاف', 'الظلف'], ['حوافر', 'الحافر'], ['مخالب', 'المخلب'],
    ['مناقير', 'المنقار'], ['قشور', 'القشرة'], ['زعانف', 'الزعنفة'],
    ['خياشيم', 'الخيشوم'], ['أيدي', 'اليد'], ['أرجل', 'الرجل'],
    ['أفخاذ', 'الفخذ'], ['كعوب', 'الكعب'], ['أكف', 'الكف'],
    ['مرافق', 'المرفق'], ['إبطان', 'الإبط'], ['آباط', 'الإبط'],
    ['أحبال', 'الحبل'], ['جماجم', 'الجمجمة'], ['فكوك', 'الفك'],
    ['وجنات', 'الوجنة'], ['مناخر', 'المنخر'], ['رئات', 'الرئة'],
    ['قضبان', 'القضيب'], ['مهابل', 'المهبل']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'جماجم').length, 0);
});

test('placeholders: content-to-follow/جدول هنا/dummy-content (studio+bridge)', () => {
  for (const s of ['content to follow', 'details to follow', 'more to come',
    'will be added soon', 'will be updated soon', 'section incomplete',
    'page incomplete', 'to be confirmed', 'to be decided',
    'to be reviewed', 'pending review', 'pending approval',
    'awaiting approval', 'awaiting review', 'image missing',
    'figure missing', 'diagram missing', 'chart here', 'table here',
    'diagram here', 'graph here', 'video here', 'audio here', 'link here',
    'صورة مفقودة', 'الشكل مفقود', 'جدول هنا', 'رسم هنا', 'مخطط هنا',
    'فيديو هنا', 'رابط هنا', 'بانتظار المراجعة', 'بانتظار الاعتماد',
    'محتوى ناقص', 'قسم ناقص', 'صفحة ناقصة', 'dummy content',
    'sample content', 'example text', 'test text']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, false, s);
  }
  for (const s of ['pending diagnosis', 'awaiting results',
    'table of contents', 'chart of growth', 'image of the heart',
    'صورة القلب', 'جدول المحتويات', 'sample of blood',
    'example of anemia', 'test result', 'قيد المراجعة',
    'نسخة تجريبية من التطبيق', 'dummy variable in statistics']) {
    assert.equal(S.hasPlaceholder(s), false, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, true, s);
  }
});

test('normalizeSource: avro/fastq/qmd/toml/dicom recognised', () => {
  for (const t of ['a.avro', 'a.fastq', 'a.qmd', 'a.toml', 'a.sqlite3',
    'a.hdf5', 'a.bam', 'a.org'])
    assert.ok(S.normalizeSource({ title: t, text: 'hi' })
      .warnings.some((w) => w.code === 'kind_inferred'), t);
  for (const t of ['a.dicom', 'a.fig', 'a.vsdx', 'a.cba']) {
    const r = S.normalizeSource({ title: t, text: 'hi' });
    assert.equal(r.kind, 'image', t);
    assert.ok(r.warnings.some((w) => w.code === 'kind_inferred'), t);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.avro', text: 'hi' }).kind, 'pdf');
  assert.ok(S.normalizeSource({ title: 'a.zip', text: 'hi' })
    .warnings.some((w) => w.code === 'unknown_kind_defaulted')); // zip stays unknown
});

test('citeLabel: session/lecture/chart/book + page iv/A1', () => {
  assert.equal(D.citeLabel({ locator: { session: 4 } }), 'جلسة 4');
  assert.equal(D.citeLabel({ locator: { lecture: 5 } }), 'محاضرة 5');
  assert.equal(D.citeLabel({ locator: { chart: 14 } }), 'مخطط 14');
  assert.equal(D.citeLabel({ locator: { graph: 15 } }), 'رسم بياني 15');
  assert.equal(D.citeLabel({ locator: { diagram: 16 } }), 'رسم توضيحي 16');
  assert.equal(D.citeLabel({ locator: { answer: 18 } }), 'إجابة 18');
  assert.equal(D.citeLabel({ locator: { option: 19 } }), 'خيار 19');
  assert.equal(D.citeLabel({ locator: { note: 20 } }), 'ملاحظة 20');
  assert.equal(D.citeLabel({ locator: { book: 25 } }), 'كتاب 25');
  assert.equal(D.citeLabel({ locator: { author: 26 } }), 'مؤلف 26');
  assert.equal(D.citeLabel({ locator: { page: 'iv' } }), 'صفحة iv');
  assert.equal(D.citeLabel({ locator: { page: 'A1' } }), 'صفحة A1');
  assert.equal(D.citeLabel({ locator: { slide: 'A1' } }), 'شريحة A1');
  assert.equal(D.citeLabel({ locator: { appendix: 'B' } }), 'ملحق B');
});

test('cause/confidence: misread-stem/rushed/تسرعت, extremely/very-uncertain', () => {
  for (const s of ['misread stem', 'misread options', 'did not read stem',
    'distractor', 'tricky wording', 'negation missed', 'except missed',
    'english difficulty', 'صعوبة الإنجليزية'])
    assert.equal(D.normalizeCause(s), 'interpretation', s);
  for (const s of ['read too fast', 'rushed', 'in a hurry', 'silly error',
    'careless error', 'math error', 'calculation mistake', 'تسرعت',
    'قرأت بسرعة'])
    assert.equal(D.normalizeCause(s), 'rush', s);
  assert.equal(D.normalizeCause('confused two concepts'), 'understanding');
  assert.equal(D.normalizeCause('did not study'), 'knowledge');
  for (const s of ['extremely confident', 'totally sure',
    'absolutely confident', '100 percent sure'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'high', s);
  for (const s of ['very uncertain', 'no confidence at all', 'zero percent',
    'لا أعرف إطلاقا'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'low', s);
  assert.equal(D.normalizeConfidence({ confidence: 'fairly sure' }).grade, 'mid');
});

test('stripHtml upsih/ETH/iacute entities + ymdOf invalid time', () => {
  assert.equal(B.stripHtml('&upsih; &ETH; &eth; &iacute; &iuml;'),
    'ϒ Ð ð í ï');
  assert.equal(B.stripHtml('&oacute; &otilde; &uacute; &macr; &acute;'),
    'ó õ ú ¯ ´');
  assert.equal(B.stripHtml('&cedil; &sup1;'), '¸ ¹');
  assert.equal(B.ymdOf('2026-02-28T25:00:00'), ''); // was fabricated date
  assert.equal(B.ymdOf('2026-02-28T10:60:00'), '');
  assert.equal(B.ymdOf('2026-02-28T10:00:60'), '');
  assert.equal(B.ymdOf('2026-02-28 25:00'), '');
  assert.equal(B.ymdOf('2026-02-28T10:00:00'), '2026-02-28');
  assert.equal(B.ymdOf('2026-02-28'), '2026-02-28');
  assert.equal(B.ymdOf('2024-02-29'), '2024-02-29');
});

test('version/cache 5.196 + boot budget 300KB raw and gzip', () => {
  assert.match(idx, /APP_VERSION = '5\.196'/);
  assert.match(sw, /apex-27-v5\.196/);
  assert.equal(D.VERSION, '5.196');
  assert.equal(T.version, '5.196');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.196'), f);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = ['apex-studio.js', 'apex-decisive.js']
    .reduce((n, f) => n + gzipSync(readFileSync(new URL('../' + f, import.meta.url))).length, 0);
  assert.ok(raw < 300000, 'boot raw ' + raw);
  assert.ok(gz < 300000, 'boot gz ' + gz);
});
