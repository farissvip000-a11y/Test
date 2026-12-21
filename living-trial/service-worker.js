/* APEX living model SW v6.0: shell precache (7 files); packs cached at runtime on first load (lazy per system). */
const CACHE = 'apex-living-v6.0';
const PRECACHE = ['./index.html', './names-min.json', './vendor/three.module.js',
  './vendor/addons/loaders/GLTFLoader.js', './vendor/addons/controls/OrbitControls.js',
  './vendor/addons/libs/meshopt_decoder.module.js', './vendor/addons/utils/BufferGeometryUtils.js', './physio-systems.js'];
const PACKS = ['./models/cardio-heart-lod1.glb.b64', './models/cardio-vessels-lod1.glb.b64',
  './models/respiratory-lod1.glb.b64', './models/lungs-derived-lod1.glb.b64',
  './models/skeleton-thorax-lod1.glb.b64', './models/digestive-lod1.glb.b64',
  './models/urinary-lod1.glb.b64'];
const ALLOW = new Set([...PRECACHE, ...PACKS].map((f) => new URL(f, self.location.href).href));
const SHELL = new URL('./index.html', self.location.href).href;
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const f of PRECACHE) {
      if (await cache.match(f)) continue;
      await cache.add(f);
    }
    const have = new Set((await cache.keys()).map((r) => r.url));
    const missing = PRECACHE.filter((f) => !have.has(new URL(f, self.location.href).href));
    if (missing.length) throw new Error('precache incomplete, missing: ' + missing.join(', '));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('apex-living-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const shell = await cache.match(SHELL);
      if (shell) return shell;
      try { return await fetch(r); } catch (err) { return Response.error(); }
    })());
    return;
  }
  if (!ALLOW.has(u.href)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(r);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok) cache.put(r, res.clone()); // runtime-cache packs on first load for offline
    return res;
  })());
});
