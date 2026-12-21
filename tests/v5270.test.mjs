// v5.270 acceptance: offline summon engine routing + drag/hide + Arabic error.
// The decisive test dispatches a REAL fetch event through the SW with the
// network dead and ONLY apex-critical-v5.270 populated (no living cache) —
// exactly Fariss's phone failure (GLTFLoader). v5.269 fails this; v5.270 must pass.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const swSrc = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const ovSrc = fs.readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url), 'utf8');
let pass = 0; const ok = (c, m) => { assert(c, m); pass++; console.log('ok -', m); };

ok(swSrc.includes("SW_VERSION = '5.270'"), 'SW version 5.270');
ok(ovSrc.includes("version: '1.2'"), 'overlay version 1.2');

// vendor 5/5 critical in manifest
const precache = JSON.parse(swSrc.match(/const PRECACHE = (\[.*?\]);/s)[1]);
const vendor = precache.filter(e => e.u.includes('/vendor/'));
ok(vendor.length === 5 && vendor.every(e => e.g === 'critical'), 'vendor 5/5 critical');
const gltf = vendor.find(e => e.u.endsWith('GLTFLoader.js'));
ok(!!gltf, 'GLTFLoader in precache');

// overlay hash/size in manifest matches the file we ship
import crypto from 'node:crypto';
const ovEntry = precache.find(e => e.u === './apex-anatomy-overlay.js');
const ovBytes = fs.readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url));
ok(ovEntry.s === ovBytes.length, 'overlay size in manifest matches');
ok(ovEntry.h === crypto.createHash('sha256').update(ovBytes).digest('hex'), 'overlay hash in manifest matches');

// overlay features (Fariss clarifications)
ok(ovSrc.includes('engineMissing') && ovSrc.includes('caches.match'), 'engine preflight checks device cache');
ok(ovSrc.includes('بدون نت'), 'Arabic offline guidance present');
ok(!/showError\(String\(e/.test(ovSrc) || ovSrc.includes('Failed to fetch|dynamically imported'), 'raw English fetch error mapped to Arabic');
ok(ovSrc.includes('axo-grip') && ovSrc.includes('wireDrag') && ovSrc.includes('apex.axo.pos'), 'organ draggable, position persisted');
ok(ovSrc.includes('axo-toggle') && ovSrc.includes('setHeadHidden') && ovSrc.includes('aria-expanded'), 'top options hideable');
ok(ovSrc.includes('15000'), 'engine load timeout 15s');
ok(ovSrc.includes('requestIdleCallback') || ovSrc.includes('warm'), 'engine warmed idle online');
ok(ovSrc.includes('background:transparent') && ovSrc.includes('pointer-events:none'), 'transparent space preserved');

// ---- decisive SW routing simulation, network dead, only critical cache ----
const scope = 'https://farissvip000-a11y.github.io/Test/';
const stores = new Map(); // cacheName -> Map(url -> Response)
function cacheObj(name) {
  if (!stores.has(name)) stores.set(name, new Map());
  const m = stores.get(name);
  return {
    match: async (key) => { const u = typeof key === 'string' ? key : key.url; const r = m.get(u); return r ? r.clone() : undefined; },
    put: async (key, res) => { const u = typeof key === 'string' ? key : key.url; m.set(u, res); },
    delete: async (key) => m.delete(typeof key === 'string' ? key : key.url),
    keys: async () => [...m.keys()].map(u => new Request(u)),
  };
}
const cachesMock = {
  open: async (name) => cacheObj(name),
  match: async (key) => {
    const u = typeof key === 'string' ? key : key.url;
    for (const m of stores.values()) { const r = m.get(u); if (r) return r.clone(); }
    return undefined;
  },
  keys: async () => [...stores.keys()],
  delete: async (name) => stores.delete(name),
  has: async (name) => stores.has(name),
};
// populate ONLY critical cache with the 5 vendor files, hash-tagged like install does
const crit = await cachesMock.open('apex-critical-v5.270');
for (const e of vendor) {
  const url = new URL(e.u, scope).href;
  await crit.put(url, new Response('/*vendor*/', { status: 200, headers: { 'x-apex-sha256': e.h, 'content-type': 'text/javascript' } }));
}
ok(stores.size === 1, 'only critical cache populated (no living cache)');

const handlers = {};
const sandbox = {
  console, URL, Request, Response, Headers, setTimeout, clearTimeout, Promise, JSON, Map, Set,
  crypto: globalThis.crypto,
  fetch: async () => { throw new Error('network dead (offline at home)'); },
  caches: cachesMock,
  location: { origin: new URL(scope).origin, href: scope + 'service-worker.js' },
  self: null,
};
sandbox.self = {
  registration: { scope },
  location: { origin: new URL(scope).origin, href: scope + 'service-worker.js' },
  addEventListener: (type, fn) => { handlers[type] = fn; },
  skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [] },
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(swSrc, sandbox);
ok(typeof handlers.fetch === 'function', 'SW fetch handler registered');

async function dispatch(url) {
  let responsePromise = null;
  const req = new Request(url);
  handlers.fetch({ request: req, respondWith: (p) => { responsePromise = p; }, waitUntil: () => {} });
  return responsePromise ? await responsePromise : null;
}
for (const e of vendor) {
  const url = new URL(e.u, scope).href;
  const res = await dispatch(url);
  ok(res && res.status === 200, 'offline fetch served from critical cache: ' + e.u.split('/').pop());
}
console.log(`\nv5270.test: ${pass}/${pass} PASS`);
