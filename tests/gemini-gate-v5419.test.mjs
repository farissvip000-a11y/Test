// v5.419 central Gemini quota gate — regression tests.
// No network, no real keys: native fetch is simulated, time is fake.
// Proves: comprehensive routing of every direct Gemini fetch path,
// honest 5/min + 500/day counting per key fingerprint, per-action
// attempt budget (retries/fallbacks), real abort, 403/429 cooldown
// without killing the key.
import { createRequire } from 'node:module';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = createRequire(import.meta.url)('../apex-gemini-gate.js');
const GEN = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const KEY_A = 'AIzaTESTKEY-AAAAAAAAAAAAAAAAAAAAAAAA';
const KEY_B = 'AIzaTESTKEY-BBBBBBBBBBBBBBBBBBBBBBBB';
const hdr = (k) => ({ method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: '{}' });

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), dump: () => [...m.values()].join('\n') };
}
function resp(status, body = '', headers = {}) {
  return {
    status, ok: status >= 200 && status < 300,
    headers: { get: (n) => headers[String(n).toLowerCase()] || null },
    clone() { return { text: async () => body }; },
    text: async () => body,
    json: async () => JSON.parse(body || '{}'),
  };
}
// Gate with fake clock; sleep advances the clock (and records waits).
function makeGate(responder, opts = {}) {
  let t = opts.start ?? Date.UTC(2026, 11, 28, 12, 0, 0); // 04:00 Pacific
  const calls = [], sleeps = [];
  const storage = opts.storage || fakeStorage();
  const gate = G.createGate({
    storage,
    now: () => t,
    sleep: opts.sleep || ((ms, signal) => {
      sleeps.push(ms);
      if (signal && signal.aborted) return Promise.reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      t += ms; return Promise.resolve();
    }),
    fetchImpl: async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      calls.push({ url, init, t });
      return responder ? responder(url, init, calls.length) : resp(200, '{"ok":true}');
    },
    limits: opts.limits,
  });
  return { gate, calls, sleeps, storage, now: () => t, advance: (ms) => { t += ms; } };
}

/* ============ 1. Comprehensive routing (static scan) ============ */
{
  const jsFiles = fs.readdirSync(root).filter((f) => f.endsWith('.js') && f !== 'service-worker.js' && f !== 'apex-gemini-gate.js');
  const withGemini = jsFiles.filter((f) => fs.readFileSync(path.join(root, f), 'utf8').includes('generativelanguage')).sort();
  // Every file that can reach Gemini directly. A NEW file appearing here
  // fails the test until reviewed — the gate wrap covers it only if it
  // uses window.fetch (all of these do; no XHR/WebSocket generation path).
  assert.deepEqual(withGemini, [
    'apex-ai.js', 'apex-generate.js', 'apex-library.js', 'apex-motivator.js',
    'apex-pick-study.js', 'apex-pick-video.js', 'apex-quality.js',
    'apex-term-lens.js', 'apex-voice-saver.js', 'apex-vt.js',
    'audio-lecture.js', 'video-translator.js',
  ], 'direct-Gemini file inventory changed: ' + withGemini.join(','));
  for (const f of withGemini) {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!/XMLHttpRequest/.test(src) || !/generativelanguage/.test(src.split('XMLHttpRequest')[1] || ''),
      f + ': possible XHR Gemini bypass');
  }
  // Gate loads early in index.html: after controls-max (must stay first),
  // before every other script incl. inline liveWsUrl/TTS and apex-ai.
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const iControls = index.indexOf('apex-controls-max.js');
  const iGate = index.indexOf('apex-gemini-gate.js');
  assert.ok(iGate > iControls, 'gate after controls-max');
  for (const later of ['apex-ai.js', 'apex-library.js', 'apex-generate.js', 'apex-term-lens.js', 'apex-pick-study.js', 'liveWsUrl', 'ttsOnce']) {
    assert.ok(index.indexOf(later) > iGate, 'gate loads before ' + later);
  }
  assert.ok(index.slice(0, iGate).split('<script').length <= 3, 'gate is among the first scripts in head');
  // Gate stops are not retried as network errors by the known loops,
  // and the vt-only double counter is gone.
  const ai = fs.readFileSync(path.join(root, 'apex-ai.js'), 'utf8');
  assert.ok((ai.match(/e\.gemGate/g) || []).length >= 5, 'apex-ai preserves gate stops');
  const vt = fs.readFileSync(path.join(root, 'apex-vt.js'), 'utf8');
  assert.ok(!vt.includes('ApexVtMax.pace('), 'no vt-only pace double count');
  assert.ok(fs.readFileSync(path.join(root, 'video-translator.js'), 'utf8').includes('e.gemGate'), 'video-translator preserves gate stop');
  console.log('1 routing scan OK');
}

/* ============ 2. Install wrap: every endpoint style routed ============ */
{
  const seen = [];
  const target = { fetch: async (input, init) => { seen.push(typeof input === 'string' ? input : input.url); return resp(200, '{}'); } };
  const gate = G.install(target, { storage: fakeStorage() });
  assert.ok(target.fetch.__apexGeminiGate, 'fetch wrapped');
  assert.equal(target.ApexGeminiGate, gate);
  const urls = [
    GEN, // generateContent (ai/generate/library/vt/pick/lens/voice/motivator/audio)
    'https://generativelanguage.googleapis.com/v1beta/models/m:streamGenerateContent?alt=sse',
    'https://generativelanguage.googleapis.com/v1beta/models/imagen:predict',
    'https://generativelanguage.googleapis.com/v1beta/interactions',
    'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',
    'https://generativelanguage.googleapis.com/v1alpha/auth_tokens',
    'https://generativelanguage.googleapis.com/upload/v1beta/files',
    'https://generativelanguage.googleapis.com/v1beta/files/abc123',
    'https://generativelanguage.googleapis.com/upload/v1beta/files?upload_id=xyz',
  ];
  for (const u of urls) {
    const get = /\/models\?|\/files\/abc123/.test(u); // models list + file status are GET in APEX
    await target.fetch(u, get ? { headers: { 'x-goog-api-key': KEY_A } } : hdr(KEY_A));
  }
  assert.equal(seen.length, urls.length, 'all Gemini styles reached native fetch through gate');
  // generation-class only: first 4 burn the counter
  assert.equal(gate.usageForKey(KEY_A).usedToday, 4, 'only generation requests counted');
  assert.equal(gate.stats().quota, 4); assert.equal(gate.stats().metered, 3);
  assert.equal(gate.stats().status, 1); assert.equal(gate.stats()['upload-data'], 1);
  // non-Gemini untouched + uncounted
  await target.fetch('https://api.anthropic.com/v1/messages', { method: 'POST' });
  await target.fetch('./anatomy/names.json');
  assert.equal(gate.usageForKey(KEY_A).usedToday, 4);
  // classification table
  assert.equal(gate.classify(GEN, 'POST'), 'quota');
  assert.equal(gate.classify('https://generativelanguage.googleapis.com/v1beta/models', 'GET'), 'metered');
  assert.equal(gate.classify('https://generativelanguage.googleapis.com/v1beta/files/x', 'GET'), 'status');
  assert.equal(gate.classify('https://example.com/v1beta/models/m:generateContent', 'POST'), null);
  console.log('2 install/routing OK');
}

/* ============ 3. Honest counting: 5/min pacing, per key, fingerprint ============ */
{
  const { gate, calls, sleeps, storage, advance } = makeGate();
  for (let i = 0; i < 5; i++) await gate.fetch(GEN, hdr(KEY_A));
  assert.equal(calls.length, 5); assert.equal(sleeps.length, 0, 'first 5 fire immediately');
  await gate.fetch(GEN, hdr(KEY_A)); // 6th in the minute must wait
  assert.equal(calls.length, 6);
  assert.ok(sleeps.length >= 1 && sleeps[0] > 59000, '6th waited for minute window: ' + sleeps);
  assert.ok(calls[5].t - calls[0].t >= 60000, '6th fired >=60s after 1st');
  // other key is independent
  const before = sleeps.length;
  await gate.fetch(GEN, hdr(KEY_B));
  assert.equal(sleeps.length, before, 'key B not paced by key A');
  assert.equal(gate.usageForKey(KEY_A).usedToday, 6);
  assert.equal(gate.usageForKey(KEY_B).usedToday, 1);
  assert.equal(gate.usageForKey(KEY_A).remainingToday, 494);
  // fingerprint only in storage: raw keys never persisted
  assert.ok(!storage.dump().includes(KEY_A) && !storage.dump().includes(KEY_B), 'raw key in storage!');
  assert.ok(storage.dump().includes(gate.fingerprint(KEY_A)), 'fingerprint stored');
  assert.notEqual(gate.fingerprint(KEY_A), gate.fingerprint(KEY_B));
  // persistence: a fresh gate on same storage keeps the count + window
  const again = makeGate(null, { storage, start: Date.UTC(2026, 11, 28, 12, 0, 30) });
  assert.equal(again.gate.usageForKey(KEY_A).usedToday, 6, 'count survives reload');
  advance(30000); // 6th request (t0+60s) still inside the sliding minute
  assert.equal(gate.usageForKey(KEY_A).usedLastMinute, 1, 'minute window slides honestly');
  console.log('3 counting/pacing OK');
}

/* ============ 4. Daily cap 500: blocked before firing, Arabic, refund ============ */
{
  const storage = fakeStorage();
  const seed = makeGate(null, { storage });
  const fp = seed.gate.fingerprint(KEY_A);
  storage.setItem('apex_gemini_gate_v1', JSON.stringify({
    day: G.pacificDay(Date.UTC(2026, 11, 28, 12)), counts: { [fp]: 500 }, win: {}, cool: {}, coolAt: {},
  }));
  const { gate, calls } = makeGate(null, { storage });
  const action = gate.beginAction({ budget: 3 });
  await assert.rejects(action.fetch(GEN, hdr(KEY_A)), (e) => {
    assert.equal(e.gemGate, 'daily'); assert.equal(e.code, 'daily'); assert.equal(e.local, true);
    assert.match(e.message, /حصة اليوم/); assert.match(e.message, /500/);
    assert.match(e.message, /ما اتقتل/); // key not killed
    return true;
  });
  assert.equal(calls.length, 0, 'daily-blocked request never fired');
  assert.equal(action.used, 0, 'budget refunded when nothing fired');
  // Pacific day rollover resets the daily counter
  const next = makeGate(null, { storage, start: Date.UTC(2026, 11, 29, 9, 0, 0) }); // 01:00 Pacific next day
  assert.equal(next.gate.usageForKey(KEY_A).usedToday, 0, 'new Pacific day resets');
  assert.equal(G.nextPacificMidnight(Date.UTC(2026, 11, 28, 12)), Date.UTC(2026, 11, 29, 8), 'next Pacific midnight');
  console.log('4 daily cap OK');
}

/* ============ 5. Explicit action budget: retries+fallbacks share it ============ */
{
  const { gate, calls } = makeGate(() => resp(503, 'busy'));
  const action = gate.beginAction({ budget: 3, label: 'test' });
  // retry same key, fallback model, rotate key: all one budget
  await action.fetch(GEN, hdr(KEY_A));
  await action.fetch('https://generativelanguage.googleapis.com/v1beta/models/other:generateContent', hdr(KEY_A));
  await action.fetch(GEN, hdr(KEY_B));
  await assert.rejects(action.fetch(GEN, hdr(KEY_A)), (e) => {
    assert.equal(e.gemGate, 'budget'); assert.match(e.message, /ميزانية محاولاته/);
    assert.match(e.message, /3 من 3/); return true;
  });
  assert.equal(calls.length, 3, 'attempt past budget never fired');
  // withAction sequential convenience + ended action
  let inner;
  await gate.withAction({ budget: 2 }, async (a) => { inner = a; await gate.fetch(GEN, hdr(KEY_A)); });
  assert.equal(inner.used, 1);
  await assert.rejects(inner.fetch(GEN, hdr(KEY_A)), /انتهى/);
  console.log('5 explicit budget OK');
}

/* ============ 6. Implicit burst: failure storm stops, success refills ============ */
{
  const { gate, calls, advance } = makeGate(() => resp(500, 'err'));
  for (let i = 0; i < 16; i++) { await gate.fetch(GEN, hdr(KEY_A)); advance(13000); } // paced retries
  await assert.rejects(gate.fetch(GEN, hdr(KEY_A)), (e) => e.gemGate === 'budget');
  assert.equal(calls.length, 16, 'implicit storm stopped at 16');
  advance(31000); // idle gap -> new burst allowed
  await gate.fetch(GEN, hdr(KEY_A));
  assert.equal(calls.length, 17);
}
{
  // legitimate chunked job: successes refund, never strangled
  const { gate, calls, advance } = makeGate(() => resp(200, '{}'));
  for (let i = 0; i < 40; i++) { await gate.fetch(GEN, hdr(KEY_A)); advance(13000); }
  assert.equal(calls.length, 40, 'successful chunk sequence not budget-blocked');
  console.log('6 implicit budget OK');
}

/* ============ 7. Real cancellation ============ */
{
  // abort while paced: 6th request waits, user cancels -> never fires
  let t = Date.UTC(2026, 11, 28, 12);
  const calls = [];
  const gate = G.createGate({
    storage: fakeStorage(), now: () => t,
    sleep: (ms, signal) => new Promise((_, rej) => {
      if (signal) signal.addEventListener('abort', () => rej(Object.assign(new Error('Aborted'), { name: 'AbortError' })), { once: true });
    }),
    fetchImpl: async (u) => { calls.push(u); return resp(200, '{}'); },
  });
  for (let i = 0; i < 5; i++) await gate.fetch(GEN, hdr(KEY_A));
  const ctl = new AbortController();
  const pending = gate.fetch(GEN, { ...hdr(KEY_A), signal: ctl.signal });
  const assertion = assert.rejects(pending, (e) => e.name === 'AbortError');
  ctl.abort();
  await assertion;
  assert.equal(calls.length, 5, 'cancelled-while-waiting request never fired');
  assert.equal(gate.usageForKey(KEY_A).usedToday, 5, 'cancelled wait not counted');
}
{
  // abort in flight reaches the native fetch signal (actual cancellation)
  let nativeSignal = null;
  const gate = G.createGate({
    storage: fakeStorage(),
    fetchImpl: (u, init) => new Promise((_, rej) => {
      nativeSignal = init.signal;
      init.signal.addEventListener('abort', () => rej(Object.assign(new Error('Aborted'), { name: 'AbortError' })), { once: true });
    }),
  });
  const ctl = new AbortController();
  const pending = gate.fetch(GEN, { ...hdr(KEY_A), signal: ctl.signal });
  const assertion = assert.rejects(pending, (e) => e.name === 'AbortError');
  await new Promise((r) => setTimeout(r, 10));
  ctl.abort();
  await assertion;
  assert.equal(nativeSignal.aborted, true, 'native fetch actually cancelled');
  // cancelAll
  const gate2 = G.createGate({
    storage: fakeStorage(),
    fetchImpl: (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort',
      () => rej(Object.assign(new Error('Aborted'), { name: 'AbortError' })), { once: true })),
  });
  const p2 = gate2.fetch(GEN, hdr(KEY_A));
  const a2 = assert.rejects(p2, (e) => e.name === 'AbortError');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(gate2.cancelAll(), 1);
  await a2;
  console.log('7 cancellation OK');
}

/* ============ 8. Cooldown 403/429 without killing the key ============ */
{
  let n = 0;
  const { gate, calls, sleeps } = makeGate(() => (++n === 1
    ? resp(429, JSON.stringify({ error: { message: 'quota per minute', details: [{ retryDelay: '20s' }] } }))
    : resp(200, '{}')));
  const r1 = await gate.fetch(GEN, hdr(KEY_A));
  assert.equal(r1.status, 429, '429 response returned unchanged to caller');
  assert.ok(gate.cooldownMsForKey(KEY_A) >= 19000, 'cooldown set from retryDelay');
  const r2 = await gate.fetch(GEN, hdr(KEY_A)); // waits out cooldown, same key works
  assert.equal(r2.status, 200, 'same key works after cooldown (not killed)');
  assert.ok(sleeps.some((ms) => ms >= 19000), 'next request waited: ' + sleeps);
  assert.equal(gate.cooldownMsForKey(KEY_A), 0, 'success cleared cooldown');
  assert.equal(calls.length, 2);
}
{
  // 403 permission: cooldown, never dead; other key unaffected
  let n = 0;
  const { gate, sleeps } = makeGate((u, init) => {
    n++;
    return init.headers['x-goog-api-key'] === KEY_A && n === 1 ? resp(403, 'PERMISSION_DENIED') : resp(200, '{}');
  });
  await gate.fetch(GEN, hdr(KEY_A));
  assert.ok(gate.cooldownMsForKey(KEY_A) >= 59000, '403 cooldown 60s');
  assert.equal(gate.cooldownMsForKey(KEY_B), 0);
  await gate.fetch(GEN, hdr(KEY_B));
  assert.equal(sleeps.length, 0, 'key B not cooled by key A 403');
  const r = await gate.fetch(GEN, hdr(KEY_A));
  assert.equal(r.status, 200, 'key A alive after 403 cooldown');
}
{
  // per-day 429: counter marked honestly full, next blocked pre-fire
  const { gate, calls } = makeGate(() => resp(429, 'RESOURCE_EXHAUSTED quota PerDay limit'));
  await gate.fetch(GEN, hdr(KEY_A));
  assert.equal(gate.usageForKey(KEY_A).usedToday, 500, 'per-day rejection marks day full');
  await assert.rejects(gate.fetch(GEN, hdr(KEY_A)), (e) => e.gemGate === 'daily');
  assert.equal(calls.length, 1, 'no further burn after per-day');
}
{
  // cooldown longer than max wait: honest Arabic throw, no fire, no hang
  const { gate, calls } = makeGate(() => resp(429, '', { 'retry-after': '3600' }),
    { limits: { maxWaitMs: 5000, cooldownCapMs: 3600000 } });
  await gate.fetch(GEN, hdr(KEY_A));
  await assert.rejects(gate.fetch(GEN, hdr(KEY_A)), (e) => {
    assert.equal(e.gemGate, 'cooldown'); assert.match(e.message, /تبريد/);
    assert.match(e.message, /ما مات/); assert.ok(e.retryAfterMs > 5000); return true;
  });
  assert.equal(calls.length, 1);
  console.log('8 cooldown OK');
}

/* ============ 9. Concurrency: parallel same-key paced FIFO ============ */
{
  const { gate, calls } = makeGate(() => resp(200, '{}'));
  await Promise.all(Array.from({ length: 7 }, () => gate.fetch(GEN, hdr(KEY_A))));
  assert.equal(calls.length, 7);
  const times = calls.map((c) => c.t).sort((a, b) => a - b);
  assert.ok(times[5] - times[0] >= 60000, '6th parallel start paced: ' + times);
  assert.equal(gate.usageForKey(KEY_A).usedToday, 7);
  console.log('9 concurrency OK');
}

console.log('gemini-gate-v5419: ALL PASS');
