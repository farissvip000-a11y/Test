/* APEX 27 — Split screen reader (v5.360, Fariss 2026-12-25):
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
    /* zero wasted space while split: no page head, no side cards, no padding */
    'body.apex-split-on #main{padding:0!important;margin:0!important;max-width:none!important}',
    'body.apex-split-on .crumbs,body.apex-split-on .page-head,body.apex-split-on .doc-side{display:none!important}',
    'body.apex-split-on #offline-indicator{display:none!important}',
    '.doc-split.apex-split{display:grid!important;gap:0!important;margin:0!important;padding:0!important;height:100dvh;width:100%}',
    '.doc-split.apex-split>*{min-width:0;min-height:0}',
    '.doc-split.apex-split .reader-card,.doc-split.apex-split .pdf-card,.doc-split.apex-split .ppt-card{padding:0!important;margin:0!important;border-radius:0!important;overflow:hidden;height:100%}',
    '.doc-split.apex-split .pdf-viewer,.doc-split.apex-split .ppt-viewer{height:100%!important;min-height:0!important;border-radius:0!important}',
    '.apex-split-pane{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--bg,#0b1220)}',
    '.apex-split-head{display:flex;align-items:center;gap:2px;padding:2px 4px;overflow-x:auto;scrollbar-width:none;flex:0 0 auto}',
    '.apex-split-head button{min-height:40px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:700;white-space:nowrap;cursor:pointer}',
    '.apex-split-head button.on{background:var(--accent,#6d5cff);color:#fff}',
    '.apex-split-head .sp{flex:1 1 auto}',
    '.apex-split-frame{flex:1 1 auto;width:100%;border:0;margin:0;padding:0;display:block;min-height:0}',
    '.apex-split-div{background:var(--border,#334155);cursor:col-resize;touch-action:none;position:relative;z-index:5}',
    '.apex-split-div::after{content:"";position:absolute;inset:-8px}',
    '@media (orientation:portrait){.apex-split-div{cursor:row-resize}}',
    '.apex-split-btn{font-weight:800!important}'
  ].join('\n');
  document.head.appendChild(css);

  function ratio() {
    var v = parseFloat(localStorage.getItem('apex-split-ratio') || '0.5');
    return isFinite(v) ? Math.min(0.8, Math.max(0.2, v)) : 0.5;
  }
  function layout(split) {
    var r = ratio(), portrait = window.innerHeight > window.innerWidth;
    if (portrait) {
      split.style.gridTemplateColumns = '100%';
      split.style.gridTemplateRows = (r * 100) + '% 6px ' + ((1 - r) * 100) + '%';
    } else {
      split.style.gridTemplateRows = '100%';
      split.style.gridTemplateColumns = (r * 100) + '% 6px ' + ((1 - r) * 100) + '%';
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
      var move = function (ev) {
        var p = ev.touches ? ev.touches[0] : ev;
        var r = portrait ? (p.clientY - rect.top) / rect.height
                         : (p.clientX - rect.left) / rect.width;
        localStorage.setItem('apex-split-ratio', String(Math.min(0.8, Math.max(0.2, r))));
        layout(split);
      };
      var up = function () {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up);
        window.dispatchEvent(new Event('resize'));
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    };
    div.addEventListener('pointerdown', drag);
    split.append(div, pane);
    split.classList.add('apex-split');
    document.body.classList.add('apex-split-on');
    layout(split);
    window.dispatchEvent(new Event('resize'));
  }
  function inject() {
    document.querySelectorAll('.doc-split').forEach(function (split) {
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
  new MutationObserver(function () { inject(); })
    .observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', function () {
    document.querySelectorAll('.doc-split.apex-split').forEach(layout);
  });
  addEventListener('hashchange', function () {
    if (!document.querySelector('.doc-split.apex-split')) document.body.classList.remove('apex-split-on');
  });
  inject();
  window.ApexSplit = { open: open, close: close };
})();
