// v5.193 bundle: British -lling/-lled/-ller/-lment, Arabic عشرون
// ألفا/أحد عشر ألفا/تريليون/مليون ونصف, كلمه المرور/رقم سري/auth-code/
// recovery-phrase secrets (quality+transport) + innocent رمز التحقق
// انتهى, authCode/passphrase fields in redactDeep, أجوبة/دروس/كتب/
// مرضى search (hybrid+studio+wb), النص هنا/title-goes-here/[title]
// placeholders (studio+bridge), markdown/arrow/h5 source kinds,
// photo/ward/organ/nerve cite labels, التبس/غامض/لم يكف الوقت
// causes, completely-certain/wild-guess confidence,
// &nsubseteq;/&frac13;/&sub1; entities, version/boot.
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

test('short: British -lling/-lled/-ller/-lment fold', () => {
  for (const [a, s] of [['modeling', 'modelling'], ['fueling', 'fuelling'],
    ['canceling', 'cancelling'], ['signaling', 'signalling'],
    ['equaling', 'equalling'], ['leveling', 'levelling'],
    ['reveling', 'revelling'], ['grueling', 'gruelling'],
    ['quarreling', 'quarrelling'], ['shoveling', 'shovelling'],
    ['tunneling', 'tunnelling'], ['channeling', 'channelling'],
    ['paneling', 'panelling'], ['penciling', 'pencilling'],
    ['totaling', 'totalling'], ['marshaling', 'marshalling'],
    ['dialing', 'dialling'], ['signaled', 'signalled'],
    ['equaled', 'equalled'], ['leveled', 'levelled'],
    ['quarreled', 'quarrelled'], ['shoveled', 'shovelled'],
    ['tunneled', 'tunnelled'], ['channeled', 'channelled'],
    ['paneled', 'panelled'], ['penciled', 'pencilled'],
    ['totaled', 'totalled'], ['marshaled', 'marshalled'],
    ['dialed', 'dialled'], ['counseled', 'counselled'],
    ['modeler', 'modeller'], ['canceler', 'canceller'],
    ['signaler', 'signaller'], ['fueler', 'fueller'],
    ['enrollment', 'enrolment'], ['fulfillment', 'fulfilment'],
    ['installment', 'instalment'], ['willfulness', 'wilfulness'],
    ['skillfully', 'skilfully']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('modeling', 'modellingx'), false);
  assert.equal(short('installment', 'instalments'), false);
});

test('short: Arabic عشرون ألفا/أحد عشر ألفا/تريليون/مليون ونصف', () => {
  for (const [a, s] of [['2000', 'ألفا'], ['2000', 'ألفان'],
    ['20000', 'عشرون ألفا'], ['20000', 'عشرين ألف'],
    ['40000', 'أربعون ألفا'], ['50000', 'خمسون ألفا'],
    ['30000000', 'ثلاثون مليونا'], ['20000000000', 'عشرون مليارا'],
    ['11000', 'أحد عشر ألفا'], ['12000', 'اثنا عشر ألفا'],
    ['15000', 'خمسة عشر ألفا'], ['99000', 'تسعة وتسعون ألفا'],
    ['250000', 'مئتان وخمسون ألفا'], ['1500000', 'مليون ونصف'],
    ['2500000', 'مليونان ونصف'], ['200', 'مئتا'],
    ['1000000000000', 'تريليون'], ['2000000000000', 'تريليونان'],
    ['3000000000000', 'ثلاثة تريليونات'],
    ['100000000000', 'مئة مليار'], ['200000000000', 'مئتا مليار'],
    ['500000000', 'خمسمئة مليون'], ['200000000', 'مئتا مليون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('20000', 'ثلاثون ألفا'), false);
  assert.equal(short('11000', 'أحد عشر مليونا'), false);
});

test('secrets: كلمه المرور/رقم سري/auth-code/recovery (Q+T)', () => {
  for (const [s, leak] of [['كلمه المرور abc123', 'abc123'],
    ['رقم سري 1234', '1234'], ['مفتاح سري abc123', 'abc123'],
    ['auth code abc123', 'abc123'], ['reset code abc123', 'abc123'],
    ['recovery phrase alpha bravo charlie', 'bravo']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  for (const s of ['رمز التحقق انتهى', 'كلمه المرور قصيرة',
    'رقم سري قصير', 'auth code expired', 'recovery phrase safety',
    'seed phrase explained']) {
    assert.equal(Q.redactSecrets(s), s, 'Q ' + s);
    assert.equal(T.redact(s), s, 'T ' + s);
  }
  const deep = Q.redactDeep({ authCode: 'x', loginCode: 'x',
    confirmationCode: 'x', activationCode: 'x', licenseKey: 'x',
    passphrase: 'x', recoveryKey: 'x', backupKey: 'x', seedWords: 'x',
    mnemonicWords: 'x', secretAnswer: 'x', csrf: 'x', xsrf: 'x',
    sessionKey: 'x', databaseUrl: 'x', connectionString: 'x',
    privatePhrase: 'x', recoveryPhrase: 'x', backupPhrase: 'x',
    secretPhrase: 'x', tokenCount: 5, codeCount: 3, keyCount: 2,
    secretary: 'sara', author: 'a', passRate: 90, keyboard: 'k' });
  assert.deepEqual(deep, { tokenCount: 5, codeCount: 3, keyCount: 2,
    secretary: 'sara', author: 'a', passRate: 90, keyboard: 'k' });
});

test('search أجوبة/دروس/كتب/مرضى: hybrid + studio + wb', () => {
  for (const [pl, sg] of [['أجوبة', 'الجواب'], ['دروس', 'الدرس'],
    ['كتب', 'الكتاب'], ['رسوم', 'الرسم'], ['أمثلة', 'المثال'],
    ['مرضى', 'المريض'], ['طلاب', 'الطالب'], ['سنوات', 'سنة'],
    ['أيام', 'اليوم'], ['دقائق', 'الدقيقة'], ['ثواني', 'الثانية'],
    ['أقسام', 'القسم'], ['أجزاء', 'الجزء'], ['أطباء', 'الطبيب']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'دروس').length, 0);
});

test('placeholders: النص هنا/title-goes-here/[title] (studio+bridge)', () => {
  for (const s of ['النص هنا', 'المحتوى يأتي هنا', 'title goes here',
    'text goes here', 'content goes here', 'enter text',
    'add text here', 'عنوان تجريبي', '[title]', 'TODO']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['insert text into the cell',
    'enter name of the patient', 'type here is a verb',
    'صورة هنا تظهر القلب', 'add text here to label the diagram',
    'النص هنا يوضح الفكرة', 'add title', 'your name'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
  assert.equal(B.validateGeminiOutput('todo list for today: review the heart').ok, true);
});

test('normalizeSource: markdown/arrow/h5 kinds, explicit wins', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['markdown', 'arrow', 'feather', 'h5', 'mat', 'sav', 'dta', 'por',
    'sas7bdat', 'pst', 'db']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.markdown' }).kind, 'pdf');
  assert.ok(kind('f.zip').warnings.some((w) => w.code === 'unknown_kind_defaulted')); // zip stays unknown by design
});

test('citeLabel: photo/ward/organ/nerve labels', () => {
  const cases = { photo: 'صورة 3', endnote: 'حاشية أخيرة 3',
    folder: 'مجلد 3', card: 'بطاقة 3', choice: 'اختيار 3',
    subject: 'مادة 3', course: 'مقرر 3', exam: 'امتحان 3',
    quiz: 'اختبار 3', patient: 'مريض 3', visit: 'زيارة 3',
    rotation: 'دورة سريرية 3', ward: 'عنبر 3', bed: 'سرير 3',
    room: 'غرفة 3', floor: 'طابق 3', building: 'مبنى 3',
    hospital: 'مستشفى 3', clinic: 'عيادة 3', lab: 'مختبر 3',
    result: 'نتيجة 3', value: 'قيمة 3', reading: 'قراءة 3',
    measurement: 'قياس 3', dose: 'جرعة 3', drug: 'دواء 3',
    organ: 'عضو 3', system: 'جهاز 3', region: 'منطقة 3',
    side: 'جهة 3', surface: 'سطح 3', border: 'حد 3', nerve: 'عصب 3',
    artery: 'شريان 3', vein: 'وريد 3', muscle: 'عضلة 3',
    bone: 'عظم 3', joint: 'مفصل 3', ligament: 'رباط 3',
    tendon: 'وتر 3', gland: 'غدة 3', duct: 'قناة 3', lobe: 'فص 3',
    segment: 'قطاع 3', layer: 'طبقة 3', membrane: 'غشاء 3',
    cavity: 'تجويف 3', opening: 'فتحة 3', canal: 'قناة 3',
    tract: 'مسلك 3', pathway: 'مسار 3', center: 'مركز 3',
    nucleus: 'نواة 3', cortex: 'قشرة 3', medulla: 'لب 3',
    ganglion: 'عقدة 3', plexus: 'ضفيرة 3', fascia: 'لفافة 3',
    septum: 'حاجز 3', valve: 'صمام 3', chamber: 'حجرة 3',
    atrium: 'أذين 3', ventricle: 'بطين 3', bronchus: 'قصبة 3',
    alveolus: 'حويصلة 3', nephron: 'نفرون 3', glomerulus: 'كبيبة 3',
    tubule: 'أنبوب 3', villus: 'زغابة 3', crypt: 'خبية 3',
    follicle: 'جريب 3', islet: 'جزيرة 3', acinus: 'عنبة 3',
    lobule: 'فصيص 3', sinus: 'جيب 3', fossa: 'حفرة 3',
    foramen: 'ثقبة 3', meatus: 'صماخ 3', hiatus: 'فرجة 3',
    sulcus: 'تلم 3', gyrus: 'تلفيف 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { date: '2026-12-20' } }), 'تاريخ 2026-12-20');
  assert.equal(D.citeLabel({ locator: { page: 3 } }), 'صفحة 3');
  assert.equal(D.citeLabel({ locator: { ward: 0 } }), '');
});

test('normalizeCause: التبس/غامض/لم يكف الوقت grades', () => {
  for (const c of ['التبس علي', 'تشابهت الخيارات', 'tricky option',
    'confused two', 'swapped', 'reversed', 'عكست', 'قلبت',
    'swapped sides', 'left right', 'يمين يسار'])
    assert.equal(D.normalizeCause(c), 'understanding', c);
  for (const c of ['ambiguous', 'غامض', 'صياغة غامضة', 'poorly worded',
    'خطأ في السؤال', 'wrong key', 'مفتاح خاطئ', 'misinterpreted',
    'قرأت خطأ'])
    assert.equal(D.normalizeCause(c), 'interpretation', c);
  for (const c of ['لم يكف الوقت', 'lost focus', 'فقدت التركيز',
    'changed answer', 'وحدات', 'decimal', 'فاصلة', 'إشارة'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
});

test('normalizeConfidence: completely-certain/wild-guess grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['completely certain', 'fully confident', 'positive'])
    assert.equal(g(c), 'high', c);
  for (const c of ['wild guess', 'slightly unsure', 'not very sure'])
    assert.equal(g(c), 'low', c);
  assert.equal(g('pretty sure'), 'mid'); // by design
  assert.equal(g('quite sure'), 'mid'); // by design
});

test('stripHtml: &nsubseteq;/&frac13;/&sub1; entities decode', () => {
  assert.equal(B.stripHtml('&nsubseteq;&nsupseteq;&subseteq;&supseteq;'), '⊈⊉⊆⊇');
  assert.equal(B.stripHtml('&NotLess;&NotGreater;&NotSubset;&NotSuperset;'), '≮≯⊄⊅');
  assert.equal(B.stripHtml('&preceq;&succeq;&nprec;&nsucc;'), '⪯⪰⊀⊁');
  assert.equal(B.stripHtml('&leq;&geq;&lll;&ggg;&lesssim;&gtrsim;'), '≤≥⋘⋙≲≳');
  assert.equal(B.stripHtml('&square;&bigstar;&natur;&checkmark;&ballotx;'), '□★♮✓✗');
  assert.equal(B.stripHtml('&lpar;x&rpar;&vert;y'), '(x)|y');
  assert.equal(B.stripHtml('&half;&frac13;&frac23;&frac18;&frac78;'), '½⅓⅔⅛⅞');
  assert.equal(B.stripHtml('H&sub2;O x&sup4;'), 'H₂O x⁴');
  assert.equal(B.stripHtml('a&VeryThinSpace;b'), 'a b');
  assert.equal(B.stripHtml('a&InvisibleComma;b'), 'ab');
  assert.equal(B.stripHtml('&mu;&Mu;&larr;&lArr;'), 'μΜ←⇐');
});

test('version 5.193 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.193');
  assert.equal(T.version, '5.193');
  assert.ok(idx.includes("APP_VERSION = '5.193'"));
  assert.ok(sw.includes('apex-27-v5.193'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.193'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
