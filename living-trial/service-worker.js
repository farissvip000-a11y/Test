/* APEX living model SW v6.4-uifix (on v6.3-meshopt): core shell+packs precached (heart+breathing);
   vessels/digestive/urinary cached at runtime on first load (lazy per system). */
const CACHE = 'apex-living-v6.4-uifix';
const PRECACHE = ['./index.html', './names-min.json', './names-phase2.json', './names-v6.json', './vendor/three.module.js',
  './vendor/addons/loaders/GLTFLoader.js', './vendor/addons/controls/OrbitControls.js',
  './vendor/addons/libs/meshopt_decoder.module.js', './vendor/addons/utils/BufferGeometryUtils.js',  './models/cardio-heart-lod1.glb', './models/respiratory-lod1.glb',
  './models/lungs-derived-lod1.glb', './models/skeleton-thorax-lod1.glb'];
const PACKS = ['./models/cardio-heart-lod1.glb', './models/cardio-vessels-lod1.glb',
  './models/respiratory-lod1.glb', './models/lungs-derived-lod1.glb',
  './models/skeleton-thorax-lod1.glb', './models/digestive-lod1.glb',
  './models/urinary-lod1.glb', './models/head-chew-lod1.glb', './models/respiratory-ext-lod1.glb', './names-phase2.json', './names-v6.json'];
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
  const lazyPrefix = u.pathname.includes('/explain/') || u.pathname.includes('/audio/');
  if (!ALLOW.has(u.href) && !lazyPrefix) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(r);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok) cache.put(r, res.clone()); // runtime-cache lazy packs on first load for offline
    return res;
  })());
});
