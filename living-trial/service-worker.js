/* APEX living model SW v6.15 (v5.291: cache bump only; precache set unchanged so airplane mode cannot regress; vessels/digestive/urinary/head/respExt runtime-cache on first auto-load): core shell+packs precached (heart+breathing);
   vessels/digestive/urinary cached at runtime on first load (lazy per system). */
const CACHE = 'apex-living-v6.15';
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
      const res = await fetch(new Request(f, { cache: 'reload' })); // v6.10: never precache the old shell from the old SW cache
      if (!res.ok) throw new Error('precache fetch failed: ' + f + ' ' + res.status);
      await cache.put(f, res);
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
      try { // v6.10: network-first shell so fixes reach the phone; cached shell is the offline/weak-net fallback
        const res = await Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, rej) => setTimeout(rej, 2500))]);
        if (res && res.ok) { e.waitUntil(cache.put(SHELL, res.clone()).catch(() => {})); return res; }
        if (shell) return shell; return res;
      } catch (err) { return shell || Response.error(); }
    })());
    return;
  }
  if (r.cache === 'reload' || r.cache === 'no-cache') return; // precache freshness: straight to network
  if (!ALLOW.has(u.href)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(r);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok) cache.put(r, res.clone()); // runtime-cache lazy packs on first load for offline
    return res;
  })());
});
