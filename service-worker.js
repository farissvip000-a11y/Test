/* APEX 27 service worker: offline support with fresh app shell. */
const CACHE = 'apex-27-v5.141';  // bump this on every release; old caches are deleted on activate
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './video-translator.js', './audio-lecture.js', './social.js', './social-config.js', './audio-split.js', './build-run.js', './whiteboard.js', './apex-quality.js', './apex-design.css', './wb-anatomy.js', './apex-bridge.js', './assets/illustrations/board.svg', './assets/illustrations/empty-generic.svg', './assets/illustrations/empty-library.svg', './assets/illustrations/empty-flashcards.svg', './assets/illustrations/empty-planner.svg', './assets/illustrations/achievement.svg', './assets/illustrations/pomodoro.svg', './assets/illustrations/welcome.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(FILES.map((f) => c.add(f)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('apex-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // never touch AI API calls
  if (u.pathname.indexOf('/anatomy/') !== -1) return; // big 3D models: the viewer keeps its own offline copy
  if (u.pathname.indexOf('/media/') !== -1) return; // Zolai media replies: stream direct, never cache (range requests + data saving)
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (r.mode === 'navigate') {
      // Network first for the page itself, so an update reaches the device; cached copy when offline.
      try { const res = await fetch(r, { cache: 'no-cache' }); if (res.ok) cache.put('./index.html', res.clone()); return res; }
      catch (err) { return (await cache.match('./index.html')) || Response.error(); }
    }
    // Network first for every other same-origin file (social.js, icons, manifest...), so a new release
    // reaches the device. The cache is only a fallback when offline.
    try { const res = await fetch(r); if (res.ok) cache.put(r, res.clone()); return res; }
    catch (err) { return (await cache.match(r, { ignoreSearch: true })) || Response.error(); }
  })());
});
