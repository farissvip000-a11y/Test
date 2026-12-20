// v5.195 bundle: categorisation/realisation + realised/optimised +
// realising/analysing British, ألفان وثلاثمئة وخمسة/مليون ومئة ألف
// Arabic 3-part compounds, encryption_key/signing_key/access_key/
// secret_key/api_key secrets (quality+transport), religiousBelief/
// race/genderIdentity/medication/criminalRecord/dna fields in
// redactDeep, أعمام/عمات/أجداد/جيران search (hybrid+studio+wb),
// اضغط هنا للإضافة/أضف وصف placeholders (studio+bridge),
// wiki/textile/rss source kinds, editor/duration/voltage cite
// labels, exhaustion/drowsy/burnout causes, minimal-confidence/
// شكوك كبيرة confidence, version/boot.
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

test('short: categorisation/realisation British -isation fold', () => {
  for (const [a, s] of [['categorization', 'categorisation'],
    ['legalization', 'legalisation'], ['materialization', 'materialisation'],
    ['mobilization', 'mobilisation'], ['itemization', 'itemisation'],
    ['vandalization', 'vandalisation'], ['internalization', 'internalisation'],
    ['rationalization', 'rationalisation'], ['nationalization', 'nationalisation'],
    ['mechanization', 'mechanisation'], ['magnetization', 'magnetisation'],
    ['pulverization', 'pulverisation'], ['realization', 'realisation'],
    ['epitomization', 'epitomisation'], ['jeopardization', 'jeopardisation'],
    ['centralization', 'centralisation']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('realization', 'realisationx'), false);
});

test('short: realised/optimised + realising/analysing British fold', () => {
  for (const [a, s] of [['realized', 'realised'], ['optimized', 'optimised'],
    ['familiarized', 'familiarised'], ['popularized', 'popularised'],
    ['regularized', 'regularised'], ['formalized', 'formalised'],
    ['normalized', 'normalised'], ['stabilized', 'stabilised'],
    ['visualized', 'visualised'], ['realizing', 'realising'],
    ['optimizing', 'optimising'], ['analyzing', 'analysing'],
    ['paralyzing', 'paralysing'], ['familiarizing', 'familiarising'],
    ['popularizing', 'popularising'], ['regularizing', 'regularising'],
    ['formalizing', 'formalising'], ['normalizing', 'normalising'],
    ['stabilizing', 'stabilising'], ['visualizing', 'visualising']])
    assert.equal(short(a, s), true, a + '/' + s);
});

test('short: Arabic ألفان وثلاثمئة وخمسة/مليون ومئة ألف 3-part compounds', () => {
  for (const [a, s] of [['2305', 'ألفان وثلاثمئة وخمسة'],
    ['2350', 'ألفان وثلاثمئة وخمسون'], ['2525', 'ألفان وخمسمئة وخمسة وعشرون'],
    ['1525', 'ألف وخمسمئة وخمسة وعشرون'], ['1250', 'ألف ومئتان وخمسون'],
    ['1115', 'ألف ومئة وخمسة عشر'], ['1212', 'ألف ومئتان واثنا عشر'],
    ['3505', 'ثلاثة آلاف وخمسمئة وخمسة'], ['1100000', 'مليون ومئة ألف'],
    ['100500', 'مئة ألف وخمسمئة'], ['1100500', 'مليون ومئة ألف وخمسمئة'],
    ['212', 'مئتان واثنا عشر'], ['305', 'ثلاثمئة وخمسة'],
    ['1005', 'ألف وخمسة'], ['1500000', 'مليون ونصف'],
    ['300000', 'ثلاثمئة ألف'], ['2024', 'ألفان وأربعة وعشرون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('2305', 'ألفان وثلاثمئة'), false);
  assert.equal(short('1100000', 'مليون'), false);
});

test('secrets: encryption_key/signing_key/access_key/secret_key/api_key (Q+T)', () => {
  for (const s of ['encryption_key abc123', 'signing_key abc123',
    'access_key abc123', 'secret_key abc123', 'api_key abc123',
    'encryption-key abc123', 'secret_key: abc123', 'api_key is abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
  for (const s of ['api_key required', 'secret_key expired',
    'encryption_key rotated', 'access_key invalid', 'signing_key missing']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: religiousBelief/race/genderIdentity/medication/dna dropped', () => {
  const fields = ['religiousBelief', 'race', 'genderIdentity',
    'medication', 'criminalRecord', 'dna', 'geneticData',
    'politicalAffiliation', 'unionMembership', 'pregnancy',
    'mentalHealth', 'hivStatus', 'addiction'];
  const obj = { courseId: 1, lessonId: 2, score: 5, title: 'x',
    latitude: 1, longitude: 2, accountId: 3, deviceId: 5,
    passportExpiry: '2030', bankName: 'b', location: 'loc',
    gps: 'g', deviceName: 'd', grace: 1, embrace: 2 };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['courseId', 'lessonId', 'score', 'title',
    'latitude', 'longitude', 'accountId', 'deviceId',
    'passportExpiry', 'bankName', 'location', 'gps', 'deviceName',
    'grace', 'embrace'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: أعمام/عمات/أجداد/جيران plurals (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['أعمام', 'العم'], ['عمات', 'العمة'],
    ['أخوال', 'الخال'], ['خالات', 'الخالة'], ['أجداد', 'الجد'],
    ['جدات', 'الجدة'], ['أحفاد', 'الحفيد'], ['أزواج', 'الزوج'],
    ['أيتام', 'اليتيم'], ['أرامل', 'الأرملة'], ['أقارب', 'القريب'],
    ['جيران', 'الجار'], ['ضيوف', 'الضيف'], ['جرحى', 'الجريح'],
    ['قتلى', 'القتيل'], ['أسرى', 'الأسير'], ['فقراء', 'الفقير'],
    ['أغنياء', 'الغني'], ['والدات', 'الوالدة'], ['باحثون', 'الباحث']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: اضغط هنا للإضافة/أضف وصف (studio+bridge)', () => {
  for (const s of ['اضغط هنا للإضافة', 'انقر لإضافة عنوان',
    'أضف وصف', 'أضف ملخص', 'لم يتم الإضافة', 'بانتظار الإضافة',
    'أدخل وصف', 'اكتب الوصف', 'سيتم الإضافة لاحقا',
    'أضف عنوان', 'سيتم الإضافة', 'click to edit', 'N/A']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['add title', 'add description of the heart',
    'أضف وصف دقيق للقلب', 'أضف ملخص واضح للفصل',
    'سيتم الإضافة إلى القائمة', 'اضغط هنا للإضافة إلى القائمة',
    'انقر لإضافة عنوان واضح'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: wiki/textile/rss kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['wiki', 'textile', 'creole', 'mediawiki', 'opml',
    'atom', 'rss', 'sbv', 'ttml', 'dfxp', 'sami', 'nfo', 'diz',
    'asc', 'faq', 'textbundle', 'fountain', 'shortcut', 'conf',
    'patch', 'diff']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.wiki' }).kind, 'pdf');
  for (const e of ['zip', 'wasm', 'exe', 'bak', 'tmp', 'so', 'dll',
    'jar', 'apk', 'bin', 'dat', 'lnk', 'torrent', 'magnet'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: editor/duration/voltage labels', () => {
  const cases = { editor: 'محرر 3', translator: 'مترجم 3',
    abbreviation: 'اختصار 3', symbol: 'رمز 3', keyword: 'كلمة مفتاحية 3',
    duration: 'مدة 3', angle: 'زاوية 3', distance: 'مسافة 3',
    depth: 'عمق 3', width: 'عرض 3', length: 'طول 3', area: 'مساحة 3',
    diameter: 'قطر 3', circumference: 'محيط 3', mass: 'كتلة 3',
    density: 'كثافة 3', concentration: 'تركيز 3', dosage: 'جرعة 3',
    frequency: 'تردد 3', wavelength: 'طول موجي 3', amplitude: 'سعة 3',
    voltage: 'جهد 3', current: 'تيار 3', resistance: 'مقاومة 3',
    startTime: 'وقت البداية 3', endTime: 'وقت النهاية 3',
    pages: 'صفحات 3', doi: 'DOI 3', page: 'صفحة 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { editor: 0 } }), '');
  assert.equal(D.citeLabel({ locator: { voltage: 0 } }), '');
});

test('normalizeCause: exhaustion/drowsy/burnout life', () => {
  for (const c of ['exhaustion', 'drowsy', 'restless', 'overwhelmed',
    'burnout', 'sleep deprivation', 'mental exhaustion',
    'physical exhaustion', 'إجهاد ذهني', 'إنهاك', 'خمول',
    'كسل شديد', 'overloaded', 'overwork', 'ضغط', 'تردد',
    'afraid', 'hurried', 'مريض', 'traffic', 'كسول'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('forgot'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
});

test('normalizeConfidence: minimal-confidence/شكوك كبيرة grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['minimal confidence', 'شكوك كبيرة',
    'very low confidence', 'extremely low confidence',
    'almost no confidence', 'ثقة شبه معدومة', 'شكوك كثيرة',
    'تردد شديد', 'حيرة شديدة', 'minimally confident',
    'barely sure at all', 'لست متأكدا', 'unsure', 'احتمال ضعيف'])
    assert.equal(g(c), 'low', c);
  for (const c of ['almost certainly', 'certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
  for (const c of ['احتمال كبير', 'probably', 'maybe',
    'somewhat confident', 'fairly certain', 'reasonably certain'])
    assert.equal(g(c), 'mid', c);
});

test('version 5.195 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.195');
  assert.equal(T.version, '5.195');
  assert.ok(idx.includes("APP_VERSION = '5.195'"));
  assert.ok(sw.includes('apex-27-v5.195'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.195'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
