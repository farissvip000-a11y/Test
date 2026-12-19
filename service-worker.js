/* APEX 27 service worker (v5.163): offline support with fresh app shell. */
const CACHE = 'apex-27-v5.163';  // bump this on every release; old apex-27-* caches are deleted on activate
// Critical shell: install MUST fail loudly if any of these cannot be cached,
// so a half-downloaded release never replaces a working offline copy.
// v5.163: pdfjs-src.js (2.4MB) left CRITICAL — it is lazy-loaded on first
// PDF open, so install/boot never wait for it; it stays in FILES below
// (best-effort) so offline PDF still works after a normal install.
const CRITICAL = ['./', './index.html', './manifest.json', './apex-quality.js', './apex-zolai-transport.js', './apex-bridge.js', './apex-studio.js', './apex-decisive.js', './apex-design.css'];
// Everything cached for offline use (critical shell + optional modules/assets).
// Optional entries are best-effort: one missing illustration must not block install.
const FILES = [...CRITICAL, './pdfjs-src.js', './icon-192.png', './icon-512.png', './video-translator.js', './audio-lecture.js', './social.js', './social-config.js', './audio-split.js', './build-run.js', './whiteboard.js', './wb-anatomy.js', './assets/illustrations/board.svg', './assets/illustrations/empty-generic.svg', './assets/illustrations/empty-library.svg', './assets/illustrations/empty-flashcards.svg', './assets/illustrations/empty-planner.svg', './assets/illustrations/achievement.svg', './assets/illustrations/pomodoro.svg', './assets/illustrations/welcome.svg', './assets/icons/icon.svg', './assets/icons/logo.svg'];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CRITICAL); // rejects on any critical failure: install fails, skipWaiting never runs
    const optional = FILES.filter((f) => CRITICAL.indexOf(f) === -1);
    await Promise.allSettled(optional.map((f) => cache.add(f)));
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
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // never touch AI API calls
  if (u.pathname.indexOf('/anatomy/') !== -1 && u.pathname.indexOf('/anatomy/ppt-assets/') === -1) return; // big 3D models keep their own offline copy; small prepared PPT renders runtime-cache below
  if (u.pathname.indexOf('/media/') !== -1) return; // Zolai media replies: stream direct, never cache (range requests + data saving)
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (r.mode === 'navigate') {
      // Network first for the page itself, so an update reaches the device; cached copy when offline.
      try { const res = await fetch(r, { cache: 'no-cache' }); if (res.ok) { await cache.put('./index.html', res.clone()); return res; } return (await cache.match('./index.html')) || res; }
      catch (err) { return (await cache.match('./index.html')) || Response.error(); }
    }
    // v5.150 data saving: versioned assets (?v=X.Y) are immutable -> cache-first,
    // no re-download of the shell on every open. Unversioned files stay network-first.
    if (/[?&]v=/.test(u.search)) {
      const hit = await cache.match(r, { ignoreSearch: false });
      if (hit) return hit;
      try { const res = await fetch(r); if (res.ok) await cache.put(r, res.clone()); return res; }
      catch (err) { return (await cache.match(r, { ignoreSearch: true })) || Response.error(); }
    }
    try { const res = await fetch(r); if (res.ok) { await cache.put(r, res.clone()); return res; } return (await cache.match(r, { ignoreSearch: true })) || res; }
    catch (err) { return (await cache.match(r, { ignoreSearch: true })) || Response.error(); }
  })());
});
