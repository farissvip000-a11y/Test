/* APEX living model SW v5.250: strict-allowlist precache (12 files) so first direct open autosaves offline. */
const CACHE = 'apex-living-v5.250';
const PRECACHE = ['./index.html', './names-min.json', './vendor/three.module.js',
  './vendor/addons/loaders/GLTFLoader.js', './vendor/addons/controls/OrbitControls.js',
  './vendor/addons/libs/meshopt_decoder.module.js', './vendor/addons/utils/BufferGeometryUtils.js',
  './models/cardio-heart-lod1.glb.b64', './models/cardio-vessels-lod1.glb.b64',
  './models/respiratory-lod1.glb.b64', './models/lungs-derived-lod1.glb.b64',
  './models/skeleton-thorax-lod1.glb.b64'];
const ALLOW = new Set(PRECACHE.map((f) => new URL(f, self.location.href).href));
const SHELL = new URL('./index.html', self.location.href).href;
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Resumable precache: add files one by one, skipping any already cached
    // (e.g. left by a previous interrupted attempt) instead of addAll+reload.
    // cache.add rejects on network/HTTP error, which rejects the install:
    // the old SW and its cache stay untouched (cleanup runs only on activate),
    // and the partial new cache remains so the next attempt resumes from it.
    for (const f of PRECACHE) {
      if (await cache.match(f)) continue;
      await cache.add(f);
    }
    // Completeness gate: all 12/12 must be present before skipWaiting.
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
    // Navigation always gets the precached shell (exact match, no ignoreSearch);
    // the navigation response itself is never cached.
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const shell = await cache.match(SHELL);
      if (shell) return shell;
      try { return await fetch(r); } catch (err) { return Response.error(); }
    })());
    return;
  }
  // Strict allowlist: only the 12 precache files are ever served from cache.
  // Everything else falls through to the network and is never stored.
  if (!ALLOW.has(u.href)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(r); // exact URL match, query string included
    if (hit) return hit;
    return fetch(r); // cache miss (e.g. evicted): network only, no runtime caching
  })());
});
