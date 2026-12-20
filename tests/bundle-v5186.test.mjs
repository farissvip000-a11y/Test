// v5.198 bundle: British favourite/flavour/-ise/-isation/-rrhoea,
// Arabic ملياران/ثلاث مئة/مئتا ألف, auth-code/jwt-secret/product-key
// secrets (quality+transport) + innocent رمز الاسترداد قصير/الرقم
// السري مكون, plurals أضلع/أقفاص + duals ضلعان/غدتان (hybrid+studio
// +wb), insert-text/عنوان هنا placeholders, jxl/emf/dwg source kinds,
// row/column/file cite labels, spelling/typo/anxiety causes,
// really-confident/quite-certain confidence, &Mu;/&lArr; entity case,
// version/boot.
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

test('short: British favourite/flavour/-ise/-isation/-rrhoea fold', () => {
  for (const [a, s] of [['favorite', 'favourite'], ['flavor', 'flavour'],
    ['humor', 'humour'], ['armor', 'armour'], ['harbor', 'harbour'],
    ['endeavor', 'endeavour'], ['clamor', 'clamour'],
    ['caliber', 'calibre'], ['tire', 'tyre'], ['curb', 'kerb'],
    ['story', 'storey'], ['pajamas', 'pyjamas'], ['draft', 'draught'],
    ['disk', 'disc'], ['prioritize', 'prioritise'],
    ['summarize', 'summarise'], ['memorize', 'memorise'],
    ['emphasize', 'emphasise'], ['criticize', 'criticise'],
    ['apologize', 'apologise'], ['characterize', 'characterise'],
    ['stabilize', 'stabilise'], ['normalize', 'normalise'],
    ['standardize', 'standardise'], ['optimize', 'optimise'],
    ['authorize', 'authorise'], ['immunize', 'immunise'],
    ['organization', 'organisation'],
    ['hospitalization', 'hospitalisation'],
    ['specialization', 'specialisation'],
    ['utilization', 'utilisation'], ['paralyze', 'paralyse'],
    ['dialyze', 'dialyse'], ['analyze', 'analyse'],
    ['pretense', 'pretence'], ['pyorrhea', 'pyorrhoea'],
    ['galactorrhea', 'galactorrhoea'], ['rhinorrhea', 'rhinorrhoea'],
    ['otorrhea', 'otorrhoea'], ['steatorrhea', 'steatorrhoea'],
    ['leukorrhea', 'leucorrhoea'], ['seborrhea', 'seborrhoea'],
    ['menorrhea', 'menorrhoea'], ['hemoperitoneum', 'haemoperitoneum'],
    ['neighborhood', 'neighbourhood'], ['favorable', 'favourable'],
    ['colorful', 'colourful'], ['rigor', 'rigour'], ['savor', 'savour'],
    ['cozy', 'cosy'], ['yogurt', 'yoghurt'],
    ['mustache', 'moustache'], ['whiskey', 'whisky'],
    ['donut', 'doughnut'], ['ax', 'axe'], ['sulfite', 'sulphite'],
    ['esophageal', 'oesophageal'], ['hematocrit', 'haematocrit'],
    ['estradiol', 'oestradiol']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('favorite', 'favouritex'), false);
  assert.equal(short('disk', 'discus'), false); // wrong word stays wrong
});

test('short: Arabic ملياران/ثلاث مئة/مئتا ألف/ألف وواحد', () => {
  for (const [a, s] of [['2000000000', 'ملياران'],
    ['1000000000', 'مليار'], ['300', 'ثلاث مئة'], ['400', 'أربع مئة'],
    ['500', 'خمس مئة'], ['600', 'ست مئة'], ['700', 'سبع مئة'],
    ['800', 'ثماني مئة'], ['900', 'تسع مئة'], ['300', 'ثلاثمئة'],
    ['200000', 'مئتا ألف'], ['200000', 'مائتا ألف'],
    ['300000', 'ثلاثمئة ألف'], ['300000', 'ثلاث مئة ألف'],
    ['1001', 'ألف وواحد'], ['1000', 'ألف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('300', 'أربع مئة'), false);
  assert.equal(short('1000000000', 'ملياران'), false);
});

test('secrets: auth-code/jwt/product-key (Q+T) + innocent', () => {
  for (const [s, leak] of [['auth code 123456', '123456'],
    ['jwt secret abc123', 'abc123'], ['private token abc123', 'abc123'],
    ['one time password abc123', 'abc123'],
    ['temporary password abc123', 'abc123'],
    ['app password abc123', 'abc123'],
    ['master password abc123', 'abc123'],
    ['network key abc123', 'abc123'], ['product key abc123', 'abc123'],
    ['serial key abc123', 'abc123'], ['cd key abc123', 'abc123'],
    ['رمز المرور 123456', '123456']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  for (const s of ['auth code length', 'product key policy',
    'رمز الاسترداد قصير', 'رمز الاسترداد جديد', 'رمز المرور قصير',
    'الرقم السري مكون من أربعة أرقام', 'كلمة المرور قصيرة']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
});

test('plurals أضلع/أقفاص + duals ضلعان/غدتان: hybrid + studio + wb', () => {
  const pairs = [['أضلع', 'الضلع'], ['أقفاص', 'القفص'],
    ['أحواض', 'الحوض'], ['أجساد', 'الجسد'], ['أرواح', 'الروح'],
    ['أنفس', 'النفس'], ['أكبد', 'الكبد'], ['أطحال', 'الطحال'],
    ['أرؤس', 'الرأس'], ['ضلعان', 'الضلع'], ['شريانان', 'الشريان'],
    ['وريدان', 'الوريد'], ['عصبان', 'العصب'], ['غدتان', 'الغدة'],
    ['خليتان', 'الخلية'], ['نسيجان', 'النسيج'], ['عظمان', 'العظم'],
    ['صمامان', 'الصمام'], ['قصبتان', 'القصبة'],
    ['حويصلتان', 'الحويصلة'], ['كبيبتان', 'الكبيبة'],
    ['غدتين', 'الغدة'], ['خليتين', 'الخلية'], ['قصبتين', 'القصبة'],
    ['حويصلتين', 'الحويصلة'], ['كبيبتين', 'الكبيبة']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'أضلع').length, 0);
});

test('placeholders: insert-text/عنوان هنا (studio+bridge)', () => {
  for (const s of ['insert text', 'insert title', 'enter name',
    'type your answer', 'to be specified', 'أدخل النص', 'عنوان هنا',
    'اسم هنا', 'سيتم تحديثه', 'سيتم تحديثها', 'قيد التحديث',
    'لم يحدد بعد', 'يحدد لاحقا', 'صورة توضيحية هنا',
    'نموذج إجابة هنا']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s + ' ' + 'x'.repeat(60)).ok, false, s);
  }
  for (const s of ['not specified in the study', 'sample answer key',
    'غير محدد السبب', 'اكتب اسمك في الورقة', 'pending diagnosis'])
    assert.equal(S.hasPlaceholder(s), false, s);
});

test('normalizeSource: jxl/emf/dwg… kind_inferred image, explicit wins', () => {
  for (const ext of ['jxl', 'emf', 'wmf', 'ora', 'kra', 'xcf', 'cdr',
    'skp', 'dwg', 'dxf', 'step', 'stp', 'iges', 'igs', 'usd', 'usdz',
    'max', 'c4d', 'nifti', 'mrc', 'jp2', 'j2k', 'jpf', 'jpx', 'jpm',
    'mj2', 'apng', 'flif', 'bpg', 'pcx', 'sgi', 'sun', 'ras', 'xwd',
    'cin', 'dpx', 'fits', 'fit', 'fts']) {
    const n = S.normalizeSource({ name: 'a.' + ext });
    assert.equal(n.kind, 'image', ext);
    assert.ok(n.warnings.some((w) => w.code === 'kind_inferred'), ext);
  }
  assert.equal(S.normalizeSource({ name: 'a.jxl', kind: 'text' }).kind, 'text');
});

test('citeLabel: row/column/word/file/document/version…', () => {
  assert.equal(D.citeLabel({ locator: { row: 3 } }), 'صف 3');
  assert.equal(D.citeLabel({ locator: { column: 3 } }), 'عمود 3');
  assert.equal(D.citeLabel({ locator: { word: 3 } }), 'كلمة 3');
  assert.equal(D.citeLabel({ locator: { file: 3 } }), 'ملف 3');
  assert.equal(D.citeLabel({ locator: { document: 3 } }), 'مستند 3');
  assert.equal(D.citeLabel({ locator: { version: 3 } }), 'إصدار 3');
  assert.equal(D.citeLabel({ locator: { citation: 3 } }), 'استشهاد 3');
  assert.equal(D.citeLabel({ locator: { source: 3 } }), 'مصدر 3');
  assert.equal(D.citeLabel({ locator: { attachment: 3 } }), 'مرفق 3');
  assert.equal(D.citeLabel({ locator: { supplement: 3 } }), 'ملحق 3');
});

test('cause/confidence: spelling/typo/anxiety, really-confident', () => {
  for (const s of ['spelling error', 'spelling', 'typo',
    'grammar error', 'punctuation', 'sign error', 'negative sign',
    'transposed digits', 'copied wrong', 'transcription error',
    'نسخ خاطئ', 'إشارة سالبة', 'خطأ إملائي', 'خطأ نحوي', 'anxiety',
    'fatigue', 'sleepy', 'إرهاق', 'تعب', 'نعاس', 'جوع', 'صداع'])
    assert.equal(D.normalizeCause(s), 'rush', s);
  assert.equal(D.normalizeCause('did not study'), 'knowledge');
  for (const s of ['really confident', 'quite certain',
    'super confident', 'highly confident', 'strongly confident',
    'very certain', 'almost certain', 'nearly certain', 'واثق للغاية'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'high', s);
  for (const s of ['not very confident', 'a bit unsure',
    'somewhat unsure', 'غير واثق إطلاقا'])
    assert.equal(D.normalizeConfidence({ confidence: s }).grade, 'low', s);
  assert.equal(D.normalizeConfidence({ confidence: 'fairly sure' }).grade, 'mid');
});

test('stripHtml: &Mu;/&lArr; keep case, &mu;/&larr; stay lowercase', () => {
  assert.equal(B.stripHtml('&Mu; &mu;'), 'Μ μ');
  assert.equal(B.stripHtml('&lArr; &uArr; &rArr; &dArr; &hArr;'),
    '⇐ ⇑ ⇒ ⇓ ⇔');
  assert.equal(B.stripHtml('&larr; &rarr;'), '← →');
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
