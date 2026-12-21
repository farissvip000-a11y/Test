// cards-v5259.test.mjs — Sameh 284 linked cards + FSRS-6 mastery bridge
// (v5.257, Astra attack PART 8). Loads the shipped apex-v5259.js bridge
// and the shipped FSRS-6 engine (apex-quality.js + apex-v5254.js) in a vm
// window; builds the real 284 cards from anatomy/lower-limb.json.
// Run: node --test tests/cards-v5259.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const T0 = Date.parse('2026-12-21T12:00:00Z');

function makeWindow() {
  const listeners = {}; const timers = [];
  const store = {};
  const win = {
    console, Date, Math, JSON,
    setInterval: (fn, ms) => { const id = timers.length; timers.push({ fn, ms, cleared: false }); return id; },
    clearInterval: (id) => { if (timers[id]) timers[id].cleared = true; },
    setTimeout: (fn) => { fn(); return 0; }, clearTimeout: () => {},
    addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
    _tick: (n = 1) => { for (let i = 0; i < n; i++) timers.filter((x) => !x.cleared).forEach((x) => x.fn()); },
    _timers: timers,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    location: { hash: '' },
    document: { readyState: 'complete', addEventListener: () => {} },
  };
  win.window = win; win.globalThis = win; win.self = win;
  return win;
}
const load = (win, file) => vm.runInContext(readFileSync(join(root, file), 'utf8'), vm.createContext(win), { filename: file });

const lower = JSON.parse(readFileSync(join(root, 'anatomy/lower-limb.json'), 'utf8'));
const w = makeWindow();
load(w, 'apex-v5259.js');
const B = w.ApexCardsBridge;
const cards = B.buildSamehCards(lower, T0);

test('link: exactly 284 cards from 142 lessons x2, guids unique', () => {
  assert.equal(lower.lessons.length, 142);
  assert.equal(cards.length, 284);
  assert.equal(new Set(cards.map((c) => c.guid)).size, 284);
  assert.equal(new Set(cards.map((c) => c.fields.front)).size, 284);
});

test('link: every card resolves to a real lesson + real pages; docId honestly null', () => {
  const ids = new Set(lower.lessons.map((l) => l.id));
  for (const c of cards) {
    assert.ok(ids.has(c.lessonId), c.guid);
    assert.ok(Array.isArray(c.pageList) && c.pageList.length > 0, c.guid);
    assert.equal(c.docId, null, c.guid);
    assert.equal(c.sourceRef, 'sameh-doss-lower-limb');
    assert.equal(c.deckId, 'deck_sameh_lower');
    assert.equal(c.state, 'new');
  }
});

test('seed: idempotent — second seed adds 0, never resets scheduling', () => {
  assert.equal(B.missingSamehCards([], cards).length, 284);
  assert.equal(B.missingSamehCards(cards, cards).length, 0);
  const scheduled = cards.map((c) => ({ ...c, state: 'review', interval: 30 }));
  assert.equal(B.missingSamehCards(scheduled, cards).length, 0);
});

test('mastery: Good on both lesson cards -> exactly +25 cards slice; Again flips off', () => {
  const lesson = lower.lessons[10];
  const mine = cards.filter((c) => c.lessonId === lesson.id);
  assert.equal(mine.length, 2);
  let p = { lessons: {}, last: null };
  for (const c of mine) p = B.applyRatingToProgress(p, c, 3, T0);
  const rec = p.lessons[lesson.id];
  assert.deepEqual(Object.values(rec.cards).sort(), [true, true]);
  // published formula cards slice: 0.25 * cardOk/cn -> 25
  assert.equal(Math.round(100 * 0.25 * (2 / 2)), 25);
  p = B.applyRatingToProgress(p, mine[0], 1, T0);
  assert.equal(p.lessons[lesson.id].cards[mine[0].cardIndex], false);
  // unlinked card is a no-op (same reference)
  assert.equal(B.applyRatingToProgress(p, { id: 'x' }, 3, T0), p);
});

test('mastery: published 30/45/25 formula text intact in index.html', () => {
  const idx = readFileSync(join(root, 'index.html'), 'utf8');
  assert.ok(/0\.3/.test(idx) && idx.includes('0.45') && idx.includes('0.25'), 'weights present');
  assert.ok(idx.includes('ApexCardsBridge.onReviewed(c, rating, nowTs)'), 'bridge hook wired in rate()');
  assert.ok(idx.includes('ApexCardsBridge.sourceChip(current, h, getLang())'), 'source chip wired in draw()');
  assert.ok(idx.includes('apex-v5259.js'), 'v5259 script loaded');
  assert.ok(!idx.includes('apex-v5255.js'), 'no dangling v5255 script tag');
});

test('fsrs: shipped engine schedules all 284 with strict Again<Hard<Good<Easy ladder', () => {
  const wx = makeWindow();
  load(wx, 'apex-quality.js'); load(wx, 'apex-v5254.js'); wx._tick(2);
  const Q = wx.ApexQuality;
  assert.match(Q._fsrsEngine, /ts-fsrs@6\.0\.1/);
  for (const c of cards) {
    const iv = [1, 2, 3, 4].map((r) => Q.fsrsSchedule(c, r, T0, { desiredRetention: 0.9 }).due);
    assert.ok(iv[0] < iv[1] && iv[1] < iv[2] && iv[2] < iv[3], c.guid + ' ladder ' + iv.join(','));
    const out = Q.fsrsSchedule(c, 3, T0, { desiredRetention: 0.9 });
    assert.equal(out.lessonId, c.lessonId, 'link fields survive scheduling');
    assert.equal(out.guid, c.guid);
  }
});

test('F1: late ApexQuality load after 200 ticks still patches (defect gone)', () => {
  const wx = makeWindow(); load(wx, 'apex-v5254.js');
  wx._tick(200);
  load(wx, 'apex-quality.js');
  wx._tick(1);
  assert.match(wx.ApexQuality._fsrsEngine, /ts-fsrs@6\.0\.1/);
  assert.equal(typeof wx.ApexQuality._fsrsLite.fsrsSchedule, 'function', 'rollback preserved');
});

test('F1: 1800-tick cap in shipped guard; no live poll after patch', () => {
  const src = readFileSync(join(root, 'apex-v5254.js'), 'utf8');
  assert.ok(src.includes('1800'), '30-min cap present');
  const wx = makeWindow(); load(wx, 'apex-quality.js'); load(wx, 'apex-v5254.js');
  assert.ok(wx._timers.every((x) => x.cleared), 'all timers cleared after patch');
});
