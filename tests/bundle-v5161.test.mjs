// v5.162 ten-item bundle: apkg hardening, presenter, transcript retime.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../apex-decisive.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = readFileSync(new URL('../apex-decisive.js', import.meta.url), 'utf8');

test('presenter session/move/progress from outline with notes', () => {
  const s = D.presenterSession({ outline: 'القلب | ابدأ بالتشريح\nالأوعية | مثال سريري\nالخلاصة' });
  assert.equal(s.total, 3); assert.equal(s.slide.title, 'القلب');
  assert.equal(s.slide.notes, 'ابدأ بالتشريح'); assert.equal(s.next.title, 'الأوعية');
  const end = D.presenterMove(D.presenterMove(s, 5), 1);
  assert.equal(end.current, 2); assert.equal(end.progress, 100); assert.equal(end.next, null);
  assert.equal(D.presenterSession({ outline: '  ' }).valid, false);
});
test('transcript parse/edit/validate/export round-trip', () => {
  const p = D.parseTranscript('[00:05] بداية\nسطر بلا طابع\n[1:02:03] نهاية');
  assert.equal(p.segments.length, 2); assert.equal(p.errors.length, 1);
  assert.equal(p.segments[1].startSec, 3723);
  assert.equal(D.formatTimestamp(3723), '1:02:03');
  assert.equal(D.parseTimestamp('99:99'), null);
  const bad = D.retimeTranscript(p.segments, { 1: '00:01' });
  assert.equal(bad.valid, false); assert.match(bad.problems[0].reason, /قبل السابق/);
  const good = D.retimeTranscript(p.segments, { 0: '00:10' });
  assert.equal(good.valid, true); assert.match(good.text, /^\[00:10\] بداية/);
});
test('apkg hardening present in bundle (caps, strip, allowlist, preview)', () => {
  for (const needle of ['too many entries', 'uncompressed size exceeds 512MB',
    'collection database exceeds 64MB', 'more than 100000 notes/cards',
    'svg not imported for safety', 'media budget exceeded',
    'strip active content before storage', 'data:image\\/(png|jpeg|gif|webp)',
    'keep raw name', 'preview + explicit confirmation before any write',
    '.slice(0, 50).map((t) => t.slice(0, 64))'])
    assert.ok(idx.includes(needle), 'missing: ' + needle);
});
test('spotter grades Arabic; wiring v5.162', () => {
  assert.equal(D.VERSION, '5.166');
  assert.match(src, /\['again', 'من جديد'\]/);
  assert.match(src, /mountStudioTools\(host, state, save\)/);
  assert.match(src, /وضع مقدم الشرائح/);
  assert.match(src, /تفريغ بطوابع زمنية قابلة للتحرير/);
  assert.match(idx, /apex-decisive\.js\?v=5\.166/);
});
