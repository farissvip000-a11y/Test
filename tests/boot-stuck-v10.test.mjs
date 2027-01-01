// boot-stuck-v10.test.mjs — Fariss 2027-01-01: APEX stuck on splash,
// broken icon, «الفتح أخذ وقتًا أطول من المعتاد» + retry.
// Roots: (1) SW consulted a stale donor in another cache only AFTER
// fetchVerified failed (min 180s / max 15min timeout) — one boot script
// missing from its own cache parked the splash on Zain. (2) one-time
// mind-map cleanup scanned all documents/blobs BEFORE first render.
// (3) splash icon fell back to 230KB icon-512 then showed broken box.
// (4) watchdog reloaded only once; no stage shown; DB/router unbounded.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
const core = readFileSync(join(root, 'apex-core.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; };

// stale donor is consulted before any network fetch in the entry branch
const entryBranch = sw.slice(sw.indexOf('BOOT-STUCK ROOT'));
ok(entryBranch.indexOf('findStaleDonor(entry)') < entryBranch.indexOf('fetchVerified(entry, 1)'),
  'stale donor before network in entry branch');
ok(sw.includes('BOOT-STUCK ROOT'), 'SW carries boot-stuck root fix');
ok(sw.includes('webp|jpe?g|gif'), 'static cache-first covers splash webp');

// splash icon: light fallback, then hide — never a broken box
ok(idx.includes("this.src='icon-192.png'"), 'splash falls back to light icon-192');
ok(idx.includes("this.style.display='none'"), 'splash icon hides instead of broken box');
ok(!idx.includes("this.src='icon-512.png'"), 'heavy icon-512 fallback gone');

// watchdog: stage shown, up to 3 reloads, retry clears counter
ok(idx.includes('__apexBootStage'), 'watchdog shows boot stage');
ok(idx.includes('n<3'), 'watchdog allows up to 3 reloads');
ok(idx.includes("sessionStorage.removeItem('apex-boot-reloaded')"), 'retry clears reload counter');

// core: cleanup after splash removal, DB/router time-boxed, stages set
ok(core.indexOf("getElementById('boot')?.remove()") < core.indexOf('cleanupLater();'),
  'mind-map cleanup runs after first render');
ok(!core.includes('await clearMadeMindMapsOnce();'), 'cleanup no longer awaited before render');
ok(core.includes("timeBox(openDB(), 10000"), 'DB open time-boxed');
ok(core.includes("timeBox(startRouter(), 12000"), 'first render time-boxed');
ok(core.includes("stage('db')") && core.includes("stage('router')") && core.includes("stage('done')"),
  'boot stages recorded');

// Behaviour: entry missing from own cache, stale copy in another cache,
// network hangs 20s -> stale served fast, no foreground network wait.
function loadSw() {
  const handlers = {}; let fetches = 0;
  const stores = { 'apex2-critical-v2': new Map(), 'apex2-optional-v2': new Map() };
  const mk = (store) => ({
    put: async (k, v) => { store.set(String(k.url || k), v); },
    match: async (k) => store.get(String(k.url || k)),
    keys: async () => [...store.keys()].map((url) => ({ url })),
    delete: async (k) => store.delete(String(k.url || k)),
  });
  const sandbox = {
    console, URL, setTimeout, clearTimeout, TextEncoder, Headers, Response, Request, AbortController,
    crypto: globalThis.crypto,
    location: { origin: 'https://apex.test', href: 'https://apex.test/service-worker.js' },
    fetch: async () => { fetches++; await sleep(20000); return new Response('NET', { status: 200 }); },
    caches: {
      open: async (name) => mk(stores[name] || (stores[name] = new Map())),
      keys: async () => Object.keys(stores),
      delete: async () => true,
    },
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
  return { fireFetch, stores, fetches: () => fetches };
}
{
  const env = loadSw();
  // apex-core.js is critical; put stale copy ONLY in optional cache.
  env.stores['apex2-optional-v2'].set('https://apex.test/apex-core.js',
    new Response('STALE-OTHER-CACHE', { status: 200, headers: { 'Content-Type': 'text/javascript' } }));
  const { res, ms } = await env.fireFetch({ method: 'GET', mode: 'script', url: 'https://apex.test/apex-core.js?v=10.20270101.13', headers: new Headers() });
  ok((await res.text()) === 'STALE-OTHER-CACHE', 'stale other-cache copy served');
  ok(ms < 1000, `served in ${ms}ms despite 20s network hang`);
}
console.log(`boot-stuck-v10 PASS ${pass}`);
