// v5.198 bundle: apologised/memorised/immunised British,
// ثلاثة أنصاف/صفر فاصلة خمسة/مئة وخمسة عشر Arabic numbers,
// access/confirmation-code + cookie + كلمة المرور المؤقتة/رقم
// التحقق/رمز التفعيل secrets (quality+transport), height/age/
// phone/address/insuranceId fields in redactDeep, محامون/قضاة/
// وزراء/جنود search (hybrid+studio+wb), untitled/FIXME/أضف
// عنوانا placeholders (studio+bridge), cfg/mjs/cjs/json5 source
// kinds, subheading/map/symptom cite labels, كسول/نعسان/lazy
// causes, يقين كامل/بالصدفة/coin-flip confidence, version/boot.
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

test('short: apologised/memorised/immunised fold', () => {
  for (const [a, s] of [['apologized', 'apologised'],
    ['memorized', 'memorised'], ['immunized', 'immunised'],
    ['apologizing', 'apologising'], ['memorizing', 'memorising'],
    ['immunizing', 'immunising'], ['organize', 'organise'],
    ['specialize', 'specialise']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('apologize', 'apologisex'), false);
});

test('short: Arabic ثلاثة أنصاف/صفر فاصلة/مئة وخمسة عشر', () => {
  for (const [a, s] of [['1.5', 'ثلاثة أنصاف'], ['2.5', 'خمسة أنصاف'],
    ['2', 'أربعة أنصاف'], ['3.5', 'سبعة أنصاف'],
    ['0.5', 'صفر فاصلة خمسة'], ['0.25', 'صفر فاصلة خمسة وعشرون'],
    ['115', 'مئة وخمسة عشر'], ['113', 'مئة وثلاثة عشر'],
    ['119', 'مئة وتسعة عشر'], ['111', 'مئة وأحد عشر'],
    ['105', 'مئة وخمسة'], ['15', 'خمسة عشر'], ['1.25', 'خمسة أرباع']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('5', 'خمس'), false); // خمس is five, not a fifth
});

test('secrets: access/confirmation code + cookie + Arabic labels (Q+T)', () => {
  for (const s of ['access code abc123', 'confirmation code abc123',
    'cookie abc123', 'كلمة المرور المؤقتة abc123',
    'رقم التحقق abc123', 'رمز التفعيل abc123',
    'رمز الاستعادة abc123', 'verification code abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
  for (const s of ['access code expired', 'confirmation code required',
    'cookie policy 2024', 'cookie banner consent',
    'رمز التفعيل منتهي', 'رقم التحقق مطلوب', 'رمز الأمان مهم']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: height/age/phone/address/insuranceId dropped', () => {
  const fields = ['height', 'weight', 'bmi', 'gender', 'age',
    'birthDate', 'phone', 'mobile', 'address', 'city', 'country',
    'zipCode', 'postalCode', 'bloodGroup', 'chronicDiseases',
    'medications', 'surgeries', 'familyHistory', 'smokingStatus',
    'alcoholUse', 'pregnancyStatus', 'insuranceId', 'memberId',
    'userId', 'salaryBand', 'income', 'debt', 'loanAmount',
    'bankBalance', 'cardLast4', 'motherName', 'fatherName',
    'spouse', 'children', 'emergencyPhone', 'workAddress',
    'licenseNumber', 'plateNumber', 'vin',
    'deviceSerial', 'mac', 'uuid', 'fingerprintId'];
  const obj = { courseId: 1, lessonId: 2, score: 5, title: 'x',
    bankName: 'b', swiftCode: 'x', passportExpiryDate: '2030',
    latitude: 1, longitude: 2, accountId: 3, deviceId: 5,
    passportExpiry: '2030' };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['courseId', 'lessonId', 'score', 'title',
    'bankName', 'swiftCode', 'passportExpiryDate', 'latitude',
    'longitude', 'accountId', 'deviceId', 'passportExpiry'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: محامون/قضاة/وزراء/جنود plurals (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['محامون', 'المحامي'], ['قضاة', 'القاضي'],
    ['وزراء', 'الوزير'], ['رؤساء', 'الرئيس'], ['ملوك', 'الملك'],
    ['أمراء', 'الأمير'], ['جنود', 'الجندي'], ['ضباط', 'الضابط'],
    ['عمال', 'العامل'], ['تجار', 'التاجر'], ['فلاحون', 'الفلاح'],
    ['مدارس', 'المدرسة'], ['سفن', 'السفينة']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: untitled/FIXME/أضف عنوانا (studio+bridge)', () => {
  for (const s of ['click here to add title', 'double click to edit',
    'edit this text', 'FIXME', 'untitled', 'untitled slide',
    'new slide', 'slide title', '...', '---', '***',
    'أضف عنوانا', 'أضف نصا', 'اكتب العنوان', 'اكتب النص',
    'عنوان جديد', 'نص جديد', 'بدون عنوان', 'شريحة بدون عنوان']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['untitled analysis is clear', 'عنوان جديد مهم',
    'اكتب النص كاملا', '... ellipsis indicates omission',
    'FIXME list is useful', 'add heading', 'add title',
    'edit this text is a label', 'TODO list is useful'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: cfg/mjs/cjs/json5 kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['cfg', 'mjs', 'cjs', 'json5', 'woff', 'scss', 'php']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.mjs' }).kind, 'pdf');
  for (const e of ['zip', 'wasm', 'exe', 'tar', 'gz', 'bin', 'dat'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: subheading/map/symptom labels', () => {
  const cases = { subheading: 'عنوان فرعي 3', map: 'خريطة 3',
    vital: 'علامة حيوية 3', finding: 'موجودة 3', symptom: 'عرض 3',
    sign: 'علامة 3', diagnosis: 'تشخيص 3', treatment: 'علاج 3',
    mechanism: 'آلية 3', type: 'نوع 3', class: 'صنف 3',
    formula: 'صيغة 3', page: 'صفحة 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { subheading: 0 } }), '');
});

test('normalizeCause: كسول/نعسان/lazy + فهم/ترجمة خاطئة', () => {
  for (const c of ['كسول', 'كسل', 'نعسان', 'جعان', 'عطشان', 'مرهق',
    'مصدع', 'دوخة', 'قلقان', 'مشتت', 'سرحان', 'بطيء',
    'إشارة خاطئة', 'وحدة خاطئة', 'lazy', 'bored', 'hungry',
    'thirsty', 'exhausted', 'dizzy', 'stressed', 'nervous',
    'daydreaming', 'slow', 'too slow', 'عطش', 'noise'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('فهم خاطئ'), 'understanding');
  assert.equal(D.normalizeCause('ترجمة خاطئة'), 'interpretation');
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
});

test('normalizeConfidence: يقين كامل/بالصدفة/coin flip grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['متأكد مرة', 'يقين كامل', 'متيقن تماما', 'certain'])
    assert.equal(g(c), 'high', c);
  for (const c of ['غير متأكد أبدا', 'ما عندي أي فكرة', 'تخمين كامل',
    'بالصدفة', 'zero idea', 'total guess', 'pure luck',
    'not really sure', 'barely sure', 'unsure'])
    assert.equal(g(c), 'low', c);
  for (const c of ['coin flip', 'غالبا', 'على الأرجح', '50/50', 'maybe'])
    assert.equal(g(c), 'mid', c);
});

test('version 5.198 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.198');
  assert.equal(T.version, '5.198');
  assert.ok(idx.includes("APP_VERSION = '5.198'"));
  assert.ok(sw.includes('apex-27-v5.198'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.198'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
