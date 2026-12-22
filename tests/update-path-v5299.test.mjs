// update-path-v5299.test.mjs — v5.290 (Fariss phone, stuck update) -> v5.299
// Adapted from update-path-v5264 pattern (no v5.290 test existed in tree).
// update must never deadlock. Runs the REAL service-worker.js in a vm with
// a Cache Storage fake (same approach as sw-cache.test.mjs) and proves:
//  A) banner-capable page holds -> worker waits, then activates on tap
//  B) old page that never holds -> worker self-activates after grace
//  C) no open page -> worker self-activates immediately
//  D) activate cleanup keeps LIVING_KEEP (apex-living-v6.10 + v5.250) and
//     the anatomy cache, deletes the v5.263 shell/critical caches
//  E) light update: only changed shell/critical files (index+v5233) count as downloads; quality is optional, lower-limb anatomy
//     download; everything else is hash-reused from the v5.263 caches
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..');
const swSrc = readFileSync(join(appDir, 'service-worker.js'), 'utf8');
assert.ok(swSrc.includes("SW_VERSION = '5.299'"), 'SW is v5.299');
assert.ok(swSrc.includes('apex-update-ready') && swSrc.includes('apex-update-hold'), 'handshake preserved');
assert.ok(swSrc.includes('LIVING_KEEP') && swSrc.includes('apex-living-v6.15'), 'LIVING_KEEP incl v6.10.2 preserved');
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

const coreSrc = readFileSync(join(appDir, 'apex-core.js'), 'utf8');
assert.ok(coreSrc.includes('showUpdateBanner(worker, ver), 600000'), 'banner re-shows 10min after Later');
assert.ok(/reg\.waiting[\s\S]{0,300}8000/.test(coreSrc), 'waiting worker self-activates 8s on fresh open');
assert.ok(swSrc.includes('}, 90000)'), 'held worker self-activates after 90s');
const fakeClient = () => { const msgs = []; return { msgs, postMessage: (m) => msgs.push(m) }; };
const ACTIVE_OLD = { scriptURL: SCOPE + 'service-worker.js', state: 'activated' };
// A) banner page holds -> waits briefly, tap activates
{
  const client = fakeClient();
  const env = makeEnv({ clientsList: [client], activeWorker: ACTIVE_OLD });
  const installing = env.fireNoWait('install');
  for (let i = 0; i < 60 && !client.msgs.some((m) => m.type === 'apex-update-ready'); i++) await sleep(25);
  ok(client.msgs.some((m) => m.type === 'apex-update-ready' && m.version === '5.299'), 'A: announced apex-update-ready v5.299');
  env.message({ type: 'apex-update-hold' });
  await installing;
  ok(!env.skipped, 'A: held worker waits for tap (not instant)');
  env.message({ type: 'apex-skip-waiting' });
  await sleep(10);
  ok(env.skipped, 'A: tap activates held worker');
}
// A2) held worker, no tap -> self-activates after 90s (scaled /100 = 900ms)
{
  const client = fakeClient();
  const env = makeEnv({ clientsList: [client], activeWorker: ACTIVE_OLD });
  const installing = env.fireNoWait('install');
  for (let i = 0; i < 60 && !client.msgs.some((m) => m.type === 'apex-update-ready'); i++) await sleep(25);
  env.message({ type: 'apex-update-hold' });
  await installing;
  ok(!env.skipped, 'A2: held, no tap yet');
  await sleep(1200);
  ok(env.skipped, 'A2: held worker self-activated after 90s window (no stuck waiting)');
}
// B) old page never holds -> self-activates after grace
{
  const client = fakeClient();
  const env = makeEnv({ clientsList: [client], activeWorker: ACTIVE_OLD });
  await env.fire('install');
  ok(env.skipped, 'B: no hold -> self-activated (no deadlock from v5.290 page)');
}
// C) no open page -> immediate
{
  const env = makeEnv({ clientsList: [], activeWorker: ACTIVE_OLD });
  await env.fire('install');
  ok(env.skipped, 'C: no clients -> self-activated');
}
// D) activate cleanup: living v6.15 + anatomy survive, v5.290 caches dropped
{
  const client = fakeClient();
  const env = makeEnv({ clientsList: [client], activeWorker: ACTIVE_OLD });
  for (const name of ['apex-shell-v5.290', 'apex-critical-v5.290', 'apex-optional-v5.290', 'apex-living-v6.15', 'apex-living-v5.250', 'apex-anatomy-bp3d-v2']) {
    const c = await env.caches.open(name); await c.put(SCOPE + 'seed', new Response('x'));
  }
  await env.fire('install');
  await env.fire('activate');
  const keys = await env.caches.keys();
  ok(keys.includes('apex-living-v6.15') && keys.includes('apex-living-v5.250'), 'D: LIVING_KEEP survives');
  ok(keys.includes('apex-anatomy-bp3d-v2'), 'D: anatomy cache survives');
  ok(!keys.includes('apex-shell-v5.290') && !keys.includes('apex-critical-v5.290') && !keys.includes('apex-optional-v5.290'), 'D: v5.290 caches deleted');
  ok(keys.includes('apex-shell-v5.299'), 'D: v5.299 shell cache present');
  ok(env.claimed, 'D: clients claimed');
  ok(client.msgs.some((m) => m.type === 'apex-sw-activated' && m.version === '5.299'), 'D: apex-sw-activated v5.299 posted');
}
// E) light update: seed old caches with current bytes except known-changed
//    (index/apex-core/apex-study changed in v5.299; mind-studio.html is new).
//    NOTE: simulates hash-reuse mechanics; exact v5.290->5.299 delta is
//    larger (files changed in v5.291-v5.298 also download) — see report.
{
  const env = makeEnv({ clientsList: [], activeWorker: ACTIVE_OLD });
  const manifest = JSON.parse(readFileSync(join(appDir, 'precache-manifest.json'), 'utf8'));
  const CHANGED = new Set(['./index.html', './apex-core.js', './apex-study.js', './mind-studio.html']);
  const old = await env.caches.open('apex-shell-v5.290');
  for (const e of manifest.filter((x) => x.g !== 'anatomy' && !CHANGED.has(x.u))) {
    await old.put(SCOPE + e.u.replace('./', ''), new Response(fileFor(SCOPE + e.u.replace('./', '')), { status: 200 }));
  }
  const anat = await env.caches.open('apex-anatomy-bp3d-v2');
  for (const e of manifest.filter((x) => x.g === 'anatomy')) {
    await anat.put(SCOPE + e.u.replace('./', ''), new Response(fileFor(SCOPE + e.u.replace('./', '')), { status: 200 }));
  }
  await env.fire('install');
  const shell = await env.caches.open('apex-shell-v5.299');
  const status = await (await shell.match(SCOPE + '__apex_update_status__')).json();
  console.log('E downloaded=', status.downloaded, 'reused=', status.reused, 'bytes=', status.bytes);
  ok(status.downloaded === 4, 'E: only 4 changed/new files download (got ' + status.downloaded + ')');
  ok(status.reused >= 60, 'E: rest hash-reused (reused=' + status.reused + ')');
  ok(status.optionalMissing.length === 0, 'E: no optional misses (mind-studio precached)');
}
console.log(`\nupdate-path-v5299: PASS checks=${pass}`);
