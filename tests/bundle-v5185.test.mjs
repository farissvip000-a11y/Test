// v5.198 bundle: British organised/honour/travelled/cheque, Arabic
// ثلاث عشرة/مليار/مليونان, license-key/activation-code/reset-code
// secrets (quality+transport) + innocent رمز التحقق قصير, plurals
// أذرع/أعين/أجفان… (hybrid+studio+wb), details-pending/الاسم هنا
// placeholders, xd/fbx/raw source kinds, topic/verse/step cite labels
// + page A-1/part II, unit/decimal-error causes, extremely-sure/
// no-clue confidence, &Tau;/&OElig; entity case, version/boot.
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

test('short: British organised/honour/travelled/cheque fold', () => {
  for (const [a, s] of [['organized', 'organised'],
    ['recognized', 'recognised'], ['hospitalized', 'hospitalised'],
    ['specialized', 'specialised'], ['utilized', 'utilised'],
    ['analyzed', 'analysed'], ['paralyzed', 'paralysed'],
    ['centered', 'centred'], ['honor', 'honour'], ['vapor', 'vapour'],
    ['rumor', 'rumour'], ['labored', 'laboured'],
    ['traveled', 'travelled'], ['modeled', 'modelled'],
    ['labeled', 'labelled'], ['canceled', 'cancelled'],
    ['fueled', 'fuelled'], ['check', 'cheque'],
    ['catalog', 'catalogue'], ['dialog', 'dialogue'],
    ['analog', 'analogue']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('organized', 'organisedx'), false);
  assert.equal(short('check', 'checker'), false); // wrong word stays wrong
});

test('short: Arabic ثلاث عشرة…تسع عشرة/مليار/مليونان', () => {
  for (const [a, s] of [['13', 'ثلاث عشرة'], ['14', 'أربع عشرة'],
    ['15', 'خمس عشرة'], ['16', 'ست عشرة'], ['17', 'سبع عشرة'],
    ['18', 'ثماني عشرة'], ['19', 'تسع عشرة'],
    ['1000000000', 'مليار'], ['2000000', 'مليونان'],
    ['1000000', 'مليون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('15', 'ست عشرة'), false);
  assert.equal(short('1000000', 'مليار'), false);
});

test('secrets: license-key/activation/reset-code (Q+T) + innocent', () => {
  for (const [s, leak] of [['license key abc123', 'abc123'],
    ['activation code abc123', 'abc123'],
    ['verification token abc123', 'abc123'],
    ['reset token abc123', 'abc123'], ['reset code 123456', '123456']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  for (const s of ['license key policy', 'activation code length',
    'verification token format', 'reset token format',
    'reset code length', 'رمز التحقق قصير', 'رمز التحقق جديد']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
});

test('plurals أذرع/أعين/أجفان…: hybrid + studio + wb', () => {
  const pairs = [['أذرع', 'الذراع'], ['أشرطة', 'الشريط'],
    ['أياد', 'اليد'], ['أعين', 'العين'], ['أذيال', 'الذيل'],
    ['أجفان', 'الجفن'], ['أنوية', 'النواة'], ['أشفار', 'الشفر'],
    ['أصداغ', 'الصدغ'], ['أكواع', 'الكوع'], ['أرساغ', 'الرسغ'],
    ['أكواحل', 'الكاحل'], ['أوراك', 'الورك']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'أذرع').length, 0);
});

test('placeholders: details-pending/الاسم هنا (studio+bridge)', () => {
  for (const s of ['details pending', 'information pending',
    'to be inserted', 'insert content', 'add content here',
    'write here', 'type here', 'enter text here', 'your answer here',
    'answer here', 'name here', 'date here', 'title here',
    'description here', 'summary here',
    'ضع النص هنا', 'الاسم هنا', 'التاريخ هنا', 'العنوان هنا',
    'ملخص هنا', 'وصف هنا', 'إجابتك هنا', 'أضف المحتوى',
    'سيتم الإعلان لاحقا', 'لم يتوفر بعد']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, false, s);
  }
  for (const s of ['pending diagnosis', 'table of contents',
    'content analysis', 'image of heart', 'diagram shows the heart',
    'chart review', 'under review by doctor', 'قيد المراجعة'])
    assert.equal(S.hasPlaceholder(s), false, s);
});

test('normalizeSource: xd/fbx/raw… kind_inferred image, explicit wins', () => {
  for (const ext of ['xd', 'blend', 'fbx', 'dae', '3ds', 'hdr', 'exr',
    'raw', 'cr2', 'nef', 'dng', 'tga', 'ppm', 'pgm', 'pbm', 'pnm',
    'xbm', 'xpm', 'dds', 'ktx', 'ktx2']) {
    const n = S.normalizeSource({ name: 'a.' + ext });
    assert.equal(n.kind, 'image', ext);
    assert.ok(n.warnings.some((w) => w.code === 'kind_inferred'), ext);
  }
  assert.equal(S.normalizeSource({ name: 'a.xd', kind: 'text' }).kind, 'text');
});

test('citeLabel: topic/verse/step… + page A-1/part II/unit IV', () => {
  assert.equal(D.citeLabel({ locator: { topic: 7 } }), 'موضوع 7');
  assert.equal(D.citeLabel({ locator: { verse: 8 } }), 'آية 8');
  assert.equal(D.citeLabel({ locator: { step: 9 } }), 'خطوة 9');
  assert.equal(D.citeLabel({ locator: { phase: 10 } }), 'طور 10');
  assert.equal(D.citeLabel({ locator: { stage: 11 } }), 'مرحلة 11');
  assert.equal(D.citeLabel({ locator: { level: 12 } }), 'مستوى 12');
  assert.equal(D.citeLabel({ locator: { grade: 13 } }), 'صف 13');
  assert.equal(D.citeLabel({ locator: { page: 'A-1' } }), 'صفحة A-1');
  assert.equal(D.citeLabel({ locator: { part: 'II' } }), 'جزء II');
  assert.equal(D.citeLabel({ locator: { chapter: '3A' } }), 'فصل 3A');
  assert.equal(D.citeLabel({ locator: { unit: 'IV' } }), 'وحدة IV');
  assert.equal(D.citeLabel({ locator: { module: 'A' } }), 'وحدة تعليمية A');
});

test('cause/confidence: unit-error/حساب خاطئ, extremely-sure/no-clue', () => {
  for (const s of ['unit error', 'decimal error', 'miscalculation',
    'conversion error', 'حساب خاطئ'])
    assert.equal(D.normalizeCause(s), 'rush', s);
  assert.equal(D.normalizeCause('did not study'), 'knowledge');
  for (const s of ['extremely sure', 'totally confident',
    'completely confident', 'absolutely certain', '100% confident'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'high', s);
  for (const s of ['no clue', 'لا أدري', 'very doubtful'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'low', s);
  assert.equal(D.normalizeConfidence({ confidence: 'fairly sure' }).grade, 'mid');
});

test('stripHtml: &Tau;/&OElig; keep case, lowercase stays lowercase', () => {
  assert.equal(B.stripHtml('&Tau; &Rho; &Nu; &Kappa; &Iota;'), 'Τ Ρ Ν Κ Ι');
  assert.equal(B.stripHtml('&Eta; &Zeta; &Epsilon; &Chi;'), 'Η Ζ Ε Χ');
  assert.equal(B.stripHtml('&OElig; &Scaron; &Yuml;'), 'Œ Š Ÿ');
  assert.equal(B.stripHtml('&tau; &oelig;'), 'τ œ');
});

test('version/cache 5.198 + boot budget 300KB raw and gzip', () => {
  assert.match(idx, /APP_VERSION = '5\.202'/);
  assert.match(sw, /apex-27-v5\.202/);
  assert.equal(D.VERSION, '5.205');
  assert.equal(T.version, '5.205');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.205'), f);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = ['apex-studio.js', 'apex-decisive.js']
    .reduce((n, f) => n + gzipSync(readFileSync(new URL('../' + f, import.meta.url))).length, 0);
  assert.ok(raw < 300000, 'boot raw ' + raw);
  assert.ok(gz < 300000, 'boot gz ' + gz);
});
