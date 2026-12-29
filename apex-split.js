/* APEX 27 — Split screen + player chrome (v5.414 Fariss split/players round).
   Root cause of the reported round: v5.402's file-only reader dropped the
   .doc-split wrapper, so every rule keyed on it died at once — back/files
   buttons, split button inside players, sidebar/bottomnav hiding, full
   height stage (video ended at 289/844px, huge wasted space). The wrapper
   is back in viewDoc; this module owns:
   - ONE layout rule for every screen, split or not (v5.417, Fariss's
     repeated «مساحة ضايعة تحت»): content fills its actual container
     (flex/grid 1fr, min-height:0), never viewport-minus-a-guess
     (calc(100dvh - 104/118/150/190/230px) viewer heights and 60–96px
     #main bottom padding were the dead strip under pages, players and
     slides; a hidden bottom bar must not leave its grid row behind).
     Guarded by tests/no-wasted-space-v5417.test.mjs (max gap 8px);
   - split that SURVIVES player presses and first-pane navigation (state in
     sessionStorage, auto-restored beside the new screen; only an explicit
     close — ✕, back button, back gesture, split toggle — ends it);
   - first pane wrapped in .apex-split-first (transform = containing block)
     so fixed/absolute section chrome (anatomy .an inset:0, chat page,
     player bars) is confined to its pane and can never cover the other;
   - fullscreen inside split = pane-full inside the exact pane rect, the
     other pane + divider stay visible, one restore button for the bars;
   - flexible divider (fat grab zone, keyboard arrows, dblclick half,
     ratio saved per orientation), swap sides for real;
   - player chrome top-right: back (previous file, named), open files,
     bar toggle that brings the title/menu bar back in every player;
   - phone back gesture: Muse panel, pane-full, files/bar, split close in
     stack order via history guards; navigation itself untouched;
   - no mutation storm: own-chrome mutations ignored, circuit breaker
     cools down and re-arms (never dies forever), second-pane iframe src
     deferred past first paint.
   Earlier Fariss rules kept: zero gaps, section tabs only over the second
   pane, no auto-hide timers, fullscreen clean = one button (native). */
(function () {
  'use strict';
  if (window.__apexSplit) return; window.__apexSplit = 1;
  if (window.top !== window.self) return; // never nest inside the split pane
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };
  var TABS = [
    ['anatomy', 'التشريح', 'Anatomy'], ['exams', 'أسئلة', 'Exams'],
    ['flashcards', 'بطاقات', 'Cards'], ['ai', 'شرح', 'AI'],
    ['notes', 'ملاحظات', 'Notes'], ['mindstudio', 'خريطة', 'Mind'],
    ['library', 'مكتبة', 'Library'], ['home', 'اليوم', 'Today'],
    ['today', 'خطة اليوم', 'Day plan'], ['planner', 'المهام', 'Planner'],
    ['pomodoro', 'تركيز', 'Focus'], ['lectures', 'محاضرات', 'Lectures'],
    ['search', 'بحث', 'Search'], ['brain', 'الدماغ', 'Brain'],
    ['stats', 'إحصائيات', 'Stats'], ['audiolec', 'شرح صوتي', 'Audio lecture'],
    ['videotr', 'ترجمة فيديو', 'Video translate'], ['profile', 'حسابي', 'Profile'],
    ['social', 'اجتماعي', 'Social'], ['settings', 'إعدادات', 'Settings'],
    ['help', 'مساعدة', 'Help'], ['backup', 'نسخ احتياطي', 'Backup']
  ];
  var css = document.createElement('style'); css.id = 'apex-split-css';
  css.textContent = [
    /* ---- ONE layout rule (see header): fill the container, no guessed
       reserves. Specificity is deliberately html+body+class: legacy
       calc(100dvh - Npx) rules live in <style> blocks in <body>, AFTER
       this head stylesheet, so equal specificity loses to them. ---- */
    'html body:not(.focus-mode):not(.apex-mindstudio-open) #main{padding-bottom:16px!important;scroll-padding-bottom:16px}',
    /* ---- player/reader owns the whole viewport: no sidebar, no bottom
       bar, no extra title row, no floaters, zero wasted space ---- */
    'html body:has(.doc-split) .apex-split-open{display:none!important}',
    '.apex-section-bar{display:flex;align-items:center;gap:8px;padding:6px 8px;flex:none}',
    '.apex-player-topbar{display:flex;align-items:center;gap:6px;padding:4px 8px;flex:none;background:var(--surface,#111827);border-bottom:1px solid var(--border,#334155)}',
    'html body:has(.doc-split) #sidebar,body:has(.doc-split) #bottomnav,body:has(.doc-split) .crumbs,body:has(.doc-split) .page-head,body:has(.doc-split) .doc-side,body:has(.doc-split) #offline-indicator,body:has(.doc-split) #apex-ai-fab,body:has(.doc-split) #apex233-btn,body:has(.doc-split) #amr-fab{display:none!important}',
    'html body:has(.doc-split) #app{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}',
    'html body:has(.doc-split) #app #main,html body.apex-split-on #app #main{padding:0!important;margin:0!important;max-width:none!important;height:100%;overflow:hidden!important}',
    'html body:has(.doc-split) #view{padding:0!important;margin:0!important;max-width:none!important;height:100%;display:flex;flex-direction:column}',
    '.doc-split{height:100%!important;margin:0!important;padding:0!important;gap:0!important}',
    'html body .doc-split{flex:1 1 auto;min-height:0;height:auto!important}',
    '.doc-split>*{min-width:0;min-height:0;height:100%}',
    '.doc-split .reader-card,.doc-split .pdf-card,.doc-split .ppt-card,.doc-split .vp-card{padding:0!important;margin:0!important;border:0!important;border-radius:0!important;height:100%;overflow:hidden}',
    'html body .doc-split .reader-card,html body .doc-split .pdf-card,html body .doc-split .ppt-card,html body .doc-split .vp-card{display:flex!important;flex-direction:column;min-height:0}',
    '.doc-split .reader-card{display:flex;flex-direction:column}',
    '.doc-split .reader-card .doc-body{flex:1 1 auto;min-height:0;overflow:auto}',
    'html body .doc-split .reader-card .doc-body{max-height:none!important}',
    'html body .doc-split .reader-card>input[type="range"]{flex:0 0 auto;margin-top:auto;margin-bottom:calc(18px + env(safe-area-inset-bottom));margin-inline:16px;width:calc(100% - 32px)!important}',
    '.doc-split .pdf-viewer,.doc-split .ppt-viewer{height:100%!important;min-height:0!important;border-radius:0!important}',
    'html body .doc-split .pdf-viewer,html body .doc-split .ppt-viewer{flex:1 1 auto;height:auto!important;min-height:0!important;max-height:none!important}',
    'html body .doc-split .pdf-body,html body .doc-split .ppt-body{flex:1 1 auto;min-height:0}',
    '.doc-split .vp-card{display:flex!important;flex-direction:column;min-height:0}',
    '.doc-split .vp-stage{flex:1 1 auto;height:auto!important;min-height:0!important;max-height:none!important;margin-inline:auto;border-radius:0}',
    '.doc-split .vp-video{max-height:none!important}',
    '.doc-split .vt-lib{flex:0 1 auto;max-height:min(38dvh,340px);overflow-y:auto;overflow-x:hidden;padding-bottom:calc(10px + env(safe-area-inset-bottom))!important}',
    '.doc-split .vp-controls{padding-bottom:calc(6px + env(safe-area-inset-bottom))}',
    '.vp-controls .apex-split-btn{color:#fff;background:transparent;border:0;min-width:40px;height:40px;border-radius:10px;font:inherit;font-size:.85rem;font-weight:800;padding:0 6px;cursor:pointer;white-space:nowrap}',
    /* extra top title/menu bar: hidden until the small top-right bar
       button brings it back (overlay, file stays full underneath) */
    'html body:has(.doc-split) .doc-head{display:none!important}',
    'html body.apex-player-bar .doc-head{display:flex!important;position:static;margin:0!important;min-height:52px;padding:6px 10px;background:var(--surface,#111827)}',
    /* player chrome cluster, physical top-right, small, never a bar */
    '.apex-player-chrome{display:inline-flex;gap:6px;direction:ltr;flex:none;margin-inline-start:auto}',
    '.apex-player-chrome button{width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;padding:0;border:0;border-radius:999px;background:rgba(10,15,30,.55);color:#fff;font-size:.95rem;font-weight:900;line-height:1;cursor:pointer;backdrop-filter:blur(4px);box-shadow:0 2px 10px rgba(0,0,0,.35)}',
    '.apex-player-chrome button[aria-expanded="true"]{background:var(--accent,#6d5cff)}',
    '.apex-file-tabs{display:none!important}',
    'body.apex-files-open .apex-file-tabs{display:flex!important;flex-direction:column;align-items:stretch;position:fixed;top:50px;right:8px;z-index:2147483003;width:min(320px,86vw);max-height:62dvh;overflow-y:auto;overflow-x:hidden;padding:8px;border:1px solid var(--border,#334155);border-radius:14px;background:var(--surface,#111827);box-shadow:0 14px 40px rgba(0,0,0,.4)}',
    'body.apex-files-open .apex-file-tab{max-width:none;min-height:44px;justify-content:space-between}',
    '.apex-file-tab{display:flex;align-items:center;gap:5px;max-width:200px;min-height:34px;padding:0 2px;border:0;border-bottom:3px solid transparent;background:transparent;color:inherit;font:inherit;font-weight:600;opacity:.55;cursor:pointer;white-space:nowrap}',
    '.apex-file-tab.on{opacity:1;font-weight:800;border-bottom-color:var(--accent,#6d5cff)}',
    '.apex-file-tab .t{overflow:hidden;text-overflow:ellipsis}',
    '.apex-file-tab .x{display:none;flex:0 0 auto;font-size:.8em;opacity:.6}',
    '.apex-file-tab.on .x{display:block}',
    '.apex-file-tabs .add{flex:0 0 auto;min-height:34px;padding:0 4px;border:0;background:transparent;color:inherit;font-size:1.15rem;opacity:.55;cursor:pointer}',
    '.apex-split-fab{position:static;min-height:40px;padding:0 12px;border:1px solid var(--border,#334155);border-radius:10px;background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer}',
    'body.apex-split-on .apex-split-fab{display:none!important}',
    /* ---- split ---- */
    'body.apex-split-on{overflow:hidden!important}',
    'body.apex-split-on #sidebar,body.apex-split-on #bottomnav,body.apex-split-on .crumbs,body.apex-split-on .page-head,body.apex-split-on .doc-side,body.apex-split-on #offline-indicator,body.apex-split-on #apex-ai-fab,body.apex-split-on #apex233-btn,body.apex-split-on #amr-fab{display:none!important}',
    'body.apex-split-on #app{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}',
    'body.apex-split-on #main{padding:0!important;margin:0!important;max-width:none!important;height:100%;overflow:hidden!important}',
    '.doc-split.apex-split{position:fixed!important;inset:0!important;z-index:2147483000;display:grid!important;gap:0!important;margin:0!important;padding:0!important;height:100dvh!important;width:100vw!important;background:var(--bg,#0b1220)}',
    '.doc-split.apex-split>*{min-width:0;min-height:0;height:100%}',
    /* transform makes this the containing block for fixed/absolute
       descendants: anatomy stage, chat page and player bars stay inside */
    '.apex-split-first{position:relative;transform:translateZ(0);overflow:hidden;min-width:0;min-height:0;height:100%;background:var(--bg,#0b1220)}',
    '.apex-split-first>*{height:100%;min-height:0}',
    '.apex-split-first .an-root{height:100%!important}',
    /* section page in the first pane: a normal scrollable page at natural
       heights (every child forced to height:100% made the hero alone fill
       the pane and the rest unreachable); full-height roots still fill */
    '.doc-split.apex-section-split .apex-split-first{overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;touch-action:pan-y;padding:14px 14px 16px;box-sizing:border-box}',
    '.doc-split.apex-section-split .apex-split-first>*{height:auto!important;min-height:0}',
    '.doc-split.apex-section-split .apex-split-first>:only-child.an-root,.doc-split.apex-section-split .apex-split-first>:only-child.axc,.doc-split.apex-section-split .apex-split-first>:only-child.lw-root,.doc-split.apex-section-split .apex-split-first>:only-child.apex-mindstudio-full{height:100%!important}',
    '.doc-split.apex-section-split .apex-split-first:has(>:only-child.an-root),.doc-split.apex-section-split .apex-split-first:has(>:only-child.axc),.doc-split.apex-section-split .apex-split-first:has(>:only-child.lw-root),.doc-split.apex-section-split .apex-split-first:has(>:only-child.apex-mindstudio-full){padding:0;overflow:hidden}',
    '.apex-split-first .axc.apex-assistant-page{inset:0!important;height:auto!important}',
    'html body .apex-split-first .pdf-viewer.rd-full,html body .apex-split-first .ppt-viewer.rd-full{position:absolute!important;inset:0!important;height:auto!important}',
    '.doc-split.apex-split .reader-card,.doc-split.apex-split .pdf-card,.doc-split.apex-split .ppt-card,.doc-split.apex-split .vp-card{height:100%}',
    '.apex-split-pane{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;background:var(--bg,#0b1220)}',
    '.apex-split-wait{position:absolute;inset:0;display:grid;place-items:center;color:var(--text2,#94a3b8);font-weight:700;pointer-events:none}',
    '.apex-split-head{display:none!important}',
    'body.apex-split-controls .apex-split-head{display:flex!important;position:absolute;top:0;left:0;right:0;z-index:5;align-items:center;gap:2px;padding:2px 4px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;touch-action:pan-x;overscroll-behavior-x:contain;background:var(--surface,#111827);box-shadow:0 4px 18px rgba(0,0,0,.35);min-height:44px}',
    '.apex-split-head button{flex:0 0 auto;min-height:40px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:700;white-space:nowrap;cursor:pointer}',
    '.apex-split-head button.on{background:var(--accent,#6d5cff);color:#fff}',
    '.apex-split-head .sp{flex:1 1 auto}',
    '.apex-split-doc-label{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:900;padding:0 8px}',
    '.apex-split-frame{flex:1 1 auto;width:100%;border:0;margin:0;padding:0;display:block;min-height:0}',
    /* first-pane player bars hidden in split until controls are shown;
       video controls are NOT hidden (they are the player itself) */
    '.doc-split.apex-split .apex-split-first .pdf-bar,.doc-split.apex-split .apex-split-first .reader-card>.apb-bar{display:none!important}',
    /* Fariss 2026-12-29: toolbar at the TOP in PDF/PPT, split included */
    'body.apex-split-controls .doc-split.apex-split .apex-split-first .pdf-bar,body.apex-split-controls .doc-split.apex-split .apex-split-first .reader-card>.apb-bar{display:flex!important;position:fixed;top:0;left:0;right:0;z-index:6;background:var(--surface,#111827);box-shadow:0 4px 18px rgba(0,0,0,.35);overflow-x:auto}',
    /* overlay bar at top: first lines/pages can still scroll clear of it */
    'body.apex-split-controls .doc-split.apex-split .apex-split-first .doc-body{padding-top:96px}',
    'body.apex-split-controls .doc-split.apex-split .apex-split-first .pdf-pages,body.apex-split-controls .doc-split.apex-split .apex-split-first .ppt-pages{padding-top:96px}',
    /* flexible divider: slim bar, fat grab zone, grip, keyboard focus */
    '.apex-split-div{background:transparent;cursor:col-resize;touch-action:none;position:relative;z-index:2147483001;outline:none}',
    '.apex-split-div::before{content:"";position:absolute;inset:0 -14px;touch-action:none;z-index:1}',
    '.apex-split-div::after{content:"⋮";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:22px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:var(--accent,#6d5cff);color:#fff;font-weight:900;opacity:.85;box-shadow:0 2px 10px rgba(0,0,0,.35)}',
    '.apex-split-div:focus-visible::after{opacity:1;box-shadow:0 0 0 3px var(--accent,#6d5cff)}',
    '@media (orientation:portrait){.apex-split-div{cursor:row-resize}.apex-split-div::before{inset:-14px 0}.apex-split-div::after{content:"⋯";width:44px;height:22px}}',
    'body.apex-split-dragging iframe{pointer-events:none!important}',
    'body.apex-split-dragging{user-select:none!important;-webkit-user-select:none!important}',
    '.apex-split-btn{font-weight:800!important}',
    /* pane-full: exact pane rect; other pane + divider stay visible */
    '.apex-pane-full{position:fixed!important;margin:0!important;border:0!important;border-radius:0!important;z-index:2147483001!important;background:#000;overflow:hidden}',
    '.apex-pane-full video,.apex-pane-full .vp-video{width:100%!important;height:100%!important;max-height:none!important}',
    /* clean fullscreen: native = everything gone but one button (v5.375);
       pane-full = only the filled pane's own bars go, split stays */
    'body.apex-fs-clean .pdf-bar,body.apex-fs-clean .apb-bar,body.apex-fs-clean .ppt-row,body.apex-fs-clean .apex-file-tabs,body.apex-fs-clean .doc-head,body.apex-fs-clean #sidebar,body.apex-fs-clean #bottomnav,body.apex-fs-clean .page-head,body.apex-fs-clean .crumbs,body.apex-fs-clean .doc-side,body.apex-fs-clean #offline-indicator,body.apex-fs-clean #apex-ai-fab,body.apex-fs-clean #apex233-btn,body.apex-fs-clean #apex-autosave-pill,body.apex-fs-clean .vp-controls,body.apex-fs-clean .vp-title,body.apex-fs-clean .lw-bar,body.apex-fs-clean .lw-bartog,body.apex-fs-clean .pdf-hlbar,body.apex-fs-clean .axo-bar,body.apex-fs-clean .rd-float,body.apex-fs-clean .ppt-thumbs,body.apex-fs-clean .apex-mindstudio-bar,body.apex-fs-clean .vt-bar,body.apex-fs-clean .vt-head,body.apex-fs-clean #amr-fab{display:none!important}',
    'body.apex-fs-clean:not(.apex-pane-full-on) .apex-split-head,body.apex-fs-clean:not(.apex-pane-full-on) .apex-split-div,body.apex-fs-clean:not(.apex-pane-full-on) .apex-split-btn,body.apex-fs-clean:not(.apex-pane-full-on) .apex-split-fab,body.apex-fs-clean:not(.apex-pane-full-on) .apex-player-chrome{display:none!important}',
    'body.apex-fs-clean .doc-split{height:100dvh!important}',
    '.apex-fs-restore{position:static;display:block;width:100%!important;height:44px!important;min-height:44px!important;padding:0;border:0;border-bottom:1px solid rgba(255,255,255,.18);background:rgba(10,15,30,.92);color:#fff;font-size:1.05rem;font-weight:900;line-height:1;cursor:pointer;flex:none}',
    '.apex-fs-restore:active,.apex-fs-restore:focus-visible{opacity:1}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- state ---------- */
  var splitEl = null, firstEl = null, paneEl = null, divEl = null, frameEl = null;
  var swapped = false, restoring = false;
  var STATE_KEY = 'apex-split-state';
  function saveState(route, label) {
    try { sessionStorage.setItem(STATE_KEY, JSON.stringify({ route: route, swapped: swapped, label: label || '' })); } catch (e) {}
  }
  function readState() {
    try { return JSON.parse(sessionStorage.getItem(STATE_KEY) || 'null'); } catch (e) { return null; }
  }
  function clearState() { try { sessionStorage.removeItem(STATE_KEY); } catch (e) {} }
  addEventListener('pagehide', clearState); // a reload never resurrects split

  function portrait() { return window.innerHeight > window.innerWidth; }
  function ratioRaw() {
    var v = parseFloat(localStorage.getItem(portrait() ? 'apex-split-ratio-p' : 'apex-split-ratio-l') ||
                       localStorage.getItem('apex-split-ratio') || '0.5');
    return isFinite(v) ? v : 0.5;
  }
  function ratio() {
    return Math.min(0.85, Math.max(0.15, ratioRaw()));
  }
  /* audit fix: a saved extreme ratio (15%/85%) used to stick on every new
     open, leaving one pane unusable. A fresh open outside 25–75% resets to
     50/50; dragging inside the session can still go to the extremes. */
  function normalizeRatioOnOpen() {
    var v = ratioRaw();
    if (v < 0.25 || v > 0.75) setRatio(0.5);
  }
  function setRatio(r) {
    r = Math.min(0.85, Math.max(0.15, r));
    try {
      localStorage.setItem(portrait() ? 'apex-split-ratio-p' : 'apex-split-ratio-l', String(r));
      localStorage.setItem('apex-split-ratio', String(r));
    } catch (e) {}
    if (divEl) divEl.setAttribute('aria-valuenow', String(Math.round(r * 100)));
    return r;
  }
  function layout() {
    if (!splitEl) return;
    var r = ratio();
    if (portrait()) {
      splitEl.style.gridTemplateColumns = 'minmax(0,1fr)';
      splitEl.style.gridTemplateRows = 'minmax(0,' + r + 'fr) 8px minmax(0,' + (1 - r) + 'fr)';
    } else {
      splitEl.style.gridTemplateRows = 'minmax(0,1fr)';
      splitEl.style.gridTemplateColumns = 'minmax(0,' + r + 'fr) 8px minmax(0,' + (1 - r) + 'fr)';
    }
    if (firstEl) firstEl.style.order = swapped ? '3' : '1';
    if (divEl) divEl.style.order = '2';
    if (paneEl) paneEl.style.order = swapped ? '1' : '3';
    paintPaneFull();
  }
  function paneSrc(route) { return location.pathname + '?apexsplit=1#/' + route; }

  /* ---------- history guards: back gesture closes overlays in order --- */
  var guardStack = [], guardSeq = 0, suppressPop = 0, closingViaGuard = false;
  function pushGuard(kind, closeFn) {
    var g = { kind: kind, n: ++guardSeq, close: closeFn, stale: false, hash: location.hash };
    guardStack.push(g);
    try { history.pushState({ apexGuard: kind, n: g.n }, '', location.href); } catch (e) {}
    return g;
  }
  function releaseGuard(kind) {
    for (var i = guardStack.length - 1; i >= 0; i--) {
      if (guardStack[i].kind === kind && !guardStack[i].stale) {
        var top = i === guardStack.length - 1, g = guardStack[i];
        guardStack.splice(i, 1);
        if (top) {
          /* defer: if the same tap also navigates (file tab, back to
             previous file), history.back() would undo that navigation */
          setTimeout(function () {
            if (location.hash === g.hash && history.state && history.state.apexGuard === kind &&
                history.state.n === g.n) {
              suppressPop++; try { history.back(); } catch (e) { suppressPop--; }
            }
          }, 0);
        }
        return;
      }
    }
  }
  addEventListener('popstate', function () {
    if (suppressPop > 0) { suppressPop--; return; }
    while (guardStack.length && guardStack[guardStack.length - 1].stale) guardStack.pop();
    var g = guardStack[guardStack.length - 1];
    if (!g) return; // plain navigation: router hashchange handles it
    if (location.hash !== g.hash) return; // navigated to another screen: overlay/split stays, guard refreshes on inject
    guardStack.pop();
    closingViaGuard = true;
    try { g.close(); } catch (e) {}
    closingViaGuard = false;
  });

  /* Muse panel is an overlay on the same hash: without a guard the back
     gesture navigated the section underneath it (looked dead). */
  var museWasOpen = false, museMo = null;
  function watchMuse() {
    var panel = document.getElementById('amr-panel');
    if (!panel || museMo) return;
    var sync = function () {
      var open = panel.classList.contains('open');
      if (open === museWasOpen) return;
      museWasOpen = open;
      if (open) pushGuard('muse', function () {
        var b = panel.querySelector('.amr-head .amr-ic');
        if (b) b.click(); else panel.classList.remove('open');
      });
      else if (!closingViaGuard) releaseGuard('muse');
    };
    museMo = new MutationObserver(sync);
    museMo.observe(panel, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  /* ---------- fullscreen inside pane bounds ---------- */
  var paneFullEl = null, fsCleanWanted = true, fsRestoreBtn = null, fsWasActive = false;
  function paneRectFor(el) {
    if (!splitEl) return null;
    var host = (el === frameEl || (paneEl && paneEl.contains(el))) ? paneEl : firstEl;
    if (!host) return null;
    var r = host.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
  function paintPaneFull() {
    if (!paneFullEl) return;
    if (!paneFullEl.isConnected || !splitEl) { exitPaneFull(); return; }
    var b = paneRectFor(paneFullEl); if (!b) { exitPaneFull(); return; }
    paneFullEl.style.setProperty('left', b.left + 'px', 'important');
    paneFullEl.style.setProperty('top', b.top + 'px', 'important');
    paneFullEl.style.setProperty('width', b.width + 'px', 'important');
    paneFullEl.style.setProperty('height', b.height + 'px', 'important');
    paneFullEl.style.maxWidth = 'none'; paneFullEl.style.maxHeight = 'none';
    if (fsRestoreBtn && document.body.classList.contains('apex-pane-full-on')) {
      fsRestoreBtn.style.top = (b.top + 8) + 'px';
      fsRestoreBtn.style.left = (b.left + b.width - 46) + 'px';
      fsRestoreBtn.style.right = 'auto';
    }
  }
  function exitPaneFull() {
    if (!paneFullEl) return;
    paneFullEl.classList.remove('apex-pane-full');
    var prev = paneFullEl.__apexPrevSize || {};
    ['left', 'top', 'width', 'height', 'maxWidth', 'maxHeight'].forEach(function (k) { paneFullEl.style[k] = prev[k] || ''; });
    paneFullEl = null;
    document.body.classList.remove('apex-pane-full-on');
    if (!closingViaGuard) releaseGuard('panefull');
    syncFsClean();
    window.dispatchEvent(new Event('resize'));
  }
  function enterPaneFull(el) {
    if (paneFullEl === el) { exitPaneFull(); return Promise.resolve(); }
    if (paneFullEl) exitPaneFull();
    paneFullEl = el;
    el.__apexPrevSize = { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height, maxWidth: el.style.maxWidth, maxHeight: el.style.maxHeight };
    el.classList.add('apex-pane-full');
    document.body.classList.add('apex-pane-full-on');
    fsCleanWanted = true;
    pushGuard('panefull', exitPaneFull);
    paintPaneFull(); syncFsClean(); paintPaneFull();
    window.dispatchEvent(new Event('resize'));
    return Promise.resolve();
  }
  (function guardFullscreen() {
    var proto = window.Element && Element.prototype; if (!proto) return;
    ['requestFullscreen', 'webkitRequestFullscreen'].forEach(function (name) {
      var native = proto[name]; if (!native || native.__apexGuarded) return;
      var wrapped = function () {
        if (splitEl && this !== splitEl && splitEl.contains(this)) return enterPaneFull(this);
        return native.apply(this, arguments);
      };
      wrapped.__apexGuarded = 1; proto[name] = wrapped;
    });
    var vp = window.HTMLVideoElement && HTMLVideoElement.prototype;
    if (vp && vp.webkitEnterFullscreen && !vp.webkitEnterFullscreen.__apexGuarded) {
      var nativeV = vp.webkitEnterFullscreen;
      var wrappedV = function () {
        if (splitEl && splitEl.contains(this)) return enterPaneFull(this.closest('.vp-stage') || this);
        return nativeV.apply(this, arguments);
      };
      wrappedV.__apexGuarded = 1; vp.webkitEnterFullscreen = wrappedV;
    }
  })();
  function fsHost() {
    if (document.fullscreenElement) return document.fullscreenElement;
    if (paneFullEl) return (paneFullEl.tagName === 'IFRAME' || paneFullEl.tagName === 'VIDEO') ? document.body : paneFullEl;
    return document.querySelector('.lw-full') || null;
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
    if (!paneFullEl) { fsRestoreBtn.style.top = ''; fsRestoreBtn.style.left = ''; fsRestoreBtn.style.right = ''; }
    if (fsRestoreBtn.parentElement !== host) host.appendChild(fsRestoreBtn);
    paintPaneFull();
  }
  document.addEventListener('fullscreenchange', function () {
    if (document.fullscreenElement) fsCleanWanted = true;
    syncFsClean();
  });

  /* ---------- split open/close ---------- */
  function stripChrome(frame) {
    try {
      var d = frame.contentDocument; if (!d || !d.head) return;
      var s = d.createElement('style');
      /* Second pane is a full APEX inside its own bounds: its main bar
         (bottomnav on narrow panes, sidebar on wide) STAYS visible —
         hiding it left its 54–68px grid row as dead space under every
         page and took the main buttons with it (Fariss v5.417). Only the
         nested-split button goes. Same one layout rule as the top
         document, at html+body specificity to beat body <style> blocks. */
      s.textContent = '.apex-split-open,.aps-bar,#apex-voice-saver-btn,.apan-fab,#amr-fab{display:none!important}' +
        'html body:not(.focus-mode):not(.apex-mindstudio-open) #app #main{padding-bottom:16px!important;scroll-padding-bottom:16px}' +
        'html body:has(.doc-split) #main{padding:0!important;overflow:hidden!important}' +
        'html body:has(.doc-split) #view{height:100%;display:flex;flex-direction:column;margin:0!important;max-width:none!important;padding:0!important}' +
        'html body .doc-head{flex:0 0 auto}' +
        'html body .doc-split{flex:1 1 auto;min-height:0;height:auto!important;margin:0!important;padding:0!important;gap:0!important}' +
        'html body .doc-split .reader-card,html body .doc-split .pdf-card,html body .doc-split .ppt-card,html body .doc-split .vp-card{display:flex!important;flex-direction:column;height:100%;min-height:0;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;overflow:hidden}' +
        'html body .doc-split .reader-card .doc-body{flex:1 1 auto;min-height:0;max-height:none!important;overflow:auto}' +
        'html body .doc-split .reader-card>input[type="range"]{flex:0 0 auto;margin-top:auto;margin-bottom:calc(18px + env(safe-area-inset-bottom));margin-inline:16px;width:calc(100% - 32px)!important}' +
        'html body .doc-split .pdf-viewer,html body .doc-split .ppt-viewer{flex:1 1 auto;height:auto!important;min-height:0!important;max-height:none!important;border-radius:0!important}' +
        'html body .doc-split .pdf-body,html body .doc-split .ppt-body{flex:1 1 auto;min-height:0}' +
        'html body .doc-split .vp-stage{flex:1 1 auto;height:auto!important;min-height:0!important;max-height:none!important;border-radius:0}' +
        'html body .doc-split .vp-video{max-height:none!important}';
      d.head.appendChild(s);
      var w = frame.contentWindow;
      if (w && w.Element && !w.Element.prototype.requestFullscreen.__apexGuarded) {
        var native = w.Element.prototype.requestFullscreen;
        var wrapped = function () {
          if (splitEl) return enterPaneFull(frame);
          return native.apply(this, arguments);
        };
        wrapped.__apexGuarded = 1;
        w.Element.prototype.requestFullscreen = wrapped;
        if (w.Element.prototype.webkitRequestFullscreen) w.Element.prototype.webkitRequestFullscreen = wrapped;
      }
      if (w && w.HTMLVideoElement && w.HTMLVideoElement.prototype.webkitEnterFullscreen &&
          !w.HTMLVideoElement.prototype.webkitEnterFullscreen.__apexGuarded) {
        var wrappedV = function () { if (splitEl) return enterPaneFull(frame); };
        wrappedV.__apexGuarded = 1;
        w.HTMLVideoElement.prototype.webkitEnterFullscreen = wrappedV;
      }
    } catch (e) { /* same-origin; ignore transient */ }
  }
  function showControls() { document.body.classList.add('apex-split-controls'); }
  function toggleControls() { document.body.classList.toggle('apex-split-controls'); }
  function keepMediaPlaying(root, fn) {
    var media = root ? Array.prototype.slice.call(root.querySelectorAll('video,audio')) : [];
    var playing = media.filter(function (m) { return !m.paused && !m.ended; });
    fn();
    playing.forEach(function (m) { if (m.paused) { var p = m.play(); if (p && p.catch) p.catch(function () {}); } });
  }
  function open(host, opts) {
    opts = opts || {};
    if (!host) return;
    if (splitEl === host && paneEl) { if (!opts.restore) close(true); return; }
    if (splitEl && splitEl !== host) close(false);
    normalizeRatioOnOpen();
    var first = document.createElement('div');
    first.className = 'apex-split-first';
    keepMediaPlaying(host, function () {
      while (host.firstChild) first.appendChild(host.firstChild);
      host.appendChild(first);
    });
    var route = opts.route || localStorage.getItem('apex-split-tab') || 'anatomy';
    /* v5.419 Fariss video<->file link: second pane may be one library
       document (PPT/PDF) beside the video, not only a section tab */
    var docRoute = /^library\/doc\/[^/?#]+$/.test(route);
    if (!docRoute && !TABS.some(function (t) { return t[0] === route; })) route = 'anatomy';
    swapped = !!opts.swapped;
    var pane = document.createElement('section'); pane.className = 'apex-split-pane';
    pane.setAttribute('aria-label', L('النصف الثاني', 'Second pane'));
    var head = document.createElement('div'); head.className = 'apex-split-head';
    var wait = document.createElement('div'); wait.className = 'apex-split-wait';
    wait.textContent = L('جارٍ فتح القسم الثاني…', 'Opening second section…');
    var frame = document.createElement('iframe'); frame.className = 'apex-split-frame';
    frame.title = L('قسم APEX الثاني', 'Second APEX section');
    frame.addEventListener('load', function () { wait.remove(); stripChrome(frame); });
    if (docRoute) {
      var chip = document.createElement('span');
      chip.className = 'apex-split-doc-label';
      chip.textContent = opts.label || L('🔗 الملف المرتبط', '🔗 Linked file');
      chip.title = chip.textContent;
      head.appendChild(chip);
    }
    TABS.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button';
      b.textContent = L(t[1], t[2]); b.dataset.route = t[0];
      if (t[0] === route) b.classList.add('on');
      b.onclick = function () {
        head.querySelectorAll('button[data-route]').forEach(function (x) { x.classList.toggle('on', x === b); });
        try { localStorage.setItem('apex-split-tab', t[0]); } catch (e) {}
        saveState(t[0]);
        frame.src = paneSrc(t[0]);
      };
      head.appendChild(b);
    });
    var sp = document.createElement('span'); sp.className = 'sp'; head.appendChild(sp);
    var swap = document.createElement('button'); swap.type = 'button';
    swap.textContent = '⇄'; swap.title = L('تبديل الجهتين', 'Swap sides');
    swap.setAttribute('aria-label', swap.title);
    swap.onclick = function () {
      swapped = !swapped;
      var st = readState(); saveState(st ? st.route : route);
      layout();
      window.dispatchEvent(new Event('resize'));
    };
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕';
    x.title = L('إغلاق التقسيم', 'Close split'); x.setAttribute('aria-label', x.title);
    x.onclick = function () { close(true); };
    head.append(swap, x);
    pane.append(head, wait, frame);
    var div = document.createElement('div'); div.className = 'apex-split-div';
    div.setAttribute('role', 'separator');
    div.setAttribute('tabindex', '0');
    div.setAttribute('aria-label', L('اسحب لتغيير حجم النصفين', 'Drag to resize panes'));
    div.setAttribute('aria-valuemin', '15'); div.setAttribute('aria-valuemax', '85');
    div.setAttribute('aria-valuenow', String(Math.round(ratio() * 100)));
    var dragMoved = false;
    div.addEventListener('pointerdown', function (e) {
      dragMoved = false;
      e.preventDefault();
      var rect = host.getBoundingClientRect(), isP = portrait();
      document.body.classList.add('apex-split-dragging');
      try { div.setPointerCapture(e.pointerId); } catch (err) {}
      var raf = 0, last = null;
      var apply = function () {
        raf = 0; if (!last) return;
        /* r is the FIRST grid track. Portrait: first track is on top, so
           the divider sits at r from the top. Landscape RTL: first track
           is on the RIGHT, so the divider sits at (1-r) from the left —
           inverting on `swapped` instead moved it against the finger. */
        var r = isP ? (last.clientY - rect.top) / rect.height
                    : (last.clientX - rect.left) / rect.width;
        if (!isP && getComputedStyle(host).direction === 'rtl') r = 1 - r;
        setRatio(r); layout();
      };
      var move = function (ev) {
        if (Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) > 6) dragMoved = true;
        last = ev; if (!raf) raf = requestAnimationFrame(apply);
      };
      var up = function () {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        document.body.classList.remove('apex-split-dragging');
        window.dispatchEvent(new Event('resize'));
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    });
    var tapTimer = 0;
    div.addEventListener('click', function () {
      if (dragMoved) { dragMoved = false; clearTimeout(tapTimer); return; }
      clearTimeout(tapTimer);
      tapTimer = setTimeout(toggleControls, 280);
    });
    div.addEventListener('dblclick', function () {
      clearTimeout(tapTimer);
      setRatio(0.5); layout();
      window.dispatchEvent(new Event('resize'));
    });
    div.addEventListener('keydown', function (e) {
      /* arrows move the divider the way they point, physically */
      var step = e.shiftKey ? 0.05 : 0.02, r = ratio(), used = true;
      var rtlLand = !portrait() && getComputedStyle(host).direction === 'rtl';
      if (e.key === 'ArrowUp') r -= step;
      else if (e.key === 'ArrowDown') r += step;
      else if (e.key === 'ArrowLeft') r += rtlLand ? step : -step;
      else if (e.key === 'ArrowRight') r += rtlLand ? -step : step;
      else if (e.key === 'Home') r = 0.5;
      else used = false;
      if (used) { e.preventDefault(); setRatio(r); layout(); window.dispatchEvent(new Event('resize')); }
    });
    host.append(div, pane);
    host.classList.add('apex-split');
    splitEl = host; firstEl = first; paneEl = pane; divEl = div; frameEl = frame;
    document.body.classList.add('apex-split-on');
    layout();
    showControls();
    saveState(route, opts.label);
    var sg = guardStack.filter(function (g) { return g.kind === 'split' && !g.stale; })[0];
    if (!sg || sg.hash !== location.hash) {
      if (sg) sg.stale = true;
      pushGuard('split', function () { close(true); });
    }
    /* defer the heavy second app past first paint: opening split must
       never hang the phone on the tap itself */
    var loadFrame = function () { if (frameEl === frame && frame.isConnected) frame.src = paneSrc(route); };
    if (window.requestIdleCallback) requestIdleCallback(loadFrame, { timeout: 400 });
    else setTimeout(loadFrame, 60);
    window.dispatchEvent(new Event('resize'));
  }
  function close(userClose) {
    if (!splitEl) { if (userClose) clearState(); return; }
    exitPaneFull();
    var host = splitEl, first = firstEl;
    if (paneEl) paneEl.remove();
    if (divEl) divEl.remove();
    if (first) {
      keepMediaPlaying(first, function () {
        while (first.firstChild) host.insertBefore(first.firstChild, first);
        first.remove();
      });
    }
    host.classList.remove('apex-split');
    host.style.gridTemplateColumns = ''; host.style.gridTemplateRows = ''; host.style.height = '';
    if (host.classList.contains('apex-section-split')) {
      var view = host.parentElement;
      if (view) keepMediaPlaying(host, function () {
        while (host.firstChild) view.insertBefore(host.firstChild, host);
        host.remove();
      });
    }
    splitEl = firstEl = paneEl = divEl = frameEl = null;
    swapped = false;
    document.body.classList.remove('apex-split-on', 'apex-split-controls', 'apex-split-dragging');
    if (userClose) {
      clearState();
      if (!closingViaGuard) releaseGuard('split');
    }
    window.dispatchEvent(new Event('resize'));
  }
  /* section split: current section becomes the first pane, state intact */
  function openSection(opts) {
    var view = document.getElementById('view'); if (!view) return;
    var existing = view.querySelector('.doc-split:not(.apex-section-split)');
    if (existing) { open(existing, opts); return; }
    if (splitEl) { close(true); return; }
    var host = document.createElement('div');
    host.className = 'doc-split apex-section-split';
    keepMediaPlaying(view, function () {
      var kids = Array.prototype.slice.call(view.childNodes);
      kids.forEach(function (n) { host.appendChild(n); });
      view.appendChild(host);
    });
    open(host, opts);
  }

  /* ---------- open-files tabs ---------- */
  function openFiles() {
    try { return JSON.parse(localStorage.getItem('apex-open-files') || '[]'); }
    catch (e) { return []; }
  }
  function saveFiles(list) {
    try { localStorage.setItem('apex-open-files', JSON.stringify(list.slice(-12))); } catch (e) {}
  }
  function docId() {
    var m = location.hash.match(/library\/doc\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function previousFile() {
    var id = docId(), list = openFiles().filter(function (f) { return f && f.id && f.id !== id; });
    return list.length ? list[list.length - 1] : null;
  }
  function renderTabs(host) {
    var id = docId(); if (!id) return;
    var titleEl = document.querySelector('.doc-title') || document.querySelector('.page-head h1');
    var title = titleEl ? titleEl.textContent.trim() : id;
    var list = openFiles().filter(function (f) { return f && f.id && f.id !== id; });
    list.push({ id: id, title: title }); // MRU: current last, previous before it
    if (list.length > 12) list = list.slice(-12);
    saveFiles(list);
    var sig = id + '|' + list.map(function (f) { return f.id + ':' + (f.title || ''); }).join('|');
    var bar = document.body.querySelector(':scope > .apex-file-tabs');
    if (bar && bar.dataset.sig === sig) return;
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'apex-file-tabs';
      bar.setAttribute('role', 'tablist');
      bar.setAttribute('aria-label', L('الملفات المفتوحة', 'Open files'));
      document.body.appendChild(bar);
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
        if (f.id === id) location.hash = rest.length ? '#/library/doc/' + encodeURIComponent(rest[rest.length - 1].id) : '#/library';
        else { bar.dataset.sig = ''; renderTabs(host); }
      };
      tab.append(t, x);
      tab.onclick = function () {
        setFilesOpen(false);
        if (f.id !== id) location.hash = '#/library/doc/' + encodeURIComponent(f.id);
      };
      bar.appendChild(tab);
    });
    var add = document.createElement('button'); add.type = 'button';
    add.className = 'add'; add.textContent = '+';
    add.title = L('فتح ملف من المكتبة', 'Open a file from library');
    add.setAttribute('aria-label', add.title);
    add.onclick = function () { setFilesOpen(false); location.hash = '#/library'; };
    bar.appendChild(add);
  }

  /* ---------- player chrome cluster ---------- */
  var chromeEl = null, backBtn = null, filesBtn = null, barBtn = null;
  function setFilesOpen(on) {
    var was = document.body.classList.contains('apex-files-open');
    document.body.classList.toggle('apex-files-open', on);
    if (filesBtn) filesBtn.setAttribute('aria-expanded', String(on));
    if (on && !was) pushGuard('files', function () { setFilesOpen(false); });
    if (!on && was && !closingViaGuard) releaseGuard('files');
  }
  function setBarOpen(on) {
    var was = document.body.classList.contains('apex-player-bar');
    document.body.classList.toggle('apex-player-bar', on);
    if (barBtn) {
      barBtn.setAttribute('aria-expanded', String(on));
      barBtn.title = on ? L('إخفاء الشريط العلوي', 'Hide top bar') : L('إظهار الشريط العلوي', 'Show top bar');
      barBtn.setAttribute('aria-label', barBtn.title);
    }
    if (on && !was) pushGuard('playerbar', function () { setBarOpen(false); });
    if (!on && was && !closingViaGuard) releaseGuard('playerbar');
  }
  function ensureChrome(playerHost) {
    if (!playerHost) {
      if (chromeEl) { chromeEl.remove(); chromeEl = backBtn = filesBtn = barBtn = null; }
      document.body.classList.remove('apex-files-open', 'apex-player-bar');
      return;
    }
    if (!chromeEl || !chromeEl.isConnected) {
      chromeEl = document.createElement('div');
      chromeEl.className = 'apex-player-chrome';
      barBtn = document.createElement('button'); barBtn.type = 'button';
      barBtn.className = 'apex-bar-btn'; barBtn.textContent = '☰';
      barBtn.setAttribute('aria-expanded', 'false');
      barBtn.onclick = function () { setBarOpen(!document.body.classList.contains('apex-player-bar')); };
      filesBtn = document.createElement('button'); filesBtn.type = 'button';
      filesBtn.className = 'apex-files-btn'; filesBtn.textContent = '🗂';
      filesBtn.title = L('الملفات المفتوحة', 'Open files');
      filesBtn.setAttribute('aria-label', filesBtn.title);
      filesBtn.setAttribute('aria-expanded', 'false');
      filesBtn.onclick = function () { setFilesOpen(!document.body.classList.contains('apex-files-open')); };
      backBtn = document.createElement('button'); backBtn.type = 'button';
      backBtn.className = 'apex-back-btn'; backBtn.textContent = '›';
      backBtn.onclick = function () {
        if (paneFullEl) { exitPaneFull(); return; }
        if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} return; }
        if (document.body.classList.contains('apex-files-open')) { setFilesOpen(false); return; }
        if (document.body.classList.contains('apex-player-bar')) { setBarOpen(false); return; }
        if (splitEl) { close(true); return; }
        var prev = previousFile();
        location.hash = prev ? '#/library/doc/' + encodeURIComponent(prev.id) : '#/library';
      };
      chromeEl.append(barBtn, filesBtn, backBtn);
      setBarOpen(document.body.classList.contains('apex-player-bar'));
    }
    /* Fariss 2026-12-29: chrome lives inside the player bar, never floating */
    var row = playerHost.querySelector('.vp-controls .apb-row') ||
              playerHost.querySelector('.pdf-bar .apb-row, .ppt-row') ||
              playerHost.querySelector('.apb-row');
    if (row) { if (chromeEl.parentNode !== row) row.appendChild(chromeEl); }
    else {
      var top = playerHost.querySelector(':scope > .apex-player-topbar');
      if (!top) { top = document.createElement('div'); top.className = 'apex-player-topbar'; playerHost.insertBefore(top, playerHost.firstChild); }
      if (chromeEl.parentNode !== top) top.appendChild(chromeEl);
    }
    var prev = previousFile();
    backBtn.title = prev ? L('رجوع إلى الملف السابق: ', 'Back to previous file: ') + (prev.title || prev.id)
                         : L('رجوع إلى المكتبة', 'Back to library');
    backBtn.setAttribute('aria-label', backBtn.title);
  }

  /* ---------- inject: cheap, never storms ---------- */
  var navSeen = false, directPlayerGuard = false;
  addEventListener('hashchange', function () { navSeen = true; inject(); });
  function playerHost() {
    return document.querySelector('.doc-split:not(.apex-section-split)') ||
           document.querySelector('.doc-file-only');
  }
  function inject() {
    watchMuse();
    var host = playerHost();
    var inPlayer = !!host && !!docId();
    ensureChrome(inPlayer ? host : null);
    syncFsClean();
    if (inPlayer) {
      renderTabs(host);
      if (!navSeen && !directPlayerGuard) {
        /* landed straight on a file: back gesture must land in APEX,
           not exit the app */
        directPlayerGuard = true;
        pushGuard('player', function () {
          var prev = previousFile();
          location.hash = prev ? '#/library/doc/' + encodeURIComponent(prev.id) : '#/library';
        });
      }
      /* split button inside the player's own toolbar row */
      if (!host.querySelector('.apex-split-btn,.apex-split-fab')) {
        var row = host.querySelector('.vp-controls .apb-row') ||
                  host.querySelector('.pdf-bar .apb-row, .ppt-row') ||
                  host.querySelector('.apb-row');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = row ? 'btn ghost sm apex-split-btn' : 'apex-split-fab';
        b.textContent = '⿻ ' + L('تقسيم', 'Split');
        b.title = L('شاشة مقسومة: الملف مع التشريح أو الأسئلة أو أي قسم، صفر فراغات',
                    'Split screen: file plus anatomy, exams or any section, zero gaps');
        b.setAttribute('aria-label', b.title);
        b.onclick = function () { open(host); };
        if (row) row.appendChild(b);
        else {
          var top2 = host.querySelector(':scope > .apex-player-topbar');
          if (!top2) { top2 = document.createElement('div'); top2.className = 'apex-player-topbar'; host.insertBefore(top2, host.firstChild); }
          top2.appendChild(b);
        }
      }
    } else {
      var fab = document.body.querySelector(':scope > .apex-split-fab');
      if (fab) fab.remove();
    }
    /* split state vs DOM: navigation replaced the host -> restore beside
       the new screen; user close already cleared the state */
    if (splitEl && !splitEl.isConnected) { splitEl = firstEl = paneEl = divEl = frameEl = null; }
    if (!splitEl) {
      document.body.classList.remove('apex-split-on', 'apex-split-controls', 'apex-split-dragging');
      var st = readState();
      if (st && !restoring) {
        var view = document.getElementById('view');
        var ready = inPlayer || (view && view.childNodes.length > 0 &&
          !(view.childNodes.length === 1 && view.firstChild.classList &&
            view.firstChild.classList.contains('apex-split-open')));
        if (!ready) {
          /* new screen still mounting (PDF/PPT viewer): retry shortly
             instead of depending on the next mutation batch */
          clearTimeout(inject._retry);
          inject._retry = setTimeout(inject, 350);
        } else {
          restoring = true;
          try {
            if (inPlayer) open(host, { route: st.route, swapped: st.swapped, label: st.label, restore: true });
            else openSection({ route: st.route, swapped: st.swapped, label: st.label, restore: true });
          } catch (e) { clearState(); }
          restoring = false;
        }
      }
    }
  }
  var moQueued = false, moFires = [], moCooling = false;
  var mo = new MutationObserver(function (muts) {
    if (moCooling) return;
    var relevant = false;
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target;
      if (!(t && t.closest && t.closest('.apex-file-tabs,.apex-player-chrome,.apex-split-fab,.apex-fs-restore,.apex-split-head,.apex-split-div,.vp-controls,.vp-title,.amr-body'))) { relevant = true; break; }
    }
    if (!relevant || moQueued) return;
    var now = Date.now();
    moFires = moFires.filter(function (x) { return now - x < 1000; });
    moFires.push(now);
    if (moFires.length > 80) {
      /* storm: cool down 2s and re-arm — the old permanent disconnect
         left split/back buttons dead until reload (looked like a hang) */
      moCooling = true; mo.disconnect();
      setTimeout(function () {
        moCooling = false; moFires = [];
        mo.observe(document.documentElement, { childList: true, subtree: true });
        inject();
      }, 2000);
      return;
    }
    moQueued = true;
    requestAnimationFrame(function () { moQueued = false; inject(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  function relayout() { layout(); paintPaneFull(); }
  addEventListener('resize', relayout);
  addEventListener('orientationchange', function () { setTimeout(relayout, 60); setTimeout(relayout, 300); });
  if (window.visualViewport) {
    /* keyboard: shrink the split/player to the visible viewport so both
       panes and the composer stay reachable */
    var vvSync = function () {
      var vv = window.visualViewport;
      var kb = vv && vv.height < window.innerHeight - 80;
      var h = kb ? Math.round(vv.height) + 'px' : '';
      if (splitEl) splitEl.style.setProperty('height', h, h ? 'important' : '');
      var host = playerHost();
      if (host && host !== splitEl) host.style.setProperty('height', h, h ? 'important' : '');
      relayout();
    };
    window.visualViewport.addEventListener('resize', vvSync);
  }
  inject();
  window.ApexSplit = {
    open: open, openSection: openSection, close: function () { close(true); },
    exitPaneFull: exitPaneFull, paneRectFor: paneRectFor, syncFsClean: syncFsClean,
    isOpen: function () { return !!splitEl; }
  };
})();
