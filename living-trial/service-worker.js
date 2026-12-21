/* APEX living model SW v5.248: independent precache so first direct open autosaves offline. */
const CACHE = 'apex-living-v5.248';
const CRITICAL = ['./index.html', './names-min.json', './vendor/three.module.js',
  './vendor/addons/loaders/GLTFLoader.js', './vendor/addons/controls/OrbitControls.js',
  './vendor/addons/libs/meshopt_decoder.module.js', './vendor/addons/utils/BufferGeometryUtils.js'];
const MODELS = ['./models/cardio-heart-lod1.glb.b64', './models/cardio-vessels-lod1.glb.b64',
  './models/respiratory-lod1.glb.b64', './models/lungs-derived-lod1.glb.b64',
  './models/skeleton-thorax-lod1.glb.b64'];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CRITICAL.map((f) => new Request(f, { cache: 'reload' })));
    await cache.addAll(MODELS.map((f) => new Request(f, { cache: 'reload' }))); // v5.248: no silent partial offline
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
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = r.mode === 'navigate' ? './index.html' : r;
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(r);
      if (res && res.ok) e.waitUntil(cache.put(key, res.clone()).catch(() => {}));
      return res;
    } catch (err) {
      if (r.mode === 'navigate') {
        const shell = await cache.match('./index.html', { ignoreSearch: true });
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});
