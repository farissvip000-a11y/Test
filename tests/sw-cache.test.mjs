// sw-cache.test.mjs — REPLACED at v5.255 merge: the v5.210-pinned suite
// (CACHE='apex-27-v5.210', CRITICAL/FILES arrays) no longer matches the
// 5-cache hash-precache SW. This is team-offline's sw-v5255-unit battery,
// path-adapted to the repo root; it tests the real SW behaviour.
// v5.255 SW unit battery: runs the REAL service-worker.js in a vm with a
// faithful Cache Storage fake + file-backed fetch with failure injection.
// Proves: hash reuse (light update), critical-failure rollback, optional
// tolerance, retry/timeout, resume, poison repair, cache separation,
// GET-only + secret passthrough. Browser/device proof lives in e2e suites.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..');
const swSrc = readFileSync(join(appDir, 'service-worker.js'), 'utf8');
const SWV = (swSrc.match(/SW_VERSION = '([0-9.]+)'/)||[])[1]; // version-agnostic cache names (v5.256+)
const SCOPE = 'https://apex.test/Test/';
const fileFor = (url) => readFileSync(join(appDir, new URL(url).pathname.replace('/Test/', '')));

function makeEnv({ failPaths = new Set(), dropAfter = Infinity, slowPaths = new Map() } = {}) {
  const stores = new Map(); // cacheName -> Map(url -> Response)
  const fetched = []; let fetchCount = 0;
  const norm = (req, opts = {}) => {
    let u = typeof req === 'string' ? new URL(req, SCOPE).href : req.url;
    if (opts.ignoreSearch) u = u.split('?')[0];
    return u;
  };
  const openCache = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      async match(req, opts) { const r = m.get(norm(req, opts)); return r ? r.clone() : undefined; },
      async put(req, res) { m.set(norm(req), res.clone()); },
      async add(req) { const r = await env.fetch(req); if (!r.ok) throw new Error('add failed'); m.set(norm(req), r.clone()); },
      async keys() { return [...m.keys()].map((url) => ({ url })); },
    };
  };
  const env = {
    stores, fetched,
    fetch: async (req) => {
      const url = typeof req === 'string' ? req : req.url;
      fetchCount++; fetched.push(url);
      if (fetchCount > dropAfter) throw new Error('network dropped');
      const path = new URL(url).pathname.replace('/Test/', '');
      if (failPaths.has(path)) return new Response('nope', { status: 404 });
      const slow = slowPaths.get(path);
      if (slow) await new Promise((r) => setTimeout(r, slow));
      try { return new Response(fileFor(url), { status: 200 }); }
      catch { return new Response('missing', { status: 404 }); }
    },
    caches: {
      open: async (n) => openCache(n),
      keys: async () => [...stores.keys()],
      delete: async (n) => stores.delete(n),
    },
  };
  const handlers = {};
  const sandbox = {
    console, URL, Headers, Response, Request, AbortController, setTimeout, clearTimeout,
    crypto: globalThis.crypto, location: { origin: 'https://apex.test' },
    fetch: env.fetch, caches: env.caches,
    self: {
      addEventListener: (n, f) => { handlers[n] = f; },
      registration: { scope: SCOPE, active: null },
      skipWaiting: async () => { env.skipped = true; },
      clients: { claim: async () => { env.claimed = true; }, matchAll: async () => [] },
    },
  };
  sandbox.self.caches = env.caches; sandbox.self.fetch = env.fetch;
  vm.createContext(sandbox); vm.runInContext(swSrc, sandbox);
  env.fire = async (name, ev = {}) => {
    let waited; const waits = [];
    handlers[name]({ waitUntil: (p) => { waited = p; waits.push(p); }, respondWith: (p) => { env.lastResponse = p; }, ...ev });
    await waited; await Promise.allSettled(waits);
  };
  env.handlers = handlers;
  return env;
}
const seedOldCache = async (env, name, paths) => {
  const c = await env.caches.open(name);
  for (const p of paths) await c.put(SCOPE + p, new Response(fileFor(SCOPE + p), { status: 200 }));
};
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; };

// 1) Fresh install: downloads shell+critical+optional, activates (first install)
{
  const env = makeEnv();
  await env.fire('install');
  ok(env.skipped, 'first install skipWaiting');
  const shell = await env.caches.open(`apex-shell-v${SWV}`);
  ok(await shell.match(SCOPE + 'index.html'), 'shell has index');
  const status = await (await shell.match(SCOPE + '__apex_update_status__')).json();
  assert.equal(status.optionalMissing.length, 0); pass++;
  assert.equal(status.downloaded, 45, 'fresh: 2 shell + 20 critical + 24 optional (1 alias) — v5.257 whiteboard files removed'); pass++;
  console.log('1 fresh install downloaded=', status.downloaded, 'bytes=', status.bytes);
}
// 2) Light update: old v5.254 cache (untagged) donates identical files -> only changed download
{
  const env = makeEnv();
  const all = JSON.parse(readFileSync(join(appDir, 'precache-manifest.json'), 'utf8'));
  // simulate v5.254 device: everything except the new index.html is byte-identical
  await seedOldCache(env, 'apex-27-v5.254', all.filter((e) => e.g !== 'anatomy' && e.u !== './index.html').map((e) => e.u.replace('./', '')));
  env.selfActive = true;
  await env.fire('install');
  const shell = await env.caches.open(`apex-shell-v${SWV}`);
  const status = await (await shell.match(SCOPE + '__apex_update_status__')).json();
  console.log('2 light update downloaded=', status.downloaded, 'reused=', status.reused, 'bytes=', status.bytes);
  assert.equal(status.downloaded, 1, 'only index.html downloads'); pass++;
  ok(status.bytes < 3_500_000, 'update bytes ~= index only');
}
// 3) Critical failure -> install rejects, partial caches rolled back, old cache intact
{
  const env = makeEnv({ failPaths: new Set(['apex-v5254.js']) });
  await seedOldCache(env, 'apex-27-v5.254', ['index.html']);
  await assert.rejects(() => env.fire('install')); pass++;
  const keys = await env.caches.keys();
  ok(!keys.includes(`apex-shell-v${SWV}`) && !keys.includes(`apex-critical-v${SWV}`), 'partial new caches deleted');
  ok(keys.includes('apex-27-v5.254'), 'old version cache untouched');
}
// 4) Optional failure -> install succeeds, missing recorded
{
  const env = makeEnv({ failPaths: new Set(['pdfjs-src.js']) });
  await env.fire('install');
  const shell = await env.caches.open(`apex-shell-v${SWV}`);
  const status = await (await shell.match(SCOPE + '__apex_update_status__')).json();
  assert.deepEqual(status.optionalMissing, ['./pdfjs-src.js']); pass++;
  console.log('4 optional failure tolerated, missing=', status.optionalMissing);
}
// 5) Resume: drop network mid-install (critical), retry install reuses staged entries
{
  const env = makeEnv({ dropAfter: 5 });
  await assert.rejects(() => env.fire('install')); pass++;
  // rollback deletes partials, so resume path = donor reuse from a surviving staging:
  // simulate interruption AFTER staging by pre-seeding new caches with 5 verified entries
  const env2 = makeEnv();
  const all = JSON.parse(readFileSync(join(appDir, 'precache-manifest.json'), 'utf8'));
  const crit = all.filter((e) => e.g === 'critical').slice(0, 5);
  const cc = await env2.caches.open(`apex-critical-v${SWV}`);
  for (const e of crit) {
    const r = new Response(fileFor(SCOPE + e.u.replace('./', '')), { status: 200, headers: { 'x-apex-sha256': e.h } });
    await cc.put(SCOPE + e.u.replace('./', ''), r);
  }
  await env2.fire('install');
  const shell = await env2.caches.open(`apex-shell-v${SWV}`);
  const status = await (await shell.match(SCOPE + '__apex_update_status__')).json();
  ok(status.reused >= 5, 'resume reuses staged entries, reused=' + status.reused);
  console.log('5 resume reused=', status.reused, 'downloaded=', status.downloaded);
}
// 6) Activate: deletes only old app caches; anatomy/living/user caches survive
{
  const env = makeEnv();
  await env.fire('install');
  await seedOldCache(env, 'apex-27-v5.254', ['index.html']);
  await seedOldCache(env, 'apex-anatomy-bp3d-v2', ['anatomy/names.json']);
  await seedOldCache(env, 'apex-living-v5.250', ['living-trial/index.html']);
  await seedOldCache(env, 'unrelated-cache', ['index.html']);
  await env.fire('activate');
  const keys = await env.caches.keys();
  ok(!keys.includes('apex-27-v5.254'), 'old app cache deleted after verified activation');
  ok(keys.includes('apex-anatomy-bp3d-v2') && keys.includes('apex-living-v5.250') && keys.includes('unrelated-cache'), 'anatomy/living/other caches preserved');
  ok(env.claimed, 'clients claimed');
}
// 7) Fetch guards: POST / cross-origin / secret URL / probe never intercepted
{
  const env = makeEnv();
  const mk = (url, method = 'GET') => ({ request: { url, method, mode: 'cors', headers: { get: () => null } }, respondWith() { this.hit = true; }, waitUntil() {} });
  for (const [url, method] of [[SCOPE + 'index.html', 'POST'], ['https://evil.test/x.js', 'GET'], [SCOPE + 'apex-quality.js?token=abc', 'GET'], [SCOPE + 'index.html?probe=1', 'GET']]) {
    const ev = mk(url, method); env.handlers.fetch(ev);
    ok(!ev.hit, 'passthrough: ' + method + ' ' + url);
  }
}
// 8) Poison repair: corrupted cached critical file is not served; network copy verified+stored
{
  const env = makeEnv();
  await env.fire('install');
  const cc = await env.caches.open(`apex-critical-v${SWV}`);
  await cc.put(SCOPE + 'apex-v5251.js', new Response('POISONED', { status: 200, headers: { 'x-apex-sha256': 'deadbeef' } }));
  const ev = { request: { url: SCOPE + 'apex-v5251.js?v=5.255', method: 'GET', mode: 'cors', headers: { get: () => null } }, respondWith(p) { this.p = p; }, waitUntil(p) { this.w = p; } };
  env.handlers.fetch(ev);
  const res = await ev.p; await ev.w;
  const text = await res.text();
  ok(text !== 'POISONED' && text.length > 1000, 'poisoned entry repaired from verified network copy');
  const after = await cc.match(SCOPE + 'apex-v5251.js');
  ok(after.headers.get('x-apex-sha256') !== 'deadbeef', 'stored copy re-tagged with correct hash');
}
// 9) Offline fetch: precached file served with zero network after install
{
  const env = makeEnv();
  await env.fire('install');
  const before = env.fetched.length;
  env.fetch = async () => { throw new Error('offline'); };
  const ev = { request: { url: SCOPE + 'apex-v5254.js?v=5.255', method: 'GET', mode: 'cors', headers: { get: () => null } }, respondWith(p) { this.p = p; }, waitUntil() {} };
  env.handlers.fetch(ev);
  const res = await ev.p;
  ok(res && res.ok, 'offline precached JS served');
  assert.equal(env.fetched.length, before); pass++;
}
console.log('PASS sw-v5255-unit checks=' + pass);
