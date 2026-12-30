// update-guarantee-v10: Fariss «لازم كل تحديث يصلني» — upgrade from an
// old build whose anatomy cache holds OLD names/movements JSON must
// deliver the NEW files in the same request (hash-verified repair),
// and the movement-names files must be CRITICAL (downloaded before
// activation), never deferred-optional on cellular.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..');
const swSrc = readFileSync(join(appDir, 'service-worker.js'), 'utf8');
const SCOPE = 'https://apex.test/Test/';
const man = JSON.parse(readFileSync(join(appDir, 'precache-manifest.json'), 'utf8'));
for (const u of ['./anatomy/hbd/muscle-movements.json', './apex-hbd-motion.js', './apex-identity-search.js', './apex-muse.js']) {
  assert.equal(man.find((e) => e.u === u).g, 'critical', u + ' critical');
}
assert.ok(!/anatomy\/[a-z-]+\.json\?v=10\./.test(readFileSync(join(appDir, 'apex-vt.js'), 'utf8')), 'no hardcoded build in anatomy fetches');
const stores = new Map();
const norm = (req, opts = {}) => { let u = typeof req === 'string' ? new URL(req, SCOPE).href : req.url; if (opts.ignoreSearch) u = u.split('?')[0]; return u; };
const openCache = (name) => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name); return {
  async match(req, opts) { const r = m.get(norm(req, opts)); return r ? r.clone() : undefined; },
  async put(req, res) { m.set(norm(req), res.clone()); },
  async keys() { return [...m.keys()].map((url) => ({ url })); },
  async delete(req) { return m.delete(norm(req)); } }; };
const envFetch = async (req) => { const url = typeof req === 'string' ? req : req.url;
  const path = new URL(url).pathname.replace('/Test/', '');
  try { return new Response(readFileSync(join(appDir, path)), { status: 200 }); } catch { return new Response('missing', { status: 404 }); } };
const handlers = {};
const sandbox = { console, URL, Headers, Response, Request, AbortController, setTimeout, clearTimeout,
  crypto: globalThis.crypto, location: { origin: 'https://apex.test' }, fetch: envFetch,
  caches: { open: async (n) => openCache(n), keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) },
  self: { addEventListener: (n, f) => { handlers[n] = f; }, registration: { scope: SCOPE, active: null },
    skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [] } } };
sandbox.self.caches = sandbox.caches; sandbox.self.fetch = envFetch;
vm.createContext(sandbox); vm.runInContext(swSrc, sandbox);
// Old build's anatomy cache: stale JSON under bare names.
const anat = await openCache('apex-anatomy-za-v1');
await anat.put('muscle-movements.json', new Response('{"old":"Bend the elbow"}'));
await anat.put('names.json', new Response('{"old":true}'));
async function get(path) { let resp; const waits = [];
  handlers.fetch({ request: new Request(SCOPE + path), respondWith: (p) => { resp = p; }, waitUntil: (p) => waits.push(p) });
  const r = await resp; await Promise.allSettled(waits); return r; }
const mv = await (await get('anatomy/hbd/muscle-movements.json?v=10.20261230.32')).text();
assert.ok(mv.includes('Elbow flexion'), 'new scientific names delivered over old cache');
const nm = await (await get('anatomy/names.json?v=10.20261230.32')).text();
assert.ok(!nm.includes('"old"'), 'new names.json delivered over old cache');
const repaired = await (await anat.match('muscle-movements.json')).text();
assert.ok(repaired.includes('Elbow flexion'), 'anatomy cache repaired in place');
console.log('update-guarantee-v10 PASS');
// Lower pectoralis major picker: every movement carries a scientific name.
{
  const d = JSON.parse(readFileSync(join(appDir, 'anatomy/hbd/muscle-movements.json'), 'utf8'));
  const byId = Object.fromEntries(d.movements.map((m) => [m.id, m]));
  const list = d.muscles['Lower pectoralis major'].map((x) => byId[x.id]);
  assert.ok(list.length >= 5 && list.every((m) => m.sci && m.arSci), 'Lower pectoralis major sci names');
  assert.ok(list.some((m) => m.sci === 'Shoulder horizontal adduction'), 'hug = horizontal adduction');
  assert.ok(list.some((m) => m.sci === 'Shoulder medial rotation'), 'turn-in = medial rotation');
  console.log('Lower pectoralis major:', list.map((m) => m.sci).join(' | '));
}
