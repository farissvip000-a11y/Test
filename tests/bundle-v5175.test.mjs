// v5.177 bundle: MCQ bracket/option forms, hyphen/dash + micro/superscript
// short answers, Arabic-labelled secret redaction (quality + transport),
// placeholder forms, image/video source kinds, chunk page markers, studio
// abbreviation chunking, Latin-plural searchChunks, named/hsl/rgb% contrast,
// guess/time causes, confidence %/aliases/fractions, percent/corner rects,
// dose-range/BP cloze, Arabic presenter numbering, grapheme clip, small-size
// + hours formatting, Gemini placeholder forms, SSH repo forms, wb Latin
// plurals + ellipsis, version/cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('MCQ forms: (B) [B] option B الخيار ب', () => {
  const q = { type: 'mcq', options: ['liver', 'heart'], correct: 1 };
  for (const a of ['(B)', '[B]', 'option B', 'الخيار ب', 'B.'])
    assert.equal(Q.gradeOne(q, a).correct, true, a);
  assert.equal(Q.gradeOne({ ...q, correct: '(B)' }, 1).correct, true);
  assert.equal(Q.gradeOne(q, '(A)').correct, false);
  assert.equal(Q.gradeOne(q, 'banana').correct, false);
});

test('short: hyphen/en-dash equivalence', () => {
  assert.equal(Q.gradeOne({ type: 'short', answers: ['beta-blocker'] }, 'beta blocker').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['3-5'] }, '3–5').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['beta-blocker'] }, 'beta').correct, false);
});

test('short: micro sign and superscript powers', () => {
  assert.equal(Q.gradeOne({ type: 'short', answers: ['5 µg'] }, '5 mcg').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['10^9'] }, '10⁹').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['10^9'] }, '10^8').correct, false);
});

test('redactSecrets: Arabic-labelled secrets redacted', () => {
  assert.ok(!Q.redactSecrets('كلمة السر: hunter2secret').includes('hunter2'));
  assert.ok(!Q.redactSecrets('المفتاح: abcdef123456').includes('abcdef'));
  assert.ok(!Q.redactSecrets('password: hunter2secret').includes('hunter2'));
  assert.equal(Q.redactSecrets('القلب يضخ الدم'), 'القلب يضخ الدم');
});

test('hasPlaceholder: {{name}} TODO <placeholder> XXX lorem', () => {
  for (const t of ['Hello {{name}}', 'TODO fill this', '<placeholder>', 'dose XXX mg', 'Lorem ipsum dolor'])
    assert.equal(S.hasPlaceholder(t), true, t);
  assert.equal(S.hasPlaceholder('The heart pumps blood'), false);
  assert.ok(!S.stripPlaceholders('Heart {{organ}} pumps').includes('{{'));
});

test('normalizeSource: image/video/audio extensions inferred', () => {
  assert.equal(S.normalizeSource({ title: 'scan.png', text: 'hi' }).kind, 'image');
  assert.equal(S.normalizeSource({ title: 'photo.jpg', text: 'hi' }).kind, 'image');
  assert.equal(S.normalizeSource({ title: 'lec.mov', text: 'hi' }).kind, 'video');
  assert.equal(S.normalizeSource({ title: 'lec.mkv', text: 'hi' }).kind, 'video');
  assert.equal(S.normalizeSource({ kind: 'image', title: 'x', text: 'hi' }).kind, 'image');
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'x.png', text: 'hi' }).kind, 'pdf'); // explicit wins
});

test('chunkSource: --- page N --- / صفحة N: markers give page locators', () => {
  const ch = S.chunkSource({ id: 's', kind: 'pdf', title: 'lec',
    text: '--- page 1 ---\n' + 'heart pumps blood daily. '.repeat(40) +
          '\n--- page 2 ---\n' + 'lung breathes air daily. '.repeat(40) });
  assert.ok(ch.length >= 2);
  assert.ok(ch.every((c) => c.locator.page === 1 || c.locator.page === 2));
  assert.ok(ch.some((c) => c.locator.page === 2));
  assert.ok(!ch.some((c) => c.text.includes('--- page')));
  const ar = S.chunkSource({ id: 's', kind: 'pdf', title: 'lec',
    text: 'صفحة ١:\nالقلب يضخ الدم كل يوم باستمرار هنا.\nصفحة ٢:\nالرئة تتنفس الهواء كل يوم هنا.' });
  assert.deepEqual(ar.map((c) => c.locator.page), [1, 2]);
});

test('chunkSource: e.g./Dr. abbreviations are not chunk fragments', () => {
  const ch = S.chunkSource({ id: 's', title: 't',
    text: 'Dr. Smith gave 0.5 mg daily. The heart pumps blood well. e.g. arteries carry oxygen.' },
    { maxChars: 40 });
  assert.ok(ch.some((c) => c.text === 'e.g. arteries carry oxygen.'));
  assert.ok(!ch.some((c) => c.text === 'e.' || c.text.startsWith('g. ')));
});

test('searchChunks: Latin plural both directions', () => {
  const chunks = [{ id: '1', sourceId: 's', text: 'Arteries carry blood', locator: { page: 1 } }];
  assert.equal(S.searchChunks(chunks, 'artery').length, 1);
  assert.equal(S.searchChunks(chunks, 'arteries').length, 1);
  assert.equal(S.searchChunks(chunks, 'kidney').length, 0);
});

test('contrastRatio: named, hsl, rgb%, alpha hex', () => {
  assert.equal(S.contrastRatio('white', 'black'), 21);
  assert.equal(S.contrastRatio('hsl(0,0%,100%)', 'hsl(0,0%,0%)'), 21);
  assert.equal(S.contrastRatio('rgb(100%,100%,100%)', 'rgb(0,0,0)'), 21);
  assert.ok(S.contrastRatio('#fff8', '#000') < 21); // v5.177: alpha blended, was 21
  assert.equal(S.contrastRatio('banana', 'black'), null);
});

test('normalizeCause: guessing and time pressure', () => {
  assert.equal(D.normalizeCause('ضيق وقت'), 'rush');
  assert.equal(D.normalizeCause('نفاد الوقت'), 'rush');
  assert.equal(D.normalizeCause('تخمين'), 'knowledge');
  assert.equal(D.normalizeCause('إهمال'), 'rush');
});

test('normalizeConfidence: percent, Arabic aliases, fraction', () => {
  assert.deepEqual(D.normalizeConfidence({ confidence: '80%' }), { value: 80, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({ confidence: '٩٠٪' }), { value: 90, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({ confidenceGrade: 'عالي' }), { value: 90, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({ confidenceGrade: 'منخفض' }), { value: 30, grade: 'low' });
  assert.deepEqual(D.normalizeConfidence({ confidence: 0.8 }), { value: 80, grade: 'high' });
  assert.deepEqual(D.normalizeConfidence({}), { value: 60, grade: 'mid' });
});

test('normalizeRect: percent strings and corner form', () => {
  assert.deepEqual(D.normalizeRect({ x: '10%', y: '10%', w: '50%', h: '50%' }),
    { x: 0.1, y: 0.1, w: 0.5, h: 0.5, label: '' });
  assert.deepEqual(D.normalizeRect({ x1: 0.1, y1: 0.1, x2: 0.6, y2: 0.6 }),
    { x: 0.1, y: 0.1, w: 0.5, h: 0.5, label: '' });
});

test('highlightToCloze: dose range and BP as single terms', () => {
  const a = D.highlightToCloze('الجرعة 5-10 mg يوميا لعلاج الالتهاب الحاد الشديد');
  assert.ok(a.terms.some((t) => t.term === '5-10 mg'));
  const b = D.highlightToCloze('ضغط الدم 120/80 mmHg طبيعي عند البالغين الأصحاء');
  assert.ok(b.terms.some((t) => t.term === '120/80 mmHg'));
});

test('presenterSession: Arabic numbering and quote markers stripped', () => {
  const s = D.presenterSession({ outline: '١. القلب\n٢. الرئة\n• الكبد\n> الدماغ' });
  assert.deepEqual(s.slides.map((x) => x.title), ['القلب', 'الرئة', 'الكبد', 'الدماغ']);
});

test('clip: grapheme clusters never split', () => {
  assert.equal(B.clip('👨‍👩‍👧‍👦abc', 12), '👨‍👩‍👧‍👦a'); // cap stays a UTF-16 budget
  assert.equal(B.clip('a😀b', 2), 'a');
  assert.equal(B.clip('🇸🇩🇸🇩x', 8), '🇸🇩🇸🇩');
  assert.equal(B.clip('القلب يضخ الدم', 5), 'القلب');
});

test('fmtMB small sizes, fmtDuration hours', () => {
  assert.equal(B.fmtMB(500), '500B');
  assert.equal(B.fmtMB(51200), '50KB');
  assert.equal(B.fmtMB(0), '0B'); // v5.186
  assert.equal(B.fmtDuration(3661), '1:01:01');
  assert.equal(B.fmtDuration(90), '1:30');
});

test('validateGeminiOutput: TODO/{{}}/lorem rejected, plain ok', () => {
  assert.equal(B.validateGeminiOutput('TODO: fill this section').ok, false);
  assert.equal(B.validateGeminiOutput('The {{organ}} pumps blood').ok, false);
  assert.equal(B.validateGeminiOutput('Lorem ipsum dolor sit amet').ok, false);
  assert.equal(B.validateGeminiOutput('The heart pumps blood.').ok, true);
});

test('normRepo: SSH and bare-host forms', () => {
  assert.equal(T.normRepo('git@github.com:owner/repo.git'), 'owner/repo');
  assert.equal(T.normRepo('ssh://git@github.com/owner/repo.git'), 'owner/repo');
  assert.equal(T.normRepo('github.com/owner/repo'), 'owner/repo');
  assert.equal(T.normRepo('../evil'), '');
});

test('transport redact: Arabic-labelled secrets redacted', () => {
  assert.ok(!T.redact('كلمة السر hunter2secret').includes('hunter2'));
  assert.ok(!T.redact('token abc123secret').includes('abc123'));
});

test('wb: Latin plurals find singular parts; ellipsis not a sentence', () => {
  const parts = [{ ar: 'شريان', en: 'Artery', concept_ar: 'شريان' },
    { ar: 'عضلة', en: 'Muscle', concept_ar: 'عضلة' }];
  assert.equal(W.searchAnatomyConcepts(parts, 'arteries').length, 1);
  assert.equal(W.searchAnatomyConcepts(parts, 'muscles').length, 1);
  assert.equal(W.searchAnatomyConcepts(parts, 'kidneys').length, 0);
  assert.deepEqual(W.splitSentences('القلب... يضخ الدم. الرئة تتنفس.'),
    ['القلب... يضخ الدم.', 'الرئة تتنفس.']);
});

test('version/cache 5.177 everywhere, modified modules cache-busted', () => {
  assert.equal(D.VERSION, '5.186');
  assert.equal(T.version, '5.186');
  assert.match(sw, /const CACHE = 'apex-27-v5\.186'/);
  assert.ok(idx.includes("const APP_VERSION = '5.186'"));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive', 'apex-zolai-transport', 'apex-bridge', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.186'), m);
});
