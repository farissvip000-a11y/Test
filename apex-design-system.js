/* APEX 27 v5.309 — design-system runtime companion (ChatGPT atlas batch).
   CSS (apex-design.css, loaded last) carries the visual system; this file
   only normalizes what CSS cannot reach:
   - icon-only buttons get an accessible name from their title/text
   - emoji glyphs used as icons get the unified .ic-emoji box
   - long modals are marked .is-long so sticky save/cancel + sheet
     behaviour is measurable; first field focus is preserved by core
   - the compact update pill gains a dismiss (✕) without touching the
     update handshake (accept/later/auto-accept stay in apex-core.js)
   - window.ApexDesign builders for empty/loading/error/success states
     so every section renders states from one component (.ds-state)
   No feature, reader, offline, anatomy, Mind Studio or RUN behaviour is
   changed here. Everything is best-effort and guarded. */
(function () {
  'use strict';
  var VERSION = '5.309';
  var EMOJI_RE = /^[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\s]+$/u;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* One state component for the whole app. kind: empty|loading|error|
     success|warning|info|offline. Returns an HTML string (callers that
     build DOM nodes can use stateNode). Action is optional. */
  var STATE_ICON = { empty: '○', loading: '', error: '!', success: '✓', warning: '⚠', info: 'i', offline: '◌' };
  var STATE_ROLE = { error: 'alert', loading: 'status', success: 'status', offline: 'status' };
  function stateHTML(opts) {
    opts = opts || {};
    var kind = STATE_ICON.hasOwnProperty(opts.kind) ? opts.kind : 'empty';
    var icon = kind === 'loading'
      ? '<span class="ds-spinner" aria-hidden="true"></span>'
      : '<span aria-hidden="true">' + esc(opts.icon || STATE_ICON[kind]) + '</span>';
    var action = opts.actionLabel
      ? '<div class="ds-state__actions"><button type="button" class="btn" data-ds-action>' + esc(opts.actionLabel) + '</button></div>'
      : '';
    return '<div class="ds-state ds-state--' + kind + (opts.compact ? ' ds-state--compact' : '') + '"' +
      (STATE_ROLE[kind] ? ' role="' + STATE_ROLE[kind] + '"' : '') +
      (kind === 'loading' ? ' aria-busy="true"' : '') + '>' +
      '<span class="ds-state__icon">' + icon + '</span>' +
      (opts.title ? '<h3 class="ds-state__title">' + esc(opts.title) + '</h3>' : '') +
      (opts.body ? '<p class="ds-state__body">' + esc(opts.body) + '</p>' : '') +
      action + '</div>';
  }
  function skeletonHTML(lines) {
    var n = Math.max(1, Math.min(8, lines || 3)), out = '';
    for (var i = 0; i < n; i++) out += '<div class="ds-skel-line' + (i === n - 1 ? ' short' : '') + '"></div>';
    return '<div class="ds-skeleton" aria-busy="true" role="status" style="display:grid;gap:10px">' + out + '</div>';
  }

  function normalizeButton(btn) {
    if (!btn || btn.dataset.dsNorm) return;
    btn.dataset.dsNorm = '1';
    var text = (btn.textContent || '').trim();
    /* icon-only: single emoji/symbol or an svg with no visible text */
    var iconOnly = btn.classList.contains('icon') ||
      (text && text.length <= 3 && EMOJI_RE.test(text)) ||
      (!text && btn.querySelector('svg'));
    if (iconOnly && !btn.getAttribute('aria-label')) {
      var name = btn.getAttribute('title') || text;
      if (name) btn.setAttribute('aria-label', name);
    }
    if (text && text.length <= 3 && EMOJI_RE.test(text) && !btn.querySelector('.ic-emoji')) {
      btn.innerHTML = '<span class="ic-emoji" aria-hidden="true">' + esc(text) + '</span>';
    }
    btn.querySelectorAll('svg.ic').forEach(function (s) { s.setAttribute('aria-hidden', 'true'); });
  }

  function enhanceModal(box) {
    if (!box || box.dataset.dsSheet) return;
    box.dataset.dsSheet = '1';
    var actions = box.querySelector(':scope > .actions');
    if (actions) actions.classList.add('form-actions');
    /* long form: content taller than the sheet -> sticky actions matter */
    requestAnimationFrame(function () {
      if (box.scrollHeight > box.clientHeight + 40) box.classList.add('is-long');
    });
  }

  function enhanceUpdatePill(el) {
    if (!el || el.dataset.dsPill) return;
    el.dataset.dsPill = '1';
    if (el.id === 'zb-sw-update') {
      /* whole pill reloads on tap; add a real dismiss that does not */
      var x = document.createElement('button');
      x.type = 'button'; x.className = 'apex-update-x'; x.textContent = '✕';
      x.setAttribute('aria-label', 'إخفاء تنبيه التحديث · Dismiss update notice');
      x.addEventListener('click', function (e) { e.stopPropagation(); el.remove(); });
      el.appendChild(x);
    }
  }

  /* Phase6 (Fariss 2026-12-23): the floating «الميزات» button is deleted
     from every surface. The features themselves stay; only the floater
     goes. Removed here (design/floating layer) whenever it is (re)added,
     and display:none in apex-design.css P6.0 as the first-paint guard. */
  function killFeaturesButton() {
    var b = document.getElementById('apex-f100-btn');
    if (b) b.remove();
  }

  /* Phase6 (Fariss 2026-12-23 «بدل زر ز عايز زر يكون زولاي»): the Zolai
     floater reads «زولاي», not «ز». Boot FAB is labelled in index.html;
     the bridge FAB (apex-bridge.js, outside this layer) is relabelled
     here — text node only, badge/drag/click untouched. CSS P6.8 makes
     it a pill in the same slot. */
  function labelZolaiButton() {
    document.querySelectorAll('#zb-boot-fab,.zb-fab').forEach(function (fab) {
      for (var i = 0; i < fab.childNodes.length; i++) {
        var n = fab.childNodes[i];
        if (n.nodeType === 3 && n.textContent.trim() === 'ز') { n.textContent = 'زولاي'; break; }
      }
    });
  }

  /* Phase6 device adaptation: one measured class per device/orientation
     on <html> (CSS media queries carry layout pre-JS; this makes the
     class explicit, testable, and available to every component). */
  function deviceClass() {
    var w = innerWidth, h = innerHeight, land = w > h;
    if (w <= 380) return 'phone-s';
    if (w <= 600) return land ? 'phone-l' : 'phone';
    if (!land && w <= 1100) return 'tablet-p';
    if (land && w < 1200) return 'tablet-l';
    return 'laptop';
  }
  function paintDevice() {
    try {
      var root = document.documentElement;
      root.dataset.deviceClass = deviceClass();
      root.dataset.orientation = innerWidth > innerHeight ? 'landscape' : 'portrait';
    } catch (e) { /* best-effort */ }
  }

  /* Phase6: a dragged focus timer keeps inline left/top; on resize or
     rotation that stranded it mid-screen / over the bottom nav (measured
     x=336 stale at 430px). Re-clamp into the viewport, above the nav. */
  function clampFloaters() {
    try {
      var nav = document.getElementById('bottomnav');
      var navH = nav && getComputedStyle(nav).display !== 'none' ? nav.offsetHeight : 0;
      document.querySelectorAll('.fp-root,.zb-fab').forEach(function (el) {
        if (!el.style.left && !el.style.top) return; /* slot-positioned */
        var w = el.offsetWidth || 56, h = el.offsetHeight || 56;
        var x = Math.min(Math.max(4, el.offsetLeft), Math.max(4, innerWidth - w - 4));
        var y = Math.min(Math.max(4, el.offsetTop), Math.max(4, innerHeight - navH - h - 8));
        el.style.left = x + 'px'; el.style.top = y + 'px';
        el.style.right = 'auto'; el.style.bottom = 'auto';
      });
    } catch (e) { /* best-effort */ }
  }

  /* Phase6 anatomy anti-flash: CSS hides legacy chrome until the studio
     root lands, with a 2.2s reveal fallback if the studio script is
     dead. When the studio IS present but the GLB/stage is slow, keep
     waiting (ds-an-waiting) so the old UI never flashes mid-load. */
  var anPoll = null;
  function anatomyWait() {
    var root = document.querySelector('.an-root:not(.an-studio-root)');
    if (!root) { if (anPoll) { clearInterval(anPoll); anPoll = null; } return; }
    if (window.ApexAnatomyStudio) root.classList.add('ds-an-waiting');
    if (!anPoll) {
      var tries = 0;
      anPoll = setInterval(function () {
        tries++;
        var r = document.querySelector('.an-root:not(.an-studio-root)');
        if (!r || tries > 40) { clearInterval(anPoll); anPoll = null; if (r) r.classList.remove('ds-an-waiting'); return; }
        if (window.ApexAnatomyStudio) r.classList.add('ds-an-waiting');
      }, 400);
    }
  }

  function scan(root) {
    try {
      killFeaturesButton();
      labelZolaiButton();
      anatomyWait();
      clampFloaters();
      (root || document).querySelectorAll('button').forEach(normalizeButton);
      (root || document).querySelectorAll('.modal').forEach(enhanceModal);
      ['apex-update-banner', 'apex-updated-note', 'zb-sw-update'].forEach(function (id) {
        enhanceUpdatePill(document.getElementById(id));
      });
    } catch (e) { /* design normalization is best-effort */ }
  }

  var queued = false;
  function queue() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; scan(document); });
  }

  function init() {
    paintDevice();
    scan(document);
    var rzQueued = false;
    addEventListener('resize', function () {
      if (rzQueued) return; rzQueued = true;
      requestAnimationFrame(function () { rzQueued = false; paintDevice(); clampFloaters(); });
    }, { passive: true });
    addEventListener('orientationchange', function () {
      setTimeout(function () { paintDevice(); clampFloaters(); }, 60);
    }, { passive: true });
    try {
      /* body: modals/banners/FABs are appended there. #view: route renders.
         No subtree observer (v5.208 perf lesson); clicks + hashchange
         catch async in-view additions, rAF-throttled. */
      var mo = new MutationObserver(queue);
      mo.observe(document.body, { childList: true, subtree: false });
      var view = document.getElementById('view');
      if (view) mo.observe(view, { childList: true, subtree: false });
    } catch (e) { /* older engines: initial scan already applied */ }
    addEventListener('hashchange', queue, { passive: true });
    addEventListener('click', function () { setTimeout(queue, 80); }, { passive: true, capture: true });
  }

  var api = {
    version: VERSION,
    stateHTML: stateHTML,
    skeletonHTML: skeletonHTML,
    emptyHTML: function (o) { return stateHTML(Object.assign({ kind: 'empty' }, o)); },
    errorHTML: function (o) { return stateHTML(Object.assign({ kind: 'error' }, o)); },
    successHTML: function (o) { return stateHTML(Object.assign({ kind: 'success' }, o)); },
    loadingHTML: function (o) { return stateHTML(Object.assign({ kind: 'loading' }, o)); },
    scan: scan,
    deviceClass: deviceClass,
    clampFloaters: clampFloaters,
    _esc: esc
  };
  if (typeof window !== 'undefined') {
    window.ApexDesign = api;
    if (typeof document !== 'undefined' && document.body) init();
    else if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
