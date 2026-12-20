// v5.198 bundle: centralised/finalised + centralising/specialising
// British, مئتان واثنا عشر/ثلاثمئة وخمسة/ألف وخمسة Arabic compounds,
// private_key + رمز الاحتياط secrets (quality+transport), مفتاح API
// مهم innocent, politicalView/sexualOrientation/healthCondition/
// disability fields in redactDeep, والدات/أمهات/آباء/أخوات search
// (hybrid+studio+wb), أضف عنوان/سيتم الإضافة
// placeholders (studio+bridge), conf/config/patch/diff source kinds,
// pages/slides/start/doi cite labels, ضغط/تردد/afraid/hurried causes,
// لست متأكدا/تردد كبير/slightly-confident confidence, version/boot.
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

test('short: centralised/finalised/itemised British -ised fold', () => {
  for (const [a, s] of [['centralized', 'centralised'],
    ['finalized', 'finalised'], ['customized', 'customised'],
    ['authorized', 'authorised'], ['itemized', 'itemised'],
    ['digitized', 'digitised'], ['vandalized', 'vandalised'],
    ['internalized', 'internalised'], ['rationalized', 'rationalised'],
    ['nationalized', 'nationalised'], ['privatized', 'privatised'],
    ['modernized', 'modernised'], ['urbanized', 'urbanised'],
    ['globalized', 'globalised'], ['mechanized', 'mechanised'],
    ['colonized', 'colonised'], ['civilized', 'civilised'],
    ['hypnotized', 'hypnotised'], ['magnetized', 'magnetised'],
    ['pulverized', 'pulverised'], ['epitomized', 'epitomised'],
    ['jeopardized', 'jeopardised'], ['maximized', 'maximised']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('centralize', 'centralisedx'), false);
});

test('short: centralising/specialising/itemising British -ising fold', () => {
  for (const [a, s] of [['centralizing', 'centralising'],
    ['finalizing', 'finalising'], ['customizing', 'customising'],
    ['authorizing', 'authorising'], ['specializing', 'specialising'],
    ['categorizing', 'categorising'], ['legalizing', 'legalising'],
    ['materializing', 'materialising'], ['mobilizing', 'mobilising'],
    ['sterilizing', 'sterilising'], ['itemizing', 'itemising'],
    ['digitizing', 'digitising'], ['plagiarizing', 'plagiarising'],
    ['vandalizing', 'vandalising'], ['marginalizing', 'marginalising'],
    ['internalizing', 'internalising'], ['rationalizing', 'rationalising'],
    ['nationalizing', 'nationalising'], ['privatizing', 'privatising'],
    ['modernizing', 'modernising'], ['urbanizing', 'urbanising'],
    ['globalizing', 'globalising'], ['mechanizing', 'mechanising'],
    ['colonizing', 'colonising'], ['civilizing', 'civilising'],
    ['hypnotizing', 'hypnotising'], ['magnetizing', 'magnetising'],
    ['pulverizing', 'pulverising'], ['epitomizing', 'epitomising'],
    ['jeopardizing', 'jeopardising'], ['maximizing', 'maximising']])
    assert.equal(short(a, s), true, a + '/' + s);
});

test('short: Arabic مئتان واثنا عشر/ثلاثمئة وخمسة/ألف وخمسة compounds', () => {
  for (const [a, s] of [['212', 'مئتان واثنا عشر'],
    ['211', 'مئتان وأحد عشر'], ['215', 'مئتان وخمسة عشر'],
    ['305', 'ثلاثمئة وخمسة'], ['310', 'ثلاثمئة وعشرة'],
    ['320', 'ثلاثمئة وعشرون'], ['325', 'ثلاثمئة وخمسة وعشرون'],
    ['450', 'أربعمئة وخمسون'], ['505', 'خمسمئة وخمسة'],
    ['605', 'ستمئة وخمسة'], ['905', 'تسعمئة وخمسة'],
    ['205', 'مئتان وخمسة'], ['1005', 'ألف وخمسة'],
    ['1010', 'ألف وعشرة'], ['1020', 'ألف وعشرون'],
    ['2010', 'ألفان وعشرة'], ['2005', 'ألفان وخمسة'],
    ['1200', 'ألف ومئتان'], ['2100', 'ألفان ومئة'],
    ['3005', 'ثلاثة آلاف وخمسة'], ['101', 'مئة وواحد'],
    ['2024', 'ألفان وأربعة وعشرون'], ['121', 'مئة وواحد وعشرون'],
    ['1100', 'ألف ومئة'], ['1500000', 'مليون ونصف'],
    ['300000', 'ثلاثمئة ألف'], ['250', 'مئتان وخمسون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('305', 'ثلاثمئة'), false);
  assert.equal(short('212', 'مئتان'), false);
});

test('secrets: private_key + رمز الاحتياط (Q+T), innocent kept', () => {
  for (const s of ['private_key abc123', 'private-key abc123',
    'رمز الاحتياط abc123', 'رمز احتياطي abc123',
    'private_key: abc123', 'رمز الاحتياط هو abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
  for (const s of ['private_key required', 'private_key expired',
    'رمز الاحتياط منتهي', 'رمز الاحتياط مطلوب']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('secrets: مفتاح API مهم innocent, value still redacted (Q+T)', () => {
  for (const s of ['مفتاح API مهم', 'مفتاح API قوية',
    'مفتاح API منتهي', 'مفتاح API مطلوب']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
  for (const s of ['مفتاح API abc123', 'مفتاح API هو abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
});

test('redactDeep: politicalView/sexualOrientation/healthCondition/disability dropped', () => {
  const fields = ['politicalView', 'sexualOrientation',
    'healthCondition', 'disability'];
  const obj = { courseId: 1, lessonId: 2, score: 5, title: 'x',
    latitude: 1, longitude: 2, accountId: 3, deviceId: 5,
    passportExpiry: '2030', bankName: 'b', location: 'loc',
    gps: 'g', deviceName: 'd' };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['courseId', 'lessonId', 'score', 'title',
    'latitude', 'longitude', 'accountId', 'deviceId',
    'passportExpiry', 'bankName', 'location', 'gps', 'deviceName'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: والدات/أمهات/آباء/أخوات plurals (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['والدات', 'الوالدة'], ['أمهات', 'الأم'],
    ['آباء', 'الأب'], ['أخوات', 'الأخت'], ['والدون', 'الوالد'],
    ['باحثون', 'الباحث']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: أضف عنوان/سيتم الإضافة (studio+bridge)', () => {
  for (const s of ['أضف عنوان', 'أضف نص', 'أضف عنوانا',
    'سيتم الإضافة', 'click to edit', 'لا يوجد عنوان', 'N/A']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['add title', 'add heading', 'add title to the chart',
    'أضف عنوان واضح للمقال', 'سيتم الإضافة إلى القائمة',
    'click to edit the chart', 'لا يوجد عنوان واضح للمقال'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: conf/config/patch/diff kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['conf', 'config', 'properties', 'gradle', 'cmake',
    'tf', 'tfvars', 'hcl', 'gql', 'prisma', 'patch', 'diff',
    'lock', 'env', 'dockerfile']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.conf' }).kind, 'pdf');
  for (const e of ['zip', 'wasm', 'exe', 'bak', 'tmp', 'so', 'dll',
    'jar', 'apk', 'bin', 'dat'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: pages/slides/start/doi labels', () => {
  const cases = { pages: 'صفحات 3', slides: 'شرائح 3',
    lines: 'أسطر 3', start: 'بداية 3', end: 'نهاية 3',
    notes: 'ملاحظات 3', doc: 'مستند 3', url: 'رابط 3',
    link: 'رابط 3', track: 'مسار صوتي 3', cue: 'إشارة 3',
    subtitle: 'ترجمة 3', frame: 'إطار 3', offset: 'إزاحة 3',
    position: 'موضع 3', index: 'فهرس 3', quote: 'اقتباس 3',
    excerpt: 'مقتطف 3', publisher: 'ناشر 3', isbn: 'ISBN 3',
    doi: 'DOI 3', pmid: 'PMID 3', arxiv: 'arXiv 3',
    annotation: 'تعليق توضيحي 3', page: 'صفحة 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { pages: 0 } }), '');
  assert.equal(D.citeLabel({ locator: { doi: 0 } }), '');
});

test('normalizeCause: ضغط/تردد/قيء + afraid/hurried life', () => {
  for (const c of ['ضغط', 'تردد', 'شك', 'حيرة', 'ارتباك', 'قيء',
    'إسهال', 'سعال', 'زكام', 'afraid', 'pressured', 'hurried',
    'hesitant', 'unsure', 'unfocused', 'busy', 'ill', 'feverish',
    'nauseous', 'vomiting', 'diarrhea', 'cough', 'allergy',
    'sloppy', 'procrastination', 'delay', 'late', 'fast', 'quick',
    'مريض', 'traffic', 'كسول'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('forgot'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
});

test('normalizeConfidence: لست متأكدا/تردد كبير/slightly-confident grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['لست متأكدا', 'لست واثقا', 'تردد كبير',
    'حيرة كبيرة', 'quite uncertain', 'fairly unsure',
    'somewhat uncertain', 'slightly confident', 'barely confident',
    'hardly confident', 'unsure', 'احتمال ضعيف'])
    assert.equal(g(c), 'low', c);
  for (const c of ['almost certainly', 'certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
  for (const c of ['احتمال كبير', 'probably', 'maybe',
    'somewhat confident', 'fairly certain', 'reasonably certain'])
    assert.equal(g(c), 'mid', c);
});

test('version 5.198 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.202');
  assert.equal(T.version, '5.202');
  assert.ok(idx.includes("APP_VERSION = '5.202'"));
  assert.ok(sw.includes('apex-27-v5.202'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.202'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
