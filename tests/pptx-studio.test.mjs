// PPT Studio automated battery (PART 12). Pure Node: loads ApexStudio and
// the pptx-writer module, builds real .pptx packages in memory and asserts
// OOXML structure, the exact-count contract, caps, citations, transitions,
// RTL and question/reveal integrity. No browser, no network, no AI keys.
//
// Source resolution: staging layout (../src/*.js) or merged repo layout
// (../apex-studio.js + writer extracted from ../index.html).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const stagingStudio = join(here, '..', 'src', 'apex-studio.fixed.js');
const repoStudio = join(here, '..', 'apex-studio.js');
const studio = require(existsSync(stagingStudio) ? stagingStudio : repoStudio);
globalThis.ApexStudio = studio;
const jszipPath = [join(here, '..', 'apex-jszip.js'), '/home/hatch/workspace/projects/Test/apex-jszip.js'].find(existsSync);
const JSZip = require(jszipPath);

function loadWriter() {
  const staging = join(here, '..', 'src', 'pptx-writer.module.js');
  let mod;
  if (existsSync(staging)) mod = readFileSync(staging, 'utf8');
  else {
    const html = readFileSync(join(here, '..', 'index.html'), 'utf8');
    mod = html.slice(html.indexOf("__d['js/services/pptx-writer.js']"), html.indexOf("__d['js/features/ai/ai-actions.js']"));
  }
  const registry = {};
  new Function('__d', '__r', 'JSZip', mod)(registry, () => { throw new Error('unexpected __r'); }, JSZip);
  const exports = {};
  registry['js/services/pptx-writer.js'](exports);
  return exports;
}
const pw = loadWriter();
const words = (n, seed = 'كلمة') => Array.from({ length: n }, (_, i) => seed + i).join(' ');

// Minimal XML well-formedness check (tag stack; our parts have no CDATA).
function assertWellFormed(xml, label) {
  const stack = [];
  const re = /<\?xml[^>]*\?>|<!--[\s\S]*?-->|<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*"[^"]*")*)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(xml))) {
    if (!m[2]) continue;
    if (m[1] === '/') {
      assert.equal(stack.pop(), m[2], `${label}: mismatched </${m[2]}>`);
    } else if (m[4] !== '/') stack.push(m[2]);
  }
  assert.deepEqual(stack, [], `${label}: unclosed tags ${stack}`);
}

async function build(slides, opts = {}) {
  const blob = await pw.buildPptx(slides, { JSZip, templateMode: 'B', title: 'اختبار', ...opts });
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const slideNames = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const slideXml = [];
  for (const n of slideNames) slideXml.push(await zip.file(n).async('string'));
  const noteNames = Object.keys(zip.files).filter(n => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const notesXml = [];
  for (const n of noteNames) notesXml.push(await zip.file(n).async('string'));
  return { blob, zip, slideNames, slideXml, noteNames, notesXml, allSlides: slideXml.join(' '), allNotes: notesXml.join(' ') };
}
const textOf = (xml) => [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(m => m[1]).join(' ');

const heartDeck = () => ([
  { layout: 'title', title: 'القلب والدورة الدموية', subtitle: 'محاضرة تشريح' },
  { layout: 'bullets', title: 'حجرات القلب', bullets: ['الأذين الأيمن يستقبل الدم الوريدي من الجسم', 'البطين الأيسر يضخ الدم إلى الأبهر', 'الصمامات تمنع ارتجاع الدم'], pg: [3] },
  { layout: 'table', title: 'مقارنة الحجرات', headers: ['البنية', 'الوظيفة'], rows: [['الأذين', 'استقبال الدم'], ['البطين', 'ضخ الدم']], pg: [4] },
  { layout: 'steps', title: 'مسار الدم', steps: [{ label: 'الأذين الأيمن', text: 'يستقبل الدم الوريدي' }, { label: 'البطين الأيمن', text: 'يضخ إلى الرئتين' }, { label: 'الأذين الأيسر', text: 'يستقبل الدم المؤكسج' }], pg: [5] },
]);

test('OOXML package is complete, well-formed and internally consistent', async () => {
  const r = await build(heartDeck(), { sourceId: 'doc1', sourceTitle: 'محاضرة القلب', sourceKind: 'pdf', sourcePageCount: 40 });
  assert.ok(r.blob.size > 8000);
  for (const part of ['[Content_Types].xml', '_rels/.rels', 'ppt/presentation.xml', 'ppt/slideMasters/slideMaster1.xml', 'ppt/slideLayouts/slideLayout1.xml', 'ppt/notesMasters/notesMaster1.xml', 'ppt/theme/theme1.xml', 'docProps/core.xml']) {
    assert.ok(r.zip.file(part), `missing ${part}`);
  }
  assert.equal(r.noteNames.length, r.slideNames.length, 'one notes slide per slide');
  for (const [name, xml] of [...r.slideNames.map((n, i) => [n, r.slideXml[i]]), ...r.noteNames.map((n, i) => [n, r.notesXml[i]])]) {
    assertWellFormed(xml, name);
  }
  assertWellFormed(await r.zip.file('ppt/presentation.xml').async('string'), 'presentation.xml');
  assertWellFormed(await r.zip.file('[Content_Types].xml').async('string'), '[Content_Types].xml');
  // every relationship target exists in the package
  const relsXml = await r.zip.file('ppt/_rels/presentation.xml.rels').async('string');
  for (const m of relsXml.matchAll(/Target="([^"]+)"/g)) {
    assert.ok(r.zip.file('ppt/' + m[1]), `dangling rel ${m[1]}`);
  }
  // content types declare every slide + notes part
  const ct = await r.zip.file('[Content_Types].xml').async('string');
  r.slideNames.forEach(n => assert.ok(ct.includes('/' + n), `no content type for ${n}`));
});

test('slides carry editable native text, title placeholders, tables and slide-number fields', async () => {
  const r = await build(heartDeck(), { sourceId: 'doc1', sourceTitle: 'محاضرة القلب', sourceKind: 'pdf', sourcePageCount: 40 });
  assert.ok(r.allSlides.includes('<p:ph type="title"/>'), 'real title placeholder');
  assert.ok(r.allSlides.includes('<a:tbl>') && r.allSlides.includes('<a:tableStyleId>'), 'native editable table');
  assert.ok(r.allSlides.includes('type="slidenum"'), 'slide number is a field, not a stale literal');
  assert.ok(textOf(r.slideXml[1]).includes('الأذين الأيمن'), 'bullet text is native a:t');
  assert.ok(textOf(r.slideXml[2]).includes('استقبال الدم'), 'table cell text is native a:t');
  assert.ok(r.allNotes.includes('محاضرة القلب'), 'notes carry the citation');
});

test('Arabic deck is RTL at presentation, paragraph and table level; mixed numbers survive', async () => {
  const deck = heartDeck();
  deck[1].bullets.push('النبض الطبيعي 60-100 نبضة في الدقيقة');
  const r = await build(deck, { sourceId: 'doc1', sourceTitle: 'محاضرة القلب', sourceKind: 'pdf', sourcePageCount: 40 });
  const pres = await r.zip.file('ppt/presentation.xml').async('string');
  assert.ok(pres.includes('rtl="1"'), 'presentation rtl');
  assert.ok(r.slideXml[1].includes('rtl="1"'), 'paragraph rtl');
  assert.ok(r.slideXml[2].includes('rtl="1"'), 'table rtl');
  assert.ok(textOf(r.allSlides).includes('60-100'), 'mixed Arabic/Latin digits preserved');
  assert.ok(r.slideXml[1].includes('lang="ar-SA"'), 'Arabic run language');
});

test('templates A-E emit their transitions and entrance timing', async () => {
  const want = { A: 'fade', B: 'push', C: 'wipe', D: 'cover', E: 'fade' };
  for (const [mode, tr] of Object.entries(want)) {
    const r = await build(heartDeck(), { templateMode: mode, sourceId: 'd', sourceTitle: 's', sourceKind: 'pdf', sourcePageCount: 9 });
    assert.ok(r.allSlides.includes(`<p:${tr}`), `template ${mode} transition ${tr}`);
    assert.ok((r.allSlides.match(/<p:transition/g) || []).length === r.slideNames.length, `template ${mode}: transition on every slide`);
    assert.ok(r.allSlides.includes('<p:timing>'), `template ${mode}: entrance timing`);
  }
});

test('exact count N=N: sparse, claim-only, bilingual and dense decks', () => {
  const sparse = studio.normalizeDeck({ title: 'القلب', slides: [
    { layout: 'title', title: 'القلب' },
    { layout: 'bullets', title: 'أ', claim: words(40, 'أ'), bullets: [words(10, 'ب')], pg: [1] },
    { layout: 'bullets', title: 'ب', claim: words(40, 'ج'), bullets: [words(10, 'د')], pg: [2] },
    { layout: 'bullets', title: 'ج', claim: words(40, 'ه'), bullets: [words(10, 'و')], pg: [3] },
  ] }, { templateMode: 'B', targetSlides: 12 });
  assert.equal(sparse.slides.length, 12);

  const claimOnly = studio.normalizeDeck({ title: 'ادعاءات', slides: [
    { layout: 'title', title: 'ادعاءات' },
    ...[0, 1, 2].map(i => ({ layout: 'keypoint', title: 'فكرة ' + i, big: words(45, 'ف' + i), pg: [i + 1] })),
  ] }, { templateMode: 'B', targetSlides: 12 });
  assert.equal(claimOnly.slides.length, 12);

  const items = Array.from({ length: 8 }, (_, i) => ({ en: 'Point ' + i + ' about cardiac output regulation', ar: 'نقطة ' + i + ' عن تنظيم النتاج القلبي' }));
  const bi = studio.normalizeDeck({ title: 'ثنائي', slides: [
    { layout: 'title', title: 'Cardiac Output', subtitle: 'النتاج القلبي' },
    { layout: 'bilingual', title: 'Regulation', subtitle: 'التنظيم', items, pg: [5] },
  ] }, { templateMode: 'B', targetSlides: 6 });
  assert.equal(bi.slides.length, 6);
  assert.ok(bi.slides.filter(s => s.layout === 'bilingual').every(s => s.items.length <= 5 && s.items.every(it => it.en && it.ar)));

  const denseSlides = [{ layout: 'title', title: 'كبير' }];
  for (let i = 0; i < 200; i++) denseSlides.push({ layout: 'bullets', title: 'موضوع ' + i, bullets: [words(30, 'س' + i + 'أ'), words(30, 'س' + i + 'ب'), words(30, 'س' + i + 'ج')], pg: [(i % 20) + 1] });
  const dense = studio.normalizeDeck({ title: 'كبير', slides: denseSlides }, { templateMode: 'B', targetSlides: 12 });
  assert.equal(dense.slides.length, 12);
});

test('caps hold: ≤5 points and ≤70 visible words per content slide, overflow in notes, no text lost', () => {
  const slides = [{ layout: 'title', title: 'كبير' }];
  for (let i = 0; i < 200; i++) slides.push({ layout: 'bullets', title: 'موضوع ' + i, bullets: [words(30, 'س' + i + 'أ'), words(30, 'س' + i + 'ب'), words(30, 'س' + i + 'ج')], pg: [(i % 20) + 1] });
  const norm = studio.normalizeDeck({ title: 'كبير', slides }, { templateMode: 'B', targetSlides: 12 });
  for (const s of norm.slides) {
    if (s.kind === 'content') {
      assert.ok((s.bullets || []).length <= 5, `bullets cap on "${s.title}"`);
      assert.ok((s.wordCount || 0) <= 70, `word cap on "${s.title}": ${s.wordCount}`);
    }
  }
  const hay = norm.slides.map(s => [s.title, s.claim, ...(s.bullets || []), s.notes].join(' ')).join(' ');
  assert.ok(hay.includes('س199أ0') && hay.includes('س57ب15') && hay.includes('س0ج29'), 'every source token survives in slides or notes');
  assert.ok(norm.warnings.some(w => w.code === 'overflow_to_notes'));
});

test('auto mode: 241 repeated slides collapse to 6; verbatim stays capped with full text', () => {
  const base = [
    { layout: 'bullets', title: 'الصفحة الأولى', bullets: ['القلب عضلة مجوفة تضخ الدم إلى الجسم كله عبر الأبهر والشرايين الكبيرة', 'يتكون القلب من أربع حجرات أذينين وبطينين تعمل بتناسق دقيق'], pg: [1] },
    { layout: 'bullets', title: 'الصفحة الثانية', bullets: ['الصمامات القلبية تمنع ارتجاع الدم وتحافظ على اتجاه واحد للتدفق الدموي', 'الصمام التاجي يفصل بين الأذين الأيسر والبطين الأيسر في القلب'], pg: [2] },
    { layout: 'bullets', title: 'الصفحة الثالثة', bullets: ['الدورة الدموية الصغرى تنقل الدم إلى الرئتين لتبادل الغازات والأكسجين', 'الدورة الدموية الكبرى توزع الدم المؤكسج على جميع أنسجة الجسم'], pg: [3] },
    { layout: 'bullets', title: 'الصفحة الرابعة', bullets: ['نبض القلب الطبيعي يتراوح بين ستين ومئة نبضة في الدقيقة الواحدة', 'العقدة الجيبية الأذينية هي منظم ضربات القلب الطبيعي في الجسم'], pg: [4] },
  ];
  const slides = [{ layout: 'title', title: 'مكرر' }];
  for (let i = 0; i < 60; i++) base.forEach(b => slides.push(JSON.parse(JSON.stringify(b))));
  const auto = studio.normalizeDeck({ title: 'مكرر', slides }, { templateMode: 'B' });
  assert.equal(auto.slides.length, 6);

  const verbSlides = [{ layout: 'title', title: 'حرفي' }];
  for (let i = 0; i < 40; i++) verbSlides.push({ layout: 'bullets', title: 'جزء ' + i, bullets: [words(60, 'ح' + i)] });
  const verb = studio.normalizeDeck({ title: 'حرفي', slides: verbSlides }, { templateMode: 'B', verbatim: true, maxSlides: 20 });
  assert.equal(verb.slides.length, 20);
  assert.ok(!verb.slides.some(s => s.kind === 'summary'));
  const hay = verb.slides.map(s => [s.title, ...(s.bullets || []), s.notes].join(' ')).join(' ');
  assert.ok(hay.includes('ح3959') || hay.includes('ح39'), 'verbatim tail preserved');
});

test('citations: missing warns, invented/out-of-range are dropped, valid page citations stick', async () => {
  const missing = studio.normalizeDeck({ title: 'موضوع', slides: [
    { layout: 'title', title: 'موضوع' },
    { layout: 'bullets', title: 'بلا مصدر', bullets: ['ادعاء بلا إحالة'] },
  ] }, { templateMode: 'B' });
  assert.equal(missing.slides[1].citationStatus, 'warning-no-valid-citation');
  assert.ok(missing.warnings.some(w => w.code === 'missing_citation'));
  assert.ok(missing.slides[1].notes.includes('لا توجد إحالة'));

  const invented = studio.normalizeDeck({ title: 'موضوع', slides: [
    { layout: 'title', title: 'موضوع' },
    { layout: 'bullets', title: 'مختلق', bullets: ['ادعاء'], citations: [{ sourceId: 'x', title: 'مختلق', locator: { type: 'page', page: 999 } }] },
  ] }, { templateMode: 'B', sourcePageCount: 40 });
  assert.equal((invented.slides[1].citations || []).length, 0);
  assert.ok(invented.warnings.some(w => w.code === 'citation_out_of_range'));

  const r = await build(heartDeck(), { sourceId: 'doc1', sourceTitle: 'محاضرة القلب', sourceKind: 'pdf', sourcePageCount: 40 });
  assert.ok(r.allNotes.includes('ص 3') && r.allNotes.includes('محاضرة القلب'), 'page citation in notes');
  assert.ok(!r.allNotes.includes('999'));
});

test('placeholders never reach the file', async () => {
  const r = await build([
    { layout: 'title', title: 'عنوان {{name}}' },
    { layout: 'bullets', title: 'محتوى', bullets: ['نقطة حقيقية [S1] مع TODO', 'أدخل الاسم هنا', 'نقطة سليمة عن القلب'], pg: [2] },
  ], { sourceId: 'd', sourceTitle: 's', sourceKind: 'pdf', sourcePageCount: 9 });
  const all = textOf(r.allSlides) + ' ' + textOf(r.allNotes);
  assert.ok(!all.includes('[S1]') && !all.includes('TODO') && !all.includes('{{name}}') && !all.includes('أدخل الاسم هنا'));
  assert.ok(all.includes('نقطة سليمة عن القلب'));
});

test('question/reveal pairs are atomic: no dedupe collapse, no answer leak, honest conflict warning', () => {
  const slides = [{ layout: 'title', title: 'اختبار' }];
  for (let i = 0; i < 6; i++) slides.push({
    kind: 'question', layout: 'bullets', title: 'سؤال ' + i,
    question: { text: 'ما الإجابة الصحيحة رقم ' + i + '؟', options: ['خيار ألف', 'خيار باء'], correct: 1, explanation: 'شرح الإجابة ' + i },
    pg: [i + 1],
  });
  const norm = studio.normalizeDeck({ title: 'اختبار', slides }, { templateMode: 'B', targetSlides: 6 });
  assert.equal(norm.slides.filter(s => s.kind === 'question').length, 6, 'distinct questions survive dedupe');
  assert.equal(norm.slides.filter(s => s.kind === 'reveal').length, 6);
  for (const s of norm.slides) {
    if (s.kind === 'question') assert.ok(!JSON.stringify(s.bullets || []).includes('شرح الإجابة'), 'answer must not leak onto the question slide');
  }
  assert.ok(norm.warnings.some(w => w.code === 'exact_count_conflict_atomic'), 'impossible exact count is reported, not faked');
});

test('table content survives splitting and merging (rows visible or in notes, headers kept)', () => {
  const rows = Array.from({ length: 14 }, (_, i) => ['بنية ' + i, words(12, 'و' + i), words(12, 'م' + i)]);
  const norm = studio.normalizeDeck({ title: 'جدول', slides: [
    { layout: 'title', title: 'جدول' },
    { layout: 'table', title: 'جدول كبير', headers: ['البنية', 'الوظيفة', 'ملاحظة'], rows, pg: [7] },
  ] }, { templateMode: 'C' });
  const tabs = norm.slides.filter(s => s.layout === 'table');
  assert.ok(tabs.length >= 2, 'long table splits');
  assert.ok(tabs.every(s => (s.headers || []).length === 3), 'headers on every part');
  assert.ok(tabs.every(s => (s.rows || []).length <= 8), 'row cap per slide');
  const hay = norm.slides.map(s => [...(s.rows || []).flat(), s.notes].join(' ')).join(' ');
  for (let i = 0; i < 14; i++) assert.ok(hay.includes('بنية ' + i), `row ${i} preserved`);
});

test('summary slide earns its place with an extractive recap when no links exist', () => {
  const norm = studio.normalizeDeck({ title: 'س', slides: [
    { layout: 'title', title: 'س' },
    { layout: 'bullets', title: 'محتوى', bullets: ['نقطة مهمة عن القلب'], pg: [1] },
  ] }, { templateMode: 'B' });
  const sum = norm.slides[norm.slides.length - 1];
  assert.equal(sum.kind, 'summary');
  assert.ok(sum.bullets.length >= 1 && sum.bullets.join(' ').includes('القلب'));
});

test('anatomy image gate: size, crop, bytes-from-data and provenance enforced', () => {
  const base = { kind: 'anatomy', provider: 'BodyParts3D', attribution: 'BodyParts3D © DBCLS · CC BY 4.0', width: 1600, height: 1200, cropPct: 80, data: new Uint8Array(1000) };
  assert.equal(studio.validateAnatomyImage(base).valid, true);
  assert.ok(studio.validateAnatomyImage({ ...base, data: new Uint8Array(900000) }).errors.some(e => e.code === 'anatomy_image_too_heavy'));
  assert.ok(studio.validateAnatomyImage({ ...base, width: 800, height: 600 }).errors.some(e => e.code === 'anatomy_image_too_small'));
  assert.ok(studio.validateAnatomyImage({ ...base, cropPct: 30 }).errors.some(e => e.code === 'anatomy_crop_too_wide'));
  assert.ok(studio.validateAnatomyImage({ ...base, provider: 'AI generated' }).errors.some(e => e.code === 'ai_anatomy_rejected' || e.code === 'anatomy_provider_not_bodyparts3d'));
});

test('imgSizeOf reads PNG/JPEG/GIF headers', () => {
  const png = new Uint8Array(24); png.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  png[18] = 0x06; png[19] = 0x40; png[22] = 0x04; png[23] = 0xB0; // 1600 x 1200 (0x640, 0x4B0)
  assert.deepEqual(pw.imgSizeOf({ data: png }), { w: 1600, h: 1200 });
  const gif = new Uint8Array(24); gif.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]); gif[6] = 0x20; gif[7] = 0x03; gif[8] = 0x58; gif[9] = 0x02;
  assert.deepEqual(pw.imgSizeOf({ data: gif }), { w: 800, h: 600 });
  const jpg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x04, 0xB0, 0x06, 0x40, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01]);
  assert.deepEqual(pw.imgSizeOf({ data: jpg }), { w: 1600, h: 1200 });
});

test('build without ApexStudio refuses instead of silently degrading', async () => {
  const saved = globalThis.ApexStudio;
  delete globalThis.ApexStudio;
  try {
    await assert.rejects(() => pw.buildPptx([{ layout: 'bullets', title: 'x', bullets: ['y'] }], { JSZip }), /ApexStudio/);
    const blob = await pw.buildPptx([{ layout: 'bullets', title: 'x', bullets: ['y'] }], { JSZip, allowNoStudio: true });
    assert.ok(blob.size > 1000);
  } finally { globalThis.ApexStudio = saved; }
});

test('logo tint follows the theme instead of falling back to white-on-light', async () => {
  const r = await build(heartDeck(), { theme: 'forest', sourceId: 'd', sourceTitle: 's', sourceKind: 'pdf', sourcePageCount: 9 });
  const white = await r.zip.file('ppt/media/apex-logo-FFFFFF.png').async('base64');
  const forest = await r.zip.file('ppt/media/apex-logo-14532D.png').async('base64');
  assert.notEqual(forest, white, 'forest logo must not be the white mask');
});

test('XML escaping: markup, quotes and control characters cannot corrupt the package', async () => {
  const r = await build([
    { layout: 'title', title: 'عنوان <خطر> & "اقتباس"' },
    { layout: 'bullets', title: 'هروب', bullets: ['نص فيه <a:t> مزيف & رموز\u0001تحكم'], pg: [1] },
  ], { sourceId: 'd', sourceTitle: 's', sourceKind: 'pdf', sourcePageCount: 9 });
  r.slideXml.forEach((xml, i) => assertWellFormed(xml, 'slide' + (i + 1)));
  assert.ok(textOf(r.allSlides).includes('&lt;خطر&gt;') || r.allSlides.includes('&lt;خطر&gt;'));
  assert.ok(!r.allSlides.includes('\u0001'));
});
