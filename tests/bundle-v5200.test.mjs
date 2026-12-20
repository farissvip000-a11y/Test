// v5.202 bundle: reverse small sums (عشرة/خمسة وألفان، خمسة عشر/
// خمسة وعشرون وألفان، مئتان/ثلاثمئة وعشرة آلاف، عشرة وعشرون
// ألفا), jwt/vault/serial _key + private/secret _seed secrets
// (quality+transport, public_key/rotated/policy innocent),
// healthRecords/patientHistory/bloodResults/financialRecords/
// bankAccounts/creditCards/passwords/secrets/tokens/apiKeys/
// privateNotes/personalData/emailHistory/paymentHistory/
// orderHistory/diagnoses/treatments/vaccinations/insuranceInfo
// redactDeep (healthRecordsCount/tokenCount/treatment innocent),
// دهاليز/أسناخ/فصيصات/محاور/مشابك/سرر/برابخ/جزر/أنفاق/أعشاب
// search (hybrid+studio+wb), تحت التطوير/يتم التحضير/سيتم
// الإعداد/لا يوجد محتوى بعد/انتظرونا/in-development/no-content-
// yet/check-back-later/under-maintenance placeholders (studio+
// bridge, contextual innocent), exs/gleam/res/cr/ada/f90/asm/awk/
// tcl/raku/thrift/pug/astro/coffee/re/sml/qml/plist/bazel/jsonnet/
// cue/rego/policy source kinds, moving/renovation/caregiving/
// cancelled/emergency/overtime/عرس/جنازة/جراحة/طوارئ causes,
// pretty-unsure/fairly-doubtful/completely-uncertain/zero-
// certainty/random-guess/ثقتي ضعيفة/ما أعرف/حدس/ظن confidence,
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

test('short: Arabic reverse small sums عشرة/خمسة وألفان', () => {
  for (const [a, s] of [['2010', 'عشرة وألفان'],
    ['2005', 'خمسة وألفان'], ['2001', 'واحد وألفان'],
    ['2015', 'خمسة عشر وألفان'], ['2025', 'خمسة وعشرون وألفان'],
    ['1010', 'عشرة وألف'], ['1005', 'خمسة وألف'],
    ['1000010', 'عشرة ومليون'], ['2200', 'مئتان وألفان'],
    ['2500', 'ألفين وخمسمئة'], ['25', 'خمسة وعشرون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('5', 'خمس'), false); // bare feminine, by design
  assert.equal(short('2010', 'عشرة وألف'), false);
});

test('short: Arabic reverse مئتان/ثلاثمئة وعشرة آلاف', () => {
  for (const [a, s] of [['10200', 'مئتان وعشرة آلاف'],
    ['10300', 'ثلاثمئة وعشرة آلاف'],
    ['10500', 'خمسمئة وعشرة آلاف'],
    ['10010', 'عشرة وعشرة آلاف'],
    ['10005', 'خمسة وعشرة آلاف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('10200', 'مئتان وعشرة'), false);
});

test('secrets: jwt/vault/serial _key + private/secret _seed', () => {
  for (const k of ['jwt_key', 'vault_key', 'serial_key',
    'private_seed', 'secret_seed', 'service_key', 'auth_code']) {
    assert.ok(!Q.redactSecrets(k + ' abc123').includes('abc123'), 'Q ' + k);
    assert.ok(!T.redact(k + ' abc123').includes('abc123'), 'T ' + k);
  }
  for (const s of ['public_key abc123', 'promo_code abc123',
    'jwt_key rotated', 'serial_key policy', 'vault_key expired',
    'private_seed policy']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: healthRecords/patientHistory/bloodResults dropped', () => {
  const obj = { title: 'x', healthRecordsCount: 3,
    tokenCount: 2, treatment: 't', history: 'h', chat: 'c' };
  const fields = ['healthRecords', 'patientHistory',
    'bloodResults', 'financialRecords', 'bankAccounts',
    'creditCards', 'passwords', 'secrets', 'tokens', 'apiKeys',
    'privateNotes', 'personalData', 'emailHistory',
    'paymentHistory', 'orderHistory', 'diagnoses', 'treatments',
    'vaccinations', 'insuranceInfo'];
  for (const f of fields) obj[f] = 'SECRETVAL';
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['title', 'healthRecordsCount', 'tokenCount',
    'treatment', 'history', 'chat'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: دهاليز/أسناخ/فصيصات/محاور/مشابك (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['دهاليز', 'الدهليز'],
    ['أسناخ', 'السنخ'], ['فصيصات', 'الفصيص'],
    ['محاور', 'المحور'], ['مشابك', 'المشبك'],
    ['أسنان', 'السن'], ['مناطق', 'المنطقة']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('search: سرر/برابخ/جزر/أنفاق/أعشاب (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['سرر', 'السرة'], ['برابخ', 'البربخ'],
    ['جزر', 'الجزيرة'], ['أنفاق', 'النفق'], ['أعشاب', 'العشبة']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
});

test('placeholders: تحت التطوير/يتم التحضير/انتظرونا standalone', () => {
  for (const s of ['تحت التطوير', 'جار التطوير',
    'جاري التطوير', 'يتم التحضير', 'يتم التجهيز',
    'سيتم الإعداد', 'سيتم التحضير', 'لا يوجد محتوى بعد',
    'لا محتوى بعد', 'فارغ حاليا', 'انتظرونا', 'ترقبوا',
    'قيد التحضير']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['تحت التطوير المستمر', 'سيتم الإعداد غدًا',
    'لا يوجد محتوى بعد الجراحة', 'قيد المراجعة',
    'قيد التحضير للامتحان'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('placeholders: in development/no content yet/under maintenance', () => {
  for (const s of ['in development', 'being developed',
    'being built', 'no content yet', 'awaiting upload',
    'will be added', 'added soon', 'check back later',
    'check back soon', 'coming shortly', 'arriving soon',
    'launching soon', 'opening soon', 'under maintenance',
    'maintenance mode', 'temporarily unavailable',
    'service unavailable', 'stay tuned']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['in development of the heart',
    'will be added tomorrow', 'under maintenance for surgery',
    'check back later today', 'coming up next'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: exs/gleam/res/cr/ada/f90/asm/awk kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['exs', 'hrl', 'gleam', 'res', 'cr', 'ada',
    'f90', 'f95', 'for', 'cob', 'cbl', 'asm', 's', 'awk', 'sed',
    'tcl', 'raku', 'mk', 'thrift', 'pp', 'pug', 'njk', 'liquid',
    'astro', 'cts', 'coffee', 'litcoffee', 'iced', 're', 'rei',
    'mli', 'sml', 'fun', 'sig', 'qml', 'ui', 'storyboard', 'xib',
    'plist', 'strings', 'sum', 'mod', 'work', 'bazel', 'bzl',
    'star', 'sky', 'jsonnet', 'libsonnet', 'cue', 'rego',
    'sentinel', 'policy', 'hcl2', 'groovy']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.exs' }).kind, 'pdf');
  assert.equal(S.normalizeSource({ url: 'https://youtu.be/abc', title: 'Lecture', text: 'hello' }).kind, 'video');
  for (const e of ['zip', 'wasm', 'exe', 'torrent'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('normalizeCause: moving/renovation/caregiving/cancelled life', () => {
  for (const c of ['moving', 'renovation', 'elderly',
    'caregiving', 'housework', 'cooking', 'cleaning',
    'shopping', 'cancelled', 'postponed', 'rescheduled',
    'emergency', 'crisis', 'conflict', 'argument', 'nightshift',
    'overtime', 'workload', 'commuting', 'tiredness'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('reading'), 'interpretation');
});

test('normalizeCause: عرس/جنازة/نقل/انقطاع/جراحة/طوارئ', () => {
  for (const c of ['عرس', 'جنازة', 'نقل', 'انقطاع', 'رضيع',
    'جراحة', 'مستشفى', 'طوارئ', 'طلاق', 'عطلة'])
    assert.equal(D.normalizeCause(c), 'rush', c);
});

test('normalizeConfidence: pretty unsure/zero certainty/حدس grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['pretty unsure', 'fairly doubtful',
    'completely uncertain', 'totally uncertain',
    'highly doubtful', 'unsure at all', 'zero certainty',
    'no certainty', 'guessing randomly', 'random guess',
    'ثقتي ضعيفة', 'ما أعرف', 'حدس', 'ظن', 'حائر',
    'not fully sure', "don't know"])
    assert.equal(g(c), 'low', c);
  for (const c of ['maybe', 'احتمال كبير', 'fairly sure',
    'أظن', 'probably'])
    assert.equal(g(c), 'mid', c);
  for (const c of ['certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
});

test('version 5.202 + boot gate <300KB raw and gzip', () => {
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
