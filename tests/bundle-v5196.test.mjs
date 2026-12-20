// v5.197 bundle: familiarise/popularise/regularise/formalise
// British base, مليار ونصف/مليار ومئة مليون/مئة مليون وخمسمئة
// ألف/مئتان ألف/اثنا عشر ألفا وثلاثمئة وخمسة وأربعون/
// خمس وأربعون/ست وثلاثون Arabic, master/session/auth/ssh/gpg _key and
// otp/pin/pass/recovery/backup/verification _code secrets
// (quality+transport, public_key innocent), citizenship/
// locationHistory/browsingHistory/searchHistory/simNumber/
// loginHistory/callHistory/messageHistory redactDeep
// (swiftCode innocent public identifier), أهداف/أماكن/زوار/عملاء search
// (hybrid+studio+wb), tap-to-add/add-text/no-title/empty/draft/
// اضغط للإضافة/سيتم الاضافة placeholders (studio+bridge),
// asciidoc/bat/ps1/ssa/sub/musicxml/kar source kinds,
// percent/respiratoryRate/glucose/wbc cite labels,
// pain/depression/social-media/family/work/travel/weather/
// electricity/تأخير/عائلة/سفر causes, reading/قراءة
// interpretation, skeptical/مشكك/لا ثقة/ثقة منعدمة confidence,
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

test('short: familiarise/popularise/regularise/formalise British base', () => {
  for (const [a, s] of [['familiarize', 'familiarise'],
    ['popularize', 'popularise'], ['regularize', 'regularise'],
    ['formalize', 'formalise'],
    ['realize', 'realise'], ['organize', 'organise']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('familiarize', 'familiarisex'), false);
  assert.equal(short('mom', 'mum'), false); // distinct words, by design
});

test('short: Arabic مليار/مئة مليون/اثنا عشر ألفا compounds', () => {
  for (const [a, s] of [['1500000000', 'مليار ونصف'],
    ['1100000000', 'مليار ومئة مليون'],
    ['100500000', 'مئة مليون وخمسمئة ألف'],
    ['200000', 'مئتان ألف'],
    ['12345', 'اثنا عشر ألفا وثلاثمئة وخمسة وأربعون'],
    ['2305', 'ألفان وثلاثمئة وخمسة'], ['1100000', 'مليون ومئة ألف'],
    ['300000', 'ثلاثمئة ألف'], ['2024', 'ألفان وأربعة وعشرون']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('12345', 'اثنا عشر ألفا'), false);
  assert.equal(short('1100000000', 'مليار'), false);
});

test('short: Arabic خمس وأربعون/ست وثلاثون feminine compounds', () => {
  for (const [a, s] of [['45', 'خمس وأربعون'], ['36', 'ست وثلاثون'],
    ['57', 'سبع وخمسون'], ['99', 'تسع وتسعون'],
    ['45', 'خمسة وأربعون'], ['13', 'ثلاث عشرة'], ['3', 'ثلاثة']])
    assert.equal(short(a, s), true, a + '/' + s);
  assert.equal(short('3', 'ثلاثون'), false);
  assert.equal(short('5', 'خمس'), false); // bare feminine, by design
});

test('secrets: master/session/auth/ssh/gpg _key + otp/pin/pass _code (Q+T)', () => {
  for (const s of ['master_key abc123', 'session_key abc123',
    'auth_key abc123', 'ssh_key abc123', 'gpg_key abc123',
    'otp_code abc123', 'pin_code abc123', 'pass_code abc123',
    'master-key abc123', 'otp-code: abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
});

test('secrets: recovery/backup/verification _code; public_key innocent', () => {
  for (const s of ['recovery_code abc123', 'backup_code abc123',
    'verification_code abc123']) {
    assert.ok(!Q.redactSecrets(s).includes('abc123'), 'Q ' + s);
    assert.ok(!T.redact(s).includes('abc123'), 'T ' + s);
  }
  for (const s of ['public_key abc123', 'master_key rotated',
    'session_key expired', 'auth_key invalid', 'ssh_key missing',
    'gpg_key required', 'otp_code expired', 'pin_code required',
    'recovery_code invalid', 'verification_code expired',
    'api_key required']) {
    assert.equal(Q.redactSecrets(s), s, 'Q innocent ' + s);
    assert.equal(T.redact(s), s, 'T innocent ' + s);
  }
});

test('redactDeep: citizenship/locationHistory/simNumber/loginHistory dropped', () => {
  const fields = ['citizenship', 'locationHistory', 'browsingHistory',
    'searchHistory', 'simNumber', 'loginHistory', 'callHistory',
    'messageHistory'];
  const obj = { courseId: 1, title: 'x', location: 'loc',
    history: 'h', simCard: 's', swiftCode: 'DEUTDEFF', latitude: 1,
    accountId: 3, grace: 1 };
  fields.forEach((f) => { obj[f] = 'SECRETVAL'; });
  const red = Q.redactDeep(obj);
  for (const f of fields) assert.ok(!(f in red), f);
  for (const f of ['courseId', 'title', 'location', 'history',
    'simCard', 'swiftCode', 'latitude', 'accountId', 'grace'])
    assert.ok(f in red, 'innocent ' + f);
});

test('search: أهداف/أماكن/أوقات/قواعد/زوار/عملاء/زبائن/خبراء (hybrid+studio+wb)', () => {
  for (const [pl, sg] of [['أهداف', 'الهدف'], ['أماكن', 'المكان'],
    ['أوقات', 'الوقت'], ['قواعد', 'القاعدة'], ['زوار', 'الزائر'],
    ['عملاء', 'العميل'], ['زبائن', 'الزبون'], ['خبراء', 'الخبير'],
    ['أعمام', 'العم'], ['ألسنة', 'اللسان']]) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg, locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكاتب' }], 'كتب').length, 0);
});

test('placeholders: tap-to-add/add-text/no-title/empty/draft (studio+bridge)', () => {
  for (const s of ['tap to add', 'press to add', 'add text',
    'add content', 'add image', 'add photo', 'add file', 'add link',
    'insert description', 'enter description', 'no title',
    'no description', 'no content', 'empty', 'blank', 'draft',
    'اضغط للإضافة', 'انقر للإضافة', 'أضف محتوى', 'أدخل عنوان',
    'أدخل نص', 'بدون وصف', 'مثال نصي', 'سيتم الاضافة',
    'لم يتم الاضافة', 'بانتظار الاضافة', 'سيتم الإضافة', 'N/A']) {
    assert.equal(S.hasPlaceholder(s), true, s);
    assert.equal(B.validateGeminiOutput(s).ok, false, 'bridge ' + s);
  }
  for (const s of ['add title', 'add text to the diagram',
    'add image of the heart', 'draft of the chapter',
    'empty stomach', 'empty sella', 'blank page',
    'no title was given', 'tap to add a note',
    'أضف محتوى غني للفصل', 'أدخل عنوان واضح', 'بدون وصف دقيق',
    'مثال نصي واضح', 'سيتم الاضافة إلى القائمة',
    'اضغط للإضافة إلى القائمة'])
    assert.equal(S.hasPlaceholder(s), false, 'innocent ' + s);
});

test('normalizeSource: asciidoc/bat/ps1/ssa/sub/musicxml/kar kinds', () => {
  const kind = (n) => S.normalizeSource({ name: n });
  for (const e of ['asciidoc', 'bat', 'ps1', 'ssa', 'sub',
    'musicxml', 'kar', 'wiki', 'rss', 'patch']) {
    assert.equal(kind('f.' + e).kind, 'text', e);
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'kind_inferred'), e);
  }
  assert.equal(S.normalizeSource({ kind: 'pdf', name: 'f.bat' }).kind, 'pdf');
  assert.equal(S.normalizeSource({ url: 'https://youtu.be/abc', title: 'Lecture', text: 'hello' }).kind, 'video');
  for (const e of ['zip', 'wasm', 'exe', 'bak', 'tmp', 'so', 'dll',
    'jar', 'apk', 'bin', 'dat', 'lnk', 'torrent', 'magnet'])
    assert.ok(kind('f.' + e).warnings.some((w) => w.code === 'unknown_kind_defaulted'), e);
});

test('citeLabel: percent/respiratoryRate/glucose/wbc labels', () => {
  const cases = { percent: 'نسبة مئوية 3', percentage: 'نسبة مئوية 3',
    ratio: 'نسبة 3', status: 'حالة 3', priority: 'أولوية 3',
    difficulty: 'صعوبة 3', importance: 'أهمية 3',
    respiratoryRate: 'معدل التنفس 3', oxygen: 'أكسجين 3',
    glucose: 'جلوكوز 3', cholesterol: 'كولسترول 3',
    hemoglobin: 'هيموجلوبين 3', platelets: 'صفائح دموية 3',
    wbc: 'كريات بيضاء 3', rbc: 'كريات حمراء 3',
    creatinine: 'كرياتينين 3', urea: 'يوريا 3', sodium: 'صوديوم 3',
    potassium: 'بوتاسيوم 3', calcium: 'كالسيوم 3',
    magnesium: 'مغنيسيوم 3', phosphate: 'فوسفات 3',
    bilirubin: 'بيليروبين 3', albumin: 'ألبومين 3',
    vitamin: 'فيتامين 3', mineral: 'معدن 3',
    editor: 'محرر 3', voltage: 'جهد 3', pages: 'صفحات 3' };
  for (const [k, want] of Object.entries(cases))
    assert.equal(D.citeLabel({ locator: { [k]: 3 } }), want, k);
  assert.equal(D.citeLabel({ locator: { percent: 0 } }), '');
  assert.equal(D.citeLabel({ locator: { glucose: 0 } }), '');
});

test('normalizeCause: pain/depression/family/work/travel/weather life', () => {
  for (const c of ['pain', 'depression', 'social media', 'family',
    'work', 'travel', 'weather', 'electricity', 'تأخير', 'انشغال',
    'عائلة', 'عمل', 'سفر', 'طقس', 'كهرباء', 'إنترنت',
    'exhaustion', 'burnout', 'إنهاك', 'ضغط', 'مريض'])
    assert.equal(D.normalizeCause(c), 'rush', c);
  for (const c of ['reading', 'قراءة', 'misread'])
    assert.equal(D.normalizeCause(c), 'interpretation', c);
  assert.equal(D.normalizeCause('guessing'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('forgot'), 'knowledge'); // by design
  assert.equal(D.normalizeCause('نسيت'), 'knowledge'); // by design
});

test('normalizeConfidence: skeptical/مشكك/لا ثقة/ثقة منعدمة grades', () => {
  const g = (c) => D.normalizeConfidence({ confidence: c }).grade;
  for (const c of ['skeptical', 'مشكك', 'لا ثقة', 'ثقة منعدمة',
    'minimal confidence', 'شكوك كبيرة', 'unsure', 'احتمال ضعيف'])
    assert.equal(g(c), 'low', c);
  for (const c of ['almost certainly', 'certain', 'ثقة عالية'])
    assert.equal(g(c), 'high', c);
  for (const c of ['احتمال كبير', 'احتمال قوي', 'probably', 'maybe',
    'somewhat confident'])
    assert.equal(g(c), 'mid', c);
});

test('version 5.197 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.197');
  assert.equal(T.version, '5.197');
  assert.ok(idx.includes("APP_VERSION = '5.197'"));
  assert.ok(sw.includes('apex-27-v5.197'));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.197'), m);
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(new URL('../apex-studio.js', import.meta.url)),
    readFileSync(new URL('../apex-decisive.js', import.meta.url))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
});
