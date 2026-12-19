// v5.181 bundle: British gonorrhoea/bacteraemia/faeces…, Arabic teens/tens/
// directions/units, pin-code/recovery/session-id/seed-phrase/account/wifi
// secrets (quality+transport) + redactDeep fields + كلمة السر مهمة innocent,
// broken plurals نوى/شفاه/خدود/جفون… (hybrid+studio+wb), coming-soon/قيد
// الإنشاء placeholders, fb2/cbz/chm/xps source kinds, equation/lesson/
// minute/timestamp-string cite labels + ranges, cause/confidence typed
// forms, &laquo;/&phi;/&harr; entities, fmtMB 0B, version/cache + boot.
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

test('short: British gonorrhoea/bacteraemia/faeces/grey… fold to US', () => {
  for (const [a, s] of [['gonorrhea', 'gonorrhoea'], ['amenorrhea', 'amenorrhoea'],
    ['dysmenorrhea', 'dysmenorrhoea'], ['bacteremia', 'bacteraemia'],
    ['septicemia', 'septicaemia'], ['hyperglycemia', 'hyperglycaemia'],
    ['hypokalemia', 'hypokalaemia'], ['hyperkalemia', 'hyperkalaemia'],
    ['hypocalcemia', 'hypocalcaemia'], ['hyponatremia', 'hyponatraemia'],
    ['dyslipidemia', 'dyslipidaemia'], ['feces', 'faeces'], ['fetal', 'foetal'],
    ['foetal', 'fetal'], ['gray', 'grey'], ['hemothorax', 'haemothorax'],
    ['ischemia', 'ischaemia'], ['anesthetic', 'anaesthetic'],
    ['pediatrics', 'paediatrics']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('gonorrhea', 'banana'), false);
});

test('short: Arabic teens/tens, directions, units', () => {
  for (const [a, s] of [['12', 'اثنا عشر'], ['13', 'ثلاثة عشر'], ['19', 'تسعة عشر'],
    ['30', 'ثلاثون'], ['40', 'أربعون'], ['50', 'خمسون'], ['90', 'تسعون'],
    ['200', 'مئتان'], ['2000', 'ألفان'], ['1.5', 'واحد ونصف'],
    ['medial', 'إنسي'], ['lateral', 'وحشي'], ['proximal', 'قريب'],
    ['distal', 'بعيد'], ['superficial', 'سطحي'], ['deep', 'عميق'],
    ['dorsal', 'ظهري'], ['ventral', 'بطني'], ['cranial', 'رأسي'],
    ['caudal', 'ذيلي'], ['500 ml', '٥٠٠ ملليلتر'], ['10 cm', '١٠ سنتيمتر'],
    ['5 mm', '٥ مليمتر'], ['60 bpm', '٦٠ نبضة بالدقيقة']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('medial', 'وحشي'), false); // wrong side stays wrong
  assert.equal(short('12', 'ثلاثة عشر'), false);
});

test('secrets: pin code/recovery/session id/seed/account/wifi (Q+T)', () => {
  for (const [s, leak] of [['pin code 1234', '1234'], ['pin code is 1234', '1234'],
    ['recovery code abc123', 'abc123'], ['backup code abc123', 'abc123'],
    ['session id: abc123', 'abc123'], ['authorization: abc123', 'abc123'],
    ['api key is abc123', 'abc123'], ['مفتاح API abc123', 'abc123'],
    ['seed phrase abc def ghi', 'abc'], ['account number 123456789', '123456789'],
    ['رقم الحساب 123456789', '123456789'], ['wifi password abc123', 'abc123'],
    ['wi-fi password: abc123', 'abc123'],
    ['كلمة سر الواي فاي abc123', 'abc123'], ['bearer token abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s + ' => ' + Q.redactSecrets(s));
    assert.ok(!T.redact(s).includes(leak), 'T ' + s + ' => ' + T.redact(s));
  }
  for (const s of ['pin code length is 4', 'recovery code concept',
    'seed phrase explained', 'account number concept', 'رقم الحساب مهم',
    'wifi password concept', 'authorization concept', 'session id explained',
    'كلمة السر مهمة', 'كلمة السر قوية', 'كلمة المرور طويلة',
    'bearer token format']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  assert.deepEqual(Q.redactDeep({ recoveryCode: 'x', backupCode: 'x',
    seedPhrase: 'x', accountNumber: 'x', mnemonic: 'x',
    pinCount: 3, cookieRecipe: 'x', author: 'x' }),
    { pinCount: 3, cookieRecipe: 'x', author: 'x' });
});

test('broken plurals نوى/شفاه/خدود/جفون…: hybrid + studio + wb', () => {
  const pairs = [['نوى', 'النواة'], ['شفاه', 'الشفة'], ['خدود', 'الخد'],
    ['جفون', 'الجفن'], ['رموش', 'الرمش'], ['حواجب', 'الحاجب'],
    ['كواحل', 'الكاحل'], ['معاصم', 'المعصم'], ['صدور', 'الصدر'],
    ['بطون', 'البطن'], ['ظهور', 'الظهر'], ['رقاب', 'الرقبة'],
    ['وجوه', 'الوجه'], ['جباه', 'الجبهة'], ['أنوف', 'الأنف'],
    ['حناجر', 'الحنجرة'], ['أطحلة', 'الطحال'], ['مبايض', 'المبيض'],
    ['أثداء', 'الثدي'], ['أطراف', 'الطرف'], ['أصابع', 'الإصبع'],
    ['أظافر', 'الظفر'], ['أكتاف', 'الكتف'], ['أقدام', 'القدم'],
    ['أرحام', 'الرحم']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'خدود').length, 0);
});

test('placeholders: coming soon/قيد الإنشاء/أدخل هنا rejected (studio+bridge)', () => {
  for (const s of ['coming soon', 'under construction', 'قيد الإنشاء',
    'سيتم إضافته لاحقا', 'to be added', 'insert here', 'أدخل هنا',
    'اكتب هنا', 'placeholder text', 'نص تجريبي']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, false, s);
  }
  assert.equal(B.validateGeminiOutput('todo list for study ' + 'x'.repeat(60)).ok, true);
});

test('normalizeSource: fb2/cbz/chm/xps/tex/ipynb recognised, not unknown', () => {
  for (const [t, kind] of [['a.fb2', 'text'], ['a.azw', 'text'], ['a.tex', 'text'],
    ['a.ipynb', 'text'], ['a.cbz', 'image'], ['a.cbr', 'image'],
    ['a.psd', 'image'], ['a.eps', 'image'], ['a.chm', 'web'],
    ['a.xps', 'pdf'], ['a.ps', 'pdf'], ['a.mid', 'audio'],
    ['a.aiff', 'audio'], ['a.amr', 'audio']]) {
    const r = S.normalizeSource({ title: t, text: 'hi' });
    assert.equal(r.kind, kind, t);
    assert.ok(r.warnings.some((w) => w.code === 'kind_inferred'), t);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.fb2', text: 'hi' }).kind, 'pdf');
});

test('citeLabel: equation/lesson/question/unit/part/minute/timestamp + ranges', () => {
  assert.equal(D.citeLabel({ locator: { equation: 3 } }), 'معادلة 3');
  assert.equal(D.citeLabel({ locator: { lesson: 4 } }), 'درس 4');
  assert.equal(D.citeLabel({ locator: { question: 7 } }), 'سؤال 7');
  assert.equal(D.citeLabel({ locator: { unit: 3 } }), 'وحدة 3');
  assert.equal(D.citeLabel({ locator: { part: 2 } }), 'جزء 2');
  assert.equal(D.citeLabel({ locator: { minute: 5 } }), 'عند 05:00');
  assert.equal(D.citeLabel({ locator: { timestamp: '01:30' } }), 'عند 01:30');
  assert.equal(D.citeLabel({ locator: { figure: 2, figureEnd: 4 } }), 'شكل 2–4');
  assert.equal(D.citeLabel({ locator: { table: 2, tableEnd: 3 } }), 'جدول 2–3');
  assert.equal(D.citeLabel({ locator: { chapter: 3, chapterEnd: 5 } }), 'فصل 3–5');
  assert.equal(D.citeLabel({ locator: { slide: '3-5' } }), 'شريحة 3–5');
  assert.equal(D.citeLabel({ locator: { page: '3-5' } }), 'صفحة 3–5');
});

test('cause/confidence typed forms', () => {
  assert.equal(D.normalizeCause('time pressure'), 'rush');
  assert.equal(D.normalizeCause('ran out of time'), 'rush');
  assert.equal(D.normalizeCause('خلص الوقت'), 'rush');
  assert.equal(D.normalizeCause('slip'), 'rush');
  assert.equal(D.normalizeCause('ضغطت غلط'), 'rush');
  assert.equal(D.normalizeCause('tired'), 'rush');
  assert.equal(D.normalizeCause('distracted'), 'rush');
  assert.equal(D.normalizeCause('calculation'), 'rush');
  assert.equal(D.normalizeCause('confused terms'), 'understanding');
  assert.equal(D.normalizeCause('خلطت بين المصطلحات'), 'understanding');
  assert.equal(D.normalizeCause('similar options'), 'understanding');
  assert.equal(D.normalizeCause('translation'), 'interpretation');
  assert.equal(D.normalizeCause('مشكلة لغة'), 'interpretation');
  assert.equal(D.normalizeCause('did not study'), 'knowledge');
  assert.equal(D.normalizeConfidence({ confidence: 'متأكد تماما' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidence: 'definitely' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidence: 'ثقة كاملة' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidence: 'maybe' }).grade, 'mid');
  assert.equal(D.normalizeConfidence({ confidence: 'ربما' }).grade, 'mid');
  assert.equal(D.normalizeConfidence({ confidence: 'quite sure' }).grade, 'mid');
  assert.equal(D.normalizeConfidence({ confidence: 'not confident' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidence: 'بدون ثقة' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidence: 'guessing' }).grade, 'low');
});

test('stripHtml laquo/phi/harr entities + fmtMB 0B', () => {
  assert.equal(B.stripHtml('&laquo;x&raquo; &phi; &Phi; &harr; &minus; &cong;'),
    '«x» φ Φ ↔ − ≅');
  assert.equal(B.stripHtml('a&ensp;b&zwnj;c'), 'a bc');
  assert.equal(B.stripHtml('&lt;tag&gt;'), '<tag>');
  assert.equal(B.fmtMB(0), '0B');
  assert.equal(B.fmtMB(512), '512B');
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
