// APEX v5.154: FSRS desired retention + bury/leech + Arabic normalization.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {}, console, setTimeout, clearTimeout, Date, Math, JSON };
ctx.window = ctx; ctx.self = ctx;
vm.runInNewContext(readFileSync(join(root, 'apex-quality.js'), 'utf8'), ctx);
const Q = ctx.ApexQuality || ctx.window.ApexQuality;
const index = readFileSync(join(root, 'index.html'), 'utf8');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');

test('desired retention: default 90% unchanged, higher = sooner, clamped', () => {
  assert.ok(Q, 'ApexQuality exported');
  const now = 1700000000000;
  const card = { state: 'review', due: now, interval: 10, reps: 5, lapses: 0,
    fsrs: { stability: 10, difficulty: 5, state: 'review', reps: 5, lapses: 0, lastReview: now - 10 * 86400000 } };
  const dflt = Q.fsrsSchedule(card, 3, now);
  const r90 = Q.fsrsSchedule(card, 3, now, { desiredRetention: 0.9 });
  const r95 = Q.fsrsSchedule(card, 3, now, { desiredRetention: 0.95 });
  const r85 = Q.fsrsSchedule(card, 3, now, { desiredRetention: 0.85 });
  assert.equal(dflt.due, r90.due, 'default must equal explicit 90% (no behaviour change)');
  assert.ok(r95.due < r90.due && r90.due < r85.due, 'retention ordering');
  assert.equal(Q.normRetention(2), 0.97); assert.equal(Q.normRetention(0.1), 0.8);
  assert.equal(Q.normRetention('x'), 0.9);
  assert.equal(card.fsrs.stability, 10, 'input not mutated');
});

test('bury + leech helpers', () => {
  const now = new Date('2026-12-19T20:00:00').getTime();
  const until = Q.buryUntilTomorrow(now);
  assert.ok(until > now && until - now <= 86400000);
  assert.equal(new Date(until).getHours(), 0);
  assert.ok(Q.isBuried({ buriedUntil: until }, now));
  assert.ok(!Q.isBuried({ buriedUntil: until }, until + 1));
  assert.ok(Q.isLeech({ lapses: 8 })); assert.ok(!Q.isLeech({ lapses: 7 }));
  assert.ok(Q.isLeech({ fsrs: { lapses: 9 } }));
});

test('arabic normalization folds variants + digits + diacritics', () => {
  const N = Q.normalizeArabic;
  assert.equal(N('ٱلْعَضَلَةُ'), N('العضله'));
  assert.equal(N('مؤمن'), N('مومن'));
  assert.equal(N('سائل'), N('سايل'));
  assert.equal(N('صفحة ١٢٣'), 'صفحه 123');
  assert.equal(N('Muscle'), 'muscle');
  assert.ok(N('العضلة الهيكلية').includes(N('هيكليه')));
});

test('wiring: retention setting, bury/undo/leech UI, normalized search, v5.154', () => {
  assert.ok(index.includes('apex_desired_retention'));
  assert.ok(index.includes('هدف الاحتفاظ المطلوب'));
  assert.ok(index.includes('ادفن لليوم') && index.includes('buriedUntil'));
  assert.ok(index.includes('undoLast') && index.includes('تراجع عن آخر تقييم'));
  assert.ok(index.includes('isLeech(current)'));
  assert.ok((index.match(/hybridSearch/g) || []).length >= 3); // v5.162 hybrid search wiring
  assert.ok(index.includes("APP_VERSION = '5.263'")); // pin updated at v5.255 merge (was stale 5.205, failing since before v5.254)
  assert.ok(sw.includes("SW_VERSION = '5.263'") && sw.includes('"u":"./pdfjs-src.js"')); // pdfjs now in hash precache (optional group)
  assert.ok(index.includes('./pdfjs-src.js?v=5.163'));
});
