// v5.162: image occlusion from 3D snapshots + cloze from highlights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../apex-decisive.js');
const IMG = 'data:image/jpeg;base64,' + Buffer.from('fake-jpeg-bytes').toString('base64');

test('occlusion card: SVG masks hide labels on front, back reveals + attribution', () => {
  const r = D.occlusionCard({ imageDataUrl: IMG, title: 'ما هذا؟',
    rects: [{ x: 0.1, y: 0.2, w: 0.3, h: 0.1, label: 'الشريان الأورطي' }, { x: 0.6, y: 0.5, w: 0.2, h: 0.2, label: 'البطين الأيسر' }] });
  assert.equal(r.valid, true);
  const f = r.card.fields.front;
  assert.match(f, /<svg class="apex-occ-svg" viewBox="0 0 100 100"/);
  assert.equal((f.match(/<rect /g) || []).length, 2);
  assert.doesNotMatch(f, /style=/, 'no inline style: sanitizer would strip masks');
  assert.ok(!f.includes('الشريان الأورطي') && !f.includes('البطين'), 'labels must not leak on front');
  assert.ok(r.card.fields.back.includes('الشريان الأورطي'));
  assert.match(r.card.fields.extra, /BodyParts3D © DBCLS · CC BY 4\.0/);
  assert.equal(r.card.state, 'new'); assert.equal(r.card.medicalApproved, false);
  assert.ok(r.card.dedupeKey.startsWith('occlusion:'));
});
test('occlusion rejects bad/oversized image and empty rects; rects clamped', () => {
  assert.equal(D.occlusionCard({ imageDataUrl: 'https://x/y.png', rects: [{ x: 0, y: 0, w: .5, h: .5 }] }).valid, false);
  assert.equal(D.occlusionCard({ imageDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(1300000), rects: [{ x: 0, y: 0, w: .5, h: .5 }] }).valid, false);
  assert.equal(D.occlusionCard({ imageDataUrl: IMG, rects: [] }).valid, false);
  const n = D.normalizeRect({ x: 0.95, y: -1, w: 0.5, h: 0 });
  assert.ok(n.x + n.w <= 1.0001 && n.y >= 0 && n.h >= 0.02);
});
test('cloze proposal picks values/terms deterministically, editable, no AI', () => {
  const text = 'يضخ البطين الأيسر الدم إلى الشريان الأورطي بضغط 120 mmHg ويسمى الدورة الجهازية Systemic Circulation.';
  const a = D.highlightToCloze(text), b = D.highlightToCloze(text);
  assert.equal(a.valid, true); assert.equal(a.clozeText, b.clozeText);
  assert.match(a.clozeText, /\{\{c1::/); assert.ok(a.terms.length >= 2 && a.terms.length <= 3);
  assert.ok(a.terms.some((t) => t.term.includes('120')));
  assert.match(a.note, /بلا AI/);
  assert.equal(D.highlightToCloze('قصير').valid, false);
});
test('cloze cards carry hl/doc/page reference and dedupe keys', () => {
  const made = D.clozeCardsFromHighlight({ clozeText: 'القلب {{c1::يضخ}} الدم و{{c2::يستقبل}} الدم',
    highlight: { id: 'hl9', page: 4, group: 'g1' }, docId: 'doc1', docName: 'تشريح القلب' });
  assert.equal(made.valid, true); assert.equal(made.cards.length, 2);
  assert.deepEqual(made.cards.map((c) => c.ord), [1, 2]);
  assert.equal(made.cards[0].hlId, 'hl9'); assert.equal(made.cards[0].page, 4);
  assert.match(made.cards[0].fields.extra, /تشريح القلب/);
  assert.notEqual(made.cards[0].dedupeKey, made.cards[1].dedupeKey);
  assert.equal(D.clozeCardsFromHighlight({ clozeText: 'بلا فراغات' }).valid, false);
});
test('wiring: v5.162, occlusion in anatomy, cloze in brain, CSS masks', () => {
  assert.equal(D.VERSION, '5.162');
  const src = readFileSync(new URL('../apex-decisive.js', import.meta.url), 'utf8');
  assert.match(src, /mountOcclusion\(host, data, state, save\)/);
  assert.match(src, /mountHighlightCloze\(host, data, state, save\)/);
  assert.match(src, /__apexLast3dSnapshot/);
  const css = readFileSync(new URL('../apex-design.css', import.meta.url), 'utf8');
  assert.match(css, /\.apex-occ-svg\{position:absolute/);
  const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(idx, /apex-decisive\.js\?v=5\.162/);
  assert.match(idx, /apex-design\.css\?v=5\.162/);
});
