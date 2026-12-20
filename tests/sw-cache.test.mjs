import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const qualitySrc = readFileSync(join(root, 'apex-quality.js'), 'utf8');

function arrayLiterals(name) {
  const m = sw.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  assert.ok(m, `service-worker.js must declare a ${name} array`);
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}
function swFiles() {
  // FILES spreads CRITICAL in; the cached set is the union.
  return [...new Set([...arrayLiterals('CRITICAL'), ...arrayLiterals('FILES')])];
}

// Run the real service-worker.js in a vm with fake Cache Storage so install /
// activate behaviour is tested, not just string-matched.
function loadSw({ failCritical = false, complete = true, keys = [] } = {}) {
  const handlers = {};
  const deleted = [];
  let skipWaitingCalls = 0;
  let claimCalls = 0;
  const cache = {
    addAll: async () => { if (failCritical) throw new Error('critical file missing'); },
    add: async () => {},
    match: async () => (complete ? { ok: true } : undefined),
    put: async () => {},
  };
  const sandbox = {
    console,
    URL,
    location: { origin: 'https://example.test' },
    fetch: async () => { throw new Error('offline'); },
    Response: { error: () => ({ ok: false }) },
    Request: class { constructor(url, opts) { this.url = url; this.cache = opts && opts.cache; } }, // v5.205: shell install uses cache:'reload' Requests
    caches: {
      open: async () => cache,
      keys: async () => keys.slice(),
      delete: async (k) => { deleted.push(k); return true; },
    },
    self: {
      addEventListener: (name, fn) => { handlers[name] = fn; },
      skipWaiting: async () => { skipWaitingCalls++; },
      clients: { claim: async () => { claimCalls++; } },
    },
  };
  sandbox.self.caches = sandbox.caches;
  vm.createContext(sandbox);
  vm.runInContext(sw, sandbox);
  async function fire(name) {
    let waited;
    handlers[name]({ waitUntil: (p) => { waited = p; } });
    await waited;
  }
  return { handlers, deleted, fire, stats: () => ({ skipWaitingCalls, claimCalls }) };
}

test('service worker cache name is apex-27-v5.210', () => {
  assert.match(sw, /const CACHE = 'apex-27-v5.210'/);
});

test('every FILES/CRITICAL entry exists on disk', () => {
  const missing = [];
  for (const f of swFiles()) {
    if (f === './') continue;
    const p = join(root, f.replace(/^\.\//, ''));
    if (!existsSync(p)) missing.push(f);
  }
  assert.deepEqual(missing, [], 'cached entries missing on disk: ' + missing.join(', '));
});

test('quality module is cached for offline use', () => {
  assert.ok(swFiles().includes('./apex-quality.js'));
  assert.ok(arrayLiterals('FILES').includes('./apex-quality.js')); // v5.210 slim CRITICAL, modules best-effort
});

test('install fails explicitly when a critical file cannot be cached', async () => {
  const env = loadSw({ failCritical: true });
  await assert.rejects(() => env.fire('install'), /critical file missing/);
  assert.equal(env.stats().skipWaitingCalls, 0, 'skipWaiting must not run after a critical failure');
  // No silent allSettled over the critical set.
  const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('activate'"));
  assert.match(install, /addAll\(CRITICAL\.map/); // v5.205 reload-Requests
  assert.doesNotMatch(install, /allSettled\(CRITICAL/);
});

test('install succeeds and calls skipWaiting when the critical shell caches', async () => {
  const env = loadSw();
  await env.fire('install');
  assert.equal(env.stats().skipWaitingCalls, 1);
});

test('activate deletes only old apex-27-* caches, preserving apex-anatomy-*', async () => {
  const env = loadSw({
    complete: true,
    keys: ['apex-27-v5.142', 'apex-27-v5.144', 'apex-anatomy-v1', 'apex-anatomy-models', 'unrelated-cache'],
  });
  await env.fire('activate');
  assert.deepEqual(env.deleted, ['apex-27-v5.142','apex-27-v5.144']);
  assert.equal(env.stats().claimCalls, 1);
});

test('activate deletes nothing when the new cache is incomplete', async () => {
  const env = loadSw({ complete: false, keys: ['apex-27-v5.142', 'apex-anatomy-v1'] });
  await env.fire('activate');
  assert.deepEqual(env.deleted, []);
});

test('fetch handler is registered (offline/network-first behaviour preserved)', () => {
  const env = loadSw();
  assert.equal(typeof env.handlers.fetch, 'function');
  assert.match(sw, /\/anatomy\//, 'anatomy requests stay out of the shell cache');
  assert.match(sw, /\/media\//, 'media requests stay uncached');
});

test('apex-quality.js has no embedded LIVE_WS_KEY / LIVE_WS_TOKEN definitions', () => {
  assert.doesNotMatch(qualitySrc, /\bLIVE_WS_KEY\b/);
  assert.doesNotMatch(qualitySrc, /\bLIVE_WS_TOKEN\b/);
  assert.doesNotMatch(qualitySrc, /var\s+[A-Za-z_$][\w$]*(?:KEY|TOKEN|SECRET)\s*=\s*['"][^'"]+['"]/);
});

test('live WS auth: ephemeral token only, long-lived key never in URL', async () => {
  const require = createRequire(import.meta.url);
  const q = require(join(root, 'apex-quality.js'));
  assert.equal(q.buildLiveWsUrl(), null);
  assert.equal(q.buildLiveWsUrl({}), null);
  assert.equal(q.buildLiveWsUrl({ key: '' }), null);
  const byToken = q.buildLiveWsUrl({ token: 'dummy-token' });
  assert.ok(byToken.includes('access_token=dummy-token'));
  assert.equal(q.buildLiveWsUrl({ key: 'dummy-user-key' }), null);
  const failed = await q.resolveLiveAuth('dummy-user-key', async () => ({ ok: false, json: async () => ({}) }));
  assert.equal(failed.disabled, true);
  assert.equal(failed.reason, 'ephemeral_unavailable');
  const disabled = await q.resolveLiveAuth('');
  assert.equal(disabled.disabled, true);
  assert.equal(disabled.reason, 'missing_user_key');
  assert.equal(await q.fetchEphemeralToken(''), null);
  assert.equal(q.LIVE_WS_KEY, undefined);
  assert.equal(q.LIVE_WS_TOKEN, undefined);
});
