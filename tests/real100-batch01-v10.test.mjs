// Node tests for ../apex-real100-b01.js — no DOM, no network. Run: node batch01.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(dir, '../apex-real100-b01.js'), 'utf8');

// Safety invariants on the source itself.
for (const banned of ['fetch(', 'new XMLHttpRequest', 'new WebSocket', 'createElement']) {
  assert.ok(!code.includes(banned), `source must not contain ${banned}`);
}

// Load the IIFE exactly as a browser <script> would, but in Node (no DOM).
vm.runInThisContext(code, { filename: '../apex-real100-b01.js' });
const B = globalThis.APEX100B01;
assert.ok(B, 'APEX100B01 exported on globalThis');
assert.equal(B.items.length, 15, 'exactly 15 items');
assert.equal(new Set(B.items.map(i => i.id)).size, 15, 'ids unique');
for (const [i, item] of B.items.entries()) {
  assert.equal(item.id, `B01-${String(i + 1).padStart(2, '0')}`);
  assert.ok(item.titleAr && item.titleAr.length > 5, `${item.id} Arabic title`);
  assert.equal(typeof item.apply, 'function', `${item.id} apply is a function`);
}

let passed = 0;
const ok = (name) => { passed += 1; console.log(`ok ${passed} - ${name}`); };

// Fake element helper (attributes + dataset + style).
function fakeEl(dataset = {}) {
  const attrs = {};
  return {
    dataset, style: {}, src: '',
    hasAttribute: (k) => k in attrs,
    setAttribute: (k, v) => { attrs[k] = v; },
    getAttribute: (k) => attrs[k],
    removeAttribute: (k) => { delete attrs[k]; },
    _attrs: attrs,
  };
}
function fakeTimers() {
  let seq = 0; const pending = new Map();
  return {
    setTimeout: (fn, ms) => { const id = ++seq; pending.set(id, { fn, ms }); return id; },
    clearTimeout: (id) => pending.delete(id),
    fireAll: () => { const fns = [...pending.values()].map(t => t.fn); pending.clear(); fns.forEach(f => f()); },
    pendingCount: () => pending.size,
  };
}

// 1 boot timer
{
  let t = 100;
  const timer = B.createBootTimer({ performance: { now: () => t } });
  timer.mark('a'); t = 175; timer.mark('b');
  assert.equal(timer.measure('a', 'b'), 75);
  assert.equal(timer.measure('a', 'missing'), null);
  ok('01 boot timer measures marks, null for missing');
}

// 2 idle scheduler: priority order + cancel + deadline respect
{
  let idleCb = null;
  const env = {
    requestIdleCallback: (cb) => { idleCb = cb; return 1; },
    cancelIdleCallback: () => {},
    setTimeout, clearTimeout,
  };
  const s = B.createIdleScheduler(env);
  const order = [];
  s.enqueue(() => order.push('low'), 1);
  const cancelled = s.enqueue(() => order.push('cancelled'), 9);
  s.enqueue(() => order.push('high'), 5);
  assert.equal(s.cancel(cancelled), true);
  idleCb({ timeRemaining: () => 50, didTimeout: false });
  assert.deepEqual(order, ['high', 'low']);
  assert.equal(s.size(), 0);
  // Deadline exhausted: nothing runs, work stays queued.
  s.enqueue(() => order.push('later'), 1);
  idleCb({ timeRemaining: () => 0, didTimeout: false });
  assert.deepEqual(order, ['high', 'low']);
  assert.equal(s.size(), 1);
  s.dispose(); assert.equal(s.size(), 0);
  ok('02 idle scheduler priority/cancel/deadline/dispose');
}

// 3 lazy registry: factory runs once, on first get only
{
  const r = B.createLazyRegistry();
  let built = 0;
  assert.equal(r.register('heavy', () => { built += 1; return { built }; }), true);
  assert.equal(r.register('heavy', () => ({})), false, 'no silent replace');
  assert.equal(built, 0, 'not built at register time');
  assert.equal(r.isInitialized('heavy'), false);
  assert.equal(r.get('heavy').built, 1);
  assert.equal(r.get('heavy').built, 1);
  assert.equal(built, 1, 'built exactly once');
  assert.equal(r.get('nope'), undefined);
  ok('03 lazy registry builds once on first use');
}

// 4 visibility gate
{
  const handlers = {};
  const doc = {
    hidden: false,
    addEventListener: (t, fn) => { handlers[t] = fn; },
    removeEventListener: (t) => { delete handlers[t]; },
  };
  const gate = B.createVisibilityGate({ document: doc });
  const seen = [];
  gate.onChange(h => seen.push(h));
  assert.equal(gate.shouldRunNonCritical(), true);
  doc.hidden = true; handlers.visibilitychange();
  assert.deepEqual(seen, [true]);
  assert.equal(gate.shouldRunNonCritical(), false);
  gate.dispose();
  assert.equal(handlers.visibilitychange, undefined);
  // No DOM: guarded, not throwing.
  assert.equal(B.createVisibilityGate({}).ok, false);
  ok('04 visibility gate pauses non-critical work when hidden');
}

// 5 lazy reveal: observer path + no-observer fallback + no-DOM guard
{
  const el = fakeEl({ apexLazySrc: 'cached/local.png' });
  let cb; const observed = [];
  class FakeIO {
    constructor(fn) { cb = fn; }
    observe(e) { observed.push(e); }
    unobserve() {}
    disconnect() {}
  }
  const env = { document: { querySelectorAll: () => [el] }, IntersectionObserver: FakeIO };
  const handle = B.lazyReveal(env);
  assert.equal(handle.observed, 1);
  assert.equal(el.src, '', 'not loaded before intersecting');
  cb([{ isIntersecting: false, target: el }]);
  assert.equal(el.src, '');
  cb([{ isIntersecting: true, target: el }]);
  assert.equal(el.src, 'cached/local.png');
  assert.equal(handle.loadedCount(), 1);
  // Fallback without IntersectionObserver loads immediately (never blank).
  const el2 = fakeEl({ apexLazySrc: 'a.png' });
  const fb = B.lazyReveal({ document: { querySelectorAll: () => [el2] } });
  assert.equal(fb.fallback, true); assert.equal(el2.src, 'a.png');
  assert.equal(B.lazyReveal({}).ok, false);
  ok('05 lazy reveal loads on intersect, fallback loads, no-DOM guarded');
}

// 6 debounce / throttle
{
  const timers = fakeTimers();
  const calls = [];
  const d = B.debounce((v) => calls.push(v), 100, timers);
  d(1); d(2); d(3);
  assert.equal(d.pending(), true);
  timers.fireAll();
  assert.deepEqual(calls, [3], 'debounce keeps only last call');
  const d2 = B.debounce((v) => calls.push(v), 100, timers);
  d2(9); d2.cancel(); timers.fireAll();
  assert.deepEqual(calls, [3], 'debounce cancel works');

  let t = 0; const tcalls = [];
  const th = B.throttle((v) => tcalls.push(v), 100, {
    performance: { now: () => t }, ...timers,
  });
  th('a'); t = 50; th('b'); t = 60; th('c');
  assert.deepEqual(tcalls, ['a'], 'throttle leading edge only inside window');
  timers.fireAll();
  assert.deepEqual(tcalls, ['a', 'c'], 'throttle trailing keeps latest');
  ok('06 debounce/throttle coalesce bursts');
}

// 7 rAF batcher: same key coalesces to latest write, one frame
{
  let frameCb = null; let frames = 0;
  const env = {
    requestAnimationFrame: (cb) => { frameCb = cb; frames += 1; return frames; },
    cancelAnimationFrame: () => {},
  };
  const batcher = B.createRafBatcher(env);
  const writes = [];
  batcher.schedule('title', () => writes.push('old'));
  batcher.schedule('title', () => writes.push('new'));
  batcher.schedule('badge', () => writes.push('badge'));
  assert.equal(batcher.pendingCount(), 2);
  assert.equal(frames, 1, 'single frame requested');
  frameCb();
  assert.deepEqual(writes.sort(), ['badge', 'new']);
  assert.equal(batcher.pendingCount(), 0);
  ok('07 rAF batcher coalesces by key into one frame');
}

// 8 passive listeners
{
  const added = [];
  const target = {
    addEventListener: (t, h, o) => added.push([t, o]),
    removeEventListener: () => {},
  };
  const h1 = B.addPassiveListener(target, 'touchstart', () => {});
  assert.equal(h1.options.passive, true);
  const h2 = B.addPassiveListener(target, 'click', () => {});
  assert.equal(h2.options.passive, undefined, 'click untouched');
  const h3 = B.addPassiveListener(target, 'wheel', () => {}, { passive: false });
  assert.equal(h3.options.passive, false, 'explicit choice preserved');
  assert.equal(B.addPassiveListener(null, 'scroll', () => {}).ok, false);
  ok('08 passive listeners default for scroll/touch/wheel only');
}

// 9 shell cache check: read-only, unsupported guarded
{
  const env = { caches: { keys: async () => ['apex-shell-v10'], has: async (n) => n === 'apex-shell-v10' } };
  assert.deepEqual(await B.checkShellCache(env), { ok: true, supported: true, caches: ['apex-shell-v10'], count: 1 });
  assert.equal((await B.checkShellCache(env, 'apex-shell-v10')).present, true);
  assert.equal((await B.checkShellCache(env, 'missing')).present, false);
  assert.equal((await B.checkShellCache({})).supported, false);
  ok('09 shell cache check is read-only and guarded');
}

// 10 long-task monitor
{
  const m = B.createLongTaskMonitor({}, 50, 3);
  assert.equal(m.supported, false, 'no PerformanceObserver in Node env');
  assert.equal(m.record({ duration: 30 }), false, 'below threshold ignored');
  m.record({ duration: 80 }); m.record({ duration: 120 });
  m.record({ duration: 60 }); m.record({ duration: 200 });
  assert.equal(m.snapshot().length, 3, 'ring buffer capped');
  assert.equal(m.worst(), 200);
  ok('10 long-task monitor thresholds and caps entries');
}

// 11 chunked processing: yields, progress, cancellation
{
  let t = 0; let yields = 0; const progress = [];
  const seen = [];
  const res = await B.processInChunks([1, 2, 3, 4, 5], (v) => { seen.push(v); t += 10; }, {
    budgetMs: 15, now: () => t,
    yieldFn: async () => { yields += 1; },
    onProgress: (done, total) => progress.push([done, total]),
  });
  assert.deepEqual(seen, [1, 2, 3, 4, 5]);
  assert.equal(res.processed, 5); assert.equal(res.cancelled, false);
  assert.ok(yields >= 2, `yielded between slices (${yields})`);
  assert.deepEqual(progress.at(-1), [5, 5]);

  const token = { cancelled: false };
  const res2 = await B.processInChunks([1, 2, 3], () => { token.cancelled = true; }, {
    budgetMs: 1000, now: () => 0, token,
  });
  assert.equal(res2.cancelled, true); assert.equal(res2.processed, 1);
  ok('11 chunked processor yields, reports progress, cancels');
}

// 12 image hints: set missing, preserve explicit, respect data-eager
{
  const plain = fakeEl();
  const eager = fakeEl({ eager: '' });
  const explicit = fakeEl(); explicit.setAttribute('loading', 'eager');
  const root = { querySelectorAll: () => [plain, eager, explicit] };
  const res = B.optimizeImages(root);
  assert.equal(res.images, 3); assert.equal(res.changed, 3);
  assert.equal(plain.getAttribute('loading'), 'lazy');
  assert.equal(plain.getAttribute('decoding'), 'async');
  assert.equal(plain.getAttribute('fetchpriority'), 'low');
  assert.equal(eager.getAttribute('loading'), undefined, 'data-eager not made lazy');
  assert.equal(explicit.getAttribute('loading'), 'eager', 'explicit preserved');
  assert.equal(B.optimizeImages(null).ok, false);
  ok('12 image hints lazy/async/low, explicit and eager preserved');
}

// 13 reserve media space
{
  const img = fakeEl({ width: '640', height: '360' });
  const noDims = fakeEl();
  const res = B.reserveMediaSpace({ querySelectorAll: () => [img, noDims] });
  assert.equal(res.changed, 1);
  assert.equal(img.getAttribute('width'), '640');
  assert.equal(img.getAttribute('height'), '360');
  assert.equal(img.style.aspectRatio, '640 / 360');
  assert.equal(B.reserveMediaSpace(null).ok, false);
  ok('13 media space reserved from data dimensions only');
}

// 14 storage cache: parse once, TTL, corrupt fallback, quota-safe
{
  let reads = 0; let t = 0;
  const store = new Map([['k', JSON.stringify({ a: 1 })], ['bad', '{oops']]);
  const storage = {
    getItem: (k) => { reads += 1; return store.has(k) ? store.get(k) : null; },
    setItem: (k, v) => store.set(k, v),
  };
  const cache = B.createStorageCache(storage, { ttlMs: 1000, now: () => t });
  assert.deepEqual(cache.getJSON('k', null), { a: 1 });
  assert.deepEqual(cache.getJSON('k', null), { a: 1 });
  assert.equal(reads, 1, 'second read served from memory');
  assert.equal(cache.stats().hits, 1);
  t = 2000; cache.getJSON('k', null);
  assert.equal(reads, 2, 'TTL expiry re-reads');
  assert.equal(cache.getJSON('bad', 'fallback'), 'fallback', 'corrupt JSON falls back');
  assert.equal(cache.getJSON('missing', 'fallback'), 'fallback');
  assert.equal(cache.setJSON('n', { b: 2 }), true);
  assert.deepEqual(cache.getJSON('n', null), { b: 2 });
  cache.invalidate('n'); cache.getJSON('n', null);
  const throwing = B.createStorageCache({
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('quota'); },
  });
  assert.equal(throwing.getJSON('x', 'fb'), 'fb');
  assert.equal(throwing.setJSON('x', 1), false, 'quota failure reported, not thrown');
  assert.deepEqual(throwing.getJSON('x', null), 1, 'in-memory copy still serves');
  ok('14 storage cache memoises, expires, survives corrupt/quota');
}

// 15 watchdog + connection flag
{
  const timers = fakeTimers();
  let fired = 0;
  const w = B.createBootWatchdog({ timers, timeoutMs: 4000, onTimeout: () => { fired += 1; } });
  w.start(); assert.equal(w.state(), 'pending');
  timers.fireAll();
  assert.equal(w.state(), 'timed-out'); assert.equal(fired, 1);
  w.ready(); assert.equal(w.state(), 'timed-out', 'late ready does not rewrite history');

  const timers2 = fakeTimers();
  const w2 = B.createBootWatchdog({ timers: timers2, onTimeout: () => { fired += 1; } });
  w2.start(); w2.ready();
  assert.equal(w2.state(), 'ready');
  timers2.fireAll(); assert.equal(fired, 1, 'ready cancels the watchdog');

  const handlers = {};
  const env = {
    document: { documentElement: { dataset: {} } },
    navigator: { onLine: false },
    addEventListener: (t, fn) => { handlers[t] = fn; },
    removeEventListener: (t) => { delete handlers[t]; },
  };
  const flag = B.applyConnectionFlag(env);
  assert.equal(env.document.documentElement.dataset.connection, 'offline');
  env.navigator.onLine = true; handlers.online();
  assert.equal(env.document.documentElement.dataset.connection, 'online');
  flag.dispose();
  assert.equal(handlers.online, undefined);
  assert.equal(B.applyConnectionFlag({}).ok, false);
  ok('15 boot watchdog fires once / cancels on ready; connection flag tracks online state');
}

// applyAll in bare Node: never throws, DOM items report guarded failure.
{
  const results = B.applyAll(globalThis);
  assert.equal(results.length, 15);
  const byId = Object.fromEntries(results.map(r => [r.id, r]));
  for (const id of ['B01-05', 'B01-12', 'B01-13']) {
    assert.equal(byId[id].ok, false, `${id} guarded without DOM`);
    assert.equal(byId[id].result.reason, 'no-dom');
  }
  assert.equal(byId['B01-01'].ok, true);
  assert.equal(byId['B01-02'].ok, true);
  assert.equal(byId['B01-15'].ok, true);
  // Clean up the watchdog timer started by applyAll so Node exits promptly.
  byId['B01-15'].result.dispose();
  byId['B01-02'].result.scheduler.dispose();
  byId['B01-10'].result.dispose();
  ok('applyAll isolates per-item failure and never throws without DOM');
}

console.log(`\nPASS: ${passed} test groups, 15/15 items present and exercised.`);
