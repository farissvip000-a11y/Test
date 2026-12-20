// v5.198 bundle: speciality/cauterise/anaesthetise, صفر/سالب/ثلثان/
// واحد وثلاثة أرباع/أحد عشر ألف, كود سري/كلمه السر/بطاقة ائتمان/
// secret-word secrets (quality+transport) + innocent مطلوب/passport
// is on, routingNumber/ssn/fingerprint fields in redactDeep,
// فصول/عناوين/أسابيع search (hybrid+studio+wb), headline-here/
// عنوان مؤقت placeholders (studio+bridge), sql/ts/sam source kinds,
// fig/journal/spleen/femur cite labels, conceptual/wording/arithmetic
// causes, يقين/doubt confidence, &shy;/&sun;/&aries; entities,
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

test('short: speciality/cauterise/anaesthetise fold', () => {
  for (const [a, s] of [['specialty', 'speciality'],
    ['specialties', 'specialities'], ['cauterize', 'cauterise'],
    ['cauterized', 'cauterised'], ['cauterizing', 'cauterising'],
    ['cauterization', 'cauterisation'], ['anesthetize', 'anaesthetise'],
    ['anesthetized', 'anaesthetised'], ['anesthetizing', 'anaesthetising'],
    ['anesthetization', 'anaesthetisation'], ['woolen', 'woollen'],
    ['focused', 'focussed'], ['focusing', 'focussing']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('specialty', 'specialityx'), false);
  assert.equal(short('mom', 'mum'), false); // distinct words, by design
});

test('short: Arabic صفر/سالب/ثلثان/وثلاثة أرباع/أحد عشر ألف', () => {
  for (const [a, s] of [['0', 'صفر'], ['-5', 'سالب خمسة'],
    ['-5', 'ناقص خمسة'], ['5', 'زائد خمسة'], ['0.6667', 'ثلثان'],
    ['0.4', 'خمسان'], ['1.75', 'واحد وثلاثة أرباع'],
    ['2.75', 'اثنان وثلاثة أرباع'], ['0.75', 'ثلاثة أرباع'],
    ['10.5', 'عشرة ونصف'], ['5.5', 'خمسة ونصف'], ['7.25', 'سبعة وربع'],
    ['11000', 'أحد عشر ألف'], ['12000', 'اثني عشر ألف'],
    ['12000', 'اثني عشر ألفا'], ['15000', 'خمسة عشر ألف'],
    ['19000', 'تسعة عشر ألف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('11000', 'أحد عشر مليونا'), false);
  assert.equal(short('0.2', 'خمس'), false); // خمس ambiguous (5 vs 1/5): unmapped
  assert.equal(short('0.1', 'عشر'), false); // عشر ambiguous (10 vs 1/10): unmapped
});

test('secrets: كود سري/كلمه السر/بطاقة ائتمان/secret word (Q+T)', () => {
  for (const [s, leak] of [['كود سري 1234', '1234'],
    ['كلمه السر abc123', 'abc123'], ['الكلمة السرية abc123', 'abc123'],
    ['مفتاح الدخول abc123', 'abc123'],
    ['بطاقة ائتمان 4111111111111111', '4111111111111111'],
    ['secret word abc123', 'abc123'], ['magic word abc123', 'abc123'],
    ['سر abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  for (const s of ['رمز الدخول مطلوب', 'رقم الهوية مطلوب',
    'passport number is on page 2', 'بطاقة ائتمان منتهية',
    'كود سري قصير', 'السر مهم', 'secret word concept']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: routingNumber/ssn/fingerprint fields dropped', () => {
  const fields = ['routingNumber', 'sortCode', 'taxId',
    'ssn', 'socialSecurity', 'driversLicense', 'biometric',
    'fingerprint', 'faceId', 'voicePrint'];
  const obj = { tokenCount: 5, secretary: 'x', keyboard: 'y',
    fingerprintCount: 2, taxRate: 3, swiftCode: 'x' };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['tokenCount', 'secretary', 'keyboard',
    'fingerprintCount', 'taxRate', 'swiftCode']) assert.ok(f in red, 'innocent ' + f);
});

test('search: فصول/عناوين/أسابيع/مراكز plurals (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['فصول', 'الفصل'], ['أبواب', 'الباب'],
    ['عناوين', 'العنوان'], ['وحدات', 'الوحدة'], ['أسابيع', 'الأسبوع'],
    ['شهور', 'الشهر'], ['ليالي', 'الليلة'], ['مرات', 'المرة'],
    ['أخطاء', 'الخطأ'], ['خصائص', 'الخاصية'], ['طرق', 'الطريقة'],
    ['وسائل', 'الوسيلة'], ['أدوات', 'الأداة'], ['مراكز', 'المركز'],
    ['أنابيب', 'الأنبوب'], ['فصوص', 'الفص']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: headline here/عنوان مؤقت/الشريحة (studio+bridge)', () => {
  for (const s of ['headline here', 'caption here', 'label here',
    'heading goes here', 'caption goes here', 'label goes here',
    'your headline here', 'insert heading here', 'dolor sit amet',
    'عنوان مؤقت', 'محتوى مؤقت', 'نص مؤقت', 'صورة مؤقتة', 'tba',
    'عنوان الشريحة', 'نص الشريحة', 'ضع وصفا هنا', 'شرح هنا',
    'ملاحظة هنا', 'note here', 'notes here', 'example here',
    'sample here']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['headline here is bold',
    'caption here describes the heart', 'label here marks the artery',
    'lorem ipsum is Latin', 'tba is an abbreviation',
    'عنوان الشريحة واضح', 'الوصف هنا دقيق', 'add heading', 'add title'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: sql/ts/sam kinds, explicit wins', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['sql', 'ts', 'css', 'sh', 'r', 'jl', 'graphql',
    'ass', 'lrc', 'sam', 'gff', 'bed', 'wig', 'bigwig', 'cram', 'tbi',
    'orc', 'proto', 'x3d', 'vrml', 'cdf', 'nc', 'grib', 'he5', 'root',
    'crai']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.sql' }).kind, 'pdf');
  for (const e of ['zip', 'wasm', 'exe', 'tar', 'gz'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: fig/journal/spleen/femur labels', () => {
  const cases = { fig: 'شكل 3', picture: 'صورة 3',
    illustration: 'رسم توضيحي 3', journal: 'مجلة 3', article: 'مقال 3',
    paper: 'ورقة بحثية 3', study: 'دراسة 3', trial: 'تجربة سريرية 3',
    guideline: 'دليل إرشادي 3', protocol: 'بروتوكول 3', age: 'العمر 3',
    weight: 'الوزن 3', height: 'الطول 3', bmi: 'مؤشر كتلة الجسم 3',
    temperature: 'الحرارة 3', pulse: 'النبض 3', pressure: 'الضغط 3',
    rate: 'المعدل 3', score: 'النتيجة 3', attempt: 'المحاولة 3',
    explanation: 'الشرح 3', tissue: 'نسيج 3', protein: 'بروتين 3',
    gene: 'جين 3', enzyme: 'إنزيم 3', hormone: 'هرمون 3',
    receptor: 'مستقبل 3', channel: 'قناة أيونية 3', pump: 'مضخة 3',
    vessel: 'وعاء 3', capillary: 'شعيرة 3', lymph: 'لمف 3',
    node: 'عقدة لمفية 3', spleen: 'طحال 3', liver: 'كبد 3',
    kidney: 'كلية 3', heart: 'قلب 3', lung: 'رئة 3', brain: 'دماغ 3',
    skin: 'جلد 3', eye: 'عين 3', ear: 'أذن 3', tooth: 'سن 3',
    rib: 'ضلع 3', vertebra: 'فقرة 3', skull: 'جمجمة 3',
    pelvis: 'حوض 3', femur: 'عظم الفخذ 3', tibia: 'ظنبوب 3',
    humerus: 'عضد 3', radius: 'كعبرة 3', ulna: 'زند 3',
    carpal: 'رسغي 3', tarsal: 'رصغي 3', phalanx: 'سلامية 3',
    metacarpal: 'مشط اليد 3', metatarsal: 'مشط القدم 3',
    clavicle: 'ترقوة 3', scapula: 'لوح الكتف 3', sternum: 'قص 3',
    sacrum: 'عجز 3', coccyx: 'عصعص 3', patella: 'رضفة 3',
    fibula: 'شظية 3', mandible: 'فك سفلي 3', maxilla: 'فك علوي 3',
    zygomatic: 'وجني 3', temporal: 'صدغي 3', parietal: 'جداري 3',
    frontal: 'جبهي 3', occipital: 'قذالي 3', sphenoid: 'وتدي 3',
    ethmoid: 'غربالي 3', lacrimal: 'دمعي 3', nasal: 'أنفي 3',
    vomer: 'ميكعة 3', palatine: 'حنكي 3', turbinate: 'محارة 3',
    hyoid: 'لامي 3', malleus: 'مطرقة 3', incus: 'سندان 3',
    stapes: 'ركاب 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { page: 3 } }), 'صفحة 3');
  assert.equal(D.citeLabel({ locator: { femur: 0 } }), '');
});

test('normalizeCause: conceptual/wording/arithmetic grades', () => {
  for (const c of ['conceptual', 'مفهوم'])
    assert.equal(D.normalizeCause(c), 'understanding', c);
  for (const c of ['قرأت السؤال غلط', 'فهمت السؤال غلط', 'wording',
    'صياغة', 'english'])
    assert.equal(D.normalizeCause(c), 'interpretation', c);
  for (const c of ['بدون تركيز', 'arithmetic', 'جمع', 'ضرب', 'قسمة',
    'unit conversion', 'اخترت بالغلط', 'clicked wrong', 'stress', 'وقت'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
});

test('normalizeConfidence: يقين/doubt grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['يقين', 'متيقن']) assert.equal(g(c), 'high', c);
  for (const c of ['متشكك', 'doubt']) assert.equal(g(c), 'low', c);
  assert.equal(g('maybe'), 'mid'); // by design
  assert.equal(g('pretty sure'), 'mid'); // by design
});

test('stripHtml: &shy;/&sun;/&aries;/&warning; entities decode', () => {
  assert.equal(B.stripHtml('a&shy;b'), 'ab');
  assert.equal(B.stripHtml('&sun;&cloud;&umbrella;&snowman;&comet;'), '☀☁☂☃☄');
  assert.equal(B.stripHtml('&aries;&taurus;&gemini;&cancer;&leo;&virgo;'), '♈♉♊♋♌♍');
  assert.equal(B.stripHtml('&libra;&scorpio;&sagittarius;&capricorn;&aquarius;&pisces;'), '♎♏♐♑♒♓');
  assert.equal(B.stripHtml('&spadesuit;&heartsuit;&diamondsuit;&clubsuit;'), '♠♥♦♣');
  assert.equal(B.stripHtml('&warning;&radioactive;&biohazard;&peace;&yinyang;'), '⚠☢☣☮☯');
  assert.equal(B.stripHtml('&wheelchair;&anchor;&swords;&scales;&alembic;&gear;&atom;&fleur;&caduceus;'), '♿⚓⚔⚖⚗⚙⚛⚜☤');
  assert.equal(B.stripHtml('&pencil;&scissors;&airplane;&envelope;'), '✎✂✈✉');
  assert.equal(B.stripHtml('&eighthnote;&musicalnote;&musicalnotes;'), '♪♩♫');
  assert.equal(B.stripHtml('&malt;&telrec;&sstarf;'), '✠⌕⋆');
  assert.equal(B.stripHtml('&mu;&Mu;&larr;&lArr;'), 'μΜ←⇐');
  assert.equal(B.stripHtml('&lt;tag&gt;'), '<tag>');
});

test('version 5.198 + boot gate <300KB raw and gzip', () => {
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
