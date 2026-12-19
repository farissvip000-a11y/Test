// v5.187 bundle: British haematemesis/haemolysis/defence, Arabic compound
// tens/hundreds/million + واحد وربع, planes محوري/سهمي/إكليلي + bilateral,
// units كيلوغرام/مليمول/وحدة دولية/فهرنهايت, ssh/credit-card/passport/
// رقم الهوية/رمز الاسترداد secrets (quality+transport) + redactDeep fields,
// duals/broken plurals ضلوع/وجنتان/فخذان… (hybrid+studio+wb),
// work-in-progress/قريبا placeholders, mhtml/eml/glb/cb7/oxps/colpkg source
// kinds, footnote/reference/second/day/week/volume cite labels + IV/range,
// panic/misread causes, very-confident/no-idea confidence,
// &Omicron;/&alefsym;/&curren; entities, ymdOf impossible date, version/boot.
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

test('short: British haematemesis/haemolysis/haemophilia/defence fold', () => {
  for (const [a, s] of [['hematemesis', 'haematemesis'], ['hemolysis', 'haemolysis'],
    ['hemophilia', 'haemophilia'], ['defense', 'defence'], ['edema', 'oedema'],
    ['diarrhea', 'diarrhoea'], ['leukemia', 'leukaemia']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('defense', 'banana'), false);
});

test('short: Arabic compound tens, hundreds, million, وربع/ونصف', () => {
  for (const [a, s] of [['25', 'خمسة وعشرون'], ['21', 'واحد وعشرون'],
    ['33', 'ثلاثة وثلاثون'], ['42', 'اثنان وأربعون'], ['99', 'تسعة وتسعون'],
    ['250', 'مئتان وخمسون'], ['300', 'ثلاثمئة'], ['400', 'أربعمئة'],
    ['1000000', 'مليون'], ['100000', 'مئة ألف'], ['10000', 'عشرة آلاف'],
    ['5000', 'خمسة آلاف'], ['1.25', 'واحد وربع'], ['2.25', 'اثنان وربع'],
    ['3.5', 'ثلاثة ونصف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('25', 'ستة وعشرون'), false); // wrong compound stays wrong
});

test('short: planes/directions محوري/سهمي/إكليلي + bilateral phrase', () => {
  for (const [a, s] of [['axial', 'محوري'], ['sagittal', 'سهمي'],
    ['coronal', 'إكليلي'], ['transverse', 'مستعرض'], ['longitudinal', 'طولي'],
    ['oblique', 'مائل'], ['vertical', 'عمودي'], ['horizontal', 'أفقي'],
    ['superior', 'علوي'], ['inferior', 'سفلي'], ['upper', 'علوي'],
    ['internal', 'داخلي'], ['external', 'خارجي'], ['central', 'مركزي'],
    ['peripheral', 'محيطي'], ['bilateral', 'ثنائي الجانب'],
    ['unilateral', 'أحادي الجانب']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('axial', 'سهمي'), false);
});

test('short: units كيلوغرام/مليمول/وحدة دولية/فهرنهايت/كيلومتر', () => {
  for (const [a, s] of [['70 kg', '٧٠ كيلوغرام'], ['5 mmol', '٥ مليمول'],
    ['10 iu', '١٠ وحدة دولية'], ['98.6 f', '٩٨٫٦ فهرنهايت'],
    ['1 kcal', '١ سعرة حرارية'], ['5 mol', '٥ مول'], ['10 nm', '١٠ نانومتر'],
    ['5 um', '٥ ميكرومتر'], ['2 km', '٢ كيلومتر'], ['5 g', '٥ غرام'],
    ['2 l', '٢ لتر'], ['1 m', '١ متر']])
    assert.equal(short(a, s), true, a + '/' + s);
});

test('secrets: ssh/credit-card/passport/رقم الهوية/رمز الاسترداد (Q+T)', () => {
  for (const [s, leak] of [['ssh key abc123', 'abc123'],
    ['encryption key abc123', 'abc123'], ['client secret abc123', 'abc123'],
    ['credit card 4111111111111111', '4111'],
    ['bank account 123456789', '123456789'],
    ['passport number A1234567', 'A1234567'],
    ['national id 1234567890', '1234567890'],
    ['رقم الهوية 1234567890', '1234567890'], ['رقم الجواز A1234567', 'A1234567'],
    ['رمز الاسترداد abc123', 'abc123'], ['المفتاح الخاص abc123', 'abc123'],
    ['كلمة سر البريد abc123', 'abc123'],
    ['database password abc123', 'abc123'], ['admin password abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s + ' => ' + Q.redactSecrets(s));
    assert.ok(!T.redact(s).includes(leak), 'T ' + s + ' => ' + T.redact(s));
  }
  // single clean redaction, label kept (no double [REDACTED] [REDACTED])
  assert.equal(Q.redactSecrets('كلمة سر البريد abc123'), 'كلمة سر البريد [REDACTED]');
  assert.equal(T.redact('المفتاح الخاص abc123'), 'المفتاح الخاص [redacted]');
  for (const s of ['credit card concept', 'passport number format',
    'رقم الهوية مهم', 'client secret concept', 'encryption key explained',
    'card number length', 'كلمة السر مهمة']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  assert.deepEqual(Q.redactDeep({ creditCard: 'x', passportNumber: 'x',
    nationalId: 'x', bankAccount: 'x', encryptionKey: 'x', sshKey: 'x',
    cardCount: 3, passportPhoto: 'x', author: 'x' }),
    { cardCount: 3, passportPhoto: 'x', author: 'x' });
});

test('duals/broken plurals ضلوع/وجنتان/فخذان…: hybrid + studio + wb', () => {
  const pairs = [['ضلوع', 'الضلع'], ['أحشاء', 'الحشا'], ['أهداب', 'الهدب'],
    ['سموم', 'السم'], ['جراثيم', 'الجرثومة'], ['ديدان', 'الدودة'],
    ['وجنتان', 'الوجنة'], ['فخذان', 'الفخذ'], ['ساقان', 'الساق'],
    ['ذراعان', 'الذراع'], ['ركبتان', 'الركبة'], ['شفتان', 'الشفة'],
    ['خصيتان', 'الخصية'], ['مبيضان', 'المبيض'], ['عينان', 'العين'],
    ['أذنان', 'الأذن'], ['يدان', 'اليد'], ['قدمان', 'القدم'],
    ['كتفان', 'الكتف'], ['ثنايا', 'الثنية'], ['تلافيف', 'التلفيف'],
    ['بطينان', 'البطين'], ['أذينان', 'الأذين']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'ضلوع').length, 0);
});

test('placeholders: work in progress/قريبا/مسودة أولية rejected (studio+bridge)', () => {
  for (const s of ['work in progress', 'under development', 'to be determined',
    'to be announced', 'coming later', 'قريباً', 'قريبا', 'سيضاف لاحقا',
    'لم يكتمل بعد', 'غير مكتمل', 'مسودة أولية', 'draft only', 'sample text',
    'نموذج تجريبي', 'محتوى تجريبي', 'fill in the blank', 'املأ الفراغ',
    'your text here', 'اكتب إجابتك هنا']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, false, s);
  }
  assert.equal(S.hasPlaceholder('draft concept in medicine'), false);
  assert.equal(B.validateGeminiOutput('todo list for study ' + 'x'.repeat(60)).ok, true);
});

test('normalizeSource: mhtml/eml/glb/cb7/oxps/colpkg recognised, not unknown', () => {
  for (const [t, kind] of [['a.mhtml', 'web'], ['a.mht', 'web'],
    ['a.webloc', 'web'], ['a.eml', 'text'], ['a.ics', 'text'], ['a.vcf', 'text'],
    ['a.bib', 'text'], ['a.ris', 'text'], ['a.nbib', 'text'], ['a.log', 'text'],
    ['a.py', 'text'], ['a.lit', 'text'], ['a.colpkg', 'text'],
    ['a.geojson', 'text'], ['a.glb', 'image'], ['a.gltf', 'image'],
    ['a.stl', 'image'], ['a.cb7', 'image'], ['a.cbt', 'image'],
    ['a.nrrd', 'image'], ['a.drawio', 'image'], ['a.oxps', 'pdf']]) {
    const r = S.normalizeSource({ title: t, text: 'hi' });
    assert.equal(r.kind, kind, t);
    assert.ok(r.warnings.some((w) => w.code === 'kind_inferred'), t);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'a.mhtml', text: 'hi' }).kind, 'pdf');
});

test('citeLabel: footnote/reference/second/day/week/volume + IV/ranges', () => {
  assert.equal(D.citeLabel({ locator: { footnote: 2 } }), 'حاشية 2');
  assert.equal(D.citeLabel({ locator: { reference: 5 } }), 'مرجع 5');
  assert.equal(D.citeLabel({ locator: { second: 90 } }), 'عند 01:30');
  assert.equal(D.citeLabel({ locator: { day: 2 } }), 'يوم 2');
  assert.equal(D.citeLabel({ locator: { week: 3 } }), 'أسبوع 3');
  assert.equal(D.citeLabel({ locator: { volume: 4 } }), 'مجلد 4');
  assert.equal(D.citeLabel({ locator: { issue: 2 } }), 'عدد 2');
  assert.equal(D.citeLabel({ locator: { table: '3b' } }), 'جدول 3b');
  assert.equal(D.citeLabel({ locator: { chapter: 'IV' } }), 'فصل IV');
  assert.equal(D.citeLabel({ locator: { appendix: 'B' } }), 'ملحق B');
  assert.equal(D.citeLabel({ locator: { section: '2-3' } }), 'قسم 2–3');
  assert.equal(D.citeLabel({ locator: { lesson: '2-3' } }), 'درس 2–3');
  assert.equal(D.citeLabel({ locator: { unit: '3-4' } }), 'وحدة 3–4');
});

test('cause/confidence: panic/misread/language-barrier, very-confident/no-idea', () => {
  for (const s of ['panic', 'هلعت', 'anxious', 'توترت', 'overthinking',
    'overthought', 'فكرت زيادة', 'second guessed', 'changed my answer'])
    assert.equal(D.normalizeCause(s), 'rush', s);
  for (const s of ['misread the question', 'قرأت السؤال خطأ',
    'language barrier', 'language issue', 'حاجز اللغة', 'trick question',
    'سؤال خادع', 'negation', 'نفي في السؤال', 'except question',
    'سؤال الاستثناء'])
    assert.equal(D.normalizeCause(s), 'interpretation', s);
  assert.equal(D.normalizeCause('did not study'), 'knowledge');
  for (const s of ['very confident', 'absolutely sure', 'واثق تماما'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'high', s);
  for (const s of ['not at all confident', 'zero confidence', 'صفر ثقة',
    'no idea', 'لا أعرف'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'low', s);
  assert.equal(D.normalizeConfidence({ confidence: 'fairly sure' }).grade, 'mid');
});

test('stripHtml Omicron/alefsym/curren entities + ymdOf impossible date', () => {
  assert.equal(B.stripHtml('&Omicron; &omicron; &alefsym; &image; &real; &weierp;'),
    'Ο ο ℵ ℑ ℜ ℘');
  assert.equal(B.stripHtml('&curren; &brvbar; &uml; &ordf; &ordm; &iexcl; &iquest;'),
    '¤ ¦ ¨ ª º ¡ ¿');
  assert.equal(B.stripHtml('&lowast; &ni; &prod; &lang; &rang; &scaron; &Yuml; &fnof;'),
    '∗ ∋ ∏ ⟨ ⟩ š Ÿ ƒ'); // v5.187 &Yuml; case
  assert.equal(B.ymdOf('2026-02-30'), ''); // was fabricated 2026-03-02
  assert.equal(B.ymdOf('2026-02-28'), '2026-02-28');
  assert.equal(B.ymdOf('2024-02-29'), '2024-02-29');
  assert.equal(B.ymdOf('2023-02-29'), '');
});

test('version/cache 5.187 + boot budget 300KB raw and gzip', () => {
  assert.match(idx, /APP_VERSION = '5\.187'/);
  assert.match(sw, /apex-27-v5\.187/);
  assert.equal(D.VERSION, '5.187');
  assert.equal(T.version, '5.187');
  for (const f of ['apex-studio.js', 'apex-decisive.js', 'apex-quality.js',
    'apex-bridge.js', 'apex-zolai-transport.js', 'wb-anatomy.js'])
    assert.ok(idx.includes(f + '?v=5.187'), f);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = ['apex-studio.js', 'apex-decisive.js']
    .reduce((n, f) => n + gzipSync(readFileSync(new URL('../' + f, import.meta.url))).length, 0);
  assert.ok(raw < 300000, 'boot raw ' + raw);
  assert.ok(gz < 300000, 'boot gz ' + gz);
});
