// v5.163 twelve-item bundle: lazy pdfjs, search snippets, deck variety,
// anatomy concepts/isolation, offline readiness, a11y/RTL, silent errors.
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
const css = readFileSync(new URL('../apex-design.css', import.meta.url), 'utf8');

test('pdfjs lazy: no render-blocking head script, loader injects on demand', () => {
  assert.ok(!idx.includes('<script src="./pdfjs-src.js'));
  assert.match(idx, /ensurePdfjsSrc/);
  assert.match(idx, /sc\.src = '\.\/pdfjs-src\.js\?v=5\.163'/);
  assert.match(idx, /srcLoad = null; rej\(new Error\('تعذّر تحميل قارئ PDF/);
  assert.ok(idx.indexOf('<meta charset="utf-8">') < idx.indexOf('Content-Security-Policy'));
  // eager boot saving is the whole pdfjs bundle
  assert.ok(statSync(new URL('../pdfjs-src.js', import.meta.url)).size > 2000000);
});

test('SW: pdfjs optional (install not blocked) but still cached for offline', () => {
  const critical = sw.match(/const CRITICAL = \[(.*?)\];/s)[1];
  assert.ok(!critical.includes('pdfjs-src'));
  assert.match(sw, /const FILES = \[\.\.\.CRITICAL, '\.\/pdfjs-src\.js'/);
});

test('search snippet: Arabic folding maps back to original offsets', () => {
  const text = 'مقدمة طويلة عن التشريح. الإحالةُ الطبية مهمة، والقلب يضخ الدم إلى الجسم كله.';
  const sn = Q.searchSnippet(text, 'الاحاله');
  assert.equal(sn.found, true);
  const hit = sn.segments.filter((s) => s.hit).map((s) => s.text).join('');
  assert.ok(hit.includes('الإحالة'), hit);
  assert.ok(sn.text.includes('الإحالة'));
  assert.equal(Q.searchSnippet(text, 'غيرموجود').found, false);
  assert.deepEqual(Q.searchSnippet('', 'قلب'), { text: '', segments: [], found: false });
  const big = 'كلمة '.repeat(50000) + 'القلب';
  assert.equal(Q.searchSnippet(big, 'القلب').found, false); // bounded scan, honest
});

test('search snippet wired into library with <mark> + dir=auto', () => {
  assert.match(idx, /Q\.searchSnippet\(d\.textCache/);
  assert.match(idx, /h\('mark', null, seg\.text\)/);
  assert.match(idx, /search-snippet', dir: 'auto'/);
  assert.match(css, /mark\{/);
});

test('deck variety: monotony, runs, coverage, non-BP3D anatomy flagged', () => {
  const mono = Array.from({ length: 8 }, (_, i) => ({ kind: 'content', layout: 'bullets', title: 's' + i, bullets: ['x'] }));
  const v = S.deckVarietyAudit(mono);
  assert.equal(v.ok, false);
  assert.ok(v.issues.some((i) => i.code === 'monotonous_layout'));
  assert.ok(v.issues.some((i) => i.code === 'layout_run'));
  assert.ok(v.issues.some((i) => i.code === 'low_visual_coverage'));
  const bad = S.deckVarietyAudit([{ kind: 'content', layout: 'image',
    images: [{ kind: 'anatomy', provider: 'AI drawing', alt: 'heart', src: 'x.png' }] }]);
  assert.ok(bad.issues.some((i) => i.code === 'non_bp3d_anatomy_image'));
  const good = S.deckVarietyAudit([
    { kind: 'content', layout: 'image', images: [{ kind: 'anatomy', provider: 'BodyParts3D',
      attribution: 'BodyParts3D © DBCLS · CC BY 4.0', alt: 'heart', src: 'h.png', width: 1600, height: 1200, cropPct: 80 }] },
    { kind: 'content', layout: 'table', rows: [['a']] },
    { kind: 'content', layout: 'compare', title: 'مقارنة', left: { title: 'أ' }, right: { title: 'ب' } },
    { kind: 'content', layout: 'steps', steps: ['1'] },
  ]);
  assert.equal(good.ok, true, JSON.stringify(good.issues));
  assert.equal(good.distinctLayouts, 4);
});

test('normalizeDeck carries variety audit + warnings', () => {
  const deck = S.normalizeDeck({ title: 'T', slides: Array.from({ length: 7 }, (_, i) => ({
    title: 'Slide ' + i, layout: 'bullets', bullets: ['point one here', 'point two here'] })) });
  assert.ok(deck.variety && typeof deck.variety.distinctLayouts === 'number');
  assert.ok(deck.warnings.some((w) => w.code === 'monotonous_layout' || w.code === 'layout_run'));
});

test('anatomy concept search groups by FMA concept, exact first', () => {
  const parts = [
    { ar: 'عضلة القلب', en: 'cardiac muscle', concept_ar: 'عضلة', concept: 'muscle', fma: 'FMA:1' },
    { ar: 'عضلة الذراع', en: 'arm muscle', concept_ar: 'عضلة', concept: 'muscle', fma: 'FMA:1' },
    { ar: 'عظم الفخذ', en: 'femur', concept_ar: 'عظم', concept: 'bone', fma: 'FMA:2' },
  ];
  const hits = A.searchAnatomyConcepts(parts, 'عضلة');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].count, 2);
  assert.equal(hits[0].exact, true);
  assert.deepEqual(A.searchAnatomyConcepts(parts, ''), []);
  assert.deepEqual(A.searchAnatomyConcepts(null, 'x'), []);
});

test('anatomy system isolation plan + UI chip + concept count', () => {
  const parts = [{ id: 1, layer: 'cardio' }, { id: 2, layer: 'neuro' }, { id: 3, cat: 'cardio' }];
  const plan = A.isolateSystemParts(parts, 'cardio');
  assert.deepEqual(plan.visibleIds, [1, 3]);
  assert.equal(plan.hiddenCount, 1);
  assert.match(idx, /عزل النظام/);
  assert.match(idx, /مفهومًا \(FMA\)/);
  assert.match(idx, /'aria-label': L\('بحث في مفاهيم التشريح'/);
});

test('offline readiness: honest states, unknowns never claimed ready', () => {
  const r = D.offlineReadiness({ shellCached: true, pdfCached: false, qualityCached: true,
    studioCached: null, persisted: false, swActive: true, online: false,
    anatomy: { downloaded: 2, total: 9 }, lectures: { ready: 1, total: 3 } });
  assert.equal(r.total, 8);
  assert.ok(r.missing.includes('pdf') && r.missing.includes('persisted'));
  assert.equal(r.items.find((i) => i.id === 'studio').state, 'unknown');
  assert.equal(r.items.find((i) => i.id === 'anatomy').detail, '2/9');
  assert.equal(r.allReady, false);
  const full = D.offlineReadiness({ shellCached: true, pdfCached: true, qualityCached: true,
    studioCached: true, persisted: true, swActive: true,
    anatomy: { downloaded: 9, total: 9 }, lectures: { ready: 3, total: 3 } });
  assert.equal(full.allReady, true);
  assert.equal(full.score, 100);
});

test('offline checklist wired in trust panel with measured cache hits', () => {
  const src = readFileSync(new URL('../apex-decisive.js', import.meta.url), 'utf8');
  assert.match(src, /جاهزية الأوفلاين/);
  assert.match(src, /caches\.match\(url, \{ ignoreSearch: true \}\)/);
});

test('a11y/RTL: skip link, focusable main, snippet mark styling', () => {
  assert.match(idx, /class="skip-link" href="#main"/);
  assert.match(idx, /<main id="main" tabindex="-1">/);
  assert.match(css, /\.skip-link:focus\{top:0\}/);
});

test('silent errors fixed: video/social loaders reject, retry, toast', () => {
  assert.match(idx, /_vtLoad = null; rej\(new Error\('video-translator\.js failed to load'\)\)/);
  assert.ok(!idx.includes("s.onerror = () => res(); document.head.appendChild(s); });\n  return _vtLoad;"));
  assert.match(idx, /loadingScript = null; throw e/);
  assert.match(idx, /تعذّر تحميل وحدة التواصل/);
});

test('version 5.163 wiring + changed modules cache-busted', () => {
  assert.equal(D.VERSION, '5.167');
  assert.match(sw, /const CACHE = 'apex-27-v5\.167'/);
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality'])
    assert.ok(idx.includes(m + '.js?v=5.167'), m);
  assert.ok(idx.includes('wb-anatomy.js?v=5.164')); // unchanged in v5.165
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes("const APP_VERSION = '5.167'"));
  assert.ok(idx.includes('audio-lecture.js?v=5.162')); // unchanged module keeps cache
});
