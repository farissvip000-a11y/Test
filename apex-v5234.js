/* APEX v5.234 anatomy guard: route chrome, Spotter sheet toggle, null guard. */
(function () {
  'use strict';
  function hideFloaters() {
    document.querySelectorAll('#apex-ai-fab,#zb-boot-fab,.zb-fab,.fp-root,#apex-excellence-fab,#apex233-btn').forEach(function (el) {
      if (el.style.display !== 'none') el.style.setProperty('display', 'none', 'important');
    });
  }
  function syncRoute() {
    var on = /^#\/anatomy/.test(location.hash || '');
    document.body.classList.toggle('anatomy-route', on);
    document.querySelectorAll('#apex-ai-fab,#zb-boot-fab,.zb-fab,.fp-root,#apex-excellence-fab,#apex233-btn').forEach(function (el) {
      if (on) el.style.setProperty('display', 'none', 'important');
      else if (el.id === 'apex-ai-fab') el.style.setProperty('display', 'flex', 'important');
      else el.style.removeProperty('display');
    });
    if (on) setTimeout(ensureSpotterToggle, 60);
  }
  function ensureSpotterToggle() {
    var host = document.getElementById('decisive-spotter');
    if (!host || host.dataset.v5234) return;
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
    root.appendChild(b);
    if (!root.querySelector('.an-exit')) {
      var x = document.createElement('button');
      x.type = 'button'; x.className = 'an-chip an-exit';
      x.textContent = ar ? '✕ خروج' : '✕ Exit';
      x.onclick = function () { location.hash = '#/today'; };
      root.appendChild(x);
    }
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
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === 'childList') m.addedNodes.forEach(scrub);
      if (document.body.classList.contains('anatomy-route')) { ensureSpotterToggle(); hideFloaters(); }
    }
    // Phase2: floaters never cover PDF/PPT reader content; restore on exit.
    var r = !!document.querySelector('.pdf-viewer,.ppt-viewer');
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
