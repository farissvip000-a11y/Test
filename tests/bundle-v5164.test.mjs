// v5.165 twelve-item bundle: lazy Zolai bridge boot, FSRS monotonicity,
// search dedupe/best-window, quiz validation, offline NaN honesty, slide
// gates (BP3D everywhere, invalid color, empty visuals), anatomy Arabic
// search, Zolai persist-failure visibility, version/cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../apex-quality.js');
const D = require('../apex-decisive.js');
const S = require('../apex-studio.js');
const A = require('../wb-anatomy.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const bridge = readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');
const size = (f) => statSync(new URL('../' + f, import.meta.url)).size;

test('boot perf: bridge+transport eager-bounded, instant FAB (v5.202 Zolai-first)', () => {
  assert.ok(!idx.includes('<script src="apex-bridge.js'));
  assert.ok(!idx.includes('<script src="apex-zolai-transport.js'));
  assert.match(idx, /requestIdleCallback\(function \(\) \{ loadBridge\(false\); \}, \{ timeout: 800 \}\)/); // v5.202: was load+idle 2500, hid Zolai
  assert.ok(idx.includes('zb-boot-fab'), 'instant visible FAB');
  assert.match(idx, /loadOne\('apex-zolai-transport\.js\?v=5.202' \+ q\)/);
  assert.match(idx, /loadOne\('apex-bridge\.js\?v=5.202' \+ q\)/);
  assert.match(idx, /Zolai bridge failed to load/); // honest failure, retry first
  // eager boot JS is now studio+decisive only; bridge+transport deferred
  const eager = size('apex-studio.js') + size('apex-decisive.js');
  const deferred = size('apex-bridge.js') + size('apex-zolai-transport.js');
  assert.ok(deferred > 240000, String(deferred));
  assert.ok(eager < 300000, String(eager));
});

test('FSRS learning: Hard < Good < Easy even when prior stability is high', () => {
  const now = 1700000000000;
  const card = { state: 'learning', fsrs: { stability: 2.4, difficulty: 5, state: 'learning', reps: 3, lapses: 0, lastReview: now - 86400000 } };
  const dues = [1, 2, 3, 4].map((g) => Q.fsrsSchedule(card, g, now).due);
  assert.ok(dues[0] < dues[1] && dues[1] < dues[2] && dues[2] < dues[3], dues.join(','));
  const relearn = { state: 'relearning', fsrs: { stability: 9, difficulty: 6, state: 'relearning', reps: 9, lapses: 2, lastReview: now - 86400000 } };
  const rd = [2, 3, 4].map((g) => Q.fsrsSchedule(relearn, g, now).due);
  assert.ok(rd[0] < rd[1] && rd[1] < rd[2], rd.join(','));
});

test('retrievability: NaN never propagates', () => {
  assert.equal(Q.retrievability(NaN, 5), 1);
  assert.equal(Q.retrievability(5, NaN), 0);
  assert.equal(Q.retrievability(-3, 5), 1);
  assert.ok(Math.abs(Q.retrievability(9, 9) - 0.9) < 0.001);
});

test('hybrid search: duplicate query tokens do not inflate score', () => {
  const items = [{ name: 'القلب' }, { name: 'الكبد' }];
  const once = Q.hybridSearch(items, 'قلب');
  const thrice = Q.hybridSearch(items, 'قلب قلب قلب');
  assert.equal(thrice[0].score, once[0].score);
  assert.equal(thrice[0].matched, 1);
});

test('search snippet: best window covers densest multi-token evidence', () => {
  const filler = 'كلمة '.repeat(60);
  const text = 'القلب ' + filler + 'العضلة والقلب والصمام نهاية';
  const sn = Q.searchSnippet(text, 'القلب العضلة الصمام');
  assert.equal(sn.found, true);
  assert.ok(sn.text.includes('العضلة') && sn.text.includes('الصمام'), sn.text);
  const hits = sn.segments.filter((s) => s.hit).map((s) => s.text);
  assert.ok(hits.length >= 3, hits.join('|'));
});

test('offline quiz: unanswerable/ambiguous exam items are dropped', () => {
  const q = D.buildOfflineQuiz({ cards: [], examWeak: [
    { qid: 1, question: { text: 'Q1?', options: ['a', 'b'], correct: 5 } },
    { qid: 2, question: { text: 'Q2?', options: ['a', 'a'], correct: 1 } },
    { qid: 3, question: { text: 'Q3?', options: ['a', ''], correct: 0 } },
    { qid: 4, question: { text: 'Q4?', options: ['a', 'b'], correct: 1.5 } },
    { qid: 5, question: { text: 'Q5?', options: ['a', 'b'], correct: 1 } },
  ] });
  assert.deepEqual(q.items.map((i) => i.id), ['q-exam-5']);
  assert.equal(q.items[0].correctIndex, 1);
});

test('offline readiness: NaN counts are unknown, over-count clamped', () => {
  const r = D.offlineReadiness({ anatomy: { downloaded: NaN, total: 5 }, lectures: { ready: 9, total: 3 } });
  const ana = r.items.find((i) => i.id === 'anatomy');
  const lec = r.items.find((i) => i.id === 'lectures');
  assert.equal(ana.state, 'unknown');
  assert.ok(!ana.detail.includes('NaN'));
  assert.equal(lec.state, 'ready');
  assert.equal(lec.detail, '3/3');
  assert.equal(r.allReady, false);
});

test('deck variety: BP3D gate covers title/summary slides too', () => {
  const v = S.deckVarietyAudit([
    { kind: 'title', layout: 'title', title: 'T', images: [{ kind: 'anatomy', provider: 'AI drawing', src: 'x.png', alt: 'heart' }] },
    { kind: 'content', layout: 'bullets', title: 'A', bullets: ['x'] },
  ]);
  assert.ok(v.issues.some((i) => i.code === 'non_bp3d_anatomy_image' && i.slide === 0));
  const empty = S.deckVarietyAudit([{ kind: 'content', layout: 'bullets' }]);
  assert.ok(empty.issues.some((i) => i.code === 'empty_slide'));
});

test('slide visual gate: invalid color, NaN wordCount, src-less image', () => {
  const a = S.slideVisualAudit({ title: 't', fg: 'banana', bg: '#000000', wordCount: NaN, // v5.177: 'red' is valid named colour now
    bullets: Array(9).fill('word '.repeat(20)), images: [{ alt: 'x' }] });
  const codes = a.issues.map((i) => i.code);
  assert.ok(codes.includes('invalid_color'), codes.join(','));
  assert.ok(codes.includes('small_font'), codes.join(','));
  assert.ok(codes.includes('image_missing_src'), codes.join(','));
  assert.equal(S.slideHasVisual({ layout: 'bullets', images: [{}], stats: [{}] }), false);
  assert.equal(S.slideHasVisual({ layout: 'bullets', images: [{ src: 'a.png' }] }), true);
});

test('anatomy concept search: Arabic folding + order-free tokens', () => {
  const parts = [
    { ar: 'عضلة الإحالة', concept_ar: 'الإحالة', fma: 'FMA1' },
    { ar: 'عظمة الفخذ', concept_ar: 'الفخذ', fma: 'FMA2' },
  ];
  const r = A.searchAnatomyConcepts(parts, 'الاحاله عضله');
  assert.equal(r.length, 1);
  assert.equal(r[0].concept, 'الإحالة');
  assert.equal(A.searchAnatomyConcepts(parts, 'عضله فخذ').length, 0); // AND semantics
});

test('anatomy isolate: unknown system reported, ids deduped', () => {
  const parts = [{ id: 1, layer: 'muscle' }, { id: 1, layer: 'muscle' }, { id: 2, layer: 'bone' }];
  const ok = A.isolateSystemParts(parts, 'muscle');
  assert.equal(ok.matched, true);
  assert.deepEqual(ok.visibleIds, [1]);
  const bad = A.isolateSystemParts(parts, 'nope');
  assert.equal(bad.matched, false);
  assert.equal(bad.visibleCount, 0);
  assert.equal(A.isolateSystemParts(parts, null).matched, false);
});

test('zolai bridge: persist failures recorded + surfaced, version 5.165', () => {
  assert.match(bridge, /var persistHealth = \{ failures: 0/);
  assert.match(bridge, /notePersistFailure\(e\); throw e;/);
  assert.match(bridge, /تعذّر الحفظ المحلي/);
  assert.match(bridge, /persistHealth: function \(\)/);
  assert.ok(bridge.includes("version: '5.202'"));
  const transport = readFileSync(new URL('../apex-zolai-transport.js', import.meta.url), 'utf8');
  assert.ok(transport.includes("version: '5.202'"));
});

test('version 5.165 wiring + changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.202');
  assert.match(sw, /const CACHE = 'apex-27-v5.202'/);
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge'])
    assert.ok(idx.includes(m + '.js?v=5.202'), m);
  assert.ok(idx.includes('apex-zolai-transport.js?v=5.202')); // updated in v5.167
  assert.ok(idx.includes('wb-anatomy.js?v=5.202')); // unchanged in v5.165
  assert.ok(idx.includes("const APP_VERSION = '5.202'"));
  // unchanged heavy modules keep their cache (no forced re-download)
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
