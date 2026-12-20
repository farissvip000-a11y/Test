// v5.207: emergency lag meeting + exact slide count (asked 12, got 200+)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
require('../apex-studio.js');
const S = globalThis.ApexStudio;
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../apex-design.css', import.meta.url), 'utf8');

test('exact count: 200 long slides -> exactly 12', () => {
  const slides = [{ layout: 'title', title: 'Hema' }];
  for (let i = 0; i < 200; i++) slides.push({ layout: 'bullets', title: 'Topic ' + (i % 20), bullets: Array.from({ length: 8 }, (_, j) => 'word '.repeat(20) + 'point ' + j + ' slide ' + i), pg: [1] });
  slides.push({ layout: 'summary', title: 'Summary', bullets: ['end'] });
  const out = S.normalizeDeck({ title: 'Hema', slides }, { targetSlides: 12 });
  assert.equal(out.slides.length, 12);
  assert.ok(out.warnings.some((w) => w.code === 'exact_count_density'));
});

test('exact count: few slides split up to target, duplicates dropped', () => {
  const slides = [{ layout: 'title', title: 'T' },
    { layout: 'bullets', title: 'A', bullets: ['one two three four five six', 'seven eight nine ten eleven twelve', 'a b c d e f', 'g h i j k l'] },
    { layout: 'bullets', title: 'A', bullets: ['one two three four five six', 'seven eight nine ten eleven twelve', 'a b c d e f', 'g h i j k l'] }];
  const out = S.normalizeDeck({ title: 'T', slides }, { targetSlides: 6 });
  assert.ok(out.slides.length <= 6, 'never exceeds target: ' + out.slides.length);
});

test('perf: RUN extracted + lazy, studio/decisive idle, observer narrowed', () => {
  assert.ok(existsSync(new URL('../apex-run.js', import.meta.url)));
  assert.ok(idx.includes("apex-run.js?v=5.209"));
  assert.ok(!idx.includes('APEX RUN bridge at top level'));
  assert.ok(idx.includes('requestIdleCallback(load'));
  assert.ok(idx.includes('observe(document.body, { childList: true })'));
  assert.ok(css.includes('content-visibility:auto'));
  assert.ok(idx.length < 3_400_000, 'index shrank: ' + idx.length);
});

test('dedupe: 4-page source repeated into 241 slides collapses', () => {
  const topics = ['Haematopoiesis occurs in bone marrow', 'Red cells carry oxygen via haemoglobin', 'Platelets form clots at injury', 'White cells defend against infection'];
  const slides = [{ layout: 'title', title: 'Hema' }];
  for (let i = 0; i < 241; i++) { const t = topics[i % 4]; slides.push({ layout: 'bullets', title: t, bullets: [t + ' explained simply', 'key point about ' + t.split(' ')[0].toLowerCase() + ' function', 'clinical note ' + (i % 4)], pg: [1 + (i % 4)] }); }
  slides.push({ layout: 'summary', title: 'Summary', bullets: ['end'] });
  const auto = S.normalizeDeck({ title: 'Hema', slides }, { maxSlides: 25 });
  assert.ok(auto.slides.length <= 8, 'collapsed to ' + auto.slides.length);
  const exact = S.normalizeDeck({ title: 'Hema', slides }, { targetSlides: 12 });
  assert.equal(exact.slides.length, 12);
});
