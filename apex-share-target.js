/* APEX v5.334 Web Share Target receiver.
   Android share sheet -> POST ./share-target (service worker) -> files/text
   parked in Cache Storage -> this script imports them into the APEX library
   on the redirected launch, then clears the inbox entry. */
(function () {
  'use strict';
  var CACHE = 'apex-share-inbox-v1';
  var params = new URLSearchParams(location.search);
  var shared = params.get('shared');
  if (!shared) { window.ApexShareTarget = { cache: CACHE }; return; }

  function cleanUrl() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete('shared');
      history.replaceState(null, '', u.pathname + u.search + (location.hash || '#/library'));
    } catch (e) {}
  }
  function toast(msg, kind) {
    try { window.__r('js/components/ui.js').toast(msg, kind); } catch (e) { console.log('[share]', msg); }
  }
  async function waitRepo() {
    for (var i = 0; i < 100; i++) {
      if (window.__r) {
        try { return window.__r('js/services/repo.js'); } catch (e) {}
      }
      await new Promise(function (r) { setTimeout(r, 200); });
    }
    throw new Error('APEX library not ready');
  }
  async function run() {
    if (shared === 'error') { cleanUrl(); toast('تعذّرت مشاركة الملف إلى APEX — جرّب مرة أخرى', 'err'); return; }
    var repo = await waitRepo();
    var cache = await caches.open(CACHE);
    var base = new URL('./__apex_share__/', location.href).href;
    var metaRes = await cache.match(base + 'meta-' + shared);
    if (!metaRes) { cleanUrl(); return; }
    var meta = await metaRes.json();
    var imported = 0, failed = 0;
    for (var i = 0; i < (meta.files || []).length; i++) {
      var f = meta.files[i];
      if (f.done) { imported++; continue; }
      try {
        var res = await cache.match(base + 'file-' + shared + '-' + i);
        if (!res) throw new Error('missing shared file');
        var blob = await res.blob();
        var file = new File([blob], f.name || ('shared-' + (i + 1)), { type: f.type || blob.type || '' });
        await repo.addDocumentFromFile(file, { subjectId: null, folderId: null });
        f.done = true; imported++;
        await cache.delete(base + 'file-' + shared + '-' + i);
        await cache.put(base + 'meta-' + shared, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
      } catch (e) { failed++; console.warn('[share] import failed', f && f.name, e); }
    }
    var text = [meta.title, meta.text, meta.url].filter(Boolean).join('\n').trim();
    if (text && !meta.textDone) {
      try {
        var name = (meta.title || 'مشاركة').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'مشاركة';
        await repo.addDocumentFromFile(new File([text], name + '.txt', { type: 'text/plain' }), { subjectId: null, folderId: null });
        meta.textDone = true; imported++;
      } catch (e) { failed++; }
    }
    if (!failed) await cache.delete(base + 'meta-' + shared);
    else await cache.put(base + 'meta-' + shared, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
    cleanUrl();
    if (location.hash.indexOf('#/library') !== 0) location.hash = '#/library';
    if (imported) toast('وصلت المشاركة إلى مكتبة APEX (' + imported + ')', 'ok');
    if (failed) toast('تعذّر استيراد ' + failed + ' من المشاركة — أعد فتح APEX للمحاولة', 'err');
  }
  window.ApexShareTarget = { cache: CACHE, run: run };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { run().catch(function (e) { console.warn('[share]', e); }); });
  else run().catch(function (e) { console.warn('[share]', e); });
})();
