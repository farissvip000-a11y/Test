/* APEX v5.253 — EMERGENCY freeze fix (Fariss phone hung, anatomy dead,
   2026-12-21 11:53). Root cause in v5.252: the body MutationObserver called
   ensureChips()->syncExit() on EVERY mutation, and syncExit unconditionally
   assigned x.textContent. A textContent write is itself a childList
   mutation, so the observer re-fired forever in a microtask loop, starving
   rendering/input and freezing the whole phone. Fix: write only on change,
   coalesce observer work, ignore own-chip mutations, circuit-breaker that
   disconnects the observer if it ever storms again.
   APEX v5.251 — anatomy exit/back loop fix (Fariss phone defect 2026-12-21).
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
      if (lay.navFold || lay.modelOnly) { lay.navFold = false; lay.modelOnly = false;
        localStorage.setItem('apex.v5238.layout', JSON.stringify(lay)); } } catch (e) { /* noop */ }
    var spot = document.getElementById('decisive-spotter');
    if (spot && !spot.hidden) spot.hidden = true;
    var tog = r.querySelector('.an-spotter-toggle');
    var togLabel = ar() ? '🎯 محطة التدريب' : '🎯 Training station';
    if (tog) { if (!tog.getAttribute || tog.getAttribute('aria-expanded') !== 'false') tog.setAttribute('aria-expanded', 'false');
      if (tog.textContent !== togLabel) tog.textContent = togLabel; }
    var nav = r.querySelector('.an-nav');
    if (nav && !navVisible(r)) { try { scrollTo(0, 0); } catch (e) { /* noop */ }
      nav.scrollIntoView({ block: 'start' }); }
    syncExit(r);
    return navVisible(r);
  }
  function syncExit(r) {
    r = r || root(); if (!r) return;
    var x = r.querySelector('.an-exit'); if (!x) return;
    var menu = navVisible(r) && !panelOpen(r);
    var label = menu ? (ar() ? '✕ خروج من التشريح' : '✕ Exit anatomy')
                     : (ar() ? '⬆ قائمة التشريح' : '⬆ Anatomy menu');
    // v5.253 freeze fix: NEVER write unconditionally. A textContent write is
    // a childList mutation; the body observer would re-fire on our own write
    // forever (microtask loop = frozen phone). Write only on real change.
    if (x.textContent !== label) x.textContent = label;
    var state = menu ? 'menu' : 'model';
    if (x.dataset.apex251State !== state) x.dataset.apex251State = state;
    if (!x.getAttribute || x.getAttribute('aria-label') !== label) x.setAttribute('aria-label', label);
  }
  function exitStep() {
    var r = root();
    if (r && (!navVisible(r) || panelOpen(r))) { showMenu(r); return 'menu'; }
    try { sessionStorage.setItem(RESET_KEY, '1'); } catch (e) { /* noop */ }
    location.hash = '#/today';
    return 'today';
  }
  function ensureChips(r) {
    if (!document.getElementById('apex251-css')) { var st=document.createElement('style'); st.id='apex251-css';
      st.textContent='.apex238-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.apex238-top>*{flex:0 1 auto;min-width:0}.an-bar{flex-wrap:wrap!important;overflow-x:visible!important}.an-bar input[type=search]{flex:1 1 150px!important;min-width:0}';
      document.head.appendChild(st); }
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
    var r0 = now ? root() : null;
    var trapped = !!(r0 && (r0.classList.contains('apex238-modelonly') || r0.classList.contains('apex238-navfold')));
    if (now && (!wasAnatomy || trapped)) {
      // Deterministic entry: menu first, never the trapped model view.
      // v5.253: stop as soon as the menu is actually visible (was a fixed
      // 20x120ms hammer that kept touching layout/scroll on a weak phone).
      var tries = 0;
      (function settle() {
        var r = root();
        if (r) { ensureChips(r); if (showMenu(r)) return; }
        if (++tries < 8 && onAnatomy()) setTimeout(settle, 150);
      })();
      try { sessionStorage.removeItem(RESET_KEY); } catch (e) { /* noop */ }
    }
    wasAnatomy = now;
  }
  // v5.253: coalesced, self-ignoring observer with a circuit breaker.
  // - Mutations inside our own chips are ignored (they are our writes).
  // - Work is coalesced to at most one run per 60ms, never a microtask loop.
  // - If it ever fires >60 times in 1s, it disconnects itself permanently:
  //   a missing chip is recoverable, a frozen phone is not.
  var moScheduled = false, moFires = [], moDead = false;
  var mo = new MutationObserver(function (muts) {
    if (moDead || !onAnatomy()) return;
    var relevant = false;
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target;
      var inChip = t && t.closest && t.closest('.an-exit,.an-menu251');
      if (!inChip) { relevant = true; break; }
    }
    if (!relevant || moScheduled) return;
    moScheduled = true;
    setTimeout(function () {
      moScheduled = false;
      var now = Date.now();
      moFires = moFires.filter(function (ts) { return now - ts < 1000; });
      moFires.push(now);
      if (moFires.length > 60) { moDead = true; try { mo.disconnect(); } catch (e) { /* noop */ } return; }
      if (!onAnatomy()) return;
      var r = root(); if (r) ensureChips(r);
    }, 60);
  });
  function boot() {
    route();
    addEventListener('hashchange', route);
    addEventListener('popstate', route);
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
  window.__apexV5251 = { version: '5.253', showMenu: showMenu, exitStep: exitStep, navVisible: navVisible, syncExit: syncExit };
})();
