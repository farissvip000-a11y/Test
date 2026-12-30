/* APEX v5.234 anatomy guard: route chrome, Spotter sheet toggle, null guard. */
(function () {
  'use strict';
  function hideFloaters() {
    document.querySelectorAll('#apex-ai-fab,.fp-root,#apex-excellence-fab,#apex233-btn').forEach(function (el) {
      if (el.style.display !== 'none') el.style.setProperty('display', 'none', 'important');
    });
  }
  function syncRoute() {
    var on = /^#\/anatomy/.test(location.hash || '');
    document.body.classList.toggle('anatomy-route', on);
    document.querySelectorAll('#apex-ai-fab,.fp-root,#apex-excellence-fab,#apex233-btn').forEach(function (el) {
      if (on) el.style.setProperty('display', 'none', 'important');
      else if (el.id === 'apex-ai-fab') el.style.setProperty('display', 'flex', 'important');
      else el.style.removeProperty('display');
    });
    if (on) setTimeout(ensureSpotterToggle, 60);
  }
  function ensureSpotterToggle() {
    var host = document.getElementById('decisive-spotter');
    if (!host) return;
    if (host.dataset.v5234) { /* bar may land after the toggle: move in-flow */
      var tgl = document.querySelector('.an-spotter-toggle');
      var bar0 = host.closest('.an-root')?.querySelector(':scope > .apex-section-bar');
      if (tgl && bar0 && tgl.parentElement !== bar0) bar0.appendChild(tgl);
      return;
    }
    host.dataset.v5234 = '1';
    host.hidden = true; // training station is a sheet on demand, never squeezes the model
    var root = host.closest('.an-root') || host.parentElement;
    if (!root) return;
    var ar = (document.documentElement.lang || 'ar').indexOf('ar') === 0;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'an-chip an-spotter-toggle';
    b.setAttribute('aria-expanded', 'false');
    b.textContent = ar ? '🎯 محطة التدريب' : '🎯 Training station';
    b.onclick = function () {
      host.hidden = !host.hidden;
      b.setAttribute('aria-expanded', String(!host.hidden));
      b.textContent = host.hidden ? (ar ? '🎯 محطة التدريب' : '🎯 Training station')
        : (ar ? '✕ إغلاق المحطة' : '✕ Close station');
    };
    /* Fariss 2026-12-30 screen use: Zolai is the only floating
       button — the spotter toggle lives in the in-flow section bar
       beside split, costing zero model height. */
    var bar = root.querySelector(':scope > .apex-section-bar');
    (bar || root).appendChild(b);
  }
  // Display-layer contract: null/undefined/NaN never reach the student.
  function scrub(node) {
    if (!node || node.nodeType !== 1) return;
    var w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    var t;
    while ((t = w.nextNode())) {
      if (/^\s*(null|undefined|NaN)\s*$/.test(t.nodeValue)) t.nodeValue = '—';
      else if (/\b(null|undefined)\b/.test(t.nodeValue) && t.parentElement && t.parentElement.closest('.an-root'))
        t.nodeValue = t.nodeValue.replace(/\b(null|undefined)\b/g, '—');
    }
  }
  var readerOn = false;
  var mo = new MutationObserver(function (muts) {
    var anatomy = document.body.classList.contains('anatomy-route');
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      /* perf: skip stage/canvas churn; spotter/floaters once per batch,
         not once per mutation record (was hanging viewer buttons) */
      if (m.target && m.target.closest && m.target.closest('.an-stage,.an-tray,.an-drawer,canvas')) continue;
      if (m.type === 'childList') m.addedNodes.forEach(scrub);
    }
    var addedRelevant = muts.some(function (m) { return [...m.addedNodes].some(function (n) {
      return n.nodeType === 1 && (n.matches('.an-root,#apex-ai-fab,.fp-root,#apex-excellence-fab,#apex233-btn,.pdf-viewer,.ppt-viewer') ||
        n.querySelector('.an-root,#apex-ai-fab,.fp-root,#apex-excellence-fab,#apex233-btn,.pdf-viewer,.ppt-viewer')); }); });
    if (anatomy && addedRelevant) { ensureSpotterToggle(); hideFloaters(); }
    // Phase2: floaters never cover PDF/PPT reader content; restore on exit.
    var r = addedRelevant && !!document.querySelector('.pdf-viewer,.ppt-viewer'); /* perf: no reader scan per batch */
    if (r) { readerOn = true; hideFloaters(); }
    else if (readerOn) { readerOn = false; syncRoute(); }
  });
  function boot() {
    syncRoute();
    addEventListener('hashchange', syncRoute);
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
  window.__apexV5234 = { syncRoute: syncRoute, scrub: scrub };
})();
