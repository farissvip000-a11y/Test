// v5.290 PPT Studio gate battery. Pure Node, no browser/network/keys.
// Loads apex-studio.js + the pptx-writer module + JSZip exactly as shipped
// inside index.html (last registered copy wins in the __d registry, so the
// test extracts the last copy — the one that actually runs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const studio = require(join(here, '..', 'apex-studio.js'));
globalThis.ApexStudio = studio;
const html = readFileSync(join(here, '..', 'index.html'), 'utf8');

function loadJSZip() {
  const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const code = blocks.find((b) => b.includes('JSZip v3.10.1'));
  assert.ok(code, 'embedded JSZip script found');
  const mod = { exports: {} };
  new Function('module', 'exports', code)(mod, mod.exports);
  return mod.exports;
}
const JSZip = loadJSZip();

function lastModule(name) {
  const marker = `__d['${name}']`;
  const start = html.lastIndexOf(marker);
  assert.ok(start >= 0, `${name} present`);
  const next = html.indexOf("\n__d['", start + marker.length);
  return html.slice(start, next < 0 ? undefined : next);
}
const writerCode = lastModule('js/services/pptx-writer.js');
const aiCode = lastModule('js/features/ai/ai-actions.js');
function loadWriter() {
  const registry = {};
  new Function('__d', '__r', 'JSZip', writerCode)(registry, () => { throw new Error('unexpected __r'); }, JSZip);
  const exports = {};
  registry['js/services/pptx-writer.js'](exports);
  return exports;
}
const pw = loadWriter();
const words = (n, seed) => Array.from({ length: n }, (_, i) => seed + i).join(' ');
const richDeck = (n = 4) => ({
  title: 'القلب',
  slides: [
    { layout: 'title', title: 'القلب' },
    ...Array.from({ length: n }, (_, i) => ({
      layout: 'bullets', title: 'موضوع' + i,
      claim: words(40, 'أ' + i + 'x'), bullets: [words(10, 'ب' + i + 'y')], pg: [i + 1],
    })),
  ],
});
async function build(slides, opts = {}) {
  const blob = await pw.buildPptx(slides, { JSZip, title: 'اختبار', ...opts });
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const names = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const xml = [];
  for (const n of names) xml.push(await zip.file(n).async('string'));
  return { blob, zip, names, xml, all: xml.join(' ') };
}

test('1) default is F source-scene in UI, studio code and writer fallback', () => {
  assert.equal(studio.DEFAULT_TEMPLATE_MODE, 'F');
  assert.equal(studio.normalizeTemplateMode(), 'F');
  assert.equal(studio.normalizeTemplateMode('nonsense'), 'F');
  assert.deepEqual(Object.values(studio.TEMPLATE_MODES).filter((t) => t.isDefault).map((t) => t.id), ['F']);
  assert.ok(aiCode.includes("value: 'F', selected: true"), 'UI selects F by default');
  assert.ok(aiCode.includes('مشهد من المصدر بلا قالب (افتراضي)'), 'UI labels F as default');
  assert.ok(writerCode.includes("opts.templateMode || 'F'"), 'writer fallback is F, not B');
  assert.ok(!writerCode.includes("opts.templateMode || 'B'"), 'no B fallback left');
  // F + anatomy used to crash (no rotator-cuff-F asset)
  assert.equal(studio.anatomyAsset('F', 'hero', 'rotator-cuff').id, 'rotator-cuff-F-hero');
});

test('2) exact count is a hard gate: 5/12/20 exact, impossible fails before save', async () => {
  for (const n of [5, 12, 20]) {
    const r = studio.normalizeDeck(richDeck(), { targetSlides: n });
    assert.equal(r.slides.length, n, `requested ${n}`);
    assert.equal(r.valid, true, `requested ${n} valid`);
    assert.equal(r.duplicatePairs.length, 0);
  }
  const tiny = studio.normalizeDeck(
    { title: 'x', slides: [{ layout: 'title', title: 'x' }, { layout: 'bullets', title: 'a', bullets: ['short point'], pg: [1] }] },
    { targetSlides: 20 });
  assert.equal(tiny.valid, false, 'unreachable 20 is an error, not a warning');
  assert.ok(tiny.errors.some((e) => e.code === 'exact_count_gate_failed' && e.target === 20));
  await assert.rejects(
    () => pw.buildPptx(tiny.slides, { JSZip, targetSlides: 20, title: 'x' }),
    /بوابة العدد الدقيق|Exact-count gate/, 'build refuses before any file exists');
  const built = await build(richDeck().slides, { targetSlides: 12, sourceTitle: 'مصدر', sourceKind: 'pdf', sourcePageCount: 9 });
  assert.equal(built.names.length, 12, 'file contains exactly 12 slides');
  // atomic question/reveal conflict also fails the gate instead of warning through
  const q = [{ layout: 'title', title: 't' }];
  for (let i = 0; i < 6; i++) q.push({ kind: 'question', title: 'q' + i, question: { text: 'question ' + i + '?', options: ['a', 'b'], correct: 1, explanation: 'why ' + i }, pg: [i + 1] });
  const qr = studio.normalizeDeck({ title: 't', slides: q }, { targetSlides: 6 });
  assert.equal(qr.valid, false);
  assert.ok(qr.errors.some((e) => e.code === 'exact_count_gate_failed'));
  // appendix + anatomy are reserved inside N in the UI flow
  assert.ok(aiCode.includes('const coreN = wantN ? wantN - appendixN - anatomyN : 0'), 'extras inside N');
  assert.ok(aiCode.includes('slides.length + anatomyN !== wantN'), 'UI gate before preview/save');
});

test('3) zero duplicates final: every layout, verbatim, questions, build gate', async () => {
  const tab = { layout: 'table', title: 'جدول القلب', headers: ['بنية', 'وظيفة'], rows: [['الأذين الأيمن', 'يستقبل الدم الوريدي من الجسم كله'], ['البطين الأيسر', 'يضخ الدم المؤكسج إلى الأبهر']], pg: [2] };
  const tr = studio.normalizeDeck({ title: 't', slides: [{ layout: 'title', title: 't' }, ...Array.from({ length: 6 }, () => JSON.parse(JSON.stringify(tab)))] }, {});
  assert.equal(tr.slides.filter((s) => s.layout === 'table').length, 1, '6 identical tables collapse to 1');
  assert.equal(tr.duplicatePairs.length, 0);
  const base = { layout: 'bullets', title: 'القلب يضخ الدم', bullets: ['القلب عضلة مجوفة تضخ الدم إلى الجسم كله عبر الأبهر', 'يتكون القلب من أربع حجرات أذينين وبطينين'], pg: [1] };
  const vd = studio.normalizeDeck({ title: 'م', slides: [{ layout: 'title', title: 'م' }, ...Array.from({ length: 10 }, (_, i) => JSON.parse(JSON.stringify({ ...base, title: base.title + ' ' + i })))] }, { verbatim: true, maxSlides: 20 });
  assert.equal(vd.slides.length, 2, 'verbatim duplicates collapse too');
  assert.equal(vd.duplicatePairs.length, 0);
  const qd = studio.normalizeDeck({ title: 't', slides: [{ layout: 'title', title: 't' },
    ...Array.from({ length: 3 }, () => ({ kind: 'question', title: 'q', question: { text: 'ما وظيفة القلب؟', options: ['ضخ الدم', 'هضم الطعام'], correct: 0, explanation: 'يضخ الدم' }, pg: [1] }))] }, {});
  assert.equal(qd.slides.filter((s) => s.kind === 'question').length, 1, 'repeated question+reveal pair collapses atomically');
  assert.equal(qd.slides.filter((s) => s.kind === 'reveal').length, 1);
  // near-duplicate by containment (short slide repeated inside a bigger one)
  const big = { layout: 'bullets', title: 'القلب', bullets: ['القلب عضلة مجوفة تضخ الدم إلى الجسم كله عبر الأبهر والشرايين الكبيرة', 'يتكون القلب من أربع حجرات أذينين وبطينين تعمل بتناسق', 'الصمامات تمنع ارتجاع الدم'], pg: [1] };
  const small = { layout: 'bullets', title: 'القلب', bullets: ['القلب عضلة مجوفة تضخ الدم إلى الجسم كله عبر الأبهر'], pg: [1] };
  const cd = studio.normalizeDeck({ title: 't', slides: [{ layout: 'title', title: 't' }, big, small] }, {});
  assert.equal(cd.duplicatePairs.length, 0);
  assert.equal(cd.slides.filter((s) => s.kind === 'content').length, 1, 'contained repeat merged, no filler');
  // build path: duplicates handed to the writer never reach a file as-is
  const dupSlides = [{ layout: 'title', title: 't' }, ...Array.from({ length: 4 }, () => JSON.parse(JSON.stringify(tab)))];
  const auto = await build(dupSlides, { sourceTitle: 's', sourceKind: 'pdf', sourcePageCount: 9 });
  assert.ok(auto.names.length < dupSlides.length, 'writer dedupes before packaging');
});

test('4) source scene: 11 motifs, per-slide palette, automatic entrance', async () => {
  const samples = {
    fracture: 'femur fracture كسر', pair: 'bilateral pair زوج', flow: 'origin insertion منشأ مرتكز',
    branch: 'nerve branch plexus عصب', vessel: 'artery vein شريان وريد', joint: 'joint acetabulum مفصل',
    action: 'flexion muscle عضلة ثني', deep: 'superficial deep layer طبقة عميق', canal: 'foramen canal ثقب قناة',
    ligament: 'ligament رباط', direction: 'medial lateral إنسي وحشي',
  };
  const motifs = Object.entries(samples).map(([want, text]) => {
    const scene = studio.sourceScene({ title: text, bullets: [text + ' ' + text] });
    assert.equal(scene.motif, want);
    assert.ok(scene.svg.includes('<svg'), 'scene svg');
    return scene.motif;
  });
  assert.equal(new Set(motifs).size, 11, '11 distinct motifs');
  const a = studio.sourceScene({ title: 'artery شريان', bullets: ['artery vein blood'] });
  const b = studio.sourceScene({ title: 'artery شريان', bullets: ['artery vein blood'] });
  const c = studio.sourceScene({ title: 'ligament رباط', bullets: ['ligament joint capsule'] });
  assert.equal(a.seed, b.seed, 'same source content = same scene');
  assert.notEqual(a.seed, c.seed, 'different source content = different scene');
  const r = await build(richDeck(3).slides, { sourceTitle: 's', sourceKind: 'pdf', sourcePageCount: 9 });
  assert.equal((r.all.match(/<p:transition/g) || []).length, r.names.length, 'transition on every slide');
  assert.equal((r.all.match(/<p:timing>/g) || []).length, r.names.length, 'entrance timing on every slide');
  assert.ok(!r.all.includes('evt="onClick"'), 'entrance is automatic, never click-gated');
  assert.ok(r.all.includes('presetClass="entr"'), 'entrance preset present');
});

test('4b) bilingual order: Arabic sentence, English sentence, explanation', async () => {
  const slides = [
    { layout: 'title', title: 'Cardiac Output', subtitle: 'النتاج القلبي' },
    { layout: 'bilingual', title: 'Regulation', subtitle: 'التنظيم',
      items: [{ en: 'Cardiac output equals stroke volume times heart rate', ar: 'النتاج القلبي يساوي حجم الضربة مضروبًا في معدل النبض' }],
      explanation: 'شرح: عند زيادة معدل النبض يرتفع النتاج القلبي ما لم ينخفض حجم الضربة.', pg: [5] },
  ];
  const r = await build(slides, { sourceTitle: 's', sourceKind: 'pdf', sourcePageCount: 9 });
  const slide2 = r.xml.find((x) => x.includes('النتاج القلبي يساوي'));
  assert.ok(slide2, 'bilingual slide present');
  const arAt = slide2.indexOf('النتاج القلبي يساوي');
  const enAt = slide2.indexOf('Cardiac output equals');
  const exAt = slide2.indexOf('عند زيادة معدل النبض');
  assert.ok(arAt >= 0 && enAt > arAt && exAt > enAt, `order ar(${arAt}) < en(${enAt}) < explanation(${exAt})`);
});

test('5) save 3/3: library/share/download, fresh click, double-click guard, .pptx', () => {
  for (const label of ['تنزيل PPTX', 'حفظ في المكتبة', 'مشاركة PPTX']) {
    assert.ok(aiCode.includes(label), `button: ${label}`);
  }
  assert.ok(aiCode.includes('dl, saveBtn, shareBtn'), 'all three buttons in the save row');
  assert.ok(aiCode.includes('navigator.share({ files: [cachedFile]'), 'share uses the cached built file');
  assert.ok(aiCode.includes('navigator.canShare({ files: [cachedFile] })'), 'share capability checked honestly');
  assert.ok((aiCode.match(/if \(fileBusy\) return;/g) || []).length >= 3, 'double-click guard on every save path');
  assert.ok(aiCode.includes("base + '.pptx'"), '.pptx extension always');
  assert.ok(aiCode.includes("replace(/\\.pptx$/i, '')"), 'no double .pptx.pptx');
  assert.ok(!writerCode.includes('new MutationObserver') && !aiCode.includes('new MutationObserver'),
    'no MutationObserver use in the PPT writer or PPT UI flow');
});
