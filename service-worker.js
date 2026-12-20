/* APEX 27 service worker (v5.220): offline support with fresh app shell. */
const CACHE = 'apex-27-v5.220';  // bump this on every release; old apex-27-* caches are deleted on activate
// Critical shell: install MUST fail loudly if any of these cannot be cached,
// so a half-downloaded release never replaces a working offline copy.
// v5.163: pdfjs-src.js (2.4MB) left CRITICAL — it is lazy-loaded on first
// PDF open, so install/boot never wait for it; it stays in FILES below
// (best-effort) so offline PDF still works after a normal install.
// v5.205: './' duplicate removed from CRITICAL — it re-downloaded the
// 4.47MB index a second time on every update.
const CRITICAL = ['./index.html', './manifest.json', './apex-design.css']; // v5.220 slim: on Fariss weak net one failed module aborted the whole update, leaving the broken shell forever; versioned modules fetch/copy best-effort below
// Everything cached for offline use (critical shell + optional modules/assets).
// Optional entries are best-effort: one missing illustration must not block install.
const FILES = [...CRITICAL, './apex-quality.js', './apex-zolai-transport.js', './apex-bridge.js', './apex-studio.js', './apex-decisive.js', './pdfjs-src.js', './icon-192.png', './icon-512.png', './video-translator.js', './audio-lecture.js', './social.js', './social-config.js', './audio-split.js', './build-run.js', './apex-run.js', './whiteboard.js', './wb-anatomy.js', './assets/illustrations/board.svg', './assets/illustrations/empty-generic.svg', './assets/illustrations/empty-library.svg', './assets/illustrations/empty-flashcards.svg', './assets/illustrations/empty-planner.svg', './assets/illustrations/achievement.svg', './assets/illustrations/pomodoro.svg', './assets/illustrations/welcome.svg', './assets/icons/icon.svg', './assets/icons/logo.svg'];
// v5.205 (boot meeting 2026-12-20): optional files (~3.2MB incl. pdfjs)
// no longer block install/activation. Activate copies them from the old
// cache (zero network); the page asks for network misses in idle time
// (respecting saveData/2g) via the message handler below.
async function cacheOptional(fetchMisses) {
  const cache = await caches.open(CACHE);
  const optional = FILES.filter((f) => CRITICAL.indexOf(f) === -1);
  const oldKeys = (await caches.keys()).filter((k) => k.startsWith('apex-27-') && k !== CACHE);
  const oldCaches = await Promise.all(oldKeys.map((k) => caches.open(k)));
  await Promise.allSettled(optional.map(async (f) => {
    if (await cache.match(f, { ignoreSearch: true })) return;
    for (const oc of oldCaches) {
      const hit = await oc.match(f, { ignoreSearch: true });
      if (hit) { await cache.put(f, hit); return; }
    }
    if (fetchMisses) await cache.add(new Request(f, { cache: 'reload' }));
  }));
}
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'apex-cache-optional') e.waitUntil(cacheOptional(true));
});
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CRITICAL.map((f) => new Request(f, { cache: 'reload' }))); // bypass HTTP cache so a stale bridge never enters the new shell cache; rejects on any critical failure
    await cacheOptional(false).catch(() => {}); // v5.220 copy modules from old cache, zero network
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Delete old shell caches only after the new cache is verified complete,
    // and only apex-27-* ones: apex-anatomy-* (3D viewer) and any other
    // cache must survive an app update untouched.
    const cache = await caches.open(CACHE);
    const checks = await Promise.all(CRITICAL.map((f) => cache.match(f)));
    const complete = checks.every(Boolean);
    if (complete) {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('apex-27-') && k !== CACHE).map((k) => caches.delete(k)));
    }
    await self.clients.claim(); // v5.205: claim before optional copy so the page is usable immediately
    await cacheOptional(false); // zero-network copy from previous cache; misses wait for idle message
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // never touch AI API calls
  if (u.pathname.indexOf('/anatomy/') !== -1 && u.pathname.indexOf('/anatomy/ppt-assets/') === -1) return; // big 3D models keep their own offline copy; small prepared PPT renders runtime-cache below
  if (u.pathname.indexOf('/media/') !== -1) return; // Zolai media replies: stream direct, never cache (range requests + data saving)
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // v5.205 BOOT FIX (Fariss: splash takes very long when online):
    // navigation is CACHE-FIRST. The old network-first waited for the full
    // 4.47MB index download (2.06MB gzip) on every online open, so online
    // was slower than offline. Now a cached shell opens instantly and the
    // network is not touched at all for navigation; updates are discovered
    // by the idle SW update check and installed atomically into a new
    // cache (never overwritten into the running version — no version mix),
    // with the in-page "update arrived" banner telling Fariss.
    if (r.mode === 'navigate') {
      const hit = await cache.match('./index.html');
      if (hit) return hit;
      try { const res = await fetch(r, { cache: 'no-cache' }); if (res.ok) e.waitUntil(cache.put('./index.html', res.clone()).catch(() => {})); return res; }
      catch (err) { return Response.error(); }
    }
    // Versioned assets (?v=X.Y) are immutable -> cache-first.
    if (/[?&]v=/.test(u.search)) {
      const hit = await cache.match(r, { ignoreSearch: false });
      if (hit) return hit;
      try { const res = await fetch(r); if (res.ok) e.waitUntil(cache.put(r, res.clone()).catch(() => {})); return res; }
      catch (err) { return (await cache.match(r, { ignoreSearch: true })) || Response.error(); }
    }
    // v5.205: unversioned static assets (boot icon, manifest, illustrations)
    // cache-first with background revalidation — they used to hit the
    // network on every open and compete with first paint.
    if (/\.(png|svg|ico|json|css|woff2?)$/.test(u.pathname)) {
      const hit = await cache.match(r, { ignoreSearch: true });
      if (hit) {
        e.waitUntil(fetch(r, { cache: 'no-cache' }).then((res) => { if (res.ok) return cache.put(r, res); }).catch(() => {}));
        return hit;
      }
      try { const res = await fetch(r); if (res.ok) e.waitUntil(cache.put(r, res.clone()).catch(() => {})); return res; }
      catch (err) { return Response.error(); }
    }
    // v5.205: unversioned JS modules — network-first but with a 1.2s race:
    // slow network falls back to the cached copy instead of hanging a lazy
    // load; cache.put never blocks the response (waitUntil).
    const hit = await cache.match(r, { ignoreSearch: true });
    const net = fetch(r).then((res) => { if (res.ok) e.waitUntil(cache.put(r, res.clone()).catch(() => {})); return res; });
    if (!hit) { try { return await net; } catch (err) { return Response.error(); } }
    try {
      return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 1200))]);
    } catch (err) { e.waitUntil(net.catch(() => {})); return hit; }
  })());
});
