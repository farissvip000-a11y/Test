// update-path-v5260.test.mjs — v5.259 (installed, handshake SW) -> v5.260
// update must never deadlock. Runs the REAL service-worker.js in a vm with
// a Cache Storage fake (same approach as sw-cache.test.mjs) and proves:
//  A) banner-capable page holds -> worker waits, then activates on tap
//  B) old page that never holds -> worker self-activates after grace
//  C) no open page -> worker self-activates immediately
//  D) activate cleanup keeps LIVING_KEEP (apex-living-v6.10 + v5.250) and
//     the anatomy cache, deletes the v5.259 shell/critical caches
//  E) light update: only changed shell/critical files (index+v5233) count as downloads; quality is optional, lower-limb anatomy
//     download; everything else is hash-reused from the v5.259 caches
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..');
const swSrc = readFileSync(join(appDir, 'service-worker.js'), 'utf8');
assert.ok(swSrc.includes("SW_VERSION = '5.260'"), 'SW is v5.260');
assert.ok(swSrc.includes('apex-update-ready') && swSrc.includes('apex-update-hold'), 'handshake preserved');
assert.ok(swSrc.includes('LIVING_KEEP') && swSrc.includes('apex-living-v6.10'), 'LIVING_KEEP preserved');
const SCOPE = 'https://apex.test/Test/';
const fileFor = (url) => readFileSync(join(appDir, new URL(url).pathname.replace('/Test/', '')));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; console.log('PASS', m); };

function makeEnv({ clientsList = [], activeWorker = null } = {}) {
  const stores = new Map(); const fetched = [];
  const norm = (req, opts = {}) => { let u = typeof req === 'string' ? new URL(req, SCOPE).href : req.url; if (opts.ignoreSearch) u = u.split('?')[0]; return u; };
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
    stores, fetched, skipped: false, claimed: false,
    fetch: async (req) => {
      const url = typeof req === 'string' ? req : req.url;
      fetched.push(url);
      try { return new Response(fileFor(url), { status: 200 }); }
      catch { return new Response('nope', { status: 404 }); }
    },
    caches: {
      open: openCache,
      async keys() { return [...stores.keys()]; },
      async delete(name) { return stores.delete(name); },
      async match(req, opts) { for (const m of stores.values()) { const r = m.get(norm(req, opts)); if (r) return r.clone(); } return undefined; },
    },
  };
  const handlers = {};
  const sandbox = {
    console, URL, Headers, Response, Request, AbortController,
    setTimeout: (fn, ms, ...a) => setTimeout(fn, ms >= 1000 ? ms / 100 : ms, ...a), // grace 4000ms -> 40ms
    clearTimeout,
    crypto: globalThis.crypto, location: { origin: 'https://apex.test' },
    fetch: env.fetch, caches: env.caches,
    self: {
      addEventListener: (n, f) => { handlers[n] = f; },
      registration: { scope: SCOPE, active: activeWorker },
      skipWaiting: async () => { env.skipped = true; },
      clients: { claim: async () => { env.claimed = true; }, matchAll: async () => clientsList },
    },
  };
  sandbox.self.caches = env.caches; sandbox.self.fetch = env.fetch;
  vm.createContext(sandbox); vm.runInContext(swSrc, sandbox);
  env.fire = async (name, ev = {}) => {
    let waited; const waits = [];
    handlers[name]({ waitUntil: (p) => { waited = p; waits.push(p); }, respondWith: (p) => { env.lastResponse = p; }, ...ev });
    await waited; await Promise.allSettled(waits);
  };
  env.fireNoWait = (name, ev = {}) => {
    const waits = [];
    handlers[name]({ waitUntil: (p) => waits.push(p), respondWith: () => {}, ...ev });
    return Promise.allSettled(waits);
  };
  env.message = (data) => handlers.message({ data, ports: [], waitUntil: (p) => p });
  return env;
}
const fakeClient = () => { const msgs = []; return { msgs, postMessage: (m) => msgs.push(m) }; };
const ACTIVE_V5259 = { scriptURL: SCOPE + 'service-worker.js', state: 'activated' };

// A) banner-capable page holds -> waits for the tap, then activates
{
  const client = fakeClient();
  const env = makeEnv({ clientsList: [client], activeWorker: ACTIVE_V5259 });
  const installing = env.fireNoWait('install');
  for (let i = 0; i < 40 && !client.msgs.some((m) => m.type === 'apex-update-ready'); i++) await sleep(25);
  ok(client.msgs.some((m) => m.type === 'apex-update-ready' && m.version === '5.260'), 'A: worker announced apex-update-ready v5.260');
  env.message({ type: 'apex-update-hold' });
  await installing;
  ok(!env.skipped, 'A: held worker does NOT self-activate');
  env.message({ type: 'apex-skip-waiting' });
  await sleep(10);
  ok(env.skipped, 'A: tap (apex-skip-waiting) activates the held worker');
}
// B) old page never holds -> self-activates after grace (no deadlock)
{
  const client = fakeClient();
  const env = makeEnv({ clientsList: [client], activeWorker: ACTIVE_V5259 });
  await env.fire('install');
  ok(client.msgs.some((m) => m.type === 'apex-update-ready'), 'B: worker announced update');
  ok(env.skipped, 'B: no hold within grace -> self-activated (no waiting deadlock)');
}
// C) no open page -> self-activates immediately
{
  const env = makeEnv({ clientsList: [], activeWorker: ACTIVE_V5259 });
  await env.fire('install');
  ok(env.skipped, 'C: no clients -> self-activated');
}
// D) activate cleanup keeps living + anatomy, drops v5.259 caches
{
  const client = fakeClient();
  const env = makeEnv({ clientsList: [client], activeWorker: ACTIVE_V5259 });
  for (const name of ['apex-shell-v5.259', 'apex-critical-v5.259', 'apex-optional-v5.259', 'apex-living-v6.10', 'apex-living-v5.250', 'apex-anatomy-bp3d-v2']) {
    const c = await env.caches.open(name); await c.put(SCOPE + 'seed', new Response('x'));
  }
  await env.fire('install');
  await env.fire('activate');
  const keys = await env.caches.keys();
  ok(keys.includes('apex-living-v6.10') && keys.includes('apex-living-v5.250'), 'D: LIVING_KEEP caches survive activate');
  ok(keys.includes('apex-anatomy-bp3d-v2'), 'D: anatomy cache survives activate');
  ok(!keys.includes('apex-shell-v5.259') && !keys.includes('apex-critical-v5.259') && !keys.includes('apex-optional-v5.259'), 'D: v5.259 caches deleted');
  ok(keys.includes('apex-shell-v5.260'), 'D: v5.260 shell cache present');
  ok(env.claimed, 'D: clients claimed');
  ok(client.msgs.some((m) => m.type === 'apex-sw-activated' && m.version === '5.260'), 'D: apex-sw-activated v5.260 posted');
}
// E) light update from v5.259 caches: only exams files download
{
  const env = makeEnv({ clientsList: [], activeWorker: ACTIVE_V5259 });
  const manifest = JSON.parse(readFileSync(join(appDir, 'precache-manifest.json'), 'utf8'));
  const CHANGED = new Set(['./index.html', './apex-v5254.js', './apex-v5260.js']);
  const old = await env.caches.open('apex-shell-v5.259');
  for (const e of manifest.filter((x) => x.g !== 'anatomy' && !CHANGED.has(x.u))) {
    await old.put(SCOPE + e.u.replace('./', ''), new Response(fileFor(SCOPE + e.u.replace('./', '')), { status: 200 }));
  }
  await env.fire('install');
  const shell = await env.caches.open('apex-shell-v5.260');
  const status = await (await shell.match(SCOPE + '__apex_update_status__')).json();
  console.log('E light update downloaded=', status.downloaded, 'reused=', status.reused, 'bytes=', status.bytes, 'status=', JSON.stringify(status));
  ok(status.downloaded === 2, 'E: only the 2 changed shell/critical files download (index+v5233; quality optional fetched, lower-limb anatomy viewer-owned) (got ' + status.downloaded + ')');
  ok(status.reused >= 40, 'E: everything else hash-reused (reused=' + status.reused + ')');
  ok(status.optionalMissing.length === 0, 'E: no optional misses');
  ok(env.skipped, 'E: update self-activated with no page open');
}
console.log(`\nupdate-path-v5260: PASS checks=${pass}`);
