// v5.204 bundle: اثنتان/اثنتين/اثنتي عشرة feminine dual + reverse
// sums (مئتان وألفان/خمسمئة وألفان/عشرون وألفان), service/refresh
// _key and auth/access/private/secret _code secrets (quality+
// transport, public_key/promo_code/policy innocent), medicalRecords/
// diagnosisHistory/labResults/prescriptions/chatHistory redactDeep
// (medicalRecordsCount/labResult/history innocent), مناطق/حدود/
// ضفائر/كهوف/تلاليف/أمشاط/ألواح/أقواس/أقنية/تراقي search
// (hybrid+studio+wb), قيد التحضير/سيتم الرفع/نعمل عليه/stay-tuned/
// not-ready-yet/under-preparation placeholders (studio+bridge,
// contextual innocent), groovy/kts/m/mm/el/lisp/fs/nim/zig/sol/nix/
// elm/lean/sv/glsl source kinds, commuting/childcare/rent/divorce/
// grief/طلاق/حزن/كسر/حمل causes, not-fully-sure/somewhat-doubtful/
// don't-know/unknown/ثقتي صفر confidence, version/boot.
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

test('short: Arabic اثنتان/اثنتين/اثنتي عشرة feminine dual', () => {
  for (const [a, s] of [['2', 'اثنتان'], ['2', 'اثنتين'],
    ['12', 'اثنتي عشرة'], ['12', 'اثنتا عشرة'], ['2', 'اثنان']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('5', 'خمس'), false); // bare feminine, by design
});

test('short: Arabic reverse sums مئتان وألفان/خمسمئة وألفان', () => {
  for (const [a, s] of [['2200', 'مئتان وألفان'],
    ['2200', 'مئتين وألفين'], ['2200', 'مائتان وألفان'],
    ['2500', 'خمسمئة وألفان'], ['2020', 'عشرون وألفان'],
    ['1200', 'مئتان وألف'], ['2500', 'ألفين وخمسمئة'],
    ['200', 'مئتين']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('2200', 'مئتان وألف'), false);
});

test('secrets: service/refresh _key + auth/access/private/secret _code', () => {
  for (const k of ['service_key', 'refresh_key', 'auth_code',
    'access_code', 'private_code', 'secret_code', 'root_key']) {
    assert.ok(!Q.redactSecrets(k + ' abc123').includes('abc123'), 'Q ' + k);
    assert.ok(!T.redact(k + ' abc123').includes('abc123'), 'T ' + k);
  }
  for (const s of ['public_key abc123', 'promo_code abc123',
    'service_key rotated', 'auth_code required',
    'access_code policy', 'refresh_key expired',
    'private_code policy', 'secret_code policy']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: medicalRecords/diagnosisHistory/labResults dropped', () => {
  const obj = { title: 'x', medicalRecordsCount: 3,
    labResult: 'r', history: 'h', chat: 'c', courseId: 1 };
  for (const f of ['medicalRecords', 'diagnosisHistory',
    'labResults', 'prescriptions', 'chatHistory'])
    obj[f] = 'SECRETVAL';
  const red = Q.redactDeep(obj);
  for (const f of ['medicalRecords', 'diagnosisHistory',
    'labResults', 'prescriptions', 'chatHistory'])
    assert.ok(!(f in red), f);
  for (const f of ['title', 'medicalRecordsCount', 'labResult',
    'history', 'chat', 'courseId'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: مناطق/حدود/ضفائر/كهوف/تلاليف (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['مناطق', 'المنطقة'], ['حدود', 'الحد'],
    ['ضفائر', 'الضفيرة'], ['كهوف', 'الكهف'], ['تلاليف', 'التلفيف'],
    ['أسنان', 'السن'], ['أشعة', 'الشعاع']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('search: أمشاط/ألواح/أقواس/أقنية/تراقي (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['أمشاط', 'المشط'], ['ألواح', 'اللوح'],
    ['أقواس', 'القوس'], ['أقنية', 'القناة'], ['تراقي', 'الترقوة']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
});

test('placeholders: قيد التحضير/سيتم الرفع/نعمل عليه standalone', () => {
  for (const s of ['قيد التحضير', 'قيد التجهيز',
    'تحت الإعداد', 'جار الإعداد', 'جاري التحضير', 'سيتم الرفع',
    'سيتم النشر', 'يرفع لاحقا', 'المحتوى غير جاهز',
    'غير جاهز بعد', 'لم يجهز بعد', 'نعمل عليه', 'يتم إعداده',
    'قريبًا']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['قيد التحضير للامتحان', 'سيتم الرفع غدًا',
    'المحتوى غير جاهز للمراجعة', 'محتوى قادم عن القلب',
    'empty stomach', 'قيد المراجعة'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('placeholders: stay tuned/not ready yet/under preparation', () => {
  for (const s of ['stay tuned', 'watch this space',
    'more details soon', 'to be uploaded', 'will be uploaded',
    'upload pending', 'not ready yet', 'not yet ready',
    'under preparation', 'in preparation', 'being prepared',
    'being written', 'coming up', 'content coming', 'more soon',
    'available soon', 'in progress']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['coming up next', 'stay tuned for results',
    'not ready yet for discharge', 'under preparation for surgery',
    'in progress report'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: groovy/kts/m/mm/el/lisp/fs/nim/zig kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['groovy', 'kts', 'm', 'mm', 'pm', 'vim', 'el',
    'lisp', 'cl', 'scm', 'rkt', 'fs', 'fsx', 'vb', 'pas', 'd',
    'nim', 'zig', 'v', 'sol', 'move', 'cairo', 'nix', 'dhall',
    'purs', 'elm', 'idr', 'agda', 'lean', 'vhd', 'vhdl', 'sv',
    'svh', 'cu', 'cuh', 'metal', 'glsl', 'hlsl', 'wgsl', 'comp',
    'vert', 'frag', 'hs']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.groovy' }).kind, 'pdf');
  assert.equal(S.normalizeSource({ url: 'https://youtu.be/abc', title: 'Lecture', text: 'hello' }).kind, 'video');
  for (const e of ['zip', 'wasm', 'exe', 'torrent'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('normalizeCause: commuting/childcare/rent/divorce/grief life', () => {
  for (const c of ['commuting', 'childcare', 'eldercare', 'rent',
    'bills', 'loan', 'mortgage', 'divorce', 'bereavement', 'grief',
    'loneliness', 'bullying', 'equipment', 'flooding',
    'earthquake', 'war', 'visa', 'passport', 'accident',
    'fracture', 'pregnancy', 'breastfeeding', 'tiredness', 'زواج'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('reading'), 'interpretation');
});

test('normalizeCause: طلاق/حزن/وحدة/تنمر/فقر/كسر/حمل', () => {
  for (const c of ['طلاق', 'حزن', 'وحدة', 'تنمر', 'فقر', 'إدمان',
    'تدخين', 'حادث', 'كسر', 'حمل', 'رضاعة', 'عطلة'])
    assert.equal(D.normalizeCause(c), 'rush', c);
});

test('normalizeConfidence: not fully sure/don\'t know/unknown grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['not fully sure', 'not entirely sure',
    'not completely sure', 'somewhat doubtful', 'rather doubtful',
    'quite doubtful', 'deeply unsure', 'utterly unsure',
    'completely clueless', 'totally clueless', "don't know",
    'dont know', 'do not know', 'unknown', 'غير متأكد كليا',
    'غير متأكد كليًا', 'ثقتي صفر', 'تخمين عشوائي',
    'إجابة عشوائية', 'حائر'])
    assert.equal(g(c), 'low', c);
  for (const c of ['maybe', 'احتمال كبير', 'fairly sure', 'probably'])
    assert.equal(g(c), 'mid', c);
  for (const c of ['certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
});

test('version 5.204 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.204');
  assert.equal(T.version, '5.204');
  assert.ok(idx.includes("APP_VERSION = '5.204'"));
  assert.ok(sw.includes('apex-27-v5.204'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.204'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
