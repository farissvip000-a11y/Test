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
  async function importOne(mods, docs, dest, file) {
    var hash = await sha256(file);
    var dup = await findDuplicate(mods.db, mods.repo, docs, hash, file.size);
    if (dup) {
      if ((dup.subjectId || null) !== dest.subjectId || (dup.folderId || null) !== dest.folderId) {
        await mods.repo.moveDocument(dup.id, dest);
        dup.subjectId = dest.subjectId; dup.folderId = dest.folderId;
        return { status: 'moved', name: file.name, doc: dup };
      }
      return { status: 'duplicate', name: file.name, doc: dup };
    }
    var doc = await mods.repo.addDocumentFromFile(file, { subjectId: dest.subjectId, folderId: dest.folderId, origin: 'share-target' });
    try { await mods.db.update('documents', doc.id, { sha256: hash }); doc.sha256 = hash; } catch (e) {}
    docs.push(doc);
    return { status: 'imported', name: file.name, doc: doc };
  }
  /* .16 Fariss: «ما بقدر بشارك من باقي التطبيقات لابيكس مباشر في اي
     مجلد عايز» — incoming shares used to land in a fixed folder. Now
     APEX asks which folder (any subject / nested folder, last choice
     remembered, or a new folder) before importing. */
  async function chooseDest(mods, meta) {
    var subjects = await mods.db.getAll('subjects');
    var folders = await mods.db.getAll('folders');
    var opts = [];
    subjects.forEach(function (sub) {
      opts.push({ subjectId: sub.id, folderId: null, label: sub.name });
      (function walk(parent, depth) {
        folders.filter(function (f) { return f.subjectId === sub.id && (f.parentId || null) === parent; })
          .sort(function (a, b) { return a.name.localeCompare(b.name); })
          .forEach(function (f) { opts.push({ subjectId: sub.id, folderId: f.id, label: sub.name + ' ← ' + '— '.repeat(depth) + f.name }); walk(f.id, depth + 1); });
      })(null, 0);
    });
    var last = null;
    try { last = JSON.parse(localStorage.getItem('apex-share-dest') || 'null'); } catch (e) {}
    var names = (meta.files || []).map(function (f) { return f.name; }).join('، ') || meta.title || 'مشاركة';
    return new Promise(function (resolve) {
      var back = document.createElement('div');
      back.setAttribute('dir', 'rtl');
      back.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,15,35,.55);display:flex;align-items:flex-end;justify-content:center';
      var sheet = document.createElement('div');
      sheet.style.cssText = 'background:var(--card,#fff);color:var(--text,#14213d);width:min(560px,100%);max-height:85dvh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;font-family:inherit';
      var title = document.createElement('h3'); title.textContent = '📥 وصلت مشاركة إلى APEX'; title.style.margin = '0 0 4px';
      var sub = document.createElement('p'); sub.textContent = names + ' — اختر المجلد الذي تُحفظ فيه:'; sub.style.cssText = 'margin:0 0 12px;opacity:.75';
      sheet.append(title, sub);
      function done(dest) { back.remove(); if (dest) { try { localStorage.setItem('apex-share-dest', JSON.stringify(dest)); } catch (e) {} } resolve(dest); }
      function btn(label, dest, strong) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
        b.style.cssText = 'display:block;width:100%;text-align:start;padding:13px 14px;margin:0 0 8px;border-radius:12px;border:1px solid var(--line,#d8deea);background:' + (strong ? 'var(--accent,#6d4bd8);color:#fff;font-weight:700' : 'transparent;color:inherit') + ';font-size:16px;min-height:48px;cursor:pointer';
        b.onclick = function () { done(dest); }; sheet.append(b); return b;
      }
      opts.forEach(function (o) {
        var isLast = last && last.subjectId === o.subjectId && (last.folderId || null) === o.folderId;
        btn('📁 ' + o.label + (isLast ? '  (آخر اختيار)' : ''), o, !!isLast);
      });
      var nb = btn('➕ مجلد جديد…', null, false);
      nb.onclick = async function () {
        var name = prompt('اسم المجلد الجديد'); if (!name || !name.trim()) return;
        var created = await mods.db.create('subjects', { name: name.trim(), semesterId: null, coverBlobId: null, lastOpened: 0 }, 'sub');
        done({ subjectId: created.id, folderId: null, label: created.name });
      };
      var ib = btn('📥 حفظ في «' + FOLDER_NAME + '»', null, false);
      ib.onclick = async function () { var f = await ensureFolder(mods.db); done({ subjectId: f.id, folderId: null, label: FOLDER_NAME }); };
      var later = btn('لاحقًا — أبقِها محفوظة واسألني عند فتح APEX', null, false);
      later.onclick = function () { done(null); };
      back.append(sheet); document.body.append(back);
    });
  }
  async function run() {
    if (shared === 'error') { cleanUrl(); toast('تعذّرت مشاركة الملف إلى APEX — جرّب مرة أخرى', 'err'); return; }
    var mods = await waitMods();
    var cache = await caches.open(CACHE);
    var base = new URL('./__apex_share__/', location.href).href;
    var metaRes = await cache.match(base + 'meta-' + shared);
    if (!metaRes) { cleanUrl(); return; }
    var meta = await metaRes.json();
    var dest = await chooseDest(mods, meta);
    if (!dest) { cleanUrl(); toast('المشاركة محفوظة داخل APEX — سأسألك عن مجلدها عند فتح التطبيق', 'ok'); return; }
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
        var r = await importOne(mods, docs, dest, file);
        f.done = true; f.status = r.status; results.push(r);
        await cache.delete(base + 'file-' + shared + '-' + i);
        await cache.put(base + 'meta-' + shared, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
      } catch (e) { failed++; console.warn('[share] import failed', f && f.name, e); }
    }
    var text = [meta.title, meta.text, meta.url].filter(Boolean).join('\n').trim();
    if (text && !meta.textDone) {
      try {
        var name = (meta.title || 'مشاركة').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'مشاركة';
        var tr = await importOne(mods, docs, dest, new File([text], name + '.txt', { type: 'text/plain' }));
        meta.textDone = true; results.push(tr);
      } catch (e) { failed++; }
    }
    if (!failed) await cache.delete(base + 'meta-' + shared);
    else await cache.put(base + 'meta-' + shared, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
    cleanUrl();
    location.hash = dest.subjectId ? '#/library/s/' + dest.subjectId + (dest.folderId ? '/' + dest.folderId : '') : '#/library';
    var imported = results.filter(function (r) { return r.status === 'imported' || r.status === 'moved'; });
    var dups = results.filter(function (r) { return r.status === 'duplicate'; });
    if (imported.length === 1) toast('تم حفظ «' + imported[0].name + '» في مكتبة APEX ← ' + dest.label, 'ok');
    else if (imported.length > 1) toast('تم حفظ ' + imported.length + ' ملفات في مكتبة APEX ← ' + dest.label + ': ' + imported.map(function (r) { return r.name; }).join('، '), 'ok');
    if (dups.length) toast('موجود أصلًا في المكتبة ولم يُكرَّر: ' + dups.map(function (r) { return '«' + r.name + '»'; }).join('، '), 'ok');
    if (failed) toast('تعذّر استيراد ' + failed + ' من المشاركة — أعد فتح APEX للمحاولة', 'err');
    window.__apexShareResult = { imported: imported.map(function (r) { return r.name; }), duplicates: dups.map(function (r) { return r.name; }), failed: failed, folder: dest.label };
  }
  window.ApexShareTarget = { cache: CACHE, run: run };
  async function findPending() {
    if (shared) return shared;
    try {
      var cache = await caches.open(CACHE);
      var keys = await cache.keys();
      for (var i = 0; i < keys.length; i++) {
        var m = /meta-([^/?#]+)$/.exec(new URL(keys[i].url).pathname);
        if (m) { shared = m[1]; return shared; }
      }
    } catch (e) {}
    return null;
  }
  function runSafe() {
    findPending().then(function (id) { if (!id) return null; return run(); }).catch(function (e) {
      console.warn('[share]', e);
      /* Inbox entry is kept, so reopening APEX retries; never fail silently. */
      toast('تعذّر استيراد المشاركة إلى APEX — أعد فتح التطبيق للمحاولة', 'err');
      window.__apexShareResult = { imported: [], duplicates: [], failed: 1, folder: FOLDER_NAME, error: String((e && e.message) || e) };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runSafe);
  else runSafe();
})();
