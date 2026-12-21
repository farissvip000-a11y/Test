/* APEX v5.251 — anatomy exit/back loop fix (Fariss phone defect 2026-12-21).
   Defect: "خروج" left anatomy entirely (#/today); tapping anatomy again
   returned to the same trapped fullscreen skeleton with no menu visible.
   Fix, two-step exit + deterministic entry:
   1) Entering #/anatomy ALWAYS starts at the anatomy menu: nav unfolded,
      model-only/panel folds cleared, scroll reset, spotter sheet closed.
   2) Exit press 1 (menu folded / panel open / model-only): unfold back to
      the anatomy menu, stay in anatomy. Label says where it goes.
   3) Exit press 2 (menu already visible): leave to #/today and arm a reset
      flag so the next anatomy entry starts at the menu — no loop.
   4) Explicit "قائمة التشريح" chip in the reserved top strip.
   5) Browser/phone back into anatomy gets the same menu reset.
   Nothing overlays the model: chips live in the reserved top strip. */
(function () {
  'use strict';
  var RESET_KEY = 'apex251-anatomy-reset';
  function ar() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0; }
  function onAnatomy() { return /^#\/anatomy/.test(location.hash || ''); }
  function root() { return document.querySelector('.an-root'); }
  function navVisible(r) {
    if (!r) return false;
    if (r.classList.contains('apex238-modelonly') || r.classList.contains('apex238-navfold')) return false;
    var nav = r.querySelector('.an-nav');
    if (!nav) return false;
    var cs = getComputedStyle(nav), b = nav.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && b.height > 8 && b.bottom > 0 && b.top < innerHeight;
  }
  function panelOpen(r) {
    return !!(r && (r.classList.contains('apex238-panelopen') ||
      r.querySelector('.apex238-panel.has') ||
      (document.getElementById('decisive-spotter') && !document.getElementById('decisive-spotter').hidden)));
  }
  function showMenu(r) {
    if (!r) return false;
    r.classList.remove('apex238-modelonly', 'apex238-navfold', 'apex238-panelopen', 'apex238-panelfull');
    // Root cause (slice 1): v5238 persists navFold/modelOnly in localStorage
    // and reapplies on every new root — clear the persisted fold too.
    try { var lay = JSON.parse(localStorage.getItem('apex.v5238.layout') || '{}');
      lay.navFold = false; lay.modelOnly = false;
      localStorage.setItem('apex.v5238.layout', JSON.stringify(lay)); } catch (e) { /* noop */ }
    var spot = document.getElementById('decisive-spotter');
    if (spot) spot.hidden = true;
    var tog = r.querySelector('.an-spotter-toggle');
    if (tog) { tog.setAttribute('aria-expanded', 'false'); tog.textContent = ar() ? '🎯 محطة التدريب' : '🎯 Training station'; }
    try { scrollTo(0, 0); } catch (e) { /* noop */ }
    var nav = r.querySelector('.an-nav');
    if (nav) nav.scrollIntoView({ block: 'start' });
    syncExit(r);
    return navVisible(r);
  }
  function syncExit(r) {
    r = r || root(); if (!r) return;
    var x = r.querySelector('.an-exit'); if (!x) return;
    var menu = navVisible(r) && !panelOpen(r);
    x.textContent = menu ? (ar() ? '✕ خروج من التشريح' : '✕ Exit anatomy')
                         : (ar() ? '⬆ قائمة التشريح' : '⬆ Anatomy menu');
    x.dataset.apex251State = menu ? 'menu' : 'model';
    x.setAttribute('aria-label', x.textContent);
  }
  function exitStep() {
    var r = root();
    if (r && (!navVisible(r) || panelOpen(r))) { showMenu(r); return 'menu'; }
    try { sessionStorage.setItem(RESET_KEY, '1'); } catch (e) { /* noop */ }
    location.hash = '#/today';
    return 'today';
  }
  function ensureChips(r) {
    if (!r) return;
    var top = r.querySelector('.apex238-top') || r;
    var x = r.querySelector('.an-exit');
    if (!x) {
      x = document.createElement('button');
      x.type = 'button'; x.className = 'an-chip an-exit';
      top.appendChild(x);
    }
    if (!x.dataset.apex251) {
      x.dataset.apex251 = '1';
      x.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); exitStep(); };
    }
    if (!r.querySelector('.an-menu251')) {
      var m = document.createElement('button');
      m.type = 'button'; m.className = 'an-chip an-menu251';
      m.textContent = ar() ? '☰ قائمة التشريح' : '☰ Anatomy menu';
      m.onclick = function () { showMenu(root()); };
      top.appendChild(m);
    }
    syncExit(r);
  }
  var wasAnatomy = false;
  function route() {
    var now = onAnatomy();
    if (now && !wasAnatomy) {
      // Deterministic entry: menu first, never the trapped model view.
      var tries = 0;
      (function settle() {
        var r = root();
        if (r) { ensureChips(r); showMenu(r); }
        if (++tries < 20 && onAnatomy()) setTimeout(settle, 120);
      })();
      try { sessionStorage.removeItem(RESET_KEY); } catch (e) { /* noop */ }
    }
    wasAnatomy = now;
  }
  var mo = new MutationObserver(function () {
    if (!onAnatomy()) return;
    var r = root(); if (r) ensureChips(r);
  });
  function boot() {
    route();
    addEventListener('hashchange', route);
    addEventListener('popstate', route);
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
  window.__apexV5251 = { version: '5.252', showMenu: showMenu, exitStep: exitStep, navVisible: navVisible, syncExit: syncExit };
})();
