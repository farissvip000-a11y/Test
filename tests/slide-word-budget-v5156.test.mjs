// APEX v5.156: slides <= 25 visible words (countSlideWords + split, never
// truncate, in normalizeDeck), missing_visual gate, and the generation
// path routed through normalizeDeck before preview / file creation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import S from '../apex-studio.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = readFileSync(join(root, 'index.html'), 'utf8');
const cit = { sourceId: 'snell', title: 'Snell', locator: { type: 'page', page: 12 } };
const content = (deck) => deck.slides.filter((s) => s.kind === 'content' || s.kind === 'reveal');
const allWords = (slides) => slides.flatMap((s) => [
  s.claim || '', ...(s.bullets || []),
  ...(s.items || []).flatMap((i) => [i.en || '', i.ar || '']),
  s.explanation || '',
  ...(s.terms || []).flatMap((t) => [t.term, t.def]),
  ...(s.steps || []).flatMap((t) => [t.label, t.text]),
  ...(s.rows || []).flat(),
].join(' ').split(/\s+/).filter(Boolean));

test('countSlideWords: visible text only, notes/citations excluded, no double count', () => {
  assert.equal(S.MAX_SLIDE_WORDS, 25);
  assert.equal(S.countSlideWords({ title: 'Heart pump', claim: 'one two three', big: 'one two three', bullets: ['four five'], notes: 'x '.repeat(60) }), 7);
  assert.equal(S.countSlideWords({ layout: 'bilingual', title: 'Heart', subtitle: 'القلب', items: [{ en: 'left ventricle', ar: 'البطين الأيسر' }], explanation: 'شرح قصير هنا' }), 2 + 4 + 3);
  assert.equal(S.countSlideWords({ layout: 'table', title: 'T', headers: ['A B', 'C'], rows: [['one two', 'three']] }), 1 + 3 + 3);
  assert.equal(S.countSlideWords(null), 0);
});

test('normalizeDeck: over-budget slide splits, every word kept, each slide <= 25', () => {
  const bullet = Array.from({ length: 40 }, (_, i) => 'w' + i).join(' ');
  const deck = S.normalizeDeck({
    title: 'T',
    slides: [{ title: 'Heart', claim: 'The ventricle pumps blood', bullets: [bullet, 'short point'], citations: [cit] }],
  });
  const parts = content(deck);
  assert.ok(parts.length >= 3, `expected split, got ${parts.length}`);
  assert.ok(parts.every((s) => S.countSlideWords(s) <= 25), parts.map((s) => S.countSlideWords(s)).join(','));
  assert.ok(parts.every((s) => s.wordCount === S.countSlideWords(s)));
  const kept = allWords(parts);
  for (let i = 0; i < 40; i++) assert.ok(kept.includes('w' + i), `word w${i} dropped`);
  assert.ok(kept.includes('short') && kept.includes('ventricle'));
  assert.ok(deck.warnings.some((w) => w.code === 'split_word_budget'));
  assert.match(parts[1].title, /\(2\/\d+\)/);
  assert.ok(parts.every((s) => s.notes && s.notes.trim()), 'continuation slides keep speaker notes');
  assert.ok(parts.every((s) => s.citationStatus === 'cited'), 'citations survive the split');
});

test('normalizeDeck: bilingual, table, terms and compare split within budget', () => {
  const bi = S.normalizeDeck({
    title: 'T',
    slides: [{
      layout: 'bilingual', title: 'Heart', subtitle: 'القلب',
      items: [
        { en: 'The left ventricle pumps oxygenated blood into the aorta', ar: 'البطين الأيسر يضخ الدم المؤكسج إلى الشريان الأورطي' },
        { en: 'Its wall is thick and muscular', ar: 'جداره سميك وعضلي' },
      ],
      explanation: 'شرح مفصل يوضح كيف يعمل البطين الأيسر ولماذا جداره سميك وكيف يرتبط ذلك بضغط الدم في الجسم كله',
      citations: [cit],
    }],
  });
  assert.ok(content(bi).every((s) => S.countSlideWords(s) <= 25));
  assert.ok(allWords(content(bi)).includes('oxygenated'));
  assert.ok(allWords(content(bi)).includes('المؤكسج'));

  const table = S.normalizeDeck({
    title: 'T',
    slides: [{
      layout: 'table', title: 'Compare', headers: ['Feature', 'Left', 'Right'],
      rows: [
        ['Wall', 'Very thick muscular wall built for high pressure output', 'Thinner wall built for the low pressure pulmonary circuit'],
        ['Output', 'Systemic circulation to the whole body', 'Pulmonary circulation to the lungs only'],
      ],
      citations: [cit],
    }],
  });
  assert.ok(content(table).every((s) => S.countSlideWords(s) <= 25), content(table).map((s) => S.countSlideWords(s)).join(','));
  assert.ok(allWords(content(table)).includes('pulmonary'));
  assert.ok(content(table).every((s) => s.visualStatus === 'present'), 'table is a visual');

  const terms = S.normalizeDeck({
    title: 'T',
    slides: [{
      layout: 'terms', title: 'Terms', citations: [cit],
      terms: Array.from({ length: 6 }, (_, i) => ({ term: 'Term' + i, def: 'definition words here for this term number ' + i })),
    }],
  });
  assert.ok(content(terms).length > 1);
  assert.ok(content(terms).every((s) => S.countSlideWords(s) <= 25));
  assert.equal(content(terms).flatMap((s) => s.terms).length, 6, 'no term dropped or duplicated');
});

test('missing_visual gate: text-only content warned, visual content passes', () => {
  const deck = S.normalizeDeck({
    title: 'T',
    slides: [
      { title: 'Text only', claim: 'A claim with no picture', bullets: ['point'], citations: [cit] },
      { title: 'With image', claim: 'A claim with a picture', bullets: ['point'], citations: [cit], images: [{ kind: 'source', src: 'p12.png' }] },
      { layout: 'steps', title: 'Path', steps: [{ label: 'Start', text: 'first' }, { label: 'End', text: 'last' }], citations: [cit] },
    ],
  });
  const byTitle = Object.fromEntries(content(deck).map((s) => [s.title, s]));
  assert.equal(byTitle['Text only'].visualStatus, 'missing');
  assert.ok(byTitle['Text only'].warnings.some((w) => w.code === 'missing_visual'));
  assert.equal(byTitle['With image'].visualStatus, 'present');
  assert.equal(byTitle.Path.visualStatus, 'present');
  assert.equal(deck.warnings.filter((w) => w.code === 'missing_visual').length, 1);
  // title/summary/question slides are not gated
  assert.ok(!deck.slides.filter((s) => s.kind !== 'content').some((s) => (s.warnings || []).some((w) => w.code === 'missing_visual')));
});

test('verbatim: splits without dropping, adds no summary/notes/warnings of its own', () => {
  const bullet = Array.from({ length: 40 }, (_, i) => 'v' + i).join(' ');
  const deck = S.normalizeDeck(
    { title: 'T', slides: [{ layout: 'bullets', title: 'A', bullets: [bullet], notes: '', pg: [1] }] },
    { verbatim: true },
  );
  assert.ok(!deck.slides.some((s) => s.kind === 'summary'), 'no invented summary in verbatim mode');
  assert.ok(deck.slides.every((s) => S.countSlideWords(s) <= 25));
  assert.ok(deck.slides.every((s) => s.notes === ''), 'verbatim notes stay empty');
  assert.ok(!deck.warnings.some((w) => ['missing_visual', 'missing_citation', 'summary_slide_added', 'speaker_notes_generated'].includes(w.code)));
  const kept = allWords(deck.slides);
  for (let i = 0; i < 40; i++) assert.ok(kept.includes('v' + i), `verbatim word v${i} dropped`);
});

test('question slide stays whole; reveal splits within budget', () => {
  const deck = S.normalizeDeck({
    title: 'T',
    slides: [{
      kind: 'question', title: 'Check', citations: [cit],
      question: {
        text: 'Which chamber pumps into the aorta and why is its wall thick',
        options: ['Right atrium', 'Left ventricle'], answer: 'Left ventricle',
        explanation: Array.from({ length: 30 }, (_, i) => 'e' + i).join(' '),
      },
    }],
  });
  const q = deck.slides.find((s) => s.kind === 'question');
  assert.ok(q && q.question.options.length === 2 && !q.explanation, 'question intact, explanation not leaked');
  assert.ok(deck.slides.filter((s) => s.kind === 'reveal').every((s) => S.countSlideWords(s) <= 25));
});

test('generation path: preview and file creation both go through normalizeDeck', () => {
  // aiSlides preview: normalize before paginate/preview, warnings surfaced
  assert.match(index, /window\.ApexStudio\.normalizeDeck\(\s*\{ title: \(rawSlides\[0\]/);
  assert.match(index, /verbatim: verb, targetSlides:/);
  assert.match(index, /split_word_budget/);
  assert.match(index, /missing_visual/);
  assert.match(index, /preview\(slides, src, verb\)/);
  // buildPptx: no studio:false bypass left, verbatim forwarded
  assert.ok(!index.includes('opts.studio !== false'), 'studio bypass removed');
  assert.match(index, /verbatim: !!opts\.verbatim/);
  // generation prompt carries the 25-word rule
  assert.match(index, /at most 25 words/);
});
