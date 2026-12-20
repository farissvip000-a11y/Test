// v5.198 bundle: specialise/categorise/ardour/sceptical British,
// خمسة أرباع/نصف مليون/ثلاثة فاصلة خمسة/مئة واثنا عشر Arabic
// numbers, كلمة التحقق/كلمة السر المؤقتة/توكن/verification-code/
// seed-phrase/otp/bare-password secrets (quality+transport) +
// innocent رمز الأمان مهم, bloodType/diagnosis/salary/studentId
// fields in redactDeep, مدارس/صيادلة/نوافذ/سفن search
// (hybrid+studio+wb), add-title/heading-here/النقطة الأولى
// placeholders (studio+bridge) + innocent TODO list/عنوان هنا
// واضح/xxx chromosome, woff/scss/vue/php/mgz source kinds,
// formula/epiphysis/systole/stem cite labels, عطش/ضوضاء/noise/
// skipped causes, خايف/بالحظ/super-sure/50-50 confidence,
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

test('short: specialise/categorise/ardour/sceptical fold', () => {
  for (const [a, s] of [['specialize', 'specialise'],
    ['categorize', 'categorise'], ['legalize', 'legalise'],
    ['materialize', 'materialise'], ['mobilize', 'mobilise'],
    ['criticized', 'criticised'], ['summarized', 'summarised'],
    ['minimized', 'minimised'], ['categorized', 'categorised'],
    ['legalized', 'legalised'], ['materialized', 'materialised'],
    ['mobilized', 'mobilised'], ['summarizing', 'summarising'],
    ['criticizing', 'criticising'], ['ardor', 'ardour'],
    ['savior', 'saviour'], ['skeptical', 'sceptical']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('specialize', 'specialisex'), false);
});

test('short: Arabic أرباع/نصف مليون/فاصلة/مئة واثنا عشر', () => {
  for (const [a, s] of [['1.25', 'خمسة أرباع'], ['2', 'ستة أثلاث'],
    ['1', 'ثلاثة أثلاث'], ['500000', 'نصف مليون'],
    ['250000', 'ربع مليون'], ['500', 'نصف ألف'], ['250', 'ربع ألف'],
    ['3.5', 'ثلاثة فاصلة خمسة'], ['3.25', 'ثلاثة فاصلة خمسة وعشرون'],
    ['112', 'مئة واثنا عشر'], ['111', 'مئة وأحد عشر'],
    ['1012', 'ألف واثنا عشر'], ['12', 'اثنا عشر'],
    ['2000', 'ألفان'], ['-3', 'ناقص ثلاثة'],
    ['50%', 'خمسون بالمئة'], ['1%', 'واحد بالمئة']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('0.5', 'خمسون بالمئة'), false); // بالمئة is %, not fraction
  assert.equal(short('0.75', 'ثلاثة على أربعة'), false); // على ambiguous, prior decision
});

test('secrets: كلمة التحقق/توكن/verification code/seed phrase (Q+T)', () => {
  for (const s of ['كلمة التحقق abc123', 'كلمة السر المؤقتة abc123',
    'رمز OTP abc123', 'كود OTP abc123', 'توكن abc123',
    'verification code abc123', 'security code abc123',
    'one-time code abc123', 'seed phrase abc123',
    'recovery phrase abc123', 'otp abc123', 'password abc123',
    'secret abc123', 'token abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
  for (const s of ['رمز الأمان مهم', 'كلمة التحقق قصيرة',
    'verification code expired', 'security code required',
    'seed phrase is important', 'password required',
    'secret is rotated', 'token expired', 'توكن الدخول منتهي']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: bloodType/diagnosis/salary/studentId dropped', () => {
  const fields = ['bloodType', 'diagnosis', 'prescription', 'salary',
    'cardExpiry', 'motherMaidenName', 'placeOfBirth',
    'nationality', 'religion', 'maritalStatus', 'emergencyContact',
    'insuranceNumber', 'policyNumber', 'studentId', 'employeeId',
    'serialNumber', 'imsi', 'iccid', 'walletAddress', 'bloodPressure',
    'medicalHistory', 'allergies', 'nextOfKin', 'guardianName',
    'taxNumber', 'vatNumber', 'driverLicense', 'branchCode',
    'creditScore', 'annualIncome', 'monthlySalary', 'homePhone',
    'workPhone', 'personalEmail', 'workEmail', 'spouseName',
    'childrenNames'];
  const obj = { courseId: 1, lessonId: 2, questionId: 3, deckId: 4,
    score: 5, grade: 'A', title: 'x', bankName: 'b', swiftCode: 'x',
    passportExpiryDate: '2030', visaExpiry: '2030' };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['courseId', 'lessonId', 'questionId', 'deckId',
    'score', 'grade', 'title', 'bankName', 'swiftCode', 'passportExpiryDate',
    'visaExpiry']) assert.ok(f in red, 'innocent ' + f);
});

test('search: مدارس/صيادلة/نوافذ/سفن plurals (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['مدارس', 'المدرسة'], ['صيادلة', 'الصيدلي'],
    ['أساتذة', 'الأستاذ'], ['تلاميذ', 'التلميذ'], ['زملاء', 'الزميل'],
    ['أصدقاء', 'الصديق'], ['أبناء', 'الابن'], ['بنات', 'البنت'],
    ['نساء', 'المرأة'], ['رجال', 'الرجل'], ['أطفال', 'الطفل'],
    ['علماء', 'العالم'], ['أدباء', 'الأديب'], ['شعراء', 'الشاعر'],
    ['إخوة', 'الأخ'], ['شيوخ', 'الشيخ'], ['قرّاء', 'القارئ'],
    ['مصاعد', 'المصعد'], ['نوافذ', 'النافذة'], ['مفاتيح', 'المفتاح'],
    ['أقفال', 'القفل'], ['حقائب', 'الحقيبة'], ['أقلام', 'القلم'],
    ['دفاتر', 'الدفتر'], ['كراسي', 'الكرسي'], ['وسائد', 'الوسادة'],
    ['أغطية', 'الغطاء'], ['أحذية', 'الحذاء'], ['هواتف', 'الهاتف'],
    ['حواسيب', 'الحاسوب'], ['أزرار', 'الزر'], ['أسلاك', 'السلك'],
    ['مصابيح', 'المصباح'], ['مراوح', 'المروحة'], ['سلالم', 'السلم'],
    ['سفن', 'السفينة'], ['جسور', 'الجسر'], ['أنهار', 'النهر'],
    ['جبال', 'الجبل'], ['وديان', 'الوادي'], ['صحاري', 'الصحراء'],
    ['حدائق', 'الحديقة'], ['أشجار', 'الشجرة'], ['ورود', 'الوردة'],
    ['فواكه', 'الفاكهة'], ['ثياب', 'الثوب'], ['ملابس', 'الملبس']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: add title/heading here/النقطة الأولى (studio+bridge)', () => {
  for (const s of ['click to add title',
    'click to add text', 'heading here', 'sample title',
    'placeholder', '???', 'أدخل العنوان', 'مثال هنا',
    'النقطة الأولى', 'النقطة الثانية', 'نص افتراضي',
    'عنوان افتراضي']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['TODO list is useful', 'عنوان هنا واضح',
    'اكتب هنا اسمك', 'نص تجريبي ناجح',
    'lorem ipsum is placeholder text', 'xxx chromosome',
    'محتوى هنا غني', 'your text here is clear',
    'add title', 'add title attribute to the element', 'sample title analysis',
    'النقطة الأولى مهمة', 'مثال هنا واضح'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: woff/scss/vue/php/mgz kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['woff', 'woff2', 'ttf', 'otf', 'eot', 'less',
    'scss', 'sass', 'vue', 'jsx', 'tsx', 'php', 'rb', 'go', 'rs',
    'java', 'c', 'cpp', 'h', 'swift', 'kt', 'scala', 'pl', 'lua',
    'cs', 'asp', 'aspx', 'jsp', 'erb', 'ejs', 'hbs', 'twig',
    'jinja']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  for (const e of ['mgz', 'czi', 'lif', 'nd2', 'svs'])
    assert.equal(kind('f.' + e).kind, 'image', e);
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.woff' }).kind, 'pdf');
  for (const e of ['zip', 'wasm', 'exe', 'tar', 'gz', 'bin', 'dat'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: formula/epiphysis/systole/stem labels', () => {
  const cases = { formula: 'صيغة 3', title: 'عنوان 3',
    legend: 'مفتاح الشكل 3', axis: 'محور 3', epiphysis: 'مشاشة 3',
    diaphysis: 'جسم العظم 3', metaphysis: 'كردوس 3',
    periosteum: 'سمحاق 3', endosteum: 'بطانة العظم 3',
    marrow: 'نخاع 3', synovium: 'غشاء زليلي 3', disc: 'قرص 3',
    systole: 'انقباض 3', diastole: 'انبساط 3', breath: 'نفس 3',
    heartbeat: 'نبضة قلب 3', cycle: 'دورة 3',
    subtopic: 'موضوع فرعي 3', concept: 'مفهوم 3', rule: 'قاعدة 3',
    law: 'قانون 3', principle: 'مبدأ 3', theory: 'نظرية 3',
    hypothesis: 'فرضية 3', conclusion: 'خاتمة 3',
    discussion: 'مناقشة 3', method: 'طريقة 3', abstract: 'ملخص 3',
    introduction: 'مقدمة 3', summary: 'ملخص 3', review: 'مراجعة 3',
    scenario: 'سيناريو 3', vignette: 'حالة سريرية 3',
    stem: 'نص السؤال 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { page: 3 } }), 'صفحة 3');
  assert.equal(D.citeLabel({ locator: { formula: 0 } }), '');
});

test('normalizeCause: عطش/ضوضاء/noise/skipped grades', () => {
  for (const c of ['عطش', 'ضوضاء', 'إزعاج', 'مقاطعة', 'هاتف',
    'noise', 'interruption', 'phone', 'notification', 'hunger',
    'thirst', 'headache', 'illness', 'sick', 'مرض', 'ألم', 'حمى',
    'دوار', 'غثيان', 'إجهاد', 'skipped', 'تخطيت', 'تركت السؤال',
    'إشعارات', 'انقطاع الكهرباء', 'power cut', 'internet',
    'الإنترنت', 'زحمة', 'ازدحام', 'crowd', 'heat', 'حر', 'برد',
    'cold', 'نوم', 'confusion'])
    assert.equal(D.normalizeCause(c), c === 'confusion' ? 'understanding' : 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
});

test('normalizeConfidence: خايف/بالحظ/super sure/50-50 grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['خايف', 'قلق', 'بالحظ', 'حظ', 'عشوائيا',
    'ما عندي فكرة', 'لا فكرة', 'no idea at all', 'extremely unsure',
    'quite unsure', 'a little unsure', 'ثقة قليلة', 'ثقة ضعيفة',
    'ما واثق', 'unsure'])
    assert.equal(g(c), 'low', c);
  for (const c of ['super sure', 'really sure', 'ثقة كبيرة',
    'ثقة قوية', 'certain'])
    assert.equal(g(c), 'high', c);
  assert.equal(g('50/50'), 'mid'); // idiom, was 100/high
  assert.equal(g('fifty fifty'), 'mid');
  assert.equal(g('maybe'), 'mid'); // by design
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
