/* APEX Web Share Target receiver (v5.334, upgraded v5.417).
   Android share sheet (WhatsApp etc.) -> POST ./share-target (service
   worker parks files in Cache Storage, nothing leaves the device) ->
   this script imports them into the APEX library folder
   «المشاركات الواردة», de-duplicated by SHA-256 fingerprint, then
   clears the inbox entry and confirms with file name + place. */
(function () {
  'use strict';
  var CACHE = 'apex-share-inbox-v1';
  var FOLDER_NAME = 'المشاركات الواردة';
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
  async function waitMods() {
    for (var i = 0; i < 100; i++) {
      if (window.__r) {
        try { return { repo: window.__r('js/services/repo.js'), db: window.__r('js/database/db.js') }; } catch (e) {}
      }
      await new Promise(function (r) { setTimeout(r, 200); });
    }
    throw new Error('APEX library not ready');
  }
  async function sha256(blob) {
    var buf = await blob.arrayBuffer();
    var digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  /* Library folders must belong to a subject (schema: folders.subjectId
     is a required string) and the library home only renders subject
     tiles + automatic folders — a subject-less folder is rejected by
     validation and would be invisible anyway. So «المشاركات الواردة»
     is a subject tile on the library home (the UI's top-level folder),
     created once and reused; shared docs live directly inside it. */
  async function ensureFolder(db) {
    var subjects = await db.getAll('subjects');
    var hit = subjects.find(function (s) { return s.name === FOLDER_NAME; });
    if (hit) return hit;
    return db.create('subjects', { name: FOLDER_NAME, semesterId: null, coverBlobId: null, lastOpened: 0 }, 'sub');
  }
  /* Duplicate = same SHA-256. Fast path: stored fingerprint on the doc.
     Legacy docs (no fingerprint): only same-size candidates are hashed
     from their stored blob, and the fingerprint is backfilled. */
  async function findDuplicate(db, repo, docs, hash, size) {
    var byHash = docs.find(function (d) { return d.sha256 === hash; });
    if (byHash) return byHash;
    var candidates = docs.filter(function (d) { return !d.sha256 && d.blobId && d.size === size; });
    for (var i = 0; i < candidates.length; i++) {
      try {
        var blob = await repo.getBlob(candidates[i].blobId);
        if (blob && (await sha256(blob)) === hash) {
          try { await db.update('documents', candidates[i].id, { sha256: hash }); candidates[i].sha256 = hash; } catch (e) {}
          return candidates[i];
        }
      } catch (e) {}
    }
    return null;
  }
  async function importOne(mods, docs, folder, file) {
    var hash = await sha256(file);
    var dup = await findDuplicate(mods.db, mods.repo, docs, hash, file.size);
    if (dup) return { status: 'duplicate', name: file.name, doc: dup };
    var doc = await mods.repo.addDocumentFromFile(file, { subjectId: folder.id, folderId: null, origin: 'share-target' });
    try { await mods.db.update('documents', doc.id, { sha256: hash }); doc.sha256 = hash; } catch (e) {}
    docs.push(doc);
    return { status: 'imported', name: file.name, doc: doc };
  }
  async function run() {
    if (shared === 'error') { cleanUrl(); toast('تعذّرت مشاركة الملف إلى APEX — جرّب مرة أخرى', 'err'); return; }
    var mods = await waitMods();
    var cache = await caches.open(CACHE);
    var base = new URL('./__apex_share__/', location.href).href;
    var metaRes = await cache.match(base + 'meta-' + shared);
    if (!metaRes) { cleanUrl(); return; }
    var meta = await metaRes.json();
    var folder = await ensureFolder(mods.db);
    var docs = await mods.db.getAllLight('documents');
    var results = [], failed = 0;
    for (var i = 0; i < (meta.files || []).length; i++) {
      var f = meta.files[i];
      if (f.done) { results.push({ status: f.status || 'imported', name: f.name }); continue; }
      try {
        var res = await cache.match(base + 'file-' + shared + '-' + i);
        if (!res) throw new Error('missing shared file');
        var blob = await res.blob();
        var file = new File([blob], f.name || ('shared-' + (i + 1)), { type: f.type || blob.type || '' });
        var r = await importOne(mods, docs, folder, file);
        f.done = true; f.status = r.status; results.push(r);
        await cache.delete(base + 'file-' + shared + '-' + i);
        await cache.put(base + 'meta-' + shared, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
      } catch (e) { failed++; console.warn('[share] import failed', f && f.name, e); }
    }
    var text = [meta.title, meta.text, meta.url].filter(Boolean).join('\n').trim();
    if (text && !meta.textDone) {
      try {
        var name = (meta.title || 'مشاركة').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'مشاركة';
        var tr = await importOne(mods, docs, folder, new File([text], name + '.txt', { type: 'text/plain' }));
        meta.textDone = true; results.push(tr);
      } catch (e) { failed++; }
    }
    if (!failed) await cache.delete(base + 'meta-' + shared);
    else await cache.put(base + 'meta-' + shared, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
    cleanUrl();
    if (location.hash.indexOf('#/library') !== 0) location.hash = '#/library';
    var imported = results.filter(function (r) { return r.status === 'imported'; });
    var dups = results.filter(function (r) { return r.status === 'duplicate'; });
    if (imported.length === 1) toast('تم حفظ «' + imported[0].name + '» في مكتبة APEX ← مجلد ' + FOLDER_NAME, 'ok');
    else if (imported.length > 1) toast('تم حفظ ' + imported.length + ' ملفات في مكتبة APEX ← مجلد ' + FOLDER_NAME + ': ' + imported.map(function (r) { return r.name; }).join('، '), 'ok');
    if (dups.length) toast('موجود أصلًا في المكتبة ولم يُكرَّر: ' + dups.map(function (r) { return '«' + r.name + '»'; }).join('، '), 'ok');
    if (failed) toast('تعذّر استيراد ' + failed + ' من المشاركة — أعد فتح APEX للمحاولة', 'err');
    window.__apexShareResult = { imported: imported.map(function (r) { return r.name; }), duplicates: dups.map(function (r) { return r.name; }), failed: failed, folder: FOLDER_NAME };
  }
  window.ApexShareTarget = { cache: CACHE, run: run };
  function runSafe() {
    run().catch(function (e) {
      console.warn('[share]', e);
      /* Inbox entry is kept, so reopening APEX retries; never fail silently. */
      toast('تعذّر استيراد المشاركة إلى APEX — أعد فتح التطبيق للمحاولة', 'err');
      window.__apexShareResult = { imported: [], duplicates: [], failed: 1, folder: FOLDER_NAME, error: String((e && e.message) || e) };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runSafe);
  else runSafe();
})();
