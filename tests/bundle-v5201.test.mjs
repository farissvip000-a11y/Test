// v5.203 bundle: tens-thousands/millions + tail (عشرون ألفا ومئة،
// خمسة ملايين ومئة، مئتا ألف ومئة، خمسون وعشرة آلاف، ألفاً),
// pgp/recovery/deploy/consumer/stripe/gemini/aws/cert/hmac _key
// secrets (quality+transport, public_key/policy innocent),
// xrayResults/heartRate/dnaData/gpsHistory/contactList/taxRecords/
// cryptoWallet/privateKeys/securityAnswers/politicalViews/
// sleepData/deviceId/passwordHistory/diaryEntries redactDeep
// (documents/grades/examResults innocent), ثدييات/شعور/سحايا/
// وروك/ذقون/شرجيات/بواسير/فتوق/قروح/التواءات/ندوب/بثور/دمامل/
// ثآليل/فجوات/لوزات search (hybrid+studio+wb), قيد البناء/يتم
// الإعداد/سيتم البناء/غير متوفر بعد/صفحة فارغة/انتظر قليلا/جاري
// التحميل/please-wait/one-moment/hold-on/up-next/not-available-
// yet/being-created/under-review/come-back-later/closed-for-
// maintenance/page-not-found/no-results/no-data placeholders
// (studio+bridge, contextual innocent), cmd/styl/sbt/cabal/wat/
// ispc/vala/odin/hare/cljs/edn/lhs/sc/gvy/rakumod/pod6/nqp/ls/
// mts/jsonc/jsonl/ndjson/rdata/rds/sage/gap/do/ado source kinds,
// disease/doctor/exam/meeting/car/rain/urgent/إصابة/طبيب/امتحان/
// اجتماع/سيارة/مطر/عاجل causes, really-unsure/not-at-all-sure/
// extremely-uncertain/ambivalent/blind-guess/ثقتي معدومة/حيرة/
// غير مؤكد confidence, version/boot.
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

test('short: Arabic عشرون ألفا ومئة/خمسة، ثلاثون ألفا ومئتان', () => {
  for (const [a, s] of [['20100', 'عشرون ألفا ومئة'],
    ['20005', 'عشرون ألفا وخمسة'], ['30200', 'ثلاثون ألفا ومئتان'],
    ['25000', 'خمسة وعشرون ألفا'], ['20000', 'عشرون ألفا'],
    ['10100', 'عشرة آلاف ومئة']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('20100', 'عشرون ألفا'), false);
  assert.equal(short('5', 'خمس'), false); // bare feminine, by design
});

test('short: Arabic خمسة ملايين ومئة/عشرون مليونا ومئة', () => {
  for (const [a, s] of [['5000100', 'خمسة ملايين ومئة'],
    ['10000100', 'عشرة ملايين ومئة'],
    ['3000100', 'ثلاثة ملايين ومئة'],
    ['20000100', 'عشرون مليونا ومئة'],
    ['1000100', 'مليون ومئة']])
    assert.equal(short(a, s), true, a + '/' + s);
});

test('short: Arabic مئتا/خمسمئة ألف ومئة، مئتان ألفا، ألفاً', () => {
  for (const [a, s] of [['200100', 'مئتا ألف ومئة'],
    ['500100', 'خمسمئة ألف ومئة'], ['200000', 'مئتان ألفا'],
    ['1000', 'ألفاً'], ['1000000', 'مليوناً'],
    ['1000000000', 'ملياراً'], ['2000', 'ألفا']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('2000', 'ألفاً'), false);
});

test('short: Arabic reverse خمسون/مئة/مئتان وخمسون وعشرة آلاف', () => {
  for (const [a, s] of [['10050', 'خمسون وعشرة آلاف'],
    ['10100', 'مئة وعشرة آلاف'],
    ['10250', 'مئتان وخمسون وعشرة آلاف'],
    ['10005', 'خمسة وعشرة آلاف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('10050', 'خمسون وعشرة'), false);
});

test('secrets: pgp/recovery/deploy/consumer/stripe/gemini _key', () => {
  for (const k of ['pgp_key', 'recovery_key', 'backup_key',
    'deploy_key', 'release_key', 'consumer_key', 'merchant_key',
    'payment_key', 'stripe_key', 'gemini_key', 'openai_key',
    'supabase_key', 'firebase_key', 'aws_key', 'gcp_key',
    'azure_key', 'heroku_key', 'cert_key', 'tls_key', 'ssl_key',
    'hmac_key', 'nonce_key', 'iv_key', 'jwt_key', 'public_key']) {
    if (k === 'public_key') continue;
    assert.ok(!Q.redactSecrets(k + ' abc123').includes('abc123'), 'Q ' + k);
    assert.ok(!T.redact(k + ' abc123').includes('abc123'), 'T ' + k);
  }
  for (const s of ['public_key abc123', 'promo_code abc123',
    'recovery_key policy', 'gemini_key rotated',
    'deploy_key expired']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: xrayResults/heartRate/dnaData/gpsHistory dropped', () => {
  const obj = { title: 'x', documents: 'd', grades: 'g',
    examResults: 'e', deviceId: 'dev', tokenCount: 2, history: 'h', chat: 'c' };
  const fields = ['xrayResults', 'scanResults', 'heartRate',
    'therapyNotes', 'counselingNotes', 'dnaData', 'gpsHistory',
    'smsHistory', 'contactList', 'phoneNumbers', 'emailAddresses',
    'birthCertificate', 'marriageCertificate', 'taxRecords',
    'loanRecords', 'creditReport', 'debtRecords',
    'investmentRecords', 'stockPortfolio', 'cryptoWallet',
    'privateKeys', 'seedPhrases', 'recoveryCodes', 'backupCodes',
    'otpCodes', 'pinCodes', 'securityQuestions', 'securityAnswers',
    'politicalViews', 'fertilityData', 'menstrualData', 'sleepData',
    'stepCount', 'calories', 'nutritionData', 'workoutHistory',
    'trackingId', 'cookieData', 'authData',
    'passwordHistory', 'passwordHints', 'secretQuestions',
    'personalNotes', 'diaryEntries', 'journalEntries'];
  for (const f of fields) obj[f] = 'SECRETVAL';
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['title', 'documents', 'grades', 'examResults', 'deviceId',
    'tokenCount', 'history', 'chat'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: ثدييات/شعور/سحايا/وروك/ذقون (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['ثدييات', 'الثدي'], ['شعور', 'الشعر'],
    ['سحايا', 'السحاءة'], ['وروك', 'الورك'], ['ذقون', 'الذقن'],
    ['أسنان', 'السن'], ['مناطق', 'المنطقة']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('search: شرجيات/بواسير/فتوق/قروح/ندوب/ثآليل (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['شرجيات', 'الشرج'], ['بواسير', 'الباسور'],
    ['فتوق', 'الفتق'], ['قروح', 'القرحة'], ['التواءات', 'الالتواء'],
    ['ندوب', 'الندبة'], ['بثور', 'البثرة'], ['دمامل', 'الدمل'],
    ['ثآليل', 'الثؤلول'], ['فجوات', 'الفجوة'], ['لوزات', 'اللوزة']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
});

test('placeholders: قيد البناء/يتم الإعداد/غير متوفر بعد standalone', () => {
  for (const s of ['قيد البناء', 'يتم الإعداد', 'يتم البناء',
    'سيتم البناء', 'سيتم الإنشاء', 'سيتم التطوير', 'ستتم الإضافة',
    'سوف يتم الإعداد', 'لم يتم الإعداد بعد', 'غير متوفر بعد',
    'غير متاح بعد', 'لا يوجد شيء بعد', 'لا شيء هنا بعد',
    'صفحة فارغة', 'محتوى فارغ', 'بدون محتوى', 'انتظر قليلا',
    'انتظر قليلاً', 'لحظة من فضلك', 'جاري التحميل', 'يتم التحميل',
    'جار التحميل', 'قيد التحضير']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['يتم الإعداد للامتحان', 'سيتم البناء غدًا',
    'قيد المراجعة', 'صفحة فارغة من الكتاب'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('placeholders: please wait/one moment/under review/no data', () => {
  for (const s of ['please wait', 'wait a moment', 'one moment',
    'just a moment', 'hold on',
    'not available yet', 'being created', 'being made',
    'being updated', 'being revised', 'being reviewed',
    'under review', 'under revision', 'stay tuned for more',
    'check again later', 'try again later', 'come back later',
    'come back soon', 'visit again later', 'temporarily down',
    'temporarily closed', 'closed for maintenance',
    'down for maintenance', 'scheduled maintenance',
    'system maintenance', 'site maintenance', 'page not found',
    'not found', 'no results', 'no results found', 'nothing found',
    'nothing here', 'empty page', 'no data',
    'no data available', 'data not available',
    'information not available', 'full details soon',
    'stay tuned']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['please wait for the doctor',
    'under review by the committee',
    'no data available for surgery', 'coming up next',
    'blank page'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: cmd/styl/sbt/cabal/wat/vala/odin/cljs kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['cmd', 'styl', 'sbt', 'cabal', 'wat', 'ispc',
    'vala', 'odin', 'hare', 'cljs', 'cljc', 'edn', 'lhs', 'fsi',
    'sc', 'gvy', 'gy', 'gsh', 'lidr', 'lagda', 'ucf', 'qsf',
    'sdc', 'xdc', 'tk', 'rakumod', 'rakutest', 'pod6', 'pm6',
    'pl6', 'nqp', 'ls', 'jsonc', 'jsonl', 'ndjson',
    'rdata', 'rds', 'sce', 'sci', 'mac', 'sage', 'gap', 'sing',
    'do', 'ado', 'sps', 'gss', 'wf1', 'groovy']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.cmd' }).kind, 'pdf');
  assert.equal(kind('f.mts').kind, 'video'); // AVCHD, by design
  assert.equal(S.normalizeSource({ url: 'https://youtu.be/abc', title: 'Lecture', text: 'hello' }).kind, 'video');
  for (const e of ['zip', 'wasm', 'exe', 'torrent'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('normalizeCause: disease/doctor/exam/meeting/car/rain life', () => {
  for (const c of ['disease', 'flu', 'doctor', 'dentist', 'therapy',
    'medication', 'recovery', 'childbirth', 'toddler', 'kids',
    'parents', 'mother', 'father', 'wife', 'husband', 'partner',
    'friend', 'guests', 'visitors', 'party', 'birthday', 'trip',
    'flight', 'train', 'bus', 'meeting', 'project', 'exam', 'test',
    'assignment', 'homework', 'school', 'university', 'class',
    'lecture', 'lab', 'research', 'thesis', 'dissertation',
    'presentation', 'interview', 'application', 'documents',
    'paperwork', 'bank', 'groceries', 'laundry', 'dishes',
    'gardening', 'repairs', 'maintenance', 'packing', 'unpacking',
    'painting', 'furniture', 'car', 'vehicle', 'breakdown',
    'flat tire', 'battery', 'fuel', 'rain', 'storm', 'snow',
    'power outage', 'internet outage', 'computer', 'broken',
    'lost', 'stolen', 'alarm', 'traffic jam', 'urgent', 'fight',
    'nap', 'rest', 'relaxation', 'exercise', 'gym', 'sports',
    'running', 'swimming', 'yoga', 'meditation', 'prayer', 'eid',
    'christmas', 'new year', 'moving', 'emergency'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('forgot'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('reading'), 'interpretation');
});

test('normalizeCause: إصابة/طبيب/امتحان/اجتماع/سيارة/مطر/عاجل', () => {
  for (const c of ['إصابة', 'طبيب', 'أسنان', 'علاج', 'دواء',
    'عملية', 'ولادة', 'طفل', 'والد', 'والدة', 'زوجة', 'زوج',
    'صديق', 'ضيوف', 'حفلة', 'عيد ميلاد', 'إجازة', 'رحلة',
    'طائرة', 'قطار', 'شغل', 'اجتماع', 'موعد', 'مشروع', 'امتحان',
    'واجب', 'مدرسة', 'جامعة', 'محاضرة', 'بحث', 'مقابلة',
    'تأشيرة', 'جواز', 'أوراق', 'فواتير', 'إيجار', 'فلوس', 'دين',
    'بنك', 'تسوق', 'طبخ', 'تنظيف', 'غسيل', 'صحون', 'حديقة',
    'تصليح', 'صيانة', 'تعبئة', 'دهان', 'أثاث', 'سيارة', 'عطل',
    'بنزين', 'مطر', 'عاصفة', 'ثلج', 'كمبيوتر', 'تلفون', 'ضاع',
    'سرقة', 'منبه', 'إلغاء', 'تأجيل', 'عاجل', 'أزمة', 'خلاف',
    'شجار', 'راحة', 'رياضة', 'جيم', 'جري', 'سباحة', 'صلاة',
    'رمضان', 'عيد', 'عرس', 'طوارئ'])
    assert.equal(D.normalizeCause(c), 'rush', c);
});

test('normalizeConfidence: really unsure/ambivalent/حيرة grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['really unsure', 'not at all sure',
    'not quite sure', 'not totally sure', 'not fully certain',
    'not entirely certain', 'not completely certain',
    'extremely uncertain', 'rather uncertain', 'extremely doubtful',
    'very skeptical', 'very hesitant', 'ambivalent', 'undecided',
    'indecisive', 'blind guess', 'guesswork', 'not a clue',
    "haven't a clue", "don't have a clue", 'ثقتي معدومة',
    'مش عارفة', 'تخمين محض', 'مجرد تخمين', 'مجرد حدس', 'مجرد ظن',
    'شكوك', 'حيرة', 'حيران', 'ضايع', 'تايه', 'مش فاهم', 'مش فاهمة',
    'غير واضح', 'غير مؤكد', 'أشك كثيرا', 'أشك في ذلك',
    'احتمال صغير', 'فرصة ضعيفة', 'فرصة صغيرة', 'pretty unsure',
    "don't know"])
    assert.equal(g(c), 'low', c);
  for (const c of ['maybe', 'احتمال كبير', 'fairly sure',
    'أظن', 'probably', 'fifty fifty', 'coin flip'])
    assert.equal(g(c), 'mid', c);
  for (const c of ['certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
});

test('version 5.203 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.203');
  assert.equal(T.version, '5.203');
  assert.ok(idx.includes("APP_VERSION = '5.203'"));
  assert.ok(sw.includes('apex-27-v5.203'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.203'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
