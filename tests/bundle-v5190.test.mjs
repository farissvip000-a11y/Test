// v5.198 bundle: itemise/marginalise/colours British, ثلاثة أخماس/
// واحد وثلث/أحد عشر ونصف/سالب مائة/مائة ألف Arabic numbers,
// كلمة دخول/عبارة سرية/رقم الآيبان/pass-phrase secrets (quality+
// transport) + innocent secret-is-rotated, dateOfBirth/patientId/
// imei fields in redactDeep, أسماء/تمارين/مواضيع search
// (hybrid+studio+wb), text-here/عنوان فرعي placeholders
// (studio+bridge) + innocent title-here-is, fa/mol/gff3/onnx/
// safetensors source kinds, sentence/cartilage/condyle/thalamus
// cite labels, نوم/ملل/confusion/فخ causes, certainty/guess
// confidence, &heart;/&lock;/&exists; entities, version/boot.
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

test('short: itemise/marginalise/privatisation fold', () => {
  for (const [a, s] of [['itemize', 'itemise'], ['digitize', 'digitise'],
    ['digitization', 'digitisation'], ['plagiarize', 'plagiarise'],
    ['plagiarized', 'plagiarised'], ['vandalize', 'vandalise'],
    ['marginalize', 'marginalise'], ['marginalized', 'marginalised'],
    ['marginalization', 'marginalisation'], ['internalize', 'internalise'],
    ['rationalize', 'rationalise'], ['nationalize', 'nationalise'],
    ['privatize', 'privatise'], ['privatization', 'privatisation'],
    ['modernize', 'modernise'], ['modernization', 'modernisation'],
    ['urbanize', 'urbanise'], ['urbanization', 'urbanisation'],
    ['globalize', 'globalise'], ['globalization', 'globalisation'],
    ['mechanize', 'mechanise'], ['colonize', 'colonise'],
    ['colonization', 'colonisation'], ['civilize', 'civilise'],
    ['civilization', 'civilisation'], ['hypnotize', 'hypnotise'],
    ['magnetize', 'magnetise'], ['pulverize', 'pulverise'],
    ['epitomize', 'epitomise'], ['jeopardize', 'jeopardise'],
    ['sterilized', 'sterilised']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('itemize', 'itemisex'), false);
});

test('short: colours/honoured/anaemic/instil fold', () => {
  for (const [a, s] of [['favored', 'favoured'], ['honored', 'honoured'],
    ['honors', 'honours'], ['colors', 'colours'], ['flavors', 'flavours'],
    ['behaviors', 'behaviours'], ['neighbors', 'neighbours'],
    ['labors', 'labours'], ['harbors', 'harbours'],
    ['endeavors', 'endeavours'], ['rumors', 'rumours'],
    ['vapors', 'vapours'], ['humors', 'humours'], ['anemic', 'anaemic'],
    ['amebic', 'amoebic'], ['hematoma', 'haematoma'],
    ['instill', 'instil'], ['distill', 'distil'], ['appall', 'appal'],
    ['enthrall', 'enthral']])
    assert.equal(short(a, s), true, a + '/' + s);
});

test('short: Arabic أخماس/وثلث/ونصف/سالب مائة/مائة ألف', () => {
  for (const [a, s] of [['0.6', 'ثلاثة أخماس'], ['0.8', 'أربعة أخماس'],
    ['0.8333', 'خمسة أسداس'], ['0.875', 'سبعة أثمان'],
    ['0.625', 'خمسة أثمان'], ['0.375', 'ثلاثة أثمان'],
    ['0.9', 'تسعة أعشار'], ['0.7', 'سبعة أعشار'], ['0.3', 'ثلاثة أعشار'],
    ['0.1667', 'سدس'], ['0.125', 'ثمن'], ['1', 'نصفان'],
    ['0.5', 'ربعان'], ['0.3333', 'سدسان'], ['0.25', 'ثمنان'],
    ['1.3333', 'واحد وثلث'], ['2.3333', 'اثنان وثلث'],
    ['1.6667', 'واحد وثلثان'], ['2.6667', 'اثنان وثلثان'],
    ['11.5', 'أحد عشر ونصف'], ['12.5', 'اثني عشر ونصف'],
    ['15.5', 'خمسة عشر ونصف'], ['20.5', 'عشرون ونصف'],
    ['30.5', 'ثلاثون ونصف'], ['100.5', 'مائة ونصف'],
    ['11.25', 'أحد عشر وربع'], ['20.25', 'عشرون وربع'],
    ['-100', 'سالب مائة'], ['-10', 'ناقص عشرة'], ['-0.5', 'سالب نصف'],
    ['100000', 'مائة ألف'], ['100000000', 'مائة مليون'],
    ['300000', 'ثلاثمائة ألف'], ['500000', 'خمسمائة ألف'],
    ['11000000', 'أحد عشر مليونا'], ['11000', 'أحد عشر ألف']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('11000', 'أحد عشر مليونا'), false);
  assert.equal(short('0.1429', 'سبع'), false); // سبع ambiguous (7 vs 1/7)
  assert.equal(short('0.2', 'خمس'), false); // خمس ambiguous, by design
  assert.equal(short('5', '-5'), false); // sign still counts
});

test('secrets: كلمة دخول/عبارة سرية/الآيبان/pass phrase (Q+T)', () => {
  for (const [s, leak] of [['كلمة دخول abc123', 'abc123'],
    ['كلمة الدخول abc123', 'abc123'], ['كلمة عبور abc123', 'abc123'],
    ['كلمة العبور abc123', 'abc123'], ['عبارة سرية abc123', 'abc123'],
    ['العبارة السرية abc123', 'abc123'], ['توكن الدخول abc123', 'abc123'],
    ['توكن الوصول abc123', 'abc123'], ['مفتاح المحفظة abc123', 'abc123'],
    ['عنوان المحفظة abc123', 'abc123'],
    ['رقم الآيبان SD123456', 'SD123456'], ['الآيبان SD123456', 'SD123456'],
    ['رقم المحفظة abc123', 'abc123'], ['pass phrase abc123', 'abc123'],
    ['passphrase abc123', 'abc123']]) {
    assert.ok(!Q.redactSecrets(s).includes(leak), 'Q ' + s);
    assert.ok(!T.redact(s).includes(leak), 'T ' + s);
  }
  for (const s of ['كلمة دخول قوية', 'عبارة سرية مهمة',
    'توكن الدخول منتهي', 'رقم المحفظة مطلوب', 'الآيبان منتهي',
    'pass phrase concept', 'client secret is rotated',
    'secret is rotated', 'password is required', 'secret is missing']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: dateOfBirth/patientId/imei fields dropped', () => {
  const fields = ['dateOfBirth', 'dob', 'nationalInsurance', 'nhsNumber',
    'medicalRecordNumber', 'patientId', 'imei', 'macAddress',
    'ipAddress', 'phoneNumber', 'emailAddress', 'homeAddress',
    'gpsCoordinates', 'visaNumber', 'residencePermit'];
  const obj = { tokenCount: 5, publicKey: 'x', latitude: 1,
    longitude: 2, accountId: 3, customerId: 4, deviceId: 5,
    passportExpiry: '2030' };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['tokenCount', 'publicKey', 'latitude', 'longitude',
    'accountId', 'customerId', 'deviceId', 'passportExpiry'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: أسماء/تمارين/مواضيع plurals (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['أسماء', 'الاسم'], ['تمارين', 'التمرين'],
    ['مواضيع', 'الموضوع'], ['نقاط', 'النقطة'], ['أفكار', 'الفكرة'],
    ['مفاهيم', 'المفهوم'], ['قوانين', 'القانون'], ['ألوان', 'اللون'],
    ['أحجام', 'الحجم'], ['أوزان', 'الوزن'], ['أطوال', 'الطول'],
    ['خطوط', 'الخط'], ['دوائر', 'الدائرة'], ['روابط', 'الرابط'],
    ['شرائح', 'الشريحة'], ['قوائم', 'القائمة'], ['أوراق', 'الورقة'],
    ['بذور', 'البذرة'], ['ثمار', 'الثمرة'], ['أزهار', 'الزهرة'],
    ['جوانب', 'الجانب'], ['جلود', 'الجلد'], ['عروق', 'العرق'],
    ['مجاري', 'المجرى'], ['مسالك', 'المسلك']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: text here/عنوان فرعي (studio+bridge)', () => {
  for (const s of ['text here', 'content here', 'conclusion here',
    'introduction here', 'body here', 'footer here', 'header here',
    'bullet here', 'filler text', 'عنوان فرعي', 'عنوان رئيسي',
    'نص هنا', 'مقدمة هنا', 'خاتمة هنا', 'نص الشرح', 'شرح الشريحة']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['title here is bold', 'text here describes the heart',
    'placeholder text is common', 'sample text analysis',
    'عنوان فرعي واضح', 'نص هنا دقيق', 'headline here is bold'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: fa/mol/gff3/onnx/safetensors kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['fa', 'fq', 'mol', 'sdf', 'xyz', 'smi', 'gff3',
    'gtf', 'bedgraph', 'bw', 'faa', 'fna', 'embl', 'gb', 'gbk',
    'onnx', 'pt', 'pth', 'ckpt', 'safetensors', 'gguf', 'mdb',
    'accdb', 'xpt']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.fa' }).kind, 'pdf');
  for (const e of ['zip', 'wasm', 'exe', 'tar', 'gz', 'bin', 'dat'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: sentence/cartilage/condyle/thalamus labels', () => {
  const cases = { sentence: 'جملة 3', chunk: 'مقطع 3',
    deck: 'مجموعة بطاقات 3', cartilage: 'غضروف 3',
    dermatome: 'قطاع جلدي 3', myotome: 'قطاع عضلي 3',
    suture: 'درز 3', fontanelle: 'يافوخ 3', meniscus: 'هلالة 3',
    labrum: 'شفة مفصلية 3', capsule: 'محفظة 3', bursa: 'جراب 3',
    aponeurosis: 'صفاق عضلي 3', retinaculum: 'قيد 3',
    perineum: 'عجان 3', diaphragm: 'حجاب حاجز 3', pleura: 'جنبة 3',
    pericardium: 'تامور 3', peritoneum: 'صفاق 3', omentum: 'ثرب 3',
    mesentery: 'مساريق 3', epicondyle: 'لقيمة 3', malleolus: 'كعب 3',
    olecranon: 'زج 3', acromion: 'أخرم 3', coracoid: 'غرابي 3',
    glenoid: 'حقاني 3', acetabulum: 'حق 3', trochlea: 'بكرة 3',
    capitulum: 'رؤيس 3', condyle: 'لقمة 3', tuberosity: 'أحدوبة 3',
    tubercle: 'حديبة 3', crest: 'عرف 3', spine: 'شوكة 3',
    process: 'ناتئ 3', trochanter: 'مدور 3', apex: 'قمة 3',
    base: 'قاعدة 3', fundus: 'قاع 3', neck: 'عنق 3', body: 'جسم 3',
    head: 'رأس 3', tail: 'ذيل 3', root: 'جذر 3', trunk: 'جذع 3',
    branch: 'فرع 3', ramus: 'فرع 3', fasciculus: 'حزمة 3',
    lemniscus: 'فتيل 3', peduncle: 'سويقة 3', colliculus: 'أكيمة 3',
    thalamus: 'مهاد 3', hypothalamus: 'وطاء 3', cerebellum: 'مخيخ 3',
    pons: 'جسر 3', midbrain: 'دماغ أوسط 3', insula: 'جزيرة 3',
    cingulate: 'حزامي 3', hippocampus: 'حصين 3', amygdala: 'لوزة 3',
    striatum: 'مخطط 3', pallidum: 'شاحبة 3', putamen: 'بطامة 3',
    caudate: 'مذنبة 3', claustrum: 'عائق 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { page: 3 } }), 'صفحة 3');
  assert.equal(D.citeLabel({ locator: { condyle: 0 } }), '');
});

test('normalizeCause: نوم/ملل/confusion/فخ grades', () => {
  for (const c of ['نوم', 'ملل', 'boredom', 'distraction', 'شرود',
    'تفكير زائد', 'تغيير الإجابة', 'ذعر', 'خوف'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  for (const c of ['confusion', 'خلط', 'similar', 'tricky', 'تشابه'])
    assert.equal(D.normalizeCause(c), 'understanding', c);
  for (const c of ['خداع', 'فخ', 'trap', 'except', 'استثناء', 'نفي'])
    assert.equal(D.normalizeCause(c), 'interpretation', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
});

test('normalizeConfidence: certainty/guess grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['certainty', 'بالتأكيد', 'certain', 'واثق جدا'])
    assert.equal(g(c), 'high', c);
  for (const c of ['guess', 'random', 'عشوائي', 'ما بعرف', 'unsure'])
    assert.equal(g(c), 'low', c);
  assert.equal(g('maybe'), 'mid'); // by design
  assert.equal(g('pretty sure'), 'mid'); // by design
});

test('stripHtml: &heart;/&lock;/&exists; entities decode', () => {
  assert.equal(B.stripHtml('&heart;&mail;&home;&exists;&therefore;'), '♥✉⌂∃∴');
  assert.equal(B.stripHtml('&lock;&key;&search;&user;'), '🔒🔑🔍👤');
  assert.equal(B.stripHtml('&calendar;&clock;&hourglass;'), '📅🕐⌛');
  assert.equal(B.stripHtml('&fire;&zap;&bulb;&book;'), '🔥⚡💡📖');
  assert.equal(B.stripHtml('&mu;&Mu;&larr;&lArr;'), 'μΜ←⇐');
  assert.equal(B.stripHtml('&lt;tag&gt;'), '<tag>');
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
