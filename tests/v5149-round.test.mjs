import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const bridge = readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');

test('library covers are real local SVG data URIs, not the broken asset path', () => {
  assert.match(idx, /encodeURIComponent\(coverSvg\(seed, kind, letter\)\)/);
  assert.doesNotMatch(idx, /inline-1\.svg kind, letter/);
});

test('in-progress exam draft autosaves locally and clears on submit', () => {
  assert.match(idx, /apex-exam-draft:/);
  assert.match(idx, /استُعيدت إجابات امتحانك غير المكتمل/);
  assert.match(idx, /localStorage\.removeItem\(draftKey\)/);
});

test('full backup includes search_index and restore applies atomically', () => {
  assert.match(idx, /'evidence', 'search_index', 'prefs', 'stats'/); // v5.256: whiteboard stores removed from backup scope
  assert.doesNotMatch(idx, /'whiteboards', 'wbdocs', 'search_index'/);
  assert.match(idx, /clearStore: true/);
  assert.match(idx, /await db\.writeManyAtomic\(entries\)/);
});

test('zolai mailbox polls every 5s only while panel visible and pending', () => {
  assert.match(bridge, /baseMs:5000,maxMs:60000/);
  assert.match(bridge, /visible:panelVisible/);
});

test('honest live-chat status: active/waiting, last sync, no schedule control claim', () => {
  assert.match(bridge, /بانتظار رد زولاي/);
  assert.match(bridge, /لا رسالة معلقة/);
  assert.match(bridge, /آخر مزامنة/);
  assert.match(bridge, /شبه مباشر، ليس فوريًا/);
});

test('FSRS rating is guarded and card+review write atomically', () => {
  assert.match(idx, /ratingBusy/);
  assert.match(idx, /writeManyAtomic\(\[\{ store: 'cards'/);
});
test('exam draft stores question snapshot; submit guarded', () => {
  assert.match(idx, /draft\.qs/);
  assert.match(idx, /submitting/);
});
test('backup parse rejects missing scope stores, count mismatch, oversize', () => {
  assert.match(idx, /missing store/);
  assert.match(idx, /count mismatch/);
  assert.match(idx, /too large to restore safely/);
});
test('service worker cache-first for versioned assets (data saving)', async () => {
  const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
  assert.match(sw, /cache-first/);
  assert.match(sw, /apex-27-v5.205/);
});

test('large reference: cited excerpt is small, paged, approval-gated (synthetic big text)', async () => {
  const studio = (await import('../apex-studio.js')).default || globalThis.ApexStudio;
  const big = Array.from({length: 300}, (_, i) => `[صفحة ${i+1}] ` + ('تشريح العضلات والهيكل '.repeat(200)) + (i === 199 ? ' العضلة فوق الشوكة supraspinatus مهمة' : '')).join('\n');
  assert.ok(big.length > 1000000);
  const r = studio.buildCitedExcerpt(big, 'supraspinatus');
  assert.equal(r.requiresApproval, true); assert.equal(r.autoSend, false);
  assert.ok(r.totalChars <= 6000);
  assert.equal(r.excerpts[0].page, 200);
  assert.match(r.excerpts[0].citation, /200/);
});
test('large import defers extraction and never sniffs whole file', () => {
  assert.match(idx, /deferred-large/);
  assert.match(idx, /file\.slice\(0, isLarge \? 65536/);
  assert.match(idx, /textStatus/);
});
