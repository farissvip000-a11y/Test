// v5.175 bundle: tf variants, MCQ letter index, Arabic decimal/thousands/
// percent + unit spacing, short ال answers, hamza-seat folding, normalised
// duplicate options, Arabic difficulty, broken-plural search (hybrid/
// searchChunks/snippet/wb), error-cause Arabic synonyms, correctAnswerText
// letter/tf, Arabic-dose cloze, presenter outline markers, transcript
// parens/colon/fraction, source-kind inference, cited-excerpt page markers
// + stem scoring, Gemini placeholder rejection, transport status-from-
// message, wb sentence abbreviations, version/cache.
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

test('gradeOne tf: صحيح/خاطئ/نعم/لا/T/F/✓/✗ variants', () => {
  for (const v of ['صحيح', 'صواب', 'نعم', 'T', 'yes', '✓', 'true.', ' صح '])
    assert.equal(Q.gradeOne({ type: 'tf', correct: true }, v).correct, true, v);
  for (const v of ['خاطئ', 'خطا', 'لا', 'F', 'no', '✗'])
    assert.equal(Q.gradeOne({ type: 'tf', correct: false }, v).correct, true, v);
  assert.equal(Q.gradeOne({ type: 'tf', correct: 'صحيح' }, 'نعم').correct, true);
  assert.equal(Q.gradeOne({ type: 'tf', correct: true }, 'banana').correct, false);
  assert.equal(Q.gradeOne({ type: 'tf', correct: true }, 'لا').correct, false);
});

test('MCQ letter index: correct/answer as B/ب, validate + repair', () => {
  const q = { type: 'mcq', text: 'Which organ pumps blood?', options: ['liver', 'heart'], correct: 'B', explanation: 'x', difficulty: 'easy', topic: 'cardio' };
  assert.deepEqual(Q.validateExamQuestion(q).errors, []);
  assert.equal(Q.gradeOne(q, 1).correct, true);
  assert.equal(Q.gradeOne({ type: 'mcq', options: ['liver', 'heart'], correct: 1 }, 'ب').correct, true);
  assert.equal(Q.gradeOne({ type: 'mcq', options: ['liver', 'heart'], correct: 1 }, 'A').correct, false);
  const r = Q.repairExamQuestion({ ...q, correct: ['B'] });
  assert.equal(r.question.correct, 1);
});

test('normText: Arabic decimal/thousands/percent, unit spacing, dose kept', () => {
  assert.equal(Q.gradeOne({ type: 'short', answers: ['0.5 mg'] }, '٠٫٥mg').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['5 mg'] }, '5mg').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['50%'] }, '٥٠٪').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['1000'] }, '1,000').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['0.5 mg'] }, '0 5 mg').correct, false);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['vitamin B12'] }, 'vitamin b 12').correct, true);
});

test('gradeOne short: ال on short words folds, الله/الذي kept', () => {
  for (const [a, b] of [['الدم', 'دم'], ['اليد', 'يد'], ['الفم', 'فم'], ['والدم', 'دم']])
    assert.equal(Q.gradeOne({ type: 'short', answers: [a] }, b).correct, true, a);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['الله'] }, 'له').correct, false);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['الذي'] }, 'ذي').correct, false);
});

test('normText: hamza seats fold (رئة/ريه)', () => {
  assert.equal(Q.gradeOne({ type: 'short', answers: ['رئة'] }, 'ريه').correct, true);
  assert.equal(Q.normText('مؤمن'), Q.normText('مومن'));
});

test('duplicate options: normalised twins rejected and repaired away', () => {
  const base = { type: 'mcq', text: 'Which organ pumps?', correct: 0, explanation: 'x', difficulty: 'easy', topic: 'c' };
  assert.ok(Q.validateExamQuestion({ ...base, options: ['القلب', 'قلب', 'الكبد'] }).errors.some((e) => e.code === 'duplicate_option'));
  assert.ok(Q.validateExamQuestion({ ...base, options: ['Café', 'cafe', 'tea'] }).errors.some((e) => e.code === 'duplicate_option'));
  const r = Q.repairExamQuestion({ ...base, options: ['القلب', 'قلب', 'الكبد'], correct: 1 });
  assert.deepEqual(r.question.options, ['القلب', 'الكبد']);
  assert.equal(r.question.correct, 0); // duplicate's index aliased to kept twin
});

test('difficulty: Arabic and synonym labels accepted', () => {
  for (const d of ['سهل', 'متوسط', 'صعب', 'beginner', 'advanced'])
    assert.deepEqual(Q.validateExamQuestion({ type: 'tf', text: 'Heart pumps blood', correct: true, explanation: 'x', difficulty: d, topic: 'c' }).errors, [], d);
});

test('broken plurals: hybridSearch + searchChunks + snippet 6/6', () => {
  const text = 'الشرايين والأوردة والعظام والأعصاب والغدد والأطباء';
  for (const q of ['شريان', 'وريد', 'عظم', 'عصب', 'غدة', 'طبيب']) {
    assert.equal(Q.hybridSearch([{ id: 1, title: text, body: 'x' }], q).length, 1, 'hybrid ' + q);
    assert.equal(S.searchChunks([{ id: '1', sourceId: 's', text, locator: { page: 1 } }], q).length, 1, 'chunks ' + q);
  }
  assert.equal(Q.hybridSearch([{ id: 1, title: text, body: 'x' }], 'كلية').length, 0);
  const sn = Q.searchSnippet('الشرايين تحمل الدم', 'شريان');
  assert.equal(sn.found, true);
  assert.ok(sn.segments.some((s) => s.hit && s.text === 'شرايين'));
});

test('normalizeCause: Arabic cause words map, not all knowledge', () => {
  assert.equal(D.normalizeCause('إهمال'), 'rush');
  assert.equal(D.normalizeCause('سوء فهم'), 'understanding');
  assert.equal(D.normalizeCause('قراءة خاطئة'), 'interpretation');
  assert.equal(D.normalizeCause('careless'), 'rush');
  assert.equal(D.normalizeCause('knowledge'), 'knowledge');
});

test('correctAnswerText: letter MCQ and tf variants display', () => {
  assert.equal(D.correctAnswerText({ type: 'mcq', options: ['liver', 'heart'], correct: 'B' }), 'heart');
  assert.equal(D.correctAnswerText({ type: 'mcq', options: ['liver', 'heart'], correct: 'ب' }), 'heart');
  assert.equal(D.correctAnswerText({ type: 'tf', correct: 'صحيح' }), 'صح');
  assert.equal(D.correctAnswerText({ type: 'tf', correct: 'خاطئ' }), 'خطأ');
});

test('highlightToCloze: Arabic-Indic dose with Arabic/Latin unit', () => {
  const a = D.highlightToCloze('الجرعة ٥٠٠ ملغ ثلاث مرات يوميا لعلاج الالتهاب الحاد');
  assert.ok(a.terms.some((t) => t.term === '٥٠٠ ملغ'));
  const b = D.highlightToCloze('dose ٥ mg daily for infection treatment now');
  assert.equal(b.valid, true);
  assert.ok(b.terms.some((t) => t.term === '٥ mg'));
});

test('presenterSession: outline markers stripped from titles', () => {
  const s = D.presenterSession({ outline: '# القلب | ملاحظة\n1. الرئة\n- الكبد\n**الدماغ**' });
  assert.deepEqual(s.slides.map((x) => x.title), ['القلب', 'الرئة', 'الكبد', 'الدماغ']);
  assert.equal(s.slides[0].notes, 'ملاحظة');
});

test('parseTranscript: parens, colon separator, fractional seconds', () => {
  const r = D.parseTranscript('(00:05) third\n00:07 - fourth\n[00:09]: fifth\n00:11.500 sixth');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.segments.map((s) => s.startSec), [5, 7, 9, 11.5]);
  assert.deepEqual(r.segments.map((s) => s.text), ['third', 'fourth', 'fifth', 'sixth']);
});

test('normalizeSource: kind inferred from extension / YouTube URL', () => {
  assert.equal(S.normalizeSource({ title: 'lecture.mp3', text: 'hello' }).kind, 'audio');
  assert.equal(S.normalizeSource({ url: 'https://youtu.be/abc', title: 'Lecture', text: 'hello' }).kind, 'video');
  assert.equal(S.normalizeSource({ title: 'notes', text: 'hello' }).kind, 'text');
  assert.equal(S.normalizeSource({ kind: 'pdf', title: 'x.mp3', text: 'hello' }).kind, 'pdf'); // explicit wins
});

test('buildCitedExcerpt: --- page N --- / صفحة N: markers, stem scoring', () => {
  const r = S.buildCitedExcerpt('--- page 1 ---\nThe lung breathes.\n--- page 2 ---\nالشرايين تحمل الدم من القلب.', 'شريان');
  assert.equal(r.excerpts[0].page, 2);
  assert.ok(!r.excerpts[0].text.includes('---'));
  const r2 = S.buildCitedExcerpt('صفحة ٣:\nالقلب يضخ الدم.\nصفحة ٤:\nالرئة تتنفس.', 'قلب');
  assert.equal(r2.excerpts[0].page, 3);
});

test('validateGeminiOutput: placeholder citations rejected, [heart] innocent', () => {
  assert.equal(B.validateGeminiOutput('Heart pumps [source] blood').ok, false);
  assert.equal(B.validateGeminiOutput('Heart pumps [citation needed] blood').ok, false);
  assert.equal(B.validateGeminiOutput('The [heart] pumps blood').ok, true);
});

test('transport error texts: HTTP status parsed from message', () => {
  assert.match(T.fileErrorText(new Error('GitHub HTTP 403')), /403/);
  assert.doesNotMatch(T.fileErrorText(new Error('GitHub HTTP 403')), /انقطع الاتصال/);
  assert.match(T.inboxErrorText(new Error('rate limit exceeded')), /429/);
  assert.match(T.fileErrorText(new Error('network down')), /انقطع الاتصال/);
});

test('wb splitSentences: abbreviations are not sentences', () => {
  assert.deepEqual(W.splitSentences('Dr. Smith gave 0.5 mg. The heart pumps. e.g. arteries carry blood.'),
    ['Dr. Smith gave 0.5 mg.', 'The heart pumps.', 'e.g. arteries carry blood.']);
  assert.deepEqual(W.splitSentences('القلب يضخ الدم. الرئة تتنفس؟'), ['القلب يضخ الدم.', 'الرئة تتنفس؟']);
});

test('wb searchAnatomyConcepts: broken-plural query finds singular part', () => {
  const parts = [{ ar: 'الشريان الأورطي', en: 'Aorta', concept_ar: 'شريان' },
    { ar: 'الوريد الأجوف', en: 'Vena cava', concept_ar: 'وريد' }];
  assert.equal(W.searchAnatomyConcepts(parts, 'شرايين')[0].concept, 'شريان');
  assert.equal(W.searchAnatomyConcepts(parts, 'أوردة')[0].concept, 'وريد');
  assert.equal(W.searchAnatomyConcepts(parts, 'aorta').length, 1);
  assert.equal(W.searchAnatomyConcepts(parts, 'كلية').length, 0);
});

test('version/cache 5.175 everywhere, modified modules cache-busted', () => {
  assert.equal(D.VERSION, '5.175');
  assert.equal(T.version, '5.175');
  assert.match(sw, /const CACHE = 'apex-27-v5\.175'/);
  assert.ok(idx.includes("const APP_VERSION = '5.175'"));
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive', 'apex-zolai-transport', 'apex-bridge', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.175'), m);
});
