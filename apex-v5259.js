/* APEX version 10 — Sameh Doss cards removed (Fariss order 2026-12-28:
 * «وامسح بطاقات سامح دوز كلها»).
 * The 284 seeded Sameh Doss lower-limb flashcards and their deck are
 * deleted from the device database and never re-seeded. Sameh books,
 * sheets, lessons and local files are untouched. The PPT save fix and
 * audit repair below remain.
 */
(function () {
  'use strict';
  var DECK_ID = 'deck_sameh_lower';
  var SOURCE_REF = 'sameh-doss-lower-limb';
  function isSamehCard(c) {
    return !!c && (c.deckId === DECK_ID || c.sourceRef === SOURCE_REF ||
      (typeof c.guid === 'string' && c.guid.indexOf('sameh-') === 0) ||
      (typeof c.id === 'string' && c.id.indexOf('card_sameh-') === 0));
  }
  function dbApi() {
    try { return window.__r ? window.__r('js/database/db.js') : null; } catch (e) { return null; }
  }
  var purging = null;
  function purgeNow() {
    if (purging) return purging;
    var db = dbApi();
    if (!db) return Promise.resolve({ removed: 0, skipped: 'db-not-ready' });
    purging = db.getAll('cards').then(function (cards) {
      var mine = (cards || []).filter(isSamehCard);
      var ids = mine.map(function (c) { return c.id; });
      var noteIds = mine.map(function (c) { return c.noteId; }).filter(function (n) {
        return typeof n === 'string' && n.indexOf('note_sameh-') === 0;
      });
      var steps = [];
      if (ids.length && db.removeMany) {
        steps.push(db.getAll('reviews').then(function (revs) {
          var idSet = new Set(ids);
          var rids = (revs || []).filter(function (r) { return idSet.has(r.cardId); }).map(function (r) { return r.id; });
          return rids.length ? db.removeMany('reviews', rids) : null;
        }).catch(function () { return null; }));
        steps.push(db.removeMany('cards', ids));
      }
      if (noteIds.length && db.removeMany) {
        steps.push(db.removeMany('notes', noteIds).catch(function () { return null; }));
      }
      if (db.remove) steps.push(db.remove('decks', DECK_ID).catch(function () { return null; }));
      else if (db.removeMany) steps.push(db.removeMany('decks', [DECK_ID]).catch(function () { return null; }));
      return Promise.all(steps).then(function () { return { removed: ids.length }; });
    }).then(function (res) { purging = null; return res; }, function (err) { purging = null; throw err; });
    return purging;
  }
  function maybePurge() { purgeNow().catch(function () { /* retries on next entry; never block UI */ }); }
  addEventListener('hashchange', maybePurge);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybePurge);
  else maybePurge();
  window.ApexCardsBridge = {
    onReviewed: function () { return false; },
    sourceChip: function () { return null; },
    seedNow: function () { return purgeNow(); },
    purgeNow: purgeNow,
    isSamehCard: isSamehCard,
    DECK_ID: DECK_ID,
    SOURCE_REF: SOURCE_REF,
  };
})();

/* APEX v5.272 — PPT save fix (Fariss phone failure: generated PPT could not be saved).
 * Root causes in index.html preview(): download = programmatic a.click() after
 * await buildPptx (user activation expired), blob URL revoked after 4000ms,
 * no navigator.share path, no success feedback, no double-tap guard, and the
 * library save button disabled only AFTER makeFile(). This module (loaded
 * critical with apex-v5259.js) intercepts the generated .pptx anchor, copies
 * the File before revocation, and shows a persistent save bar whose buttons
 * run inside a fresh user tap: share-sheet save (phone) or direct download.
 * Also: double-tap guard on both save buttons + busy state + name/size shown.
 */
(function () {
  'use strict';
  if (window.__apexPptSaveFix) return;
  window.__apexPptSaveFix = true;
  var PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  function ar() { return (document.documentElement.lang || 'ar') !== 'en'; }
  function L(a, e) { return ar() ? a : e; }
  function mb(n) { return (n / 1048576).toFixed(2) + ' MB'; }
  var busy = false, busyTimer = null;
  function setBusy(on, btn) {
    busy = on;
    if (btn) { btn.style.opacity = on ? '0.55' : ''; btn.setAttribute('aria-busy', on ? 'true' : 'false'); }
    if (busyTimer) { clearTimeout(busyTimer); busyTimer = null; }
    if (on) busyTimer = setTimeout(function () { setBusy(false, btn); }, 120000);
  }
  // 1) Double-tap guard + busy state BEFORE the async build starts.
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    var t = (b.textContent || '').trim();
    var isDl = t.indexOf('تنزيل PPTX') >= 0 || t.indexOf('Download PPTX') >= 0;
    var isSave = t.indexOf('حفظ في المكتبة') >= 0 || t.indexOf('Save to library') >= 0;
    if (!isDl && !isSave) return;
    if (busy) { ev.preventDefault(); ev.stopPropagation(); return; }
    setBusy(true, b);
    if (isSave) { // clear busy when the success toast/link appears, or on timeout
      var n = 0, iv = setInterval(function () {
        n++;
        var done = document.querySelector('a[href^="#/library/doc/"]');
        if (done || n > 240) { clearInterval(iv); setBusy(false, b); }
      }, 500);
    }
  }, true);
  // 2) Persistent save bar with fresh-tap actions.
  function showBar(file) {
    var old = document.getElementById('apex-ppt-save-bar');
    if (old) old.remove();
    var bar = document.createElement('div');
    bar.id = 'apex-ppt-save-bar';
    bar.setAttribute('role', 'alert');
    bar.setAttribute('aria-live', 'polite');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;background:#0f2a1d;color:#fff;border:2px solid #2ecc71;border-radius:16px;padding:14px;box-shadow:0 8px 32px rgba(0,0,0,.45);font-family:inherit';
    var title = document.createElement('div');
    title.style.cssText = 'font-weight:700;margin-bottom:4px;word-break:break-all';
    title.textContent = '✅ ' + L('الملف جاهز للحفظ: ', 'File ready to save: ') + file.name;
    var sub = document.createElement('div');
    sub.style.cssText = 'opacity:.85;margin-bottom:10px';
    sub.textContent = mb(file.size) + ' · ' + L('اضغط زر الحفظ واختر «حفظ في الملفات» أو التنزيلات.', 'Tap save and choose “Save to Files” or Downloads.');
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap';
    function mkBtn(label, primary) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = label;
      btn.style.cssText = 'min-height:56px;flex:1 1 140px;border-radius:12px;border:0;font-size:17px;font-weight:700;cursor:pointer;' +
        (primary ? 'background:#2ecc71;color:#06281a' : 'background:#ffffff;color:#0f2a1d');
      return btn;
    }
    var shareBtn = mkBtn('💾 ' + L('حفظ / مشاركة الملف', 'Save / share file'), true);
    shareBtn.onclick = async function () {
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: file.name });
          sub.textContent = '✅ ' + L('تم إرسال الملف للحفظ: ', 'Sent to save: ') + file.name + ' · ' + mb(file.size);
          return;
        }
        throw new Error('no-share');
      } catch (e) {
        if (e && e.name === 'AbortError') return; // user closed share sheet; bar stays
        directDownload(file);
      }
    };
    var dlBtn = mkBtn('⬇ ' + L('تنزيل مباشر', 'Direct download'), false);
    dlBtn.onclick = function () { directDownload(file); };
    var closeBtn = mkBtn('✕', false);
    closeBtn.style.flex = '0 0 56px';
    closeBtn.setAttribute('aria-label', L('إغلاق', 'Close'));
    closeBtn.onclick = function () { bar.remove(); };
    row.append(shareBtn, dlBtn, closeBtn);
    bar.append(title, sub, row);
    document.body.appendChild(bar);
    shareBtn.focus({ preventScroll: true });
  }
  function directDownload(file) {
    var url = URL.createObjectURL(file);
    var a = document.createElement('a');
    a.href = url; a.download = file.name; a.style.display = 'none';
    document.body.appendChild(a);
    nativeAnchorClick.call(a); // real tap context; bypass our interceptor
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 60000);
  }
  // 3) Intercept the generated .pptx anchor before the 4s revoke / silent PWA drop.
  var nativeAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var href = this.href || '', name = this.download || '';
    var isBlob = href.indexOf('blob:') === 0;
    var isPptx = /\.pptx$/i.test(name);
    if (isBlob && (isPptx || name)) {
      var self = this;
      fetch(href).then(function (r) { return r.blob(); }).then(function (blob) {
        var type = blob.type || '';
        if (!isPptx && type.indexOf('presentationml') < 0) { nativeAnchorClick.call(self); return; }
        var fname = isPptx ? name : (name || 'slides') + '.pptx'; // viewer lost-extension fix
        var file = new File([blob], fname, { type: type || PPTX_MIME });
        setBusy(false, null);
        showBar(file);
      }).catch(function () { setBusy(false, null); nativeAnchorClick.call(self); });
      return;
    }
    return nativeAnchorClick.call(this);
  };
  window.ApexPptSaveFix = { showBar: showBar, clearBusy: function () { setBusy(false, null); }, version: '5.396' }; // v5.396: error paths clear the double-tap guard so retry taps are never silently swallowed for 120s
})();

/* APEX v5.273 — full button/section audit repair (Fariss: buttons lost functions, sections missing).
   Zero MutationObserver (v5.252 lesson): 800ms interval, idempotent. */
(function(){'use strict';if(window.__apexV5273)return;window.__apexV5273=1;
function go(r){location.hash='#/'+r;}
function mk(id,label,fn){var b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;b.setAttribute('aria-label',label);b.style.cssText='min-height:48px;min-width:48px';b.onclick=fn;return b;}
function tick(){
 var bn=document.getElementById('bottomnav');
 if(/[?&]hub=1/.test(location.search)&&!sessionStorage.getItem('ax273hub')){sessionStorage.setItem('ax273hub','1');go('home');}
}
setInterval(tick,800);tick();
})();
