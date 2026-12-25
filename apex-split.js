/* APEX 27 — Split screen reader (v5.364 FREEZE FIX, Fariss 2026-12-25: phone hung whole after opening PDF. Root cause: renderTabs() unconditionally rebuilt the tab bar (textContent='' + append) on every MutationObserver fire, and that rebuild is itself a childList mutation -> observer re-fired forever, starving rendering/input. Fix: signature guard (no DOM/localStorage/scroll write when nothing changed), ignore own-tab mutations, coalesce observer work, circuit-breaker disconnects if it ever storms. v5.363 flexible divider:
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
  var TABS = [
    ['anatomy', 'التشريح', 'Anatomy'],
    ['exams', 'أسئلة', 'Exams'],
    ['flashcards', 'بطاقات', 'Cards'],
    ['ai', 'شرح', 'AI'],
    ['notes', 'ملاحظات', 'Notes'],
    ['mindstudio', 'خريطة', 'Mind'],
    ['library', 'مكتبة', 'Library']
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
    '.apex-split-pane{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--bg,#0b1220)}',
    '.apex-split-head{display:flex;align-items:center;gap:2px;padding:2px 4px;overflow-x:auto;scrollbar-width:none;flex:0 0 auto}',
    '.apex-split-head button{min-height:40px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:700;white-space:nowrap;cursor:pointer}',
    '.apex-split-head button.on{background:var(--accent,#6d5cff);color:#fff}',
    '.apex-split-head .sp{flex:1 1 auto}',
    '.apex-split-frame{flex:1 1 auto;width:100%;border:0;margin:0;padding:0;display:block;min-height:0}',
    /* Flexible divider: slim visible bar, fat invisible grab zone, grip dots,
       highlights while dragging; iframes stop eating pointer events mid-drag. */
    '.apex-split-div{background:transparent;cursor:col-resize;touch-action:none;position:relative;z-index:5}',
    '.apex-split-div::before{content:"";position:absolute;inset:0 -16px}',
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
    '.doc-split{height:calc(100dvh - 37px)!important;margin:0!important;padding:0!important;gap:0!important}',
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
    /* Fariss: no visible buttons in split — reader toolbar + pane tabs hidden;
       tap the divider grip to reveal them briefly as an overlay. */
    '.doc-split.apex-split .apb-row,.doc-split.apex-split .pdf-bar,.doc-split.apex-split .ppt-row{display:none!important}',
    '.doc-split.apex-split .apex-split-head{display:none!important}',
    'body.apex-split-controls .doc-split.apex-split .apex-split-head{display:flex!important;position:fixed;top:0;inset-inline:0;z-index:2147483001;background:var(--surface,#111827);box-shadow:0 4px 18px rgba(0,0,0,.35)}',
    'body.apex-split-controls .doc-split.apex-split .apb-row,body.apex-split-controls .doc-split.apex-split .pdf-bar,body.apex-split-controls .doc-split.apex-split .ppt-row{display:flex!important;position:fixed;bottom:0;inset-inline:0;z-index:2147483001;background:var(--surface,#111827);box-shadow:0 -4px 18px rgba(0,0,0,.35);overflow-x:auto}'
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
      split.style.gridTemplateRows = 'minmax(0,' + r + 'fr) 6px minmax(0,' + (1 - r) + 'fr)';
    } else {
      split.style.gridTemplateRows = '100%';
      split.style.gridTemplateColumns = 'minmax(0,' + r + 'fr) 6px minmax(0,' + (1 - r) + 'fr)';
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
    } catch (e) { /* same-origin; ignore transient */ }
  }
  function close(split) {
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
    var drag = function (e) {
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
      var move = function (ev) { last = ev; if (!raf) raf = requestAnimationFrame(apply); };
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
      clearTimeout(tapTimer);
      tapTimer = setTimeout(function () {
        document.body.classList.toggle('apex-split-controls');
        clearTimeout(window.__apexSplitCtlT);
        if (document.body.classList.contains('apex-split-controls')) {
          window.__apexSplitCtlT = setTimeout(function () {
            document.body.classList.remove('apex-split-controls');
          }, 4000);
        }
      }, 280);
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
        if (f.id !== id) location.hash = '#/library/doc/' + encodeURIComponent(f.id);
      };
      bar.appendChild(tab);
    });
    var add = document.createElement('button'); add.type = 'button';
    add.className = 'add'; add.textContent = '+';
    add.title = L('فتح ملف من المكتبة', 'Open a file from library');
    add.setAttribute('aria-label', add.title);
    add.onclick = function () { location.hash = '#/library'; };
    bar.appendChild(add);
    var on = bar.querySelector('.apex-file-tab.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function inject() {
    document.querySelectorAll('.doc-split').forEach(function (split) {
      renderTabs(split); /* readers + players */
      if (!split.querySelector('.pdf-viewer,.ppt-viewer')) return;
      if (split.querySelector('.apex-split-btn')) return;
      var row = split.querySelector('.apb-row,.pdf-bar,.ppt-row');
      if (!row) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost sm apex-split-btn';
      b.textContent = '⿻ ' + L('تقسيم', 'Split');
      b.title = L('شاشة مقسومة: الملف مع التشريح أو الأسئلة أو أي قسم، صفر فراغات',
                  'Split screen: file plus anatomy, exams or any section, zero gaps');
      b.setAttribute('aria-label', b.title);
      b.onclick = function () { open(split); };
      row.appendChild(b);
    });
  }
  var moQueued = false, moFires = [], moDead = false;
  var mo = new MutationObserver(function (muts) {
    if (moDead) return;
    var relevant = false;
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target;
      if (!(t && t.closest && t.closest('.apex-file-tabs'))) { relevant = true; break; }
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
  });
  addEventListener('hashchange', function () {
    if (!document.querySelector('.doc-split.apex-split')) document.body.classList.remove('apex-split-on');
    inject();
  });
  inject();
  window.ApexSplit = { open: open, close: close };
})();
