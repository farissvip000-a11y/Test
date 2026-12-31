// boot-stale-serve-v10.test.mjs — Fariss 2026-12-31 «ما بفتح من البداية،
// شاشة الأيقونة بس» + «يفتح سريع أوفلاين وأونلاين».
// Root: SW entry fetch blocked boot scripts on fetchVerified (6 retries,
// 0.5KB/s timeouts) whenever the cached copy's hash differed from the new
// manifest — on Zain the splash never left. Fix: any cached copy serves
// immediately, verified repair in background; deleted Sameh script
// answers an empty module; watchdog reloads once.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; };

ok(sw.includes('BOOT ROOT FIX'), 'SW carries boot root fix');
ok(sw.includes('fetchVerified(entry, 1)'), 'fetch path single attempt, no retry storm');
ok(sw.includes('apex-sameh-audio'), 'deleted Sameh script stub present');
ok(idx.includes('apex-boot-reloaded'), 'watchdog one-time auto reload');

function loadSw({ netDelay = 20000 } = {}) {
  const handlers = {}; let fetches = 0;
  const store = new Map();
  const cache = {
    put: async (k, v) => { store.set(String(k.url || k), v); },
    match: async (k) => store.get(String(k.url || k)),
    keys: async () => [...store.keys()].map((url) => ({ url })),
    delete: async (k) => store.delete(String(k.url || k)),
  };
  const sandbox = {
    console, URL, setTimeout, clearTimeout, TextEncoder, Headers, Response, Request, AbortController,
    crypto: globalThis.crypto,
    location: { origin: 'https://apex.test', href: 'https://apex.test/service-worker.js' },
    fetch: async () => { fetches++; await sleep(netDelay); return new Response('NET', { status: 200 }); },
    caches: { open: async () => cache, keys: async () => ['apex2-critical-v2'], delete: async () => true, match: async (k) => cache.match(k) },
    self: null,
  };
  sandbox.self = {
    addEventListener: (n, f) => { handlers[n] = f; },
    skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => [] },
    registration: { scope: 'https://apex.test/' },
    location: sandbox.location,
  };
  sandbox.self.caches = sandbox.caches;
  vm.createContext(sandbox); vm.runInContext(sw, sandbox);
  async function fireFetch(request) {
    let responded; const waits = [];
    handlers.fetch({ request, respondWith: (p) => { responded = p; }, waitUntil: (p) => waits.push(Promise.resolve(p).catch(() => {})) });
    const t0 = Date.now(); const res = await responded;
    return { res, ms: Date.now() - t0, waits };
  }
  return { fireFetch, store, fetches: () => fetches };
}

// Stale previous-build core copy + hanging network: boot must serve stale fast.
{
  const env = loadSw();
  env.store.set('https://apex.test/apex-core.js', new Response('STALE-CORE', { status: 200, headers: { 'Content-Type': 'text/javascript' } }));
  const { res, ms } = await env.fireFetch({ method: 'GET', mode: 'script', url: 'https://apex.test/apex-core.js?v=10.20261231.2', headers: new Headers() });
  ok((await res.text()) === 'STALE-CORE', 'stale copy served, boot not blocked');
  ok(ms < 1000, `served in ${ms}ms despite 20s network hang`);
}
// Deleted Sameh script: instant empty module even with hanging network.
{
  const env = loadSw();
  const { res, ms } = await env.fireFetch({ method: 'GET', mode: 'script', url: 'https://apex.test/apex-sameh-audio.js?v=old', headers: new Headers() });
  ok(res.ok && (await res.text()).length < 200, 'Sameh stub answers empty module');
  ok(ms < 1000, `stub in ${ms}ms`);
  ok(env.fetches() === 0, 'stub touches no network');
}
// Navigation with cached shell + hanging network: instant (offline-fast).
{
  const env = loadSw();
  env.store.set('https://apex.test/index.html', new Response('<html>shell</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }));
  const { ms } = await env.fireFetch({ method: 'GET', mode: 'navigate', url: 'https://apex.test/index.html', headers: new Headers() });
  ok(ms < 2500, `navigate served in ${ms}ms (1.8s race cap) despite hanging network`);
}
console.log(`boot-stale-serve-v10 PASS ${pass}`);
