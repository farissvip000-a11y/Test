// v5.176 bundle: decimal-comma/slash/degree short answers, MCQ correct/
// answer by option text, Arabic secret labels (quality + transport),
// broken plurals قلوب/عيون… (hybrid + studio + wb), webp/heic/webm/ogg
// source kinds, slide markers, alpha-blended contrast + rgb space syntax,
// <name>/___/[اسم] placeholders (studio + bridge), GB fmtMB, stripHtml
// line breaks, cause/confidence typed forms, presenter slide bullets,
// 90s/1h2m/fractional timestamps, version/cache + boot budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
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

test('short: decimal comma, slash spacing, degree forms', () => {
  assert.equal(Q.gradeOne({ type: 'short', answers: ['3.5'] }, '3,5').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['1000'] }, '1,000').correct, true); // thousands kept
  assert.equal(Q.gradeOne({ type: 'short', answers: ['3.5'] }, '3,6').correct, false);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['mg/kg'] }, 'mg / kg').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['120/80'] }, '120 / 80').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['37°C'] }, '37C').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['37°C'] }, '37 degrees C').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['37°C'] }, '37°F').correct, false); // wrong unit stays wrong
});

test('MCQ: correct/answer by option text, repair converts to index', () => {
  const q = { type: 'mcq', options: ['liver', 'heart'], correct: 'heart' };
  assert.equal(Q.gradeOne(q, 'heart').correct, true);
  assert.equal(Q.gradeOne(q, 'B').correct, true);
  assert.equal(Q.gradeOne({ ...q, correct: 1 }, 'heart').correct, true);
  assert.equal(Q.gradeOne({ ...q, correct: 1 }, 'liver').correct, false);
  assert.equal(Q.gradeOne({ ...q, correct: 'banana' }, 'heart').correct, false);
  const v = Q.validateExamQuestion({ type: 'mcq', text: 'Which organ pumps blood?',
    options: ['liver', 'heart'], correct: 'heart', explanation: 'x', difficulty: 'easy', topic: 'anatomy' });
  assert.equal(v.valid, true, JSON.stringify(v.errors));
  const r = Q.repairExamQuestion({ type: 'mcq', text: 'Which organ pumps blood?',
    options: ['liver', 'heart'], correct: 'heart', explanation: 'x', difficulty: 'easy', topic: 'anatomy' });
  assert.equal(r.question.correct, 1);
});

test('redactSecrets + transport redact: رمز/رمز التحقق/الرقم السري', () => {
  assert.ok(!Q.redactSecrets('الرمز: abc123456').includes('abc123'));
  assert.ok(!Q.redactSecrets('الرقم السري 123456').includes('123456'));
  assert.ok(!Q.redactSecrets('رمز التحقق: 987654').includes('987654'));
  assert.equal(Q.redactSecrets('الرمز الجيني BRCA1 مهم'), 'الرمز الجيني BRCA1 مهم');
  assert.ok(!T.redact('الرمز: abc123456').includes('abc123'));
  assert.ok(!T.redact('رمز التحقق 123456').includes('123456'));
  assert.equal(T.redact('القلب يضخ الدم'), 'القلب يضخ الدم');
});

test('broken plurals قلوب/عيون/أسنان: hybrid + studio + wb', () => {
  const pairs = [['قلوب', 'القلب'], ['عيون', 'العين'], ['أسنان', 'السن'], ['مفاصل', 'المفصل'],
    ['أحماض', 'الحمض'], ['أكباد', 'الكبد'], ['آذان', 'الأذن'], ['سوائل', 'السائل']];
  for (const [pl, sg] of pairs) {
    assert.ok(Q.hybridSearch([{ name: sg }], pl).length, 'hybrid ' + pl);
    assert.ok(S.searchChunks([{ id: 1, text: sg + ' في الجسم', locator: { page: 1 } }], pl).length, 'studio ' + pl);
    assert.ok(W.searchAnatomyConcepts([{ ar: sg, en: 'x', concept: 'X', concept_ar: sg }], pl).length, 'wb ' + pl);
  }
  assert.equal(Q.hybridSearch([{ name: 'الكبد' }], 'قلوب').length, 0);
});

test('normalizeSource: webp/heic/gif image, webm video, ogg audio', () => {
  for (const t of ['scan.webp', 'photo.heic', 'anim.gif', 'x.svg'])
    assert.equal(S.normalizeSource({ title: t, text: 'hi' }).kind, 'image', t);
  assert.equal(S.normalizeSource({ title: 'lec.webm', text: 'hi' }).kind, 'video');
  assert.equal(S.normalizeSource({ title: 'lec.ogg', text: 'hi' }).kind, 'audio');
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'x.webp', text: 'hi' }).kind, 'pdf'); // explicit wins
});

test('chunkSource: --- slide N --- / شريحة N: markers give slide locators', () => {
  const ch = S.chunkSource({ id: 's', kind: 'pptx', title: 'lec',
    text: '--- slide 1 ---\n' + 'heart pumps blood daily. '.repeat(30) +
          '\nشريحة ٢:\n' + 'lung breathes air daily. '.repeat(30) });
  assert.deepEqual(ch.map((c) => c.locator.slide), [1, 2]);
  assert.ok(!ch.some((c) => c.text.includes('--- slide')));
  const pg = S.chunkSource({ id: 's', kind: 'pdf', title: 'lec',
    text: '--- page 1 ---\n' + 'heart pumps blood daily. '.repeat(30) +
          '\n--- page 2 ---\n' + 'lung breathes air daily. '.repeat(30) });
  assert.deepEqual(pg.map((c) => c.locator.page), [1, 2]); // page path unchanged
});

test('contrastRatio: alpha blended, rgb space syntax judged', () => {
  const a = S.contrastRatio('rgba(0,0,0,0.5)', '#ffffff');
  assert.ok(a > 3.5 && a < 4.5, String(a)); // was 21 (false pass)
  assert.ok(S.contrastRatio('hsla(0,0%,0%,0.5)', '#ffffff') < 4.5);
  assert.ok(S.contrastRatio('#00000080', '#ffffff') < 4.5);
  assert.equal(S.contrastRatio('rgb(0 0 0)', '#ffffff'), 21);
  assert.equal(S.contrastRatio('rgb(0 0 0 / 50%)', '#ffffff'), a);
  assert.equal(S.contrastRatio('#000000', '#ffffff'), 21);
  assert.equal(S.contrastRatio('banana', '#ffffff'), null);
});

test('placeholders: <name>/___/[اسم العضو] banned in studio + bridge', () => {
  for (const t of ['<name>', 'dose ___ mg', 'القلب [اسم العضو] يضخ'])
    assert.equal(S.hasPlaceholder(t), true, t);
  assert.equal(S.hasPlaceholder('The heart pumps blood'), false);
  assert.equal(B.validateGeminiOutput('القلب [اسم العضو] يضخ').ok, false);
  assert.equal(B.validateGeminiOutput('القلب يضخ الدم').ok, true);
});

test('fmtMB GB tier + stripHtml line breaks', () => {
  assert.equal(B.fmtMB(1073741824), '1GB');
  assert.equal(B.fmtMB(5.5 * 1073741824), '5.5GB');
  assert.equal(B.fmtMB(2.3 * 1024 * 1024), '2.3MB');
  assert.equal(B.stripHtml('<p>one</p><p>two</p>'), 'one\ntwo');
  assert.equal(B.stripHtml('a<br>b'), 'a\nb');
  assert.equal(B.stripHtml('<style>.x{}</style><p>a&nbsp;b</p>'), 'a b');
});

test('normalizeCause/Confidence: typed Arabic forms', () => {
  assert.equal(D.normalizeCause('نسيت'), 'knowledge');
  assert.equal(D.normalizeCause('قرأت غلط'), 'interpretation');
  assert.equal(D.normalizeCause('غلط حساب'), 'rush');
  assert.equal(D.normalizeCause('خلطت بين'), 'understanding');
  assert.equal(D.normalizeCause('ما فهمت'), 'understanding');
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'متأكد' }).grade, 'high');
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'شاكك' }).grade, 'low');
  assert.equal(D.normalizeConfidence({ confidenceGrade: 'نص نص' }).grade, 'mid');
});

test('presenterSession: slides-array bullet titles stripped', () => {
  const s = D.presenterSession({ slides: [{ title: '• القلب' }, { title: '- الكبد' }, { title: '١. الرئة' }] });
  assert.deepEqual(s.slides.map((x) => x.title), ['القلب', 'الكبد', 'الرئة']);
});

test('parseTimestamp: 90s / 1h2m / 2m30s / fractional', () => {
  assert.equal(D.parseTimestamp('90s'), 90);
  assert.equal(D.parseTimestamp('1h2m'), 3720);
  assert.equal(D.parseTimestamp('2m30s'), 150);
  assert.equal(D.parseTimestamp('1:30.5'), 90.5);
  assert.equal(D.parseTimestamp('99:99'), null);
  assert.equal(D.parseTimestamp('banana'), null);
});

test('version 5.176 wiring + boot budget (compressed, gate not raised)', () => {
  assert.equal(D.VERSION, '5.176');
  assert.equal(T.version, '5.176');
  assert.match(sw, /const CACHE = 'apex-27-v5.176'/);
  assert.ok(idx.includes("const APP_VERSION = '5.176'"));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive', 'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.176'), m);
  const eager = size('apex-studio.js') + size('apex-decisive.js');
  assert.ok(eager < 300000, String(eager));
});
