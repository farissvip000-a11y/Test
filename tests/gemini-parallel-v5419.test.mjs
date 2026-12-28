/* v5.419 parallel Gemini generation across all saved keys.
 * Simulation only — zero Gemini requests. Fake keys, fake worker. */
import { createRequire } from 'node:module';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const P = require('../apex-gemini-parallel.js');
const gateApi = require('../apex-gemini-gate.js');

let pass = 0;
const ok = (name, cond) => { assert(cond, name); pass++; console.log('PASS', name); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1) splitKeys dedupes, strips junk, never echoes in status
ok('splitKeys dedupe', P.splitKeys('k1, k2\nk1; k3').join() === 'k1,k2,k3');
ok('status counts only, no key', !P.statusText({ workingKeys: 3, done: 2, total: 6, cooledKeys: 1, redistributed: 1 }).includes('k1')
  && P.statusText({ workingKeys: 3, done: 2, total: 6 }).includes('3 مفتاح شغال'));

// 2) true parallelism: 6 parts on 3 keys finish far faster than serial,
//    every key used, order preserved despite reverse finish times
{
  const usedKeys = new Set(); let inflight = 0, maxInflight = 0;
  const t0 = Date.now();
  const r = await P.runParallel({
    keys: 'keyA,keyB,keyC', tasks: [0, 1, 2, 3, 4, 5],
    worker: async (task, key) => {
      usedKeys.add(key); inflight++; maxInflight = Math.max(maxInflight, inflight);
      await sleep(60 - task * 8); inflight--;
      return 'part' + task;
    }
  });
  ok('all 3 keys worked', usedKeys.size === 3 && r.workingKeys === 3);
  ok('parts ran in parallel (max inflight 3)', maxInflight === 3);
  ok('faster than serial', Date.now() - t0 < 300);
  ok('order preserved', r.results.join() === 'part0,part1,part2,part3,part4,part5');
  ok('no failures, attempts = parts', r.failed.length === 0 && r.attempts === 6);
}

// 3) 403 on one key: cools it (never kills), part redistributed to another key
{
  const seen = [];
  const r = await P.runParallel({
    keys: ['badPermKey', 'goodKey1', 'goodKey2'], tasks: ['a', 'b', 'c'],
    worker: async (task, key) => {
      seen.push(task + '@' + key);
      if (key === 'badPermKey') { const e = new Error('Permission denied'); e.status = 403; e.gemClass = 'perm'; throw e; }
      await sleep(5); return task.toUpperCase();
    }
  });
  ok('403 part redistributed and succeeded', r.results.join() === 'A,B,C' && r.redistributed >= 1);
  ok('403 key cooled, not killed', r.cooledKeys === 1);
  ok('attempts inside budget', r.attempts <= r.budget);
}

// 4) 429/daily on all keys: honest failure, bounded attempts, no hang
{
  let calls = 0;
  const r = await P.runParallel({
    keys: ['k1', 'k2'], tasks: ['x', 'y'], budget: 4,
    worker: async () => { calls++; const e = new Error('quota'); e.status = 429; e.gemClass = 'daily'; throw e; }
  });
  ok('all-keys quota fails honestly', r.failed.length === 2 && r.results.every((v) => v === null));
  ok('attempts bounded by budget', calls <= 4 && r.attempts <= 4);
}

// 5) gate integration: a key at daily cap / long cooldown is skipped,
//    parts go to the other key (gate itself still paces fetch 5/500)
{
  const gate = gateApi.createGate({
    fetchImpl: async () => { throw new Error('must not fetch in test'); },
    storage: null, limits: { rpm: 5, rpd: 500 }
  });
  const fakeGate = { usageForKey: (k) => k === 'spentKey'
    ? { remainingToday: 0, cooldownMs: 0 }
    : gate.usageForKey(k) };
  const used = new Set();
  const r = await P.runParallel({
    keys: ['spentKey', 'freshKey'], tasks: [1, 2], gate: fakeGate,
    worker: async (t, key) => { used.add(key); return t * 10; }
  });
  ok('spent key skipped, fresh key did all parts', !used.has('spentKey') && r.results.join() === '10,20');
  ok('gate limits are Fariss 5/500', gate.limits.rpm === 5 && gate.limits.rpd === 500);
}

// 6) cancel: queued parts never fire
{
  let fired = 0;
  const p = P.runParallel({
    keys: ['k1', 'k2'], tasks: [1, 2, 3, 4, 5, 6],
    worker: async (t, key, ctx) => {
      fired++;
      await new Promise((res, rej) => {
        const tm = setTimeout(res, 200);
        ctx.signal.addEventListener('abort', () => { clearTimeout(tm); const e = new Error('Aborted'); e.name = 'AbortError'; rej(e); }, { once: true });
      });
      return t;
    }
  });
  await sleep(20); p.cancel();
  await assert.rejects(p, /Aborted/);
  ok('cancel stops everything, queued never fired', fired === 2);
}

// 7) fatal error (bad request) is not redistributed across keys
{
  let calls = 0;
  const r = await P.runParallel({
    keys: ['k1', 'k2', 'k3'], tasks: ['only'],
    worker: async () => { calls++; const e = new Error('bad'); e.gemClass = 'bad'; throw e; }
  });
  ok('fatal not redistributed', calls === 1 && r.failed.length === 1);
}

// 8) wiring: index loads module, precache list includes it, chunked
//    generation + slides use per-key parallelism with Arabic status
{
  const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const gen = readFileSync(new URL('../scripts/gen-precache.mjs', import.meta.url), 'utf8');
  const ai = readFileSync(new URL('../apex-ai.js', import.meta.url), 'utf8');
  // version query must match current SW_VERSION (scheme moved 5.419 -> 10);
  // derive it so the next bump does not stale this expectation again
  const swVer = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8')
    .match(/const SW_VERSION = '([^']+)'/)?.[1];
  ok('index loads parallel module', !!swVer && idx.includes(`apex-gemini-parallel.js?v=${swVer}`));
  ok('precache CRITICAL lists parallel module', gen.includes("'./apex-gemini-parallel.js'"));
  ok('generateChunked uses runParallel with assigned key', ai.includes('ApexGeminiParallel.runParallel') && ai.includes('oneChunk(chunks[i], i, 0, key)'));
  ok('slides: every key at once, Arabic status', ai.includes('every saved Gemini key works at once') && ai.includes('توليد متوازي: '));
}

console.log(`\nALL PASS (${pass}) — simulation only, zero Gemini requests`);
