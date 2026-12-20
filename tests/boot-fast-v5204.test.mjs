// v5.207 boot meeting: splash was slow ONLINE because SW navigation was
// network-first (full 4.47MB index download every open). Cache-first now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadSw({ netDelay = 10000, cached = true } = {}) {
  const handlers = {}; let fetches = 0;
  const hit = { ok: true, tag: 'CACHED', clone() { return this; } };
  const cache = { addAll: async () => {}, add: async () => {}, put: async () => {},
    match: async () => (cached ? hit : undefined) };
  const sandbox = { console, URL, setTimeout, clearTimeout,
    location: { origin: 'https://apex.test' },
    fetch: async () => { fetches++; await sleep(netDelay); return { ok: true, tag: 'NET', clone() { return this; } }; },
    Response: { error: () => ({ ok: false }) },
    Request: class { constructor(url, opts) { this.url = url; this.cache = opts && opts.cache; } },
    caches: { open: async () => cache, keys: async () => [], delete: async () => true },
    self: { addEventListener: (n, f) => { handlers[n] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } } };
  sandbox.self.caches = sandbox.caches;
  vm.createContext(sandbox); vm.runInContext(sw, sandbox);
  async function fireFetch(request) {
    let responded; const waits = [];
    handlers.fetch({ request, respondWith: (p) => { responded = p; }, waitUntil: (p) => waits.push(Promise.resolve(p).catch(() => {})) });
    const t0 = Date.now(); const res = await responded;
    return { res, ms: Date.now() - t0, waits };
  }
  return { handlers, fireFetch, fetches: () => fetches };
}

test('navigate is cache-first: slow network (10s) does not delay boot', async () => {
  const env = loadSw();
  const { res, ms } = await env.fireFetch({ method: 'GET', mode: 'navigate', url: 'https://apex.test/index.html' });
  assert.equal(res.tag, 'CACHED');
  assert.ok(ms < 500, 'navigate from cache in ' + ms + 'ms');
  assert.equal(env.fetches(), 0, 'navigation touches no network when cached');
});

test('navigate without cache still loads from network (first install)', async () => {
  const env = loadSw({ netDelay: 30, cached: false });
  const { res } = await env.fireFetch({ method: 'GET', mode: 'navigate', url: 'https://apex.test/index.html' });
  assert.equal(res.tag, 'NET');
});

test('unversioned JS: 1.2s race falls back to cache on slow network', async () => {
  const env = loadSw({ netDelay: 10000 });
  const { res, ms } = await env.fireFetch({ method: 'GET', mode: 'cors', url: 'https://apex.test/social.js' });
  assert.equal(res.tag, 'CACHED');
  assert.ok(ms >= 1100 && ms < 2500, 'race at ~1.2s, got ' + ms + 'ms');
});

test('static assets (boot icon/manifest) cache-first, no boot network wait', async () => {
  const env = loadSw();
  const { res, ms } = await env.fireFetch({ method: 'GET', mode: 'cors', url: 'https://apex.test/icon-192.png' });
  assert.equal(res.tag, 'CACHED'); assert.ok(ms < 500);
});

test('install caches critical only, no ./ duplicate, optional deferred', () => {
  const crit = sw.match(/const CRITICAL = \[([\s\S]*?)\];/)[1];
  assert.ok(!crit.includes("'./'"), 'no duplicate ./ entry');
  const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('activate'"));
  assert.match(install, /addAll\(CRITICAL\.map/);
  assert.match(install, /cacheOptional\(false\)/); // v5.210 zero-network copy from old cache
  assert.match(sw, /apex-cache-optional/);
  assert.match(sw, /const CACHE = 'apex-27-v5.210'/);
});

test('boot watchdog, Arabic splash, idle SW registration, version', () => {
  assert.ok(idx.includes('جارٍ فتح APEX…'));
  assert.ok(idx.includes('جارٍ فتح مكتبتك المحلية…'));
  assert.ok(idx.includes('boot-retry'));
  assert.ok(idx.includes('__apexBootMs'));
  assert.ok(idx.includes('apex-cache-optional'));
  assert.ok(idx.includes('saveData'));
  assert.ok(idx.includes("addEventListener('online', check)"), 'v5.210 update recheck on reconnect');
  assert.ok(idx.includes("APP_VERSION = '5.210'"));
  assert.ok(idx.includes('apex-design.css?v=5.210'));
});
