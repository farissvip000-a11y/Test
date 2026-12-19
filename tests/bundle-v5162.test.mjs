// v5.162 twelve-item bundle: hybrid search, clickable citations,
// exploded BodyParts3D study, audio offline state, slide visual gate v2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const Q = require('../apex-quality.js');
const D = require('../apex-decisive.js');
const S = require('../apex-studio.js');
const A = require('../wb-anatomy.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const audioSrc = readFileSync(new URL('../audio-lecture.js', import.meta.url), 'utf8');

test('hybrid search: Arabic normalization, ranking title > body', () => {
  const docs = [
    { name: 'الكلية', textCache: 'القلب يضخ الدم' },
    { name: 'تشريح القلب', textCache: 'الأذين والبطين' },
    { name: 'الإحالة الطبية', textCache: '' },
  ];
  const hits = Q.hybridSearch(docs, 'القلب');
  assert.equal(hits[0].item.name, 'تشريح القلب');
  assert.equal(hits[1].item.name, 'الكلية');
  // hamza/ta-marbuta folding: الاحاله finds الإحالة
  assert.equal(Q.hybridSearch(docs, 'الاحاله')[0].item.name, 'الإحالة الطبية');
  assert.deepEqual(Q.hybridSearch(docs, '   '), []);
  assert.deepEqual(Q.hybridSearch(null, 'القلب'), []);
});

test('hybrid search: fuzzy typos flagged, exact beats fuzzy, bounded scan', () => {
  const items = [{ name: 'muscle contraction' }, { name: 'muscel notes' }];
  const hits = Q.hybridSearch(items, 'muscel');
  assert.equal(hits[0].item.name, 'muscel notes');
  assert.equal(hits[0].fuzzy, false);
  assert.equal(hits[1].fuzzy, true);
  assert.equal(Q.editDistance('muscle', 'muscel', 2), 2);
  assert.ok(Q.editDistance('abc', 'xyz', 1) > 1);
  // huge body cannot stall: capped scan still returns title hit fast
  const big = [{ name: 'القلب', textCache: 'كلمة '.repeat(100000) }];
  assert.equal(Q.hybridSearch(big, 'القلب')[0].item.name, 'القلب');
});

test('hybrid search wired into library, subject and cards', () => {
  assert.match(idx, /Q\.hybridSearch\(docs, q, \{ limit: 200 \}\)/);
  assert.match(idx, /hybridSearch\(list, q, \{ limit: 500/);
  assert.match(idx, /await loadQuality\(\)/);
  assert.match(idx, /aria-label': t\('search_library'\)/);
  assert.match(idx, /aria-label': t\('search_cards'\)/);
  assert.match(idx, /مطابقة تقريبية لأخطاء إملائية/);
});

test('clickable citations: docId+page, route, studio locator; unsafe rejected', () => {
  assert.deepEqual(D.citationTarget({ label: 'x', docId: 'd1', page: 3 }),
    { route: 'library/doc/d1?page=3', label: 'x', docId: 'd1', page: 3 });
  assert.equal(D.citationTarget({ label: 'x', sourceId: 'd9', locator: { page: 2 } }).route,
    'library/doc/d9?page=2');
  assert.equal(D.citationTarget({ label: 'x', route: '#/exams' }).route, 'exams');
  assert.equal(D.citationTarget({ label: 'x', sourceId: 'd9' }), null); // no page: not assumed a doc
  assert.equal(D.citationTarget({ label: 'x', route: 'javascript:alert(1)' }), null);
  assert.equal(D.citationTarget({ label: 'x', route: '//evil.example/x' }), null);
  assert.equal(D.citationTarget({ label: 'x', route: '../etc' }), null);
  assert.equal(D.citationTarget({ label: 'x', docId: 'a/b', page: 1 }), null);
  assert.equal(D.citationTarget(null), null);
  const src = readFileSync(new URL('../apex-decisive.js', import.meta.url), 'utf8');
  assert.match(src, /function citeNode\(citation\)/);
  assert.match(src, /افتح المصدر: /);
  assert.ok((src.match(/citeNode\(/g) || []).length >= 5);
});

test('exploded offsets: proportional, clamped, centre stays', () => {
  const out = A.explodedOffsets(
    [{ id: 'a', center: [1, 0, 0] }, { id: 'b', center: [0, 0, 0] }, { id: 'c' }],
    [0, 0, 0], 1);
  assert.deepEqual(out[0].offset, [0.55, 0, 0]);
  assert.deepEqual(out[1].offset, [0, 0, 0]);
  assert.deepEqual(out[2].offset, [0, 0, 0]);
  assert.deepEqual(A.explodedOffsets([{ id: 'a', center: [1, 0, 0] }], [0, 0, 0], 5)[0].offset, [0.55, 0, 0]);
  assert.deepEqual(A.explodedOffsets([{ id: 'a', center: [1, 0, 0] }], [0, 0, 0], 0)[0].offset, [0, 0, 0]);
});

test('exploded wired in BodyParts3D viewer: shader, picking, labels, reset', () => {
  assert.match(idx, /attribute vec3 off;uniform mat4 vp;uniform float explode;/);
  assert.match(idx, /p\+off\*explode/);
  assert.match(idx, /bindAttribLocation\(p, 5, 'off'\)/);
  assert.match(idx, /uniform1f\(U\(prg, 'explode'\), explode\)/); // id pass too: tap stays exact
  assert.match(idx, /تباعد الأجزاء \(وضع exploded\)/);
  assert.match(idx, /project\(centerOf\(parts\[sel\]\)\)/);
  assert.match(idx, /explode = 0; explodeSlider\.value = '0';/);
  assert.match(idx, /الأسماء تظهر بعد اللمس فقط/);
});

function loadAudioHooks() {
  const sandbox = { console, window: {}, __d: {}, __r: () => ({}), __APEX_TEST_HOOKS__: {} };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(audioSrc, sandbox);
  sandbox.__d['js/features/audiolec/audiolec.js']({});
  return sandbox.__APEX_TEST_HOOKS__.audio;
}

test('audio offline state: ready / partial / not-downloaded, honest labels', () => {
  const h = loadAudioHooks();
  const ready = h.lectureOfflineState({ chapters: [{ parts: [{ ok: true }, { ok: true }] }] }, false);
  assert.equal(ready.state, 'offline-ready'); assert.equal(ready.complete, true);
  assert.match(ready.labelAr, /جاهز أوفلاين \(2\/2/);
  const partial = h.lectureOfflineState({ chapters: [{ parts: [{ ok: true }, { ok: false }] }] }, true);
  assert.equal(partial.state, 'partial'); assert.match(partial.labelAr, /1\/2/);
  assert.equal(h.lectureOfflineState({ chapters: [] }, true).state, 'not-downloaded');
  assert.equal(h.lectureOfflineState(null, true).state, 'not-downloaded');
  assert.match(audioSrc, /al-net-status/);
  assert.match(audioSrc, /addEventListener\('offline', onNet\)/);
  assert.match(audioSrc, /removeEventListener\('offline', onNet\)/);
  assert.match(audioSrc, /navigator\.storage\.persist/);
  assert.match(audioSrc, /data-offline-state/);
});

test('slide visual gate v2: contrast, font, title, bullet, alt', () => {
  assert.equal(S.contrastRatio('#000000', '#ffffff'), 21);
  assert.ok(S.contrastRatio('#777777', '#888888') < 4.5);
  assert.equal(S.contrastRatio('red', '#fff'), 4); // v5.176: named colours judged
  const audit = S.slideVisualAudit({
    title: 'x'.repeat(80), bullets: ['y'.repeat(120)], images: [{}],
    fg: '#777777', bg: '#888888',
  });
  assert.deepEqual(audit.issues.map((i) => i.code).sort(),
    ['image_missing_alt', 'image_missing_src', 'long_bullet', 'long_title', 'low_contrast']);
  const crowded = S.slideVisualAudit({ title: 't', bullets: Array(12).fill('نقطة') });
  assert.ok(crowded.issues.some((i) => i.code === 'small_font'));
  assert.equal(S.slideVisualAudit({ title: 'القلب', bullets: ['يضخ الدم'] }).ok, true);
});

test('visual audit integrated into normalizeDeck warnings + summary', () => {
  const deck = S.normalizeDeck({
    title: 't',
    slides: [{ title: 'القلب', claim: 'يضخ الدم', bullets: ['أ'], fg: '#777', bg: '#888' }],
  });
  assert.ok(deck.warnings.some((w) => w.code === 'low_contrast'));
  assert.equal(deck.slides[0].visualAudit.ok, false);
  const summary = deck.slides[deck.slides.length - 1];
  assert.ok(summary.visualAudit && typeof summary.visualAudit.contrastRatio === 'number');
});

test('version 5.163 wiring + changed modules cache-busted', () => {
  assert.equal(D.VERSION, '5.176');
  assert.match(sw, /const CACHE = 'apex-27-v5.176'/);
  assert.match(idx, /apex-decisive\.js\?v=5.176/);
  assert.match(idx, /apex-studio\.js\?v=5.176/);
  assert.match(idx, /apex-quality\.js\?v=5.176/);
  assert.match(idx, /audio-lecture\.js\?v=5\.162/);
  assert.match(idx, /wb-anatomy\.js\?v=5\.176/);
  assert.ok(!idx.includes('5.161') && !sw.includes('5.161'));
});
