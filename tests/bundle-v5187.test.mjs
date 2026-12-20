// v5.197 bundle: British meagre/labelling/programme/-isation,
// Arabic مئتا مليون/ثلاثة ملايين/خمسمئة ألف, session-cookie/الرمز
// السري secrets (quality+transport) + innocent قصير/session-token-
// invalid, cookie fields in redactDeep, رجلان/ألسنة search
// (hybrid+studio+wb), محتوى هنا/insert-image placeholders
// (studio+bridge), cur/3g2/wv source kinds, heading/cell/sheet cite
// labels, عدم انتباه/misconception causes, totally-certain/clueless
// confidence, &sol;/&Tab;/&NotEqual; entities, version/boot.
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

test('short: British meagre/labelling/programme/-isation fold', () => {
  for (const [a, s] of [['meager', 'meagre'], ['labeling', 'labelling'],
    ['marvelous', 'marvellous'], ['traveler', 'traveller'],
    ['jewelry', 'jewellery'], ['install', 'instal'],
    ['willful', 'wilful'], ['program', 'programme'],
    ['fetid', 'foetid'], ['pajama', 'pyjama'], ['scepter', 'sceptre'],
    ['saber', 'sabre'], ['hospitalize', 'hospitalise'],
    ['realize', 'realise'], ['characterization', 'characterisation'],
    ['mineralization', 'mineralisation'],
    ['ionization', 'ionisation'],
    ['pasteurization', 'pasteurisation'],
    ['sterilization', 'sterilisation'],
    ['immunization', 'immunisation'],
    ['vaporization', 'vaporisation'],
    ['pressurization', 'pressurisation'],
    ['centralization', 'centralisation'],
    ['generalization', 'generalisation'],
    ['localization', 'localisation'],
    ['finalization', 'finalisation'],
    ['visualization', 'visualisation'],
    ['symbolization', 'symbolisation'],
    ['customization', 'customisation'],
    ['optimization', 'optimisation'],
    ['randomization', 'randomisation'],
    ['synchronization', 'synchronisation'],
    ['authorization', 'authorisation'],
    ['normalization', 'normalisation'],
    ['standardization', 'standardisation'],
    ['stabilization', 'stabilisation'],
    ['memorization', 'memorisation'], ['mineralize', 'mineralise'],
    ['ionize', 'ionise'], ['pasteurize', 'pasteurise']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('program', 'programmes'), false);
  assert.equal(short('install', 'installationx'), false);
});

test('short: Arabic مئتا مليون/ثلاثة ملايين/خمسمئة ألف', () => {
  for (const [a, s] of [['200000000', 'مئتا مليون'],
    ['3000000', 'ثلاثة ملايين'], ['4000000', 'أربعة ملايين'],
    ['10000000', 'عشرة ملايين'], ['2000000000', 'مليارا'],
    ['3000000000', 'ثلاثة مليارات'], ['10000000000', 'عشرة مليارات'],
    ['500000', 'خمسمئة ألف'], ['400000', 'أربعمئة ألف'],
    ['900000', 'تسعمئة ألف'], ['100000000', 'مئة مليون'],
    ['2000000', 'مليونا'], ['2000000', 'مليونان'],
    ['2000000000', 'ملياران'], ['1000000', 'مليون'],
    ['300000', 'ثلاثمئة ألف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('3000000', 'أربعة ملايين'), false);
  assert.equal(short('200000000', 'مئتا ألف'), false);
});

test('secrets: session-cookie/الرمز السري (Q+T) + innocent', () => {
  for (const [s, leak] of [['session cookie abc123', 'abc123'],
    ['auth cookie abc123', 'abc123'], ['الرمز السري 1234', '1234'],
    ['رمز سري 1234', '1234']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  for (const s of ['الرمز السري قصير', 'رمز سري قصير',
    'session cookie policy', 'session token invalid',
    'session token expired', 'cookie policy']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  const deep = Q.redactDeep({ sessionCookie: 'x1', authCookie: 'x2',
    cookieValue: 'x3', tokenCount: 5, secretary: 'sara', clientId: 'c1' });
  assert.deepEqual(deep, { tokenCount: 5, secretary: 'sara', clientId: 'c1' });
});

test('search رجلان/ألسنة: hybrid + studio + wb, سنة innocent', () => {
  for (const [pl, sg] of [['رجلان', 'الرجل'], ['رجلين', 'الرجل'],
    ['ألسنة', 'اللسان']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'اللسان' }], 'سنة').length, 0);
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'رجلان').length, 0);
});

test('placeholders: محتوى هنا/insert-image (studio+bridge)', () => {
  for (const s of ['محتوى هنا', 'عنوان المحاضرة هنا', 'اسم الطالب هنا',
    'وصف الحالة هنا', 'insert image', 'enter title']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['add title', 'your name', 'العنوان في الصفحة الأولى',
    'insert image of the heart shows the apex'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: cur/3g2/wv kinds, explicit wins', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['cur', 'ani', 'icns', 'pam', 'basis', 'astc', 'pvr', 'mng'])
    assert.equal(kind('f.' + e).kind, 'image', e);
  for (const e of ['3g2', 'f4v', 'rm', 'rmvb', 'asf', 'vob', 'mts', 'm2ts', 'ogv'])
    assert.equal(kind('f.' + e).kind, 'video', e);
  for (const e of ['awb', 'dvf', 'ra', 'voc', 'vox', 'cda', 'aa', 'aax',
    'act', 'alac', 'ape', 'au', 'dss', 'gsm', 'mmf', 'mpc', 'mogg',
    'rf64', 'shn', 'tta', 'wv'])
    assert.equal(kind('f.' + e).kind, 'audio', e);
  assert.ok(kind('f.cur').warnings.some((w) => w.code === 'kind_inferred'));
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.cur' }).kind, 'pdf');
});

test('citeLabel: heading/cell/sheet/bookmark labels', () => {
  const cases = { heading: 'عنوان 3', sheet: 'ورقة 3', cell: 'خلية 3',
    tab: 'تبويب 3', bookmark: 'إشارة مرجعية 3', highlight: 'تمييز 3',
    comment: 'تعليق 3', bibliography: 'قائمة مراجع 3', block: 'كتلة 3',
    item: 'عنصر 3', entry: 'مدخل 3', record: 'سجل 3', field: 'حقل 3',
    panel: 'لوحة 3', box: 'مربع 3', list: 'قائمة 3', point: 'نقطة 3',
    bullet: 'نقطة تعداد 3', caption: 'تعليق توضيحي 3', tag: 'وسم 3',
    category: 'تصنيف 3', group: 'مجموعة 3', set: 'مجموعة 3',
    series: 'سلسلة 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { cell: 'B4' } }), 'خلية B4');
  assert.equal(D.citeLabel({ locator: { page: 3 } }), 'صفحة 3');
});

test('normalizeCause: عدم انتباه/misconception, guessing=knowledge', () => {
  assert.equal(D.normalizeCause('عدم انتباه'), 'rush');
  assert.equal(D.normalizeCause('did not read question'), 'interpretation');
  assert.equal(D.normalizeCause('misconception'), 'understanding');
  assert.equal(D.normalizeCause('concept gap'), 'understanding');
  assert.equal(D.normalizeCause('weak basics'), 'understanding');
  assert.equal(D.normalizeCause('مفهوم خاطئ'), 'understanding');
  assert.equal(D.normalizeCause('ضعف أساسيات'), 'understanding');
  assert.equal(D.normalizeCause('blanked'), 'rush');
  assert.equal(D.normalizeCause('brain freeze'), 'rush');
  assert.equal(D.normalizeCause('تجمدت'), 'rush');
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيان'), 'knowledge'); // by design
});

test('normalizeConfidence: totally-certain/clueless grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['totally certain', 'utterly confident', 'dead certain',
    '100 percent certain', 'متأكد مئة بالمئة', 'واثق مئة بالمئة',
    'ثقة تامة', 'يقين تام']) assert.equal(g(c), 'high', c);
  for (const c of ['clueless', 'not sure at all', 'rather unsure',
    'totally unsure', 'completely lost', 'مش عارف خالص', 'ما عارف',
    'غير واثق أبدا']) assert.equal(g(c), 'low', c);
  assert.equal(g('somewhat confident'), 'mid'); // by design
  assert.equal(g('fairly sure'), 'mid'); // by design
});

test('stripHtml: &sol;/&Tab;/&NotEqual; entities decode', () => {
  assert.equal(B.stripHtml('&sol;'), '/');
  assert.equal(B.stripHtml('&colon;&semi;&comma;&period;'), ':;,.');
  assert.equal(B.stripHtml('&check;&cross;&starf;&female;&male;'), '✓✗★♀♂');
  assert.equal(B.stripHtml('a&Tab;b'), 'a b');
  assert.equal(B.stripHtml('a&NewLine;b'), 'a\nb');
  assert.equal(B.stripHtml('&NotEqual;&LessEqual;&GreaterEqual;'), '≠≤≥');
  assert.equal(B.stripHtml('&Colon;&ratio;&because;'), '∷∶∵');
  assert.equal(B.stripHtml('&nless;&ngtr;&ll;&gg;&prec;&succ;'), '≮≯≪≫≺≻');
  assert.equal(B.stripHtml('&supset;&subset;'), '⊃⊂');
  assert.equal(B.stripHtml('&mu;&Mu;&larr;&lArr;'), 'μΜ←⇐');
});

test('version 5.197 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.197');
  assert.equal(T.version, '5.197');
  assert.ok(idx.includes("APP_VERSION = '5.197'"));
  assert.ok(sw.includes('apex-27-v5.197'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.197'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
