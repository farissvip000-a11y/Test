/* APEX 27 — Split screen reader (v5.375 Fariss: fullscreen = EVERYTHING disappears except ONE small button that brings the buttons back; tap it again to hide them again. Applies to native fullscreen, split pane-full and lecture lw-full. v5.370 Fariss: top section bar no longer appears/disappears by itself — no auto-hide timer, divider drag never toggles it, only an explicit tap on the grip shows/hides it and it then stays put; bar labels never squash/overlap, and the bar is confined to the SECOND pane only — never over the original half. v5.365 Fariss: small back button top-right; fullscreen inside split goes to the whole split container so the other half is untouched; split second pane = EVERY APEX section, split button in every reader+player not library/PDF/PPT only. v5.364 FREEZE FIX, Fariss 2026-12-25: phone hung whole after opening PDF. Root cause: renderTabs() unconditionally rebuilt the tab bar (textContent='' + append) on every MutationObserver fire, and that rebuild is itself a childList mutation -> observer re-fired forever, starving rendering/input. Fix: signature guard (no DOM/localStorage/scroll write when nothing changed), ignore own-tab mutations, coalesce observer work, circuit-breaker disconnects if it ever storms. v5.363 flexible divider:
   «عايز افتح pdf او ppt ومعاهو اي حاجة تاني تشريح اسئلة كل شي
    المهم حاتين سوا والمساحة صفر فراغات وصفر مساحة ضايعة»
   A «تقسيم» button in the PDF/PPT reader toolbar splits the screen into
   two panes with ZERO gaps: reader on one side, any APEX section on the
   other (anatomy / exams / flashcards / AI / notes / library / mind),
   a 6px draggable divider, ratio saved. Portrait phone = top/bottom,
   landscape/tablet/laptop = side by side. The second pane is the real
   APEX section in an iframe (same app, chrome hidden) — nothing leaves
   APEX, works offline from cache. */
(function () {
  'use strict';
  if (window.__apexSplit) return; window.__apexSplit = 1;
  if (window.top !== window.self) return; // never nest inside the split pane
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };
  /* v5.365: EVERYTHING in the second pane — every APEX route, not library only. */
  var TABS = [
    ['anatomy', 'التشريح', 'Anatomy'],
    ['exams', 'أسئلة', 'Exams'],
    ['flashcards', 'بطاقات', 'Cards'],
    ['ai', 'شرح', 'AI'],
    ['notes', 'ملاحظات', 'Notes'],
    ['mindstudio', 'خريطة', 'Mind'],
    ['library', 'مكتبة', 'Library'],
    ['home', 'اليوم', 'Today'],
    ['today', 'خطة اليوم', 'Day plan'],
    ['planner', 'المهام', 'Planner'],
    ['pomodoro', 'تركيز', 'Focus'],
    ['lectures', 'محاضرات', 'Lectures'],
    ['search', 'بحث', 'Search'],
    ['brain', 'الدماغ', 'Brain'],
    ['stats', 'إحصائيات', 'Stats'],
    ['audiolec', 'شرح صوتي', 'Audio lecture'],
    ['videotr', 'ترجمة فيديو', 'Video translate'],
    ['profile', 'حسابي', 'Profile'],
    ['social', 'اجتماعي', 'Social'],
    ['settings', 'إعدادات', 'Settings'],
    ['help', 'مساعدة', 'Help'],
    ['backup', 'نسخ احتياطي', 'Backup']
  ];
  var css = document.createElement('style'); css.id = 'apex-split-css';
  css.textContent = [
    /* v5.363: split owns the whole viewport — no app chrome, no side cards,
       no padding/margin anywhere around the two panes (zero wasted space). */
    'body.apex-split-on{overflow:hidden!important}',
    'body.apex-split-on #sidebar,body.apex-split-on #bottomnav,body.apex-split-on .crumbs,body.apex-split-on .page-head,body.apex-split-on .doc-side,body.apex-split-on #offline-indicator{display:none!important}',
    'body.apex-split-on #app{grid-template-columns:minmax(0,1fr)!important}',
    'body.apex-split-on #main{padding:0!important;margin:0!important;max-width:none!important;height:100dvh;overflow:hidden!important}',
    '.doc-split.apex-split{position:fixed!important;inset:0!important;z-index:2147483000;display:grid!important;gap:0!important;margin:0!important;padding:0!important;height:100dvh!important;width:100vw!important;background:var(--bg,#0b1220)}',
    '.doc-split.apex-split>*{min-width:0;min-height:0}',
    '.doc-split.apex-split .reader-card,.doc-split.apex-split .pdf-card,.doc-split.apex-split .ppt-card{padding:0!important;margin:0!important;border:0!important;border-radius:0!important;overflow:hidden;height:100%}',
    '.doc-split.apex-split .pdf-viewer,.doc-split.apex-split .ppt-viewer{height:100%!important;min-height:0!important;border-radius:0!important}',
    '.apex-split-pane{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;background:var(--bg,#0b1220)}',
    '.apex-split-head{display:flex;align-items:center;gap:2px;padding:2px 4px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;flex:0 0 auto;touch-action:pan-x;overscroll-behavior-x:contain}',
    '.apex-split-head button{flex:0 0 auto;min-height:40px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:700;white-space:nowrap;cursor:pointer}',
    '.apex-split-head button.on{background:var(--accent,#6d5cff);color:#fff}',
    '.apex-split-head .sp{flex:1 1 auto}',
    '.apex-split-frame{flex:1 1 auto;width:100%;border:0;margin:0;padding:0;display:block;min-height:0}',
    /* Flexible divider: slim visible bar, fat invisible grab zone, grip dots,
       highlights while dragging; iframes stop eating pointer events mid-drag. */
    '.apex-split-div{background:transparent;cursor:col-resize;touch-action:none;position:relative;z-index:2147483001}',
    '.apex-split-div::before{content:"";position:absolute;inset:0 -22px;touch-action:none;z-index:1}',
    '.apex-split-div::after{content:"⋮";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:22px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:var(--accent,#6d5cff);color:#fff;font-weight:900;opacity:.85;box-shadow:0 2px 10px rgba(0,0,0,.35)}',
    '@media (orientation:portrait){.apex-split-div{cursor:row-resize}.apex-split-div::before{inset:-16px 0}.apex-split-div::after{content:"⋯";width:44px;height:22px}}',
    'body.apex-split-dragging iframe{pointer-events:none!important}',
    'body.apex-split-dragging{user-select:none!important;-webkit-user-select:none!important}',
    '.apex-split-btn{font-weight:800!important}',
    /* Total space use in readers+players: file fills viewport, slim tabs on top,
       no sidebar/bottomnav/head/cards/padding around it. Back via tabs/+ . */
    'body:has(.doc-split) #sidebar,body:has(.doc-split) #bottomnav,body:has(.doc-split) .crumbs,body:has(.doc-split) .page-head,body:has(.doc-split) .doc-side,body:has(.doc-split) #offline-indicator{display:none!important}',
    'body:has(.doc-split) #app{grid-template-columns:minmax(0,1fr)!important}',
    'body:has(.doc-split) #main{padding:0!important;margin:0!important;max-width:none!important;height:100dvh;overflow:hidden!important}',
    '.doc-split{height:100dvh!important;margin:0!important;padding:0!important;gap:0!important}',
    /* v5.393 Fariss: top file-tabs bar removed from player/reader; bottom controls never clipped. */
    '.apex-file-tabs{display:none!important}',
    'body.apex-files-open .apex-file-tabs{display:flex!important;flex-direction:column;align-items:stretch;position:fixed;top:50px;right:8px;z-index:2147483003;width:min(320px,86vw);max-height:62dvh;overflow-y:auto;overflow-x:hidden;padding:8px;border:1px solid var(--border,#334155);border-radius:14px;background:var(--surface,#111827);box-shadow:0 14px 40px rgba(0,0,0,.4)}',
    'body.apex-files-open .apex-file-tab{max-width:none;min-height:44px;justify-content:space-between}',
    '.apex-files-btn{position:fixed;top:50px;right:8px;z-index:2147483002;width:34px;height:34px;min-height:34px;padding:0;border:0;border-radius:999px;background:rgba(10,15,30,.55);color:#fff;font-size:.95rem;line-height:1;cursor:pointer;backdrop-filter:blur(4px);box-shadow:0 2px 10px rgba(0,0,0,.35)}',
    'body.apex-files-open .apex-files-btn{top:8px;right:50px}',
    '.doc-split .vp-card{display:flex!important;flex-direction:column;height:100%;min-height:0;overflow:hidden}',
    '.doc-split .vp-stage{flex:1 1 auto;height:auto!important;min-height:0!important}',
    '.doc-split .vt-lib{flex:0 1 auto;max-height:min(38dvh,340px);overflow-y:auto;overflow-x:hidden;padding-bottom:calc(10px + env(safe-area-inset-bottom))!important}',
    '.doc-split .vp-controls{padding-bottom:calc(6px + env(safe-area-inset-bottom))}',
    'body:has(.doc-split) .zb-fab,body:has(.doc-split) #zb-boot-fab{bottom:calc(64px + env(safe-area-inset-bottom))!important}',
    '.doc-split>*{min-width:0;min-height:0;height:100%;overflow:auto}',
    '.doc-split .reader-card,.doc-split .pdf-card,.doc-split .ppt-card,.doc-split .vp-card{padding:0!important;margin:0!important;border:0!important;border-radius:0!important;height:100%}',
    '.doc-split .pdf-viewer,.doc-split .ppt-viewer{height:100%!important;min-height:0!important;border-radius:0!important}',
    /* File tabs bar above the reader: open files as tabs, switch/close/+ */
    '/* Bar from scratch, READERS + PLAYERS (PDF/PPT/audio/video/image): text-only file tabs, underline active, no boxes/buttons. */',
    '.apex-file-tabs{display:flex;gap:18px;align-items:flex-end;overflow-x:auto;scrollbar-width:none;padding:2px 6px 0;margin:0;border-bottom:1px solid var(--border,#334155)}',
    '.apex-file-tab{display:flex;align-items:center;gap:5px;max-width:200px;min-height:34px;padding:0 2px;border:0;border-bottom:3px solid transparent;background:transparent;color:inherit;font:inherit;font-weight:600;opacity:.55;cursor:pointer;white-space:nowrap}',
    '.apex-file-tab.on{opacity:1;font-weight:800;border-bottom-color:var(--accent,#6d5cff)}',
    '.apex-file-tab .t{overflow:hidden;text-overflow:ellipsis}',
    '.apex-file-tab .x{display:none;flex:0 0 auto;font-size:.8em;opacity:.6}',
    '.apex-file-tab.on .x{display:block}',
    '.apex-file-tabs .add{flex:0 0 auto;min-height:34px;padding:0 4px;border:0;background:transparent;color:inherit;font-size:1.15rem;opacity:.55;cursor:pointer}',
    /* Fariss v5.370: top bar must NOT appear/disappear on its own. It is
       shown/hidden ONLY by an explicit tap on the divider grip and then
       stays exactly as left (no timer, no drag-end toggle). The bar lives
       INSIDE the second pane (absolute within it): it never stretches
       over the original half, in landscape or portrait, at any ratio. */
    '.doc-split.apex-split .apb-row,.doc-split.apex-split .pdf-bar,.doc-split.apex-split .ppt-row{display:none!important}',
    '.doc-split.apex-split .apex-split-head{display:none!important}',
    'body.apex-split-controls .doc-split.apex-split .apex-split-head{display:flex!important;position:absolute;top:0;left:0;right:0;z-index:5;background:var(--surface,#111827);box-shadow:0 4px 18px rgba(0,0,0,.35);min-height:44px}',
    'body.apex-split-controls .doc-split.apex-split .apb-row,body.apex-split-controls .doc-split.apex-split .pdf-bar,body.apex-split-controls .doc-split.apex-split .ppt-row{display:flex!important;position:fixed;bottom:0;inset-inline:0;z-index:2147483001;background:var(--surface,#111827);box-shadow:0 -4px 18px rgba(0,0,0,.35);overflow-x:auto}',
    /* v5.365: small back button, physical top-right, readers+players+split */
    '.apex-back-btn{position:fixed;top:8px;right:8px;z-index:2147483002;width:34px;height:34px;min-height:34px;padding:0;border:0;border-radius:999px;background:rgba(10,15,30,.55);color:#fff;font-size:1.05rem;font-weight:900;line-height:1;cursor:pointer;backdrop-filter:blur(4px);box-shadow:0 2px 10px rgba(0,0,0,.35)}',
    /* split entry for players without a toolbar row: small, bottom-left */
    '.apex-split-fab{position:fixed;left:8px;bottom:8px;z-index:2147483001;min-height:34px;padding:0 12px;border:0;border-radius:999px;background:rgba(10,15,30,.55);color:#fff;font:inherit;font-weight:800;cursor:pointer;backdrop-filter:blur(4px)}',
    '.doc-split.apex-split .apex-split-fab{display:none!important}',
    /* v5.365: fullscreen of a part stays INSIDE its own pane bounds */
    '.apex-pane-full{position:fixed!important;margin:0!important;border:0!important;border-radius:0!important;z-index:2147483001!important;background:#000;overflow:hidden}',
    '.apex-pane-full video,.apex-pane-full .vp-video{width:100%!important;height:100%!important;max-height:none!important;object-fit:contain}',
    /* v5.375 Fariss: عند ملء الشاشة يختفي كل شيء، زر واحد يرجع الأزرار بس.
       Clean fullscreen: every bar/button/floater hidden, content alone fills
       the screen; the single .apex-fs-restore button brings them back. */
    'body.apex-fs-clean .pdf-bar,body.apex-fs-clean .apb-row,body.apex-fs-clean .ppt-row,body.apex-fs-clean .apex-file-tabs,body.apex-fs-clean .apex-split-head,body.apex-fs-clean .apex-split-div,body.apex-fs-clean .apex-split-btn,body.apex-fs-clean .apex-split-fab,body.apex-fs-clean .apex-back-btn,body.apex-fs-clean .apex-files-btn,body.apex-fs-clean #sidebar,body.apex-fs-clean #bottomnav,body.apex-fs-clean .page-head,body.apex-fs-clean .crumbs,body.apex-fs-clean .doc-side,body.apex-fs-clean #offline-indicator,body.apex-fs-clean #apex-ai-fab,body.apex-fs-clean #zb-boot-fab,body.apex-fs-clean .zb-fab,body.apex-fs-clean .fp-root,body.apex-fs-clean #apex233-btn,body.apex-fs-clean #apex-autosave-pill,body.apex-fs-clean .vp-controls,body.apex-fs-clean .vp-title,body.apex-fs-clean .lw-bar,body.apex-fs-clean .lw-bartog,body.apex-fs-clean .pdf-hlbar,body.apex-fs-clean .axo-bar,body.apex-fs-clean .rd-float,body.apex-fs-clean .ppt-thumbs,body.apex-fs-clean .apex-mindstudio-bar,body.apex-fs-clean .vt-bar,body.apex-fs-clean .vt-head,body.apex-fs-clean #amr-fab{display:none!important}',
    'body.apex-fs-clean .doc-split{height:100dvh!important}',
    '.apex-fs-restore{position:fixed;top:8px;right:8px;z-index:2147483647;width:38px;height:38px;min-height:38px;padding:0;border:0;border-radius:999px;background:rgba(10,15,30,.45);color:#fff;font-size:1.05rem;font-weight:900;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35);opacity:.75}',
    '.apex-fs-restore:active,.apex-fs-restore:focus-visible{opacity:1}'
  ].join('\n');
  document.head.appendChild(css);

  function ratio() {
    var v = parseFloat(localStorage.getItem('apex-split-ratio') || '0.5');
    return isFinite(v) ? Math.min(0.9, Math.max(0.1, v)) : 0.5;
  }
  function layout(split) {
    var r = ratio(), portrait = window.innerHeight > window.innerWidth;
    if (portrait) {
      split.style.gridTemplateColumns = '100%';
      split.style.gridTemplateRows = 'minmax(0,' + r + 'fr) 8px minmax(0,' + (1 - r) + 'fr)';
    } else {
      split.style.gridTemplateRows = '100%';
      split.style.gridTemplateColumns = 'minmax(0,' + r + 'fr) 8px minmax(0,' + (1 - r) + 'fr)';
    }
  }
  function paneSrc(route) {
    return location.pathname + '?apexsplit=1#/' + route;
  }
  function stripChrome(frame) {
    try {
      var d = frame.contentDocument; if (!d || !d.head) return;
      var s = d.createElement('style');
      s.textContent = '#sidebar,.sidebar,#bottomnav,.bottom-nav,#topbar,.topbar,header.app-head{display:none!important}' +
        '#main{padding:0!important;margin:0!important;max-width:none!important}' +
        'body{padding:0!important;margin:0!important}';
      d.head.appendChild(s);
      /* fullscreen asked inside the second pane goes to the whole split
         container in the parent, so the first half is never covered */
      var w = frame.contentWindow;
      if (w && w.Element && !w.Element.prototype.requestFullscreen.__apexGuarded) {
        var native = w.Element.prototype.requestFullscreen;
        var wrapped = function () {
          var split = document.querySelector('.doc-split.apex-split');
          if (split) return enterPaneFull(frame);
          return native.apply(this, arguments);
        };
        wrapped.__apexGuarded = 1;
        w.Element.prototype.requestFullscreen = wrapped;
      }
    } catch (e) { /* same-origin; ignore transient */ }
  }
  /* v5.365 fullscreen isolation: a reader/player asking for fullscreen
     inside split must NOT swallow the other half. Redirect the request to
     the whole split container: both halves stay, ratio untouched. Outside
     split, native behaviour is unchanged. */
  var paneFullEl = null;
  function paneRectFor(el) {
    var split = document.querySelector('.doc-split.apex-split');
    if (!split) return null;
    var rect = split.getBoundingClientRect(), r = ratio();
    var portrait = window.innerHeight > window.innerWidth;
    var inSecond = !!el.closest('.apex-split-pane');
    if (portrait) {
      var h1 = rect.height * r;
      return inSecond ? { left: rect.left, top: rect.top + h1 + 8, width: rect.width, height: rect.height - h1 - 8 }
                      : { left: rect.left, top: rect.top, width: rect.width, height: h1 };
    }
    var w1 = rect.width * r;
    return inSecond ? { left: rect.left + w1 + 8, top: rect.top, width: rect.width - w1 - 8, height: rect.height }
                    : { left: rect.left, top: rect.top, width: w1, height: rect.height };
  }
  function paintPaneFull() {
    if (!paneFullEl || !paneFullEl.isConnected) { paneFullEl = null; return; }
    var b = paneRectFor(paneFullEl); if (!b) { exitPaneFull(); return; }
    paneFullEl.style.left = b.left + 'px'; paneFullEl.style.top = b.top + 'px';
    paneFullEl.style.width = b.width + 'px'; paneFullEl.style.height = b.height + 'px';
    paneFullEl.style.maxWidth = 'none'; paneFullEl.style.maxHeight = 'none';
  }
  function exitPaneFull() {
    if (!paneFullEl) return;
    paneFullEl.classList.remove('apex-pane-full');
    var prev = paneFullEl.__apexPrevSize || {};
    ['left','top','width','height','maxWidth','maxHeight'].forEach(function (k) { paneFullEl.style[k] = prev[k] || ''; });
    paneFullEl = null;
    syncFsClean();
    window.dispatchEvent(new Event('resize'));
  }
  function enterPaneFull(el) {
    if (paneFullEl === el) { exitPaneFull(); return Promise.resolve(); } /* toggle off */
    exitPaneFull();
    paneFullEl = el;
    el.__apexPrevSize = { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height, maxWidth: el.style.maxWidth, maxHeight: el.style.maxHeight };
    el.classList.add('apex-pane-full'); paintPaneFull();
    fsCleanWanted = true; syncFsClean();
    window.dispatchEvent(new Event('resize'));
    return Promise.resolve();
  }
  (function guardFullscreen() {
    var proto = window.Element && Element.prototype; if (!proto) return;
    ['requestFullscreen', 'webkitRequestFullscreen'].forEach(function (name) {
      var native = proto[name]; if (!native || native.__apexGuarded) return;
      var wrapped = function () {
        var split = document.querySelector('.doc-split.apex-split');
        if (split && this !== split && split.contains(this)) return enterPaneFull(this);
        return native.apply(this, arguments);
      };
      wrapped.__apexGuarded = 1; proto[name] = wrapped;
    });
  })();
  /* v5.375 Fariss: fullscreen clean mode. Entering ANY fullscreen (native,
     split pane-full, lecture lw-full) hides EVERYTHING — toolbars, file
     tabs, split head/divider, back button, Zolai/floaters, video controls —
     leaving the content alone plus ONE small button. That button brings the
     buttons back (still fullscreen); tapping it again hides them again.
     Leaving fullscreen removes the button and restores everything. */
  var fsCleanWanted = true, fsRestoreBtn = null, fsWasActive = false;
  function fsHost() {
    if (document.fullscreenElement) return document.fullscreenElement;
    if (paneFullEl) return (paneFullEl.tagName === 'IFRAME' || paneFullEl.tagName === 'VIDEO') ? document.body : paneFullEl;
    var lw = document.querySelector('.lw-full');
    return lw || null;
  }
  function syncFsClean() {
    var host = fsHost();
    if (!host) {
      fsWasActive = false;
      document.body.classList.remove('apex-fs-clean');
      if (fsRestoreBtn) { fsRestoreBtn.remove(); fsRestoreBtn = null; }
      return;
    }
    if (!fsWasActive) { fsWasActive = true; fsCleanWanted = true; }
    document.body.classList.toggle('apex-fs-clean', fsCleanWanted);
    if (!fsRestoreBtn) {
      fsRestoreBtn = document.createElement('button');
      fsRestoreBtn.type = 'button';
      fsRestoreBtn.className = 'apex-fs-restore';
      fsRestoreBtn.onclick = function (ev) {
        ev.stopPropagation();
        fsCleanWanted = !fsCleanWanted;
        syncFsClean();
        window.dispatchEvent(new Event('resize'));
      };
    }
    fsRestoreBtn.textContent = fsCleanWanted ? '☰' : '⌄';
    fsRestoreBtn.title = fsCleanWanted ? L('إظهار الأزرار', 'Show buttons') : L('إخفاء الأزرار', 'Hide buttons');
    fsRestoreBtn.setAttribute('aria-label', fsRestoreBtn.title);
    fsRestoreBtn.setAttribute('aria-pressed', fsCleanWanted ? 'false' : 'true');
    /* the button must live INSIDE the fullscreen element or the browser
       will not render it at all */
    if (fsRestoreBtn.parentElement !== host) host.appendChild(fsRestoreBtn);
  }
  document.addEventListener('fullscreenchange', function () {
    if (document.fullscreenElement) fsCleanWanted = true;
    syncFsClean();
  });
  /* v5.370: NO auto-hide. The old 4s timer made the top bar appear then
     vanish by itself (Fariss: «الشريط بظهر وبحتفي الفوق»). Showing and
     hiding are explicit user actions only. */
  function showControls() {
    document.body.classList.add('apex-split-controls');
  }
  function hideControls() {
    document.body.classList.remove('apex-split-controls');
  }
  function toggleControls() {
    if (document.body.classList.contains('apex-split-controls')) hideControls();
    else showControls();
  }
  /* v5.365: small back button top-right. Split open -> close split first;
     otherwise leave the reader/player back to the library. Created once,
     removed when no reader/player is on screen (no mutation loop). */
  function ensureBack() {
    var has = !!document.querySelector('.doc-split');
    var btn = document.body.querySelector('.apex-back-btn');
    var fbtn = document.body.querySelector('.apex-files-btn');
    if (!has) { if (btn) btn.remove(); if (fbtn) fbtn.remove(); document.body.classList.remove('apex-files-open'); return; }
    if (!fbtn) {
      fbtn = document.createElement('button'); fbtn.type = 'button';
      fbtn.className = 'apex-files-btn'; fbtn.textContent = '🗂';
      fbtn.title = L('الملفات المفتوحة', 'Open files'); fbtn.setAttribute('aria-label', fbtn.title);
      fbtn.setAttribute('aria-expanded', 'false');
      fbtn.onclick = function () {
        var openNow = document.body.classList.toggle('apex-files-open');
        fbtn.setAttribute('aria-expanded', String(openNow));
      };
      document.body.appendChild(fbtn);
    }
    if (btn) return;
    btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'apex-back-btn'; btn.textContent = '›';
    btn.title = L('رجوع', 'Back'); btn.setAttribute('aria-label', btn.title);
    btn.onclick = function () {
      var split = document.querySelector('.doc-split.apex-split');
      if (paneFullEl) { exitPaneFull(); return; }
      if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
      if (split) close(split);
      else location.hash = '#/library';
    };
    document.body.appendChild(btn);
  }
  function close(split) {
    exitPaneFull();
    var pane = split.querySelector('.apex-split-pane');
    var div = split.querySelector('.apex-split-div');
    if (pane) pane.remove(); if (div) div.remove();
    split.classList.remove('apex-split');
    split.style.gridTemplateColumns = ''; split.style.gridTemplateRows = '';
    document.body.classList.remove('apex-split-on');
    document.body.classList.remove('apex-split-controls');
    window.dispatchEvent(new Event('resize'));
  }
  function open(split) {
    if (split.querySelector('.apex-split-pane')) { close(split); return; }
    var pane = document.createElement('section'); pane.className = 'apex-split-pane';
    pane.setAttribute('aria-label', L('النصف الثاني', 'Second pane'));
    var head = document.createElement('div'); head.className = 'apex-split-head';
    var frame = document.createElement('iframe'); frame.className = 'apex-split-frame';
    frame.title = L('قسم APEX الثاني', 'Second APEX section');
    frame.addEventListener('load', function () { stripChrome(frame); });
    var saved = localStorage.getItem('apex-split-tab') || 'anatomy';
    TABS.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button';
      b.textContent = L(t[1], t[2]); b.dataset.route = t[0];
      if (t[0] === saved) b.classList.add('on');
      b.onclick = function () {
        head.querySelectorAll('button[data-route]').forEach(function (x) { x.classList.toggle('on', x === b); });
        localStorage.setItem('apex-split-tab', t[0]);
        frame.src = paneSrc(t[0]);
      };
      head.appendChild(b);
    });
    var sp = document.createElement('span'); sp.className = 'sp'; head.appendChild(sp);
    var swap = document.createElement('button'); swap.type = 'button';
    swap.textContent = '⇄'; swap.title = L('تبديل الجهتين', 'Swap sides');
    swap.setAttribute('aria-label', swap.title);
    swap.onclick = function () {
      localStorage.setItem('apex-split-ratio', String(1 - ratio())); layout(split);
      window.dispatchEvent(new Event('resize'));
    };
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕';
    x.title = L('إغلاق التقسيم', 'Close split'); x.setAttribute('aria-label', x.title);
    x.onclick = function () { close(split); };
    head.append(swap, x);
    frame.src = paneSrc(TABS.some(function (t) { return t[0] === saved; }) ? saved : 'anatomy');
    pane.append(head, frame);
    var div = document.createElement('div'); div.className = 'apex-split-div';
    div.setAttribute('role', 'separator');
    div.setAttribute('aria-label', L('اسحب لتغيير حجم النصفين', 'Drag to resize panes'));
    var dragMoved = false;
    var drag = function (e) {
      dragMoved = false;
      e.preventDefault();
      var rect = split.getBoundingClientRect();
      var portrait = window.innerHeight > window.innerWidth;
      document.body.classList.add('apex-split-dragging');
      try { div.setPointerCapture(e.pointerId); } catch (err) { /* older engines */ }
      var raf = 0, last = null;
      var apply = function () {
        raf = 0; if (!last) return;
        var r = portrait ? (last.clientY - rect.top) / rect.height
                         : (last.clientX - rect.left) / rect.width;
        localStorage.setItem('apex-split-ratio', String(Math.min(0.9, Math.max(0.1, r))));
        layout(split);
      };
      var move = function (ev) { if (Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) > 6) dragMoved = true; last = ev; if (!raf) raf = requestAnimationFrame(apply); };
      var up = function () {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        document.body.classList.remove('apex-split-dragging');
        window.dispatchEvent(new Event('resize'));
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    };
    div.addEventListener('pointerdown', drag);
    var tapTimer = 0;
    div.addEventListener('click', function () {
      /* a divider DRAG ends with a click event too — that click must never
         toggle the top bar (it made the bar flicker after every resize) */
      if (dragMoved) { dragMoved = false; clearTimeout(tapTimer); return; }
      clearTimeout(tapTimer);
      tapTimer = setTimeout(toggleControls, 280);
    });
    div.addEventListener('dblclick', function () {
      clearTimeout(tapTimer);
      localStorage.setItem('apex-split-ratio', '0.5'); layout(split);
      window.dispatchEvent(new Event('resize'));
    });
    split.append(div, pane);
    split.classList.add('apex-split');
    document.body.classList.add('apex-split-on');
    layout(split);
    showControls(); /* section tabs visible on open and STAY until Fariss taps the grip to hide them */
    window.dispatchEvent(new Event('resize'));
  }

  /* ---- file tabs ---- */
  function openFiles() {
    try { return JSON.parse(localStorage.getItem('apex-open-files') || '[]'); }
    catch (e) { return []; }
  }
  function saveFiles(list) {
    localStorage.setItem('apex-open-files', JSON.stringify(list.slice(-12)));
  }
  function docId() {
    var m = location.hash.match(/library\/doc\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function renderTabs(split) {
    var id = docId(); if (!id) return;
    var titleEl = document.querySelector('.page-head h1');
    var title = titleEl ? titleEl.textContent.trim() : id;
    var list = openFiles().filter(function (f) { return f && f.id; });
    var cur = list.find(function (f) { return f.id === id; });
    var changed = false;
    if (cur) { if (cur.title !== title) { cur.title = title; changed = true; } }
    else { list.push({ id: id, title: title }); changed = true; }
    if (list.length > 12) { list = list.slice(-12); changed = true; }
    if (changed) saveFiles(list);
    var sig = id + '|' + list.map(function (f) { return f.id + ':' + (f.title || ''); }).join('|');
    var bar = split.parentElement.querySelector(':scope > .apex-file-tabs');
    if (bar && bar.dataset.sig === sig) return; /* v5.364: no rebuild = no mutation loop */
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'apex-file-tabs';
      bar.setAttribute('role', 'tablist');
      bar.setAttribute('aria-label', L('الملفات المفتوحة', 'Open files'));
      split.parentElement.insertBefore(bar, split);
    }
    bar.dataset.sig = sig;
    bar.textContent = '';
    list.forEach(function (f) {
      var tab = document.createElement('button'); tab.type = 'button';
      tab.className = 'apex-file-tab' + (f.id === id ? ' on' : '');
      tab.setAttribute('role', 'tab');
      var t = document.createElement('span'); t.className = 't'; t.textContent = f.title || f.id;
      var x = document.createElement('span'); x.className = 'x'; x.textContent = '✕';
      x.title = L('إغلاق التبويب', 'Close tab');
      x.onclick = function (ev) {
        ev.stopPropagation();
        var rest = openFiles().filter(function (y) { return y.id !== f.id; });
        saveFiles(rest);
        if (f.id === id) {
          location.hash = rest.length ? '#/library/doc/' + encodeURIComponent(rest[rest.length - 1].id) : '#/library';
        } else renderTabs(split);
      };
      tab.append(t, x);
      tab.onclick = function () {
        document.body.classList.remove('apex-files-open');
        if (f.id !== id) location.hash = '#/library/doc/' + encodeURIComponent(f.id);
      };
      bar.appendChild(tab);
    });
    var add = document.createElement('button'); add.type = 'button';
    add.className = 'add'; add.textContent = '+';
    add.title = L('فتح ملف من المكتبة', 'Open a file from library');
    add.setAttribute('aria-label', add.title);
    add.onclick = function () { document.body.classList.remove('apex-files-open'); location.hash = '#/library'; };
    bar.appendChild(add);
    var on = bar.querySelector('.apex-file-tab.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function inject() {
    /* v5.385: never let reader/split state lock scrolling on other screens */
    if (!document.querySelector('.doc-split.apex-split')) {
      document.body.classList.remove('apex-split-on','apex-split-controls','apex-split-dragging');
    }
    ensureBack();
    syncFsClean();
    document.querySelectorAll('.doc-split').forEach(function (split) {
      renderTabs(split); /* readers + players */
      /* v5.365: split in EVERY reader+player (PDF/PPT/audio/video/image),
         not library documents only */
      if (split.querySelector('.apex-split-btn,.apex-split-fab')) return;
      var row = split.querySelector('.apb-row,.pdf-bar,.ppt-row');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = row ? 'btn ghost sm apex-split-btn' : 'apex-split-fab';
      b.textContent = '⿻ ' + L('تقسيم', 'Split');
      b.title = L('شاشة مقسومة: الملف مع التشريح أو الأسئلة أو أي قسم، صفر فراغات',
                  'Split screen: file plus anatomy, exams or any section, zero gaps');
      b.setAttribute('aria-label', b.title);
      b.onclick = function () { open(split); };
      (row || split).appendChild(b);
    });
  }
  var moQueued = false, moFires = [], moDead = false;
  var mo = new MutationObserver(function (muts) {
    if (moDead) return;
    var relevant = false;
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target;
      if (!(t && t.closest && t.closest('.apex-file-tabs,.apex-back-btn,.apex-files-btn,.apex-split-fab,.apex-fs-restore'))) { relevant = true; break; }
    }
    if (!relevant || moQueued) return;
    var now = Date.now();
    moFires = moFires.filter(function (x) { return now - x < 1000; });
    moFires.push(now);
    if (moFires.length > 60) { moDead = true; mo.disconnect(); return; } /* frozen phone never again */
    moQueued = true;
    requestAnimationFrame(function () { moQueued = false; inject(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', function () {
    document.querySelectorAll('.doc-split.apex-split').forEach(layout);
    paintPaneFull();
  });
  addEventListener('orientationchange', function () {
    setTimeout(function () {
      document.querySelectorAll('.doc-split.apex-split').forEach(layout);
      paintPaneFull();
    }, 60);
  });
  addEventListener('hashchange', function () {
    if (!document.querySelector('.doc-split.apex-split')) document.body.classList.remove('apex-split-on');
    inject();
  });
  inject();
  window.ApexSplit = { open: open, close: close, exitPaneFull: exitPaneFull, paneRectFor: paneRectFor, syncFsClean: syncFsClean };
})();
