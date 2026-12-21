// v5.271 acceptance: Sameh Doss coloured bones + v5.270 offline summon kept.
// The decisive test dispatches a REAL fetch event through the SW with the
// network dead and ONLY apex-critical-v5.271 populated (no living cache) —
// exactly Fariss's phone failure (GLTFLoader). v5.269 fails this; v5.271 must pass.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const swSrc = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const ovSrc = fs.readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url), 'utf8');
let pass = 0; const ok = (c, m) => { assert(c, m); pass++; console.log('ok -', m); };

ok(swSrc.includes("SW_VERSION = '5.271'"), 'SW version 5.271');
ok(ovSrc.includes("version: '1.3'"), 'overlay version 1.3');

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


// ---- coloured bones (Fariss: bone coloured, not grey, Sameh Doss style) ----
ok(ovSrc.includes('BONE_COLORS') && ovSrc.includes('paintBone') && ovSrc.includes('isBone(x)'), 'bone painting wired into summon');
for (const [name,hex] of [['ilium','#2e7cd6'],['ischium','#e4572e'],['sacrum','#17a398'],['femur','#3fa7d6'],['patella','#e63946'],['tibia','#2a9d8f'],['fibula','#f4842c'],['calcane','#d90429']])
  ok(ovSrc.toLowerCase().includes(hex), 'textbook colour for '+name+' '+hex);
const cycle = ovSrc.match(/BONE_CYCLE = \[([^\]]+)\]/)[1].match(/#[0-9a-f]{6}/gi);
ok(new Set(cycle.map(c=>c.toLowerCase())).size >= 12, 'fallback cycle >=12 distinct colours: '+cycle.length);
ok(!cycle.some(c=>{const n=parseInt(c.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return Math.max(r,g,b)-Math.min(r,g,b)<40;}), 'no grey in bone palette (saturation spread >=40)');
ok(ovSrc.includes('0x1b2430') && ovSrc.includes('BackSide'), 'dark textbook outline hull');
ok(ovSrc.includes('flatShading: true') && ovSrc.includes('roughness: 0.58'), 'matte faceted textbook material');
ok(ovSrc.includes('toneMappingExposure = 1.0'), 'exposure keeps colours saturated');
ok(ovSrc.includes('boneColor: boneColor'), 'boneColor exposed in API');
ok(ovSrc.includes("setClearColor(0x000000, 0)"), 'background still 100% transparent');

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
const crit = await cachesMock.open('apex-critical-v5.271');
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
console.log(`\nv5271.test: ${pass}/${pass} PASS`);
