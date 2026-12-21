/* APEX v5.259 — Sameh Doss 284 linked cards + FSRS-6 mastery bridge.
 * Astra attack (PART 8), team-cards staging merged.
 *
 * What this does:
 *  - Seeds the 284 real Sameh Doss lower-limb retrieval cards from
 *    anatomy/lower-limb.json (142 lessons x 2) into the db `cards`
 *    store under deck «سامح دوز — الطرف السفلي (284)». Seeding is
 *    idempotent by guid: re-running adds only missing cards and never
 *    resets scheduling. Cards carry their real lesson/page link
 *    (lessonId, cardIndex, page/pageList/pages, chapter, unitId).
 *    docId stays null: the Sameh sheet is a private on-device copy,
 *    not a documents-store record — no document is invented.
 *  - window.ApexCardsBridge.onReviewed(card, rating, ts): feeds an
 *    FSRS-6 review result into lesson mastery evidence
 *    (localStorage 'apex.lower.progress.v2') WITHOUT touching the
 *    published 30/45/25 formula. rating>=3 (Good/Easy) marks the
 *    lesson card known; <=2 marks it not known — the same cut
 *    academic-core uses for CARD_REVIEWED. Unlinked cards are no-ops.
 *  - window.ApexCardsBridge.sourceChip(card, h, lang): source strip
 *    for the review screen, shown after reveal: «سامح دوز ص N ·
 *    lesson» with a button that opens the private sheet at that page
 *    (via the anatomy place-memory key) when a sheet exists on the
 *    device, otherwise opens the lesson itself. Never a dead button.
 *
 * Rollback: removing this script + the two one-line hooks in
 * index.html restores prior behavior; seeded cards remain user data.
 */
(function () {
  'use strict';

  var SOURCE_REF = 'sameh-doss-lower-limb';
  var DECK_ID = 'deck_sameh_lower';
  var DECK_NAME = 'سامح دوز — الطرف السفلي (284)';
  var PROGRESS_KEY = 'apex.lower.progress.v2';
  var OK_RATING = 3;

  // ---------- link builder (browser port of sameh-link.mjs) ----------
  function samehGuid(lessonId, cardIndex) { return 'sameh-' + lessonId + '-' + cardIndex; }
  function newSchedule(now) { return { state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0 }; }

  function buildSamehCards(lower, now) {
    if (!lower || !Array.isArray(lower.lessons)) throw new Error('lower-limb.json: lessons[] missing');
    var register = new Map((lower.coverageRegister || []).map(function (r) { return [r.page, r.lessonIds || []]; }));
    var cards = []; var problems = [];
    lower.lessons.forEach(function (lesson) {
      var pageList = Array.isArray(lesson.pageList) ? lesson.pageList : [];
      if (!lesson.id || !pageList.length || !Array.isArray(lesson.cards)) {
        problems.push('lesson ' + (lesson.id || '?') + ': missing id/pageList/cards'); return;
      }
      var prov = lesson.provenance || {};
      if (String(prov.referencePages) !== String(lesson.pages)) {
        problems.push('lesson ' + lesson.id + ': provenance.referencePages=' + prov.referencePages + ' != pages=' + lesson.pages);
      }
      pageList.forEach(function (p) {
        if ((register.get(p) || []).indexOf(lesson.id) < 0) problems.push('lesson ' + lesson.id + ': page ' + p + ' not in coverageRegister');
      });
      lesson.cards.forEach(function (c, cardIndex) {
        if (!c.frontAr || !c.backAr) { problems.push('lesson ' + lesson.id + ' card ' + cardIndex + ': missing frontAr/backAr'); return; }
        var guid = samehGuid(lesson.id, cardIndex);
        var card = {
          id: 'card_' + guid, deckId: DECK_ID, noteId: 'note_' + guid, guid: guid,
          ord: cardIndex, type: 'basic',
          fields: { front: c.frontAr, back: c.backAr },
          frontEn: c.frontEn || '', backEn: c.backEn || '',
          cardType: c.type || 'recall',
          tags: ['sameh', 'lower-limb', 'lesson:' + lesson.id, 'chapter:' + lesson.chapter],
          lessonId: lesson.id, cardIndex: cardIndex, chapter: lesson.chapter,
          unitId: lesson.unitId || null, page: pageList[0], pageList: pageList.slice(),
          pages: String(lesson.pages), sourceRef: SOURCE_REF, docId: null,
          lessonTitleAr: lesson.titleAr || '', lessonTitleEn: lesson.titleEn || '',
          created: now, updated: now,
        };
        var sched = newSchedule(now);
        Object.keys(sched).forEach(function (k) { card[k] = sched[k]; });
        cards.push(card);
      });
    });
    if (problems.length) throw new Error('link integrity problems:\n' + problems.join('\n'));
    return cards;
  }

  function missingSamehCards(existingCards, built) {
    var have = new Set((existingCards || []).map(function (c) { return c.guid; }));
    return built.filter(function (c) { return !have.has(c.guid); });
  }

  // ---------- mastery bridge (browser port of mastery-bridge.mjs) ----------
  function isLinkedCard(card) {
    return !!card && typeof card.lessonId === 'string' && Number.isInteger(card.cardIndex)
      && card.sourceRef === SOURCE_REF;
  }

  function applyRatingToProgress(progress, card, rating, ts) {
    if (!isLinkedCard(card)) return progress;
    var r = Number(rating);
    if ([1, 2, 3, 4].indexOf(r) < 0) return progress;
    var p = progress && typeof progress === 'object' ? progress : { lessons: {}, last: null };
    var lessons = Object.assign({}, p.lessons || {});
    var rec = Object.assign({}, lessons[card.lessonId] || {});
    var cards = Object.assign({}, rec.cards || {});
    cards[card.cardIndex] = r >= OK_RATING;
    rec.cards = cards; rec.ts = ts;
    lessons[card.lessonId] = rec;
    return Object.assign({}, p, { lessons: lessons });
  }

  function onReviewed(card, rating, ts) {
    if (!isLinkedCard(card)) return false;
    var progress;
    try { progress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{"lessons":{},"last":null}'); }
    catch (e) { progress = { lessons: {}, last: null }; }
    var next = applyRatingToProgress(progress, card, rating, ts || Date.now());
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    return true;
  }

  // ---------- source chip for the review screen ----------
  function privateSheetMeta() {
    try { var m = JSON.parse(localStorage.getItem('apex.lower.privateSheet.v1') || 'null'); return m && m.blobId ? m : null; }
    catch (e) { return null; }
  }

  function sourceChip(card, h, lang) {
    if (!isLinkedCard(card) || typeof h !== 'function') return null;
    var ar = lang === 'ar';
    var meta = privateSheetMeta();
    var label = ar
      ? 'سامح دوز ص ' + card.pages + (card.lessonTitleAr ? ' · ' + card.lessonTitleAr : '')
      : 'Sameh Doss p.' + card.pages + (card.lessonTitleEn ? ' · ' + card.lessonTitleEn : '');
    var open = function () {
      try {
        if (meta) {
          var off = meta.pageOffset || 0;
          localStorage.setItem('apex.lower.view', JSON.stringify({ kind: 'sheet', page: Math.max(1, (card.page || 1) - off), lessonId: card.lessonId }));
        } else {
          localStorage.setItem('apex.lower.view', JSON.stringify({ kind: 'lesson', lessonId: card.lessonId }));
        }
      } catch (e) { /* place memory is best-effort */ }
      location.hash = '#/anatomy';
    };
    return h('div', { style: { maxWidth: '760px', margin: '12px auto 0', textAlign: 'center' } },
      h('button', { class: 'btn tertiary small', type: 'button', onclick: open },
        (meta ? (ar ? '📄 افتح الشيت — ' : '📄 Open sheet — ') : (ar ? '🦵 افتح الدرس — ' : '🦵 Open lesson — ')) + label));
  }

  // ---------- seeding ----------
  var seeding = null; var lowerCache = null;
  function dbApi() {
    try { return window.__r ? window.__r('js/database/db.js') : null; } catch (e) { return null; }
  }
  function loadLower() {
    if (lowerCache) return Promise.resolve(lowerCache);
    return fetch('./anatomy/lower-limb.json').then(function (r) {
      if (!r.ok) throw new Error('lower-limb.json HTTP ' + r.status);
      return r.json();
    }).then(function (j) { lowerCache = j; return j; });
  }
  function seedNow() {
    if (seeding) return seeding;
    var db = dbApi();
    if (!db) return Promise.resolve({ seeded: 0, skipped: 'db-not-ready' });
    seeding = loadLower().then(function (lower) {
      var built = buildSamehCards(lower, Date.now());
      return db.get('decks', DECK_ID).then(function (deck) {
        var deckP = deck ? Promise.resolve(deck)
          : db.put('decks', { id: DECK_ID, name: DECK_NAME, parentId: null, created: Date.now(), updated: Date.now() });
        return deckP.then(function () { return db.getAll('cards'); }).then(function (existing) {
          var missing = missingSamehCards(existing, built);
          if (!missing.length) return { seeded: 0, total: built.length };
          return db.putMany('cards', missing).then(function () { return { seeded: missing.length, total: built.length }; });
        });
      });
    }).then(function (res) { seeding = null; return res; }, function (err) { seeding = null; throw err; });
    return seeding;
  }

  function maybeSeed() {
    var hash = location.hash || '';
    if (hash.indexOf('flashcards') < 0) return;
    seedNow().catch(function () { /* seeding retries on next flashcards entry; never block the UI */ });
  }
  addEventListener('hashchange', maybeSeed);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeSeed);
  else maybeSeed();

  window.ApexCardsBridge = {
    onReviewed: onReviewed,
    sourceChip: sourceChip,
    seedNow: seedNow,
    isLinkedCard: isLinkedCard,
    buildSamehCards: buildSamehCards,
    missingSamehCards: missingSamehCards,
    applyRatingToProgress: applyRatingToProgress,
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
  window.ApexPptSaveFix = { showBar: showBar, version: '5.272' };
})();

/* APEX v5.273 — full button/section audit repair (Fariss: buttons lost functions, sections missing).
   Zero MutationObserver (v5.252 lesson): 800ms interval, idempotent. */
(function(){'use strict';if(window.__apexV5273)return;window.__apexV5273=1;
function go(r){location.hash='#/'+r;}
function mk(id,label,fn){var b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;b.setAttribute('aria-label',label);b.style.cssText='min-height:48px;min-width:48px';b.onclick=fn;return b;}
function tick(){
 var bn=document.getElementById('bottomnav');
 if(bn&&!document.getElementById('ax273-run')){var r=mk('ax273-run','🎮 APEX RUN',function(){if(window.apexRunOpen)window.apexRunOpen();else go('stats');});r.className='run-launch';bn.insertBefore(r,bn.lastElementChild);}
 var side=document.getElementById('sidebar');
 if(side&&!document.getElementById('ax273-brain')){var w=document.createElement('div');w.id='ax273-brain';w.style.cssText='display:flex;flex-direction:column;gap:4px;padding:6px 8px';
  w.append(mk('ax273-map','🧠 الخريطة المعرفية',function(){go('brain');}),mk('ax273-vt','🎬 مشغل الفيديو',function(){go('videotr');}),mk('ax273-lab','🧪 المختبر',function(){go('anatomy');}),mk('ax273-study','📚 المذاكرة',function(){go('planner');}));side.append(w);}
 if(/[?&]hub=1/.test(location.search)&&!sessionStorage.getItem('ax273hub')){sessionStorage.setItem('ax273hub','1');go('home');}
}
setInterval(tick,800);tick();
})();
