// v5.198 bundle: مئتين/مائتين/مئتي ألف/ألفين وخمسمئة/مليونين
// وخمسمئة oblique-dual Arabic numbers, root/admin _key and
// reset/invite _code secrets (quality+transport, public_key/promo_code
// innocent), healthData/passwordHash/cookies redactDeep (health/
// cookieCount innocent), أشعة/سكريات/أفواه/مواد/جزيئات search
// (hybrid+studio+wb), قريبًا/سيتم إضافته/محتوى قادم/قيد العمل/
// in-progress/fill-in/edit-me/xxx placeholders (studio+bridge),
// hs/ml/clj/ex/erl/dart/svelte/bash/nb source kinds,
// view/clip/scene/episode/season cite labels, tiredness/gaming/tv/
// wifi/debt/job/injury/wedding/sleep/queue/زواج/عطلة/تأخر/انتظار
// causes, not-too-sure/hardly-sure/غير متأكد تماما/حائر/محتار
// confidence, version/boot.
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

test('short: Arabic مئتين/مائتين/مئتين وواحد oblique dual', () => {
  for (const [a, s] of [['200', 'مئتين'], ['200', 'مائتين'],
    ['201', 'مئتين وواحد'], ['200', 'مئتان'], ['200', 'مائتان']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('200', 'مئتين وواحد'), false);
});

test('short: Arabic مئتي ألف/مائتي ألف/مئتي مليون', () => {
  for (const [a, s] of [['200000', 'مئتي ألف'],
    ['200000', 'مائتي ألف'], ['200000000', 'مئتي مليون'],
    ['200000', 'مئتا ألف'], ['200000', 'مئتان ألف']])
    assert.equal(short(a, s), true, a + '/' + s);
});

test('short: Arabic ألفين وخمسمئة/ألف ومئتين/ألفين وعشرين', () => {
  for (const [a, s] of [['2500', 'ألفين وخمسمئة'],
    ['2500', 'ألفين وخمسمائة'], ['1200', 'ألف ومئتين'],
    ['2020', 'ألفين وعشرين'], ['2200', 'ألفين ومئتين'],
    ['2000500', 'مليونين وخمسمئة'],
    ['2000000500', 'مليارين وخمسمئة'],
    ['2500000000', 'ملياران ونصف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('5', 'خمس'), false); // bare feminine, by design
});

test('secrets: root/admin _key + reset/invite _code (Q+T)', () => {
  for (const k of ['root_key', 'admin_key', 'reset_code',
    'invite_code', 'root-key', 'admin-key', 'reset-code']) {
    assert.ok(!Q.redactSecrets(k + ' abc123').includes('abc123'), 'Q ' + k);
    assert.ok(!T.redact(k + ' abc123').includes('abc123'), 'T ' + k);
  }
  for (const s of ['public_key abc123', 'root_key rotated',
    'admin_key expired', 'reset_code expired', 'invite_code required',
    'promo_code abc123', 'api_key required']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: healthData/passwordHash/cookies dropped', () => {
  const obj = { courseId: 1, title: 'x', health: 'h',
    cookieCount: 2, hash: 'abc', deviceId: 'd', location: 'loc' };
  for (const f of ['healthData', 'passwordHash', 'cookies'])
    obj[f] = 'SECRETVAL';
  const red = Q.redactDeep(obj);
  for (const f of ['healthData', 'passwordHash', 'cookies'])
    assert.ok(!(f in red), f);
  for (const f of ['courseId', 'title', 'health', 'cookieCount',
    'hash', 'deviceId', 'location'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: أشعة/سكريات/أفواه/مواد/جزيئات (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['أشعة', 'الشعاع'], ['سكريات', 'السكر'],
    ['أفواه', 'الفم'], ['مواد', 'المادة'], ['جزيئات', 'الجزيء'], ['أسنان', 'السن'], ['حكماء', 'الحكيم'],
    ['أهداف', 'الهدف']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: قريبًا/سيتم إضافته/محتوى قادم/قيد العمل', () => {
  for (const s of ['قريبًا', 'سيتم إضافته', 'سيتم اضافته',
    'محتوى قادم', 'قيد العمل', 'جار العمل', 'جارٍ العمل',
    'جاري العمل', 'اضغط هنا', 'قيد الإضافة']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['محتوى قادم عن القلب', 'قيد العمل على الدرس',
    'اضغط هنا لفتح الشكل', 'empty stomach'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('placeholders: in progress/fill in/edit me/xxx', () => {
  for (const s of ['in progress', 'fill in', 'fill me', 'edit me',
    'change me', 'replace me', 'xxx', 'click to add', 'todo']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['in progress report', 'edit me please',
    'click to add a note', 'to do list'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: hs/ml/clj/ex/erl/dart/svelte/bash/nb kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['hs', 'ml', 'clj', 'ex', 'erl', 'dart',
    'svelte', 'bash', 'nb', 'hpp', 'zsh']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.hs' }).kind, 'pdf');
  assert.equal(S.normalizeSource({ url: 'https://youtu.be/abc', title: 'Lecture', text: 'hello' }).kind, 'video');
  for (const e of ['zip', 'wasm', 'exe', 'torrent'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: view/clip/scene/episode/season labels', () => {
  const cases = { view: 'عرض 3', clip: 'مقطع 3', scene: 'مشهد 3',
    episode: 'حلقة 3', season: 'موسم 3', character: 'حرف 3',
    byte: 'بايت 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { view: 0 } }), '');
  assert.equal(D.citeLabel({ locator: { clip: 0 } }), '');
});

test('normalizeCause: tiredness/gaming/tv/wifi/debt/job life', () => {
  for (const c of ['tiredness', 'gaming', 'tv', 'wifi', 'debt',
    'job', 'injury', 'surgery', 'hospital', 'wedding', 'funeral',
    'holiday', 'vacation', 'sleep', 'oversleeping', 'queue',
    'waiting', 'sickness', 'ramadan', 'pain'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('reading'), 'interpretation');
});

test('normalizeCause: زواج/عطلة/تأخر/انتظار', () => {
  for (const c of ['زواج', 'عطلة', 'تأخر', 'انتظار', 'تشتيت',
    'مواصلات', 'صيام', 'تأخير', 'سفر'])
    assert.equal(D.normalizeCause(c), 'rush', c);
});

test('normalizeConfidence: not too sure/hardly sure/حائر grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['not too sure', 'hardly sure',
    'غير متأكد تماما', 'غير متأكد تمامًا', 'حائر', 'محتار',
    'wavering', 'شاك', 'unsure'])
    assert.equal(g(c), 'low', c);
  for (const c of ['maybe', 'احتمال كبير', 'fairly sure', 'probably'])
    assert.equal(g(c), 'mid', c);
  for (const c of ['certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
});

test('version 5.198 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.199');
  assert.equal(T.version, '5.199');
  assert.ok(idx.includes("APP_VERSION = '5.199'"));
  assert.ok(sw.includes('apex-27-v5.199'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.199'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
