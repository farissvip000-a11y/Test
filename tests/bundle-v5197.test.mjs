// v5.198 bundle: ملياران ونصف/مليون ومئتان وخمسون ألفا/مئة وخمسة
// آلاف/مئة وواحد ألف/تسعمئة مليون/ثمان وثمانون/واحدة وعشرون Arabic,
// decryption/client/server/device/wallet/license/product/activation/
// registration _key, seed_phrase/mnemonic/magic_link, login/security/
// confirm/activation _code secrets (quality+transport, public_key
// innocent), mobileNumber/advertisingId/biometricData/
// preciseLocation/wifiSsid/cookieId redactDeep (swiftCode innocent),
// حكماء/مكاتب/شوارع/خضروات/أطعمة/أولاد/أسقف search
// (hybrid+studio+wb), click-to-add/tap-here/wip/to-do/tbd/todo/
// اضغط هنا/قيد الإضافة/يضاف لاحقًا placeholders (studio+bridge),
// hpp/zsh/fish/rmd source kinds, character/byte/mark/round cite
// labels, sickness/notifications/friends/commute/blackout/money/
// exams/deadline/shift/ramadan/تشتيت/مواصلات/أرق/صيام causes,
// wavering/torn/conflicted/شاك/ثقة معدومة/احتمال بسيط confidence,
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

test('short: Arabic ملياران ونصف/مليون ومئتان وخمسون ألفا', () => {
  for (const [a, s] of [['2500000000', 'ملياران ونصف'],
    ['1250000', 'مليون ومئتان وخمسون ألفا'],
    ['1250000', 'مليون ومئتان وخمسون ألف'],
    ['105000', 'مئة وخمسة آلاف'], ['105000', 'مائة وخمسة آلاف'],
    ['101000', 'مئة وواحد ألف'],
    ['100500000', 'مئة مليون وخمسمئة ألف'],
    ['1100000000', 'مليار ومئة مليون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('2500000000', 'ملياران'), false);
});

test('short: Arabic تسعمئة مليون/ثمان وثمانون/واحدة وعشرون', () => {
  for (const [a, s] of [['900000000', 'تسعمئة مليون'],
    ['900000000', 'تسعمائة مليون'], ['88', 'ثمان وثمانون'],
    ['88', 'ثمانية وثمانون'], ['21', 'واحدة وعشرون'],
    ['21', 'إحدى وعشرون'], ['45', 'خمس وأربعون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('5', 'خمس'), false); // bare feminine, by design
  assert.equal(short('mom', 'mum'), false); // distinct words, by design
});

test('secrets: decryption/client/server/device/wallet _key (Q+T)', () => {
  for (const k of ['decryption_key', 'client_key', 'server_key',
    'device_key', 'wallet_key', 'license_key', 'product_key',
    'activation_key', 'registration_key', 'decryption-key']) {
    assert.ok(!Q.redactSecrets(k + ' abc123').includes('abc123'), 'Q ' + k);
    assert.ok(!T.redact(k + ' abc123').includes('abc123'), 'T ' + k);
  }
});

test('secrets: seed_phrase/mnemonic/magic_link + login/security _code', () => {
  for (const k of ['seed_phrase', 'mnemonic', 'magic_link',
    'login_code', 'security_code', 'confirm_code', 'activation_code',
    'login-code']) {
    assert.ok(!Q.redactSecrets(k + ': abc123').includes('abc123'), 'Q ' + k);
    assert.ok(!T.redact(k + ': abc123').includes('abc123'), 'T ' + k);
  }
  for (const s of ['public_key abc123', 'decryption_key rotated',
    'client_key expired', 'seed_phrase required', 'mnemonic invalid',
    'magic_link expired', 'login_code required', 'license_key expired',
    'product_key invalid', 'api_key required']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: mobileNumber/advertisingId/biometricData/cookieId dropped', () => {
  const fields = ['mobileNumber', 'advertisingId',
    'biometricData', 'preciseLocation', 'wifiSsid', 'cookieId'];
  const obj = { courseId: 1, title: 'x', location: 'loc',
    history: 'h', simCard: 's', swiftCode: 'DEUTDEFF', swift: 'y',
    latitude: 1, accountId: 3, grace: 1, deviceId: 'd' };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['courseId', 'title', 'location', 'history',
    'simCard', 'swiftCode', 'swift', 'latitude', 'accountId', 'grace', 'deviceId'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: حكماء/مكاتب/شوارع/خضروات/أطعمة/أولاد/أسقف (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['حكماء', 'الحكيم'], ['مكاتب', 'المكتب'],
    ['شوارع', 'الشارع'], ['خضروات', 'الخضار'], ['أطعمة', 'الطعام'],
    ['أولاد', 'الولد'], ['أسقف', 'السقف'], ['أهداف', 'الهدف'],
    ['ألسنة', 'اللسان']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: click-to-add/tap-here/wip/to-do (studio+bridge)', () => {
  for (const s of ['click to add', 'tap here', 'press here',
    'add here', 'enter here', 'wip', 'to do', 'tbd', 'todo',
    'اضغط هنا', 'انقر هنا', 'قيد الإضافة', 'قيد الاضافة',
    'يضاف لاحقا', 'يضاف لاحقًا', 'tap to add', 'N/A']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['click to add a note', 'tap here to open the diagram',
    'add here the value of x', 'enter here the ward', 'to do list',
    'todo list', 'اضغط هنا لفتح الشكل', 'يضاف لاحقا إلى القائمة',
    'empty stomach', 'draft of the chapter', 'add text to the diagram'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: hpp/zsh/fish/rmd kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['hpp', 'zsh', 'fish', 'rmd', 'asciidoc', 'bat']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.hpp' }).kind, 'pdf');
  assert.equal(S.normalizeSource({ url: 'https://youtu.be/abc', title: 'Lecture', text: 'hello' }).kind, 'video');
  for (const e of ['zip', 'wasm', 'exe', 'torrent'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: character/byte/mark/round labels', () => {
  const cases = { character: 'حرف 3', byte: 'بايت 3', mark: 'علامة 3',
    round: 'جولة 3', percent: 'نسبة مئوية 3', glucose: 'جلوكوز 3',
    editor: 'محرر 3', pages: 'صفحات 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { byte: 0 } }), '');
  assert.equal(D.citeLabel({ locator: { round: 0 } }), '');
});

test('normalizeCause: sickness/notifications/friends/commute life', () => {
  for (const c of ['sickness', 'notifications', 'social', 'friends',
    'children', 'baby', 'commute', 'blackout', 'no internet',
    'slow internet', 'money', 'finances', 'exams', 'deadline',
    'shift', 'night shift', 'ramadan', 'fasting', 'pain', 'family'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  for (const c of ['reading', 'قراءة', 'misread'])
    assert.equal(D.normalizeCause(c), 'interpretation', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('forgot'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
});

test('normalizeCause: تشتيت/أصدقاء/مواصلات/أرق/قلة النوم/صيام', () => {
  for (const c of ['تشتيت', 'أصدقاء', 'أطفال', 'مواصلات', 'لا إنترنت',
    'مال', 'امتحانات', 'موعد نهائي', 'مناوبة', 'أرق', 'قلة النوم',
    'صيام', 'تأخير', 'عائلة', 'سفر'])
    assert.equal(D.normalizeCause(c), 'rush', c);
});

test('normalizeConfidence: wavering/torn/conflicted/شاك grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['wavering', 'torn', 'conflicted', 'شاك',
    'ثقة معدومة', 'أشك', 'عندي شك', 'احتمال بسيط', 'احتمال ضئيل',
    'skeptical', 'مشكك', 'unsure'])
    assert.equal(g(c), 'low', c);
  for (const c of ['almost certainly', 'certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
  for (const c of ['احتمال كبير', 'احتمال قوي', 'probably', 'maybe',
    'somewhat confident'])
    assert.equal(g(c), 'mid', c);
});

test('version 5.198 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.201');
  assert.equal(T.version, '5.201');
  assert.ok(idx.includes("APP_VERSION = '5.201'"));
  assert.ok(sw.includes('apex-27-v5.201'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.201'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
