import { test } from 'node:test';
import assert from 'node:assert/strict';
import S from '../apex-studio.js';

/* ---------- fixtures ---------- */

const pdf = S.normalizeSource({
  id: 'snell', kind: 'pdf', title: 'Snell Anatomy',
  pages: [
    { page: 10, text: 'The brachial plexus arises from roots C5 to T1. It supplies the upper limb.' },
    { page: 11, text: 'الضفيرة العضدية تنشأ من الجذور الرقبية. البطين الأيسر يضخ الدم إلى الشريان الأورطي.' },
    { page: 12, text: 'The left ventricle pumps blood into the aorta. The ventricle wall is thick.' },
  ],
});
const pdfChunks = S.chunkSource(pdf);
const registry = { sources: [pdf], chunks: pdfChunks };
const citPage = (page) => S.makeCitation(pdfChunks.find((c) => c.locator.page === page));

/* ---------- source normalisation ---------- */

test('normalizeSource: pdf pages keep real page numbers', () => {
  assert.equal(pdf.valid, true);
  assert.equal(pdf.kind, 'pdf');
  assert.deepEqual(pdf.units.map((u) => u.page), [10, 11, 12]);
});

test('normalizeSource: pptx slides, timed segments, form-feed pages', () => {
  const deck = S.normalizeSource({ kind: 'pptx', title: 'Lecture', slides: ['Intro', { slide: 7, text: 'Deep dive' }] });
  assert.deepEqual(deck.units.map((u) => u.slide), [1, 7]);
  const audio = S.normalizeSource({ kind: 'audio', title: 'Rec', segments: [{ start: 65, end: 95, text: 'hello' }] });
  assert.equal(audio.units[0].startSec, 65);
  assert.equal(audio.units[0].endSec, 95);
  const ff = S.normalizeSource({ kind: 'pdf', title: 'X', text: 'page one\fpage two' });
  assert.deepEqual(ff.units.map((u) => u.page), [1, 2]);
});

test('normalizeSource: rejects empty / non-object, deterministic id', () => {
  assert.equal(S.normalizeSource(null).valid, false);
  assert.equal(S.normalizeSource({ kind: 'text', text: '  ' }).valid, false);
  const a = S.normalizeSource({ kind: 'text', title: 'T', text: 'same body' });
  const b = S.normalizeSource({ kind: 'text', title: 'T', text: 'same body' });
  assert.equal(a.id, b.id);
  const bad = S.normalizeSource({ kind: 'audio', segments: [{ start: 90, end: 10, text: 'x' }] });
  assert.equal(bad.units[0].endSec, undefined);
  assert.ok(bad.warnings.some((w) => w.code === 'end_before_start_dropped'));
});

/* ---------- chunking + locators ---------- */

test('chunkSource: page/slide/time/offset locators, size budget respected', () => {
  assert.ok(pdfChunks.every((c) => c.sourceId === 'snell' && c.locator.type === 'page'));
  assert.deepEqual(pdfChunks.map((c) => c.locator.page), [10, 11, 12]);

  const long = S.normalizeSource({ id: 'long', kind: 'text', title: 'Long', text: 'Sentence one is here. '.repeat(120) });
  const chunks = S.chunkSource(long, { maxChars: 300 });
  assert.ok(chunks.length > 3);
  assert.ok(chunks.every((c) => c.text.length <= 320));
  assert.ok(chunks.every((c) => c.locator.type === 'offset' && c.locator.charEnd > c.locator.charStart));
  assert.equal(new Set(chunks.map((c) => c.id)).size, chunks.length);
});

test('chunkSource: timed segment split interpolates and flags estimated time', () => {
  const src = S.normalizeSource({ id: 'lec', kind: 'video', title: 'Lecture', segments: [{ startSec: 0, endSec: 600, text: 'word '.repeat(400) }] });
  const chunks = S.chunkSource(src, { maxChars: 400 });
  assert.ok(chunks.length > 1);
  assert.equal(chunks[0].locator.type, 'time');
  assert.ok(chunks.some((c) => c.locator.timeEstimated === true));
  assert.ok(chunks.every((c) => c.locator.startSec >= 0 && c.locator.endSec <= 600));
  assert.match(S.formatLocator(chunks[1].locator, 'en'), /approx/);
});

test('formatLocator / formatTime bilingual', () => {
  assert.equal(S.formatLocator({ page: 12 }, 'en'), 'p. 12');
  assert.equal(S.formatLocator({ page: 12 }, 'ar'), 'ص 12');
  assert.equal(S.formatLocator({ slide: 3 }, 'ar'), 'شريحة 3');
  assert.equal(S.formatTime(65), '1:05');
  assert.equal(S.formatTime(3725), '1:02:05');
});

/* ---------- citations ---------- */

test('makeCitation + openTarget are pure descriptors from real chunks', () => {
  const cit = citPage(12);
  assert.equal(cit.label, 'Snell Anatomy — p. 12');
  assert.equal(cit.openTarget.action, 'open-source');
  assert.equal(cit.openTarget.executed, false);
  assert.equal(cit.openTarget.locator.page, 12);
  assert.equal(S.makeCitation(null), null);
  assert.equal(S.makeCitation({ sourceId: 'x' }), null); // no locator, no citation
  assert.equal(S.openTarget({ sourceId: 'x' }), null);
});

test('validateCitation accepts real, rejects invented source/chunk/locator', () => {
  assert.equal(S.validateCitation(citPage(10), registry).valid, true);
  const codes = (c) => S.validateCitation(c, registry).errors.map((e) => e.code);
  assert.ok(codes({ sourceId: 'ghost', locator: { page: 1 } }).includes('unknown_source'));
  assert.ok(codes({ ...citPage(10), chunkId: 'snell#c99' }).includes('unknown_chunk'));
  assert.ok(codes({ ...citPage(10), locator: { type: 'page', page: 999 } }).includes('locator_mismatch'));
  assert.ok(codes({ sourceId: 'snell', locator: { type: 'page', page: 999 } }).includes('locator_not_in_source'));
  assert.ok(codes({ sourceId: 'snell', label: '[S1]', locator: { page: 10 } }).includes('placeholder_citation'));
  assert.ok(codes({ sourceId: 'snell' }).includes('missing_locator'));
  assert.equal(S.validateCitation(null, registry).valid, false);
  // locator-only citation that truly lands in the source is accepted
  assert.equal(S.validateCitation({ sourceId: 'snell', locator: { type: 'page', page: 11 } }, registry).valid, true);
});

/* ---------- local search (Arabic + English) ---------- */

test('searchChunks: English ranking, phrase bonus, positions returned', () => {
  const hits = S.searchChunks(pdfChunks, 'left ventricle pumps aorta');
  assert.ok(hits.length >= 1);
  assert.equal(hits[0].locator.page, 12);
  assert.ok(hits[0].score > 0 && hits[0].snippet.length > 0);
  assert.match(hits[0].label, /p\. 12/);
  const phrase = S.searchChunks(pdfChunks, 'brachial plexus');
  assert.equal(phrase[0].locator.page, 10);
  assert.deepEqual(S.searchChunks(pdfChunks, '   '), []);
  assert.deepEqual(S.searchChunks(pdfChunks, 'zzzqqq'), []);
  assert.equal(S.searchChunks(pdfChunks, 'the', { limit: 1 }).length, 1);
});

test('searchChunks: Arabic folding (ة/ه, إ/ا, diacritics, digits)', () => {
  assert.equal(S.normalizeSearchText('الضَّفيرةُ'), 'الضفيره');
  assert.equal(S.normalizeSearchText('إلى ١٢'), 'الي 12');
  const hits = S.searchChunks(pdfChunks, 'الضفيره العضديه'); // ه instead of ة
  assert.equal(hits[0].locator.page, 11);
  const hits2 = S.searchChunks(pdfChunks, 'البطين الايسر يضخ');
  assert.equal(hits2[0].locator.page, 11);
});

/* ---------- link proposals ---------- */

test('linkProposal: awaiting-approval, never auto-executed, validated', () => {
  const chunk = pdfChunks[2];
  for (const [kind, payload] of [
    ['card', { front: 'Which chamber pumps to the aorta?', back: 'Left ventricle' }],
    ['question', { text: 'Which chamber…?', options: ['RV', 'LV'], correct: 1 }],
    ['anatomy', { structureId: 'bp3d-left-ventricle' }],
  ]) {
    const p = S.linkProposal({ kind, chunk, payload, registry });
    assert.equal(p.status, 'awaiting-approval');
    assert.equal(p.autoExecute, false);
    assert.equal(p.executed, false);
    assert.equal(p.requiresApproval, true);
    assert.equal(p.valid, true, JSON.stringify(p.errors));
    assert.equal(p.citation.locator.page, 12);
  }
  assert.equal(S.linkProposal({ kind: 'card', payload: { front: 'x' } }).valid, false); // no citation
  assert.equal(S.linkProposal({ kind: 'teleport', chunk, payload: {} }).valid, false);
  const invented = S.linkProposal({ kind: 'card', citation: { sourceId: 'ghost', locator: { page: 1 } }, payload: { front: 'x' }, registry });
  assert.equal(invented.valid, false);
  assert.equal(invented.status, 'awaiting-approval'); // still inert
});

/* ---------- template modes ---------- */

test('TEMPLATE_MODES A/B/C/D/E/F with F source-scene default (v5.290)', () => {
  assert.deepEqual(Object.keys(S.TEMPLATE_MODES), ['A', 'B', 'C', 'D', 'E', 'F']);
  assert.equal(S.DEFAULT_TEMPLATE_MODE, 'F');
  assert.equal(S.TEMPLATE_MODES.F.isDefault, true);
  assert.equal(S.normalizeTemplateMode('c'), 'C');
  assert.equal(S.normalizeTemplateMode('nonsense'), 'F');
  assert.equal(S.normalizeTemplateMode(undefined), 'F');
});

/* ---------- deck normalisation ---------- */

const baseDeck = () => ({
  title: 'Heart basics',
  links: { cards: [{ id: 'card-1', label: 'LV card' }], exam: ['q-9'], anatomy: [{ structureId: 'bp3d-lv', label: 'Left ventricle' }] },
  slides: [
    { layout: 'title', title: 'Heart basics' },
    { title: 'Pump', claim: 'The left ventricle pumps into the aorta [S1].', bullets: ['Thick wall'], citations: [citPage(12)] },
    { title: 'Uncited', claim: 'Something unsourced [S2].', bullets: [] },
  ],
});

test('normalizeDeck: placeholders banned, real citation kept, missing citation warned', () => {
  const deck = S.normalizeDeck(baseDeck(), { registry });
  assert.equal(deck.templateMode, 'F');
  const allText = JSON.stringify(deck.slides);
  assert.ok(!/\[S\d+\]/.test(allText), 'no [S1]/[S2] in final deck');
  const pump = deck.slides.find((s) => s.title === 'Pump');
  assert.equal(pump.citationStatus, 'cited');
  assert.deepEqual(pump.pg, [12]);
  assert.match(pump.notes, /Snell Anatomy — p\. 12/);
  const uncited = deck.slides.find((s) => s.title === 'Uncited');
  assert.equal(uncited.citationStatus, 'warning-no-valid-citation');
  assert.match(uncited.warning, /Warning|تحذير/);
  assert.ok(deck.warnings.some((w) => w.code === 'placeholder_citation_removed'));
  assert.ok(deck.warnings.some((w) => w.code === 'missing_citation'));
});

test('normalizeDeck: invented citation removed, not silently kept', () => {
  const input = baseDeck();
  input.slides[1].citations = [{ sourceId: 'snell', chunkId: 'snell#c0', title: 'Snell', label: 'Snell — p. 999', locator: { type: 'page', page: 999 } }];
  const deck = S.normalizeDeck(input, { registry });
  const pump = deck.slides.find((s) => s.title === 'Pump');
  assert.equal(pump.citations.length, 0);
  assert.equal(pump.citationStatus, 'warning-no-valid-citation');
  assert.ok(deck.warnings.some((w) => w.code === 'invented_citation_removed'));
});

test('normalizeDeck: one claim per slide (claims[] split, bullet overflow split)', () => {
  const deck = S.normalizeDeck({
    title: 'T',
    slides: [{ title: 'Multi', claims: ['Claim one.', 'Claim two.', 'Claim three.'], citations: [citPage(10)] }],
  }, { registry });
  const content = deck.slides.filter((s) => s.kind === 'content');
  assert.equal(content.length, 3);
  assert.deepEqual(content.map((s) => s.claim), ['Claim one.', 'Claim two.', 'Claim three.']);
  assert.ok(deck.warnings.some((w) => w.code === 'split_multi_claim'));

  const many = S.normalizeDeck({
    title: 'T', templateMode: 'B',
    slides: [{ title: 'Many', claim: 'One claim.', bullets: ['a', 'b', 'c', 'd', 'e'], citations: [citPage(10)] }],
  }, { registry });
  const parts = many.slides.filter((s) => s.kind === 'content');
  assert.equal(parts.length, 2); // B budget = 3 bullets
  assert.ok(parts.every((s) => s.bullets.length <= 3));
});

test('normalizeDeck: question hides answer, reveal slide follows separately', () => {
  const deck = S.normalizeDeck({
    title: 'Quiz',
    slides: [{
      kind: 'question', title: 'Check',
      question: { text: 'Which chamber pumps into the aorta? Answer: Left ventricle',
        options: ['Right atrium', 'Left ventricle'], correct: 1, explanation: 'It feeds the systemic circulation.' },
      notes: 'الإجابة: Left ventricle — do not say it yet.',
      citations: [citPage(12)],
    }],
  }, { registry });
  const [q, reveal] = deck.slides;
  assert.equal(q.kind, 'question');
  assert.equal(q.revealPending, true);
  assert.equal(q.question.answer, undefined);
  assert.equal(q.question.correct, undefined);
  assert.ok(!/Answer:|الإجابة:/.test(q.claim + q.notes), 'no explicit reveal on question slide');
  assert.ok(!q.notes.includes('Left ventricle'), 'answer scrubbed from speaker notes');
  assert.equal(reveal.kind, 'reveal');
  assert.equal(reveal.claim, 'Left ventricle');
  assert.match(reveal.bullets.join(' '), /systemic/);
  assert.equal(reveal.citationStatus, 'cited');
});

test('normalizeDeck: caller reveal not duplicated; answerless question warned', () => {
  const deck = S.normalizeDeck({
    title: 'Q',
    slides: [
      { kind: 'question', question: { text: 'Pick?', options: ['A', 'B'], answer: 'A' }, citations: [citPage(10)] },
      { kind: 'reveal', claim: 'A', citations: [citPage(10)] },
      { kind: 'question', question: { text: 'No answer here?', options: ['A', 'B'] }, citations: [citPage(10)] },
    ],
  }, { registry });
  assert.equal(deck.slides.filter((s) => s.kind === 'reveal').length, 1);
  assert.ok(deck.warnings.some((w) => w.code === 'question_without_answer'));
});

test('normalizeDeck: speaker notes on every slide; summary last with links', () => {
  const deck = S.normalizeDeck(baseDeck(), { registry });
  assert.ok(deck.slides.every((s) => s.notes && s.notes.trim().length > 0));
  const summary = deck.slides[deck.slides.length - 1];
  assert.equal(summary.kind, 'summary');
  assert.equal(summary.layout, 'summary');
  assert.equal(deck.summary.links.flashcards.length, 1);
  assert.equal(deck.summary.links.exam.length, 1);
  assert.equal(deck.summary.links.anatomy.length, 1);
  assert.match(summary.bullets.join('\n'), /Flashcard: LV card/);
  assert.match(summary.bullets.join('\n'), /Anatomy: Left ventricle/);
  const bare = S.normalizeDeck({ title: 'T', slides: [{ claim: 'x', citations: [citPage(10)] }] }, { registry });
  assert.ok(bare.warnings.some((w) => w.code === 'missing_summary_links'));
});

test('normalizeDeck: unsourced numbers labelled illustrative, sourced kept', () => {
  const deck = S.normalizeDeck({
    title: 'Stats',
    slides: [
      { title: 'Guess', claim: 'Rates vary.', stats: [{ value: '70%', label: 'success rate' }] },
      { title: 'Sourced', claim: 'From the book.', stats: [{ value: '5', label: 'roots' }], citations: [citPage(10)] },
      { title: 'Marked', claim: 'Example.', stats: [{ value: '3x', label: 'faster', illustrative: true }], citations: [citPage(10)] },
    ],
  }, { registry });
  const guess = deck.slides.find((s) => s.title === 'Guess');
  assert.equal(guess.stats[0].illustrative, true);
  assert.match(guess.bullets.join(' '), /illustrative/);
  assert.ok(deck.warnings.some((w) => w.code === 'number_labeled_illustrative'));
  const sourced = deck.slides.find((s) => s.title === 'Sourced');
  assert.equal(sourced.stats[0].illustrative, false);
  const marked = deck.slides.find((s) => s.title === 'Marked');
  assert.match(marked.stats[0].label, /illustrative/);
});

test('normalizeDeck: input not mutated; validateDeck reports problems', () => {
  const input = baseDeck();
  const before = JSON.stringify(input);
  S.normalizeDeck(input, { registry });
  assert.equal(JSON.stringify(input), before);
  const v = S.validateDeck({ slides: [] });
  assert.equal(v.valid, false);
  assert.ok(v.problems.some((p) => p.code === 'deck_empty'));
});

/* ---------- anatomy image gate ---------- */

test('validateAnatomyImage: BodyParts3D + attribution only', () => {
  const good = { kind: 'anatomy', provider: 'BodyParts3D', attribution: 'BodyParts3D (DBCLS), CC BY-SA', structureId: 'FMA7163' };
  assert.equal(S.validateAnatomyImage(good).valid, true);
  const codes = (img) => S.validateAnatomyImage(img).errors.map((e) => e.code);
  assert.ok(codes({ ...good, provider: 'Wikipedia' }).includes('anatomy_provider_not_bodyparts3d'));
  assert.ok(codes({ ...good, attribution: '' }).includes('missing_attribution'));
  assert.ok(codes({ ...good, attribution: 'some blog' }).includes('attribution_must_name_bodyparts3d'));
  assert.ok(codes({ ...good, primitive: true }).includes('primitive_anatomy_rejected'));
  assert.ok(codes({ ...good, alt: 'primitive schematic organ drawing' }).includes('primitive_anatomy_rejected'));
  assert.ok(codes({ ...good, aiGenerated: true }).includes('ai_anatomy_rejected'));
  assert.ok(codes({ ...good, generator: 'DALL-E' }).includes('ai_anatomy_rejected'));
});

test('normalizeDeck: bad anatomy images dropped, good kept with attribution in notes', () => {
  const deck = S.normalizeDeck({
    title: 'Anatomy',
    slides: [{
      title: 'Ventricle', claim: 'Thick wall.', citations: [citPage(12)],
      images: [
        { kind: 'anatomy', provider: 'BodyParts3D', attribution: 'BodyParts3D (DBCLS)', structureId: 'FMA7163' },
        { kind: 'anatomy', provider: 'AI', aiGenerated: true, src: 'x.png', attribution: 'AI' },
        { kind: 'source', src: 'page12.png' }, // copied source picture: allowed
      ],
    }],
  }, { registry });
  const slide = deck.slides.find((s) => s.title === 'Ventricle');
  assert.equal(slide.images.length, 2);
  assert.ok(!slide.images.some((i) => i.aiGenerated));
  assert.match(slide.notes, /BodyParts3D \(DBCLS\)/);
  assert.ok(deck.warnings.some((w) => w.code === 'anatomy_image_rejected'));
});

/* ---------- PPTX animation XML ---------- */

// Minimal well-formedness check: balanced tags, quoted attrs, no stray '<'.
function assertWellFormedXml(xml, label) {
  const stack = [];
  const re = /<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>/g;
  let m, last = 0;
  while ((m = re.exec(xml)) !== null) {
    assert.ok(!xml.slice(last, m.index).includes('<'), label + ': stray <');
    last = re.lastIndex;
    if (m[1] === '/') assert.equal(stack.pop(), m[2], label + ': mismatched close ' + m[2]);
    else if (m[4] !== '/') stack.push(m[2]);
  }
  assert.deepEqual(stack, [], label + ': unclosed tags');
}

test('transitionXml: fade/push/wipe/cover/none + template aliases, rejects junk', () => {
  for (const mode of ['fade', 'push', 'wipe', 'cover']) {
    const xml = S.transitionXml(mode);
    assertWellFormedXml(xml, mode);
    assert.match(xml, new RegExp('<p:transition[^>]*><p:' + mode + '[ />]'));
  }
  assert.equal(S.transitionXml('none'), '');
  assert.match(S.transitionXml('B'), /<p:push /);   // template B default transition
  assert.match(S.transitionXml('A'), /<p:fade /);
  assert.match(S.transitionXml('push', { dir: 'r', speed: 'fast' }), /spd="fast"><p:push dir="r"/);
  assert.throws(() => S.transitionXml('explode'), TypeError);
  assert.throws(() => S.transitionXml('push"><script>'), TypeError);
});

test('timingXml: sequential fade click groups, unique node ids, spid targets', () => {
  const xml = S.timingXml([3, 5, 8]);
  assertWellFormedXml(xml, 'timing');
  assert.equal((xml.match(/evt="onClick"/g) || []).length, 3);
  assert.equal((xml.match(/presetClass="entr"/g) || []).length, 3);
  assert.equal((xml.match(/filter="fade"/g) || []).length, 3);
  assert.deepEqual([...xml.matchAll(/spid="(\d+)"/g)].map((m) => Number(m[1])), [3, 3, 5, 5, 8, 8]);
  const nodeIds = [...xml.matchAll(/<p:cTn id="(\d+)"/g)].map((m) => m[1]);
  assert.equal(new Set(nodeIds).size, nodeIds.length, 'cTn ids unique');
  assert.match(xml, /nodeType="mainSeq"/);
  assert.match(xml, /evt="onNext"/);
  assert.equal(S.timingXml([]), '');
  assert.deepEqual([...S.timingXml([4, 4]).matchAll(/evt="onClick"/g)].length, 1); // deduped
  assert.throws(() => S.timingXml([0]), TypeError);
  assert.throws(() => S.timingXml(['3"><x']), TypeError);
  assert.throws(() => S.timingXml([-2]), TypeError);
});

test('injectSlideAnimation: schema order, idempotent, shape extraction', () => {
  const slide = '<?xml version="1.0"?><p:sld xmlns:p="urn:p" xmlns:a="urn:a"><p:cSld><p:spTree>'
    + '<p:nvGrpSpPr><p:cNvPr id="1" name=""/></p:nvGrpSpPr>'
    + '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/></p:nvSpPr></p:sp>'
    + '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Body"/></p:nvSpPr></p:sp>'
    + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
  assert.deepEqual(S.shapeIdsFromXml(slide), [2, 3]);
  const animated = S.injectSlideAnimation(slide, { transition: 'B', animate: 'all' });
  assertWellFormedXml(animated.replace('<?xml version="1.0"?>', ''), 'slide');
  assert.ok(animated.indexOf('</p:clrMapOvr>') < animated.indexOf('<p:transition'));
  assert.ok(animated.indexOf('</p:transition>') < animated.indexOf('<p:timing>'));
  assert.ok(animated.indexOf('</p:timing>') < animated.indexOf('</p:sld>'));
  const again = S.injectSlideAnimation(animated, { transition: 'fade', shapeIds: [2] });
  assert.equal((again.match(/<p:transition/g) || []).length, 1);
  assert.equal((again.match(/<p:timing>/g) || []).length, 1);
  assert.match(again, /<p:fade /);
  assert.throws(() => S.injectSlideAnimation('<p:cSld/>', { transition: 'fade' }), TypeError);
});

test('escapeXml neutralises markup', () => {
  assert.equal(S.escapeXml('<a b="c">&\''), '&lt;a b=&quot;c&quot;&gt;&amp;&apos;');
});
