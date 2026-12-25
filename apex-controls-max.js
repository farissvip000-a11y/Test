/* APEX Controls Max — global control layer (buttons-max 2026-12-22).
   Loaded FIRST in <head> (blocking, ~small) so it can wrap click handlers
   registered later by h()/addEventListener/onclick across the whole app.
   Pattern fixes, measured on v5.278 HEAD: 539 h('button') sites vs ~94
   btn() helper calls; guardAsync only covered btn(); 57/65 async onclick
   sites had no busy state on their line; aria-busy used once in index.
   Guarantees:
   - instant pressed feedback on pointerdown (CSS .apex-pressed + :active)
   - async click => busy-pending immediately (repeat clicks on the SAME
     control blocked), spinner+aria-busy if pending >150ms, top progress
     bar if any op >800ms, "still working" note at 20s, release at 120s
   - sync throw / async rejection in a click handler => understandable
     Arabic (or EN) error toast instead of silence; AbortError suppressed
   - unhandledrejection safety net (throttled, deduped, visible-only)
   Opt-out per control: data-apex-repeat / data-apex-no-busy / aria-pressed.
   Sync handlers are never blocked (zoom, page, chips stay rapid).
   Does not touch: anatomy names/EN-after-tap, packs, PPT, brightness. */
(function () {
  'use strict';
  if (window.ApexControls) return;
  var BUSY_SHOW_MS = 150, BAR_MS = 800, STILL_MS = 20000, RELEASE_MS = 120000;
  var busyMap = new WeakMap();      // el -> token {t0, timers[]}
  var longCount = 0, barEl = null, lastToast = { msg: '', at: 0 };
  var slow = [];
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };

  /* ---------- error toast (own, longer-lived for errors) ---------- */
  function toastBox() {
    var box = document.getElementById('toasts');
    if (!box) {
      box = document.createElement('div'); box.id = 'toasts';
      box.setAttribute('aria-live', 'polite');
      (document.body || document.documentElement).appendChild(box);
    }
    return box;
  }
  function toast(msg, kind, ms) {
    var now = Date.now();
    if (msg === lastToast.msg && now - lastToast.at < 4000) return;
    lastToast = { msg: msg, at: now };
    try {
      var box = toastBox();
      while (box.children.length >= 3) box.firstChild.remove();
      var el = document.createElement('div');
      el.className = 'toast apex-toast ' + (kind || '');
      if (kind === 'err') el.setAttribute('role', 'alert');
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(function () { try { el.remove(); } catch (e) {} }, ms || (kind === 'err' ? 6500 : 3600));
    } catch (e) { /* toast is best-effort, never throw into the app */ }
  }
  function errText(e) {
    var raw = String((e && e.message) || e || '').trim();
    var low = raw.toLowerCase();
    if (!navigator.onLine || /failed to fetch|network|load failed|err_internet|err_network/.test(low))
      return L('مافي اتصال بالنت حالياً، فالعملية ما اكتملت. بياناتك المحلية محفوظة؛ جرّب تاني بعد ما يرجع النت.',
               'No internet connection right now, so this did not finish. Your local data is safe; retry when you are back online.');
    if (/quota|storage|indexeddb|database.*(full|closed)|no space/.test(low))
      return L('مساحة التخزين على الجهاز ما كافية أو قاعدة البيانات مشغولة. حرّر مساحة ثم جرّب تاني؛ بياناتك الحالية ما اتمسحت.',
               'Device storage is full or the database is busy. Free some space and retry; your current data was not deleted.');
    if (/notallowed|permission|denied/.test(low))
      return L('المتصفح رفض الإذن المطلوب (ميكروفون/كاميرا/ملفات). فعّل الإذن من إعدادات المتصفح ثم جرّب تاني.',
               'The browser denied a needed permission (mic/camera/files). Allow it in browser settings and retry.');
    if (/timeout|timed out|deadline/.test(low))
      return L('العملية أخدت وقت أطول من اللازم واتوقفت. جرّب تاني، ولو اتكررت قلّل حجم الملف أو الشبكة.',
               'This took too long and was stopped. Retry; if it repeats, try a smaller file or a better network.');
    if (/401|403|api.?key|unauthorized|invalid.*key/.test(low))
      return L('المفتاح أو تسجيل الدخول مرفوض من الخدمة. راجع المفتاح المحفوظ على جهازك في الإعدادات ثم جرّب تاني.',
               'The service rejected the key or sign-in. Check the key saved on your device in Settings and retry.');
    if (/429|rate|too many/.test(low))
      return L('الخدمة مزدحمة أو وصلت حد الطلبات مؤقتاً. استنى دقيقة وجرّب تاني.',
               'The service is busy or rate-limited for now. Wait a minute and retry.');
    var detail = raw && raw.length <= 110 ? ' (' + raw + ')' : '';
    return L('حدث خطأ والعملية ما اكتملت. جرّب تاني؛ لو اتكرر صوّر الرسالة دي وابعثها لزولاي.',
             'Something went wrong and this did not finish. Retry; if it repeats, screenshot this message for Zolai.') + detail;
  }
  function isAbort(e) {
    return !!e && (e.name === 'AbortError' || /^(abort|cancel)/i.test(String(e.message || '')));
  }
  function reportError(e, where) {
    if (isAbort(e)) return;
    try { console.error('[apex-controls]', where || 'click', e); } catch (x) {}
    toast(errText(e), 'err');
  }

  /* ---------- top progress bar for long ops ---------- */
  function bar(on) {
    longCount = Math.max(0, longCount + (on ? 1 : -1));
    try {
      if (longCount > 0 && !barEl) {
        barEl = document.createElement('div');
        barEl.id = 'apex-controls-bar';
        barEl.setAttribute('role', 'progressbar');
        barEl.setAttribute('aria-label', L('جارٍ التنفيذ', 'Working'));
        barEl.innerHTML = '<i></i>';
        (document.body || document.documentElement).appendChild(barEl);
      }
      if (barEl) barEl.classList.toggle('on', longCount > 0);
    } catch (e) {}
  }

  /* ---------- busy lifecycle ---------- */
  function setBusy(el) {
    if (busyMap.has(el)) return null;
    var tok = { t0: Date.now(), timers: [], barOn: false, done: false };
    busyMap.set(el, tok);
    try { el.setAttribute('aria-busy', 'true'); } catch (e) {}
    tok.timers.push(setTimeout(function () {
      try { el.classList.add('apex-busy-show'); if (el.classList.contains('btn')) el.classList.add('is-loading'); } catch (e) {}
    }, BUSY_SHOW_MS));
    tok.timers.push(setTimeout(function () { tok.barOn = true; bar(true); }, BAR_MS));
    tok.timers.push(setTimeout(function () {
      toast(L('العملية لسة شغالة… استنى شوية، ما تضغط تاني.', 'Still working… give it a moment, no need to tap again.'), 'info', 4200);
    }, STILL_MS));
    tok.timers.push(setTimeout(function () {
      clearBusy(el, tok);
      toast(L('العملية طالت شديد ففكّينا الزر. ممكن تكون لسة بتكمل في الخلفية؛ جرّب تاني لو ما ظهرت نتيجة.',
              'This took very long, so the button was released. It may still finish in the background; retry if nothing appears.'), 'warn', 6500);
    }, RELEASE_MS));
    return tok;
  }
  function clearBusy(el, tok) {
    if (!tok || tok.done) return;
    tok.done = true;
    tok.timers.forEach(clearTimeout);
    if (tok.barOn) bar(false);
    if (busyMap.get(el) === tok) busyMap.delete(el);
    try {
      el.classList.remove('apex-busy-show');
      /* only remove is-loading if WE added it (btn + shown); guardAsync may own it too — removing is safe, its finally also removes */
      el.classList.remove('is-loading');
      el.removeAttribute('aria-busy');
    } catch (e) {}
  }

  function isInteractive(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hasAttribute('data-apex-no-busy') || el.hasAttribute('data-apex-repeat')) return false;
    if (el.hasAttribute('aria-pressed')) return false;          /* toggles must stay tappable */
    var tag = el.tagName;
    if (tag === 'BUTTON' || tag === 'SUMMARY') return true;
    if (tag === 'INPUT') return /^(button|submit|image)$/i.test(el.type || '');
    if (tag === 'A') return !el.getAttribute('href');           /* real links navigate; no busy */
    var role = el.getAttribute && el.getAttribute('role');
    return role === 'button' || role === 'tab' || role === 'menuitem';
  }
  function controlOf(node) {
    var el = node && node.nodeType === 1 ? node : null;
    while (el && el !== document.body) {
      if (isInteractive(el)) return el;
      if (el.tagName === 'BUTTON' || el.tagName === 'A') return null; /* opted-out control: stop */
      el = el.parentElement;
    }
    return null;
  }

  /* ---------- wrapped click handler ---------- */
  function wrapHandler(fn) {
    if (fn.__apexWrapped) return fn;
    var wrapped = function (ev) {
      var el = ev && ev.currentTarget;
      if (!isInteractive(el) || el.disabled) return fn.apply(this, arguments);
      if (busyMap.has(el)) { /* repeat tap while async pending: swallow */
        if (ev.preventDefault) ev.preventDefault();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        return undefined;
      }
      var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      var r;
      try { r = fn.apply(this, arguments); }
      catch (e) { reportError(e, 'click-sync'); return undefined; }
      var dt = ((window.performance && performance.now) ? performance.now() : Date.now()) - t0;
      if (dt > 80) { slow.push({ label: (el.textContent || el.getAttribute('aria-label') || el.className || '').trim().slice(0, 40), ms: Math.round(dt), at: Date.now() }); if (slow.length > 50) slow.shift(); }
      if (r && typeof r.then === 'function') {
        var tok = setBusy(el);
        /* attach handlers: marks rejection handled + user-visible */
        r.then(function () { clearBusy(el, tok); }, function (e) { clearBusy(el, tok); reportError(e, 'click-async'); });
      }
      return r;
    };
    wrapped.__apexWrapped = true;
    wrapped.__apexOrig = fn;
    return wrapped;
  }

  /* patch addEventListener/removeEventListener for click on Elements */
  var origAdd = EventTarget.prototype.addEventListener;
  var origRemove = EventTarget.prototype.removeEventListener;
  var wrappedByOrig = new WeakMap();
  function translate(fn) {
    if (typeof fn !== 'function') return fn;
    var w = wrappedByOrig.get(fn);
    if (!w) { w = wrapHandler(fn); wrappedByOrig.set(fn, w); }
    return w;
  }
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    if (type === 'click' && this && this.nodeType === 1 && typeof fn === 'function')
      return origAdd.call(this, type, translate(fn), opts);
    return origAdd.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) {
    if (type === 'click' && typeof fn === 'function' && wrappedByOrig.has(fn))
      return origRemove.call(this, type, wrappedByOrig.get(fn), opts);
    return origRemove.call(this, type, fn, opts);
  };

  /* patch el.onclick = fn (voice/reader code assigns property handlers) */
  try {
    var proto = window.HTMLElement && HTMLElement.prototype;
    var desc = proto && Object.getOwnPropertyDescriptor(proto, 'onclick');
    if (desc && desc.configurable && desc.set && desc.get) {
      var origByEl = new WeakMap();
      Object.defineProperty(proto, 'onclick', {
        configurable: true, enumerable: desc.enumerable,
        get: function () { return origByEl.has(this) ? origByEl.get(this) : desc.get.call(this); },
        set: function (fn) {
          if (typeof fn === 'function') { origByEl.set(this, fn); desc.set.call(this, translate(fn)); }
          else { origByEl.delete(this); desc.set.call(this, fn); }
        }
      });
    }
  } catch (e) { /* fallback: capture guard below still blocks repeats once busy */ }

  /* capture-phase repeat guard: covers inline onclick="" + pre-existing
     handlers whose async work we marked busy via API, and double-taps that
     arrive before the target handler of the first tap has run. */
  origAdd.call(document, 'click', function (ev) {
    var el = controlOf(ev.target);
    if (el && busyMap.has(el)) {
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    }
  }, true);

  /* instant pressed feedback (paints before the click handler runs) */
  var pressed = null;
  function unpress() { if (pressed) { try { pressed.classList.remove('apex-pressed'); } catch (e) {} pressed = null; } }
  origAdd.call(document, 'pointerdown', function (ev) {
    var el = controlOf(ev.target) || (ev.target && ev.target.closest && ev.target.closest('a,button,[role="button"]'));
    unpress();
    if (el && !el.disabled) { pressed = el; try { el.classList.add('apex-pressed'); } catch (e) {} }
  }, { capture: true, passive: true });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
    origAdd.call(document, t, unpress, { capture: true, passive: true });
  });
  origAdd.call(document, 'scroll', unpress, { capture: true, passive: true });

  /* safety net: async work not started from a click */
  var lastRej = 0;
  origAdd.call(window, 'unhandledrejection', function (ev) {
    var e = ev && ev.reason;
    if (isAbort(e) || document.hidden) return;
    var now = Date.now();
    if (now - lastRej < 5000) return;
    lastRej = now;
    reportError(e, 'unhandledrejection');
  });

  /* ---------- public API for future/long work ---------- */
  function yieldPaint() {
    if (window.scheduler && scheduler.yield) return scheduler.yield();
    return new Promise(function (res) {
      requestAnimationFrame(function () { setTimeout(res, 0); });
    });
  }
  window.ApexControls = {
    version: 'controls-max-1',
    isBusy: function (el) { return busyMap.has(el); },
    slowHandlers: slow,
    toast: toast,
    toastError: function (e) { reportError(e, 'api'); },
    /* run fn with busy state on el; rethrows after toasting */
    busy: function (el, fn) {
      var tok = el ? setBusy(el) : null;
      return Promise.resolve().then(fn).then(
        function (v) { if (el) clearBusy(el, tok); return v; },
        function (e) { if (el) clearBusy(el, tok); reportError(e, 'api-busy'); throw e; });
    },
    guard: function (fn) { return wrapHandler(fn); },
    withTimeout: function (p, ms, labelAr, labelEn) {
      return new Promise(function (res, rej) {
        var t = setTimeout(function () {
          var e = new Error(L(labelAr || 'انتهت مهلة العملية', labelEn || 'Operation timed out'));
          e.name = 'TimeoutError'; rej(e);
        }, ms);
        Promise.resolve(p).then(function (v) { clearTimeout(t); res(v); },
                                function (e) { clearTimeout(t); rej(e); });
      });
    },
    yieldPaint: yieldPaint,
    /* chunked long loop: never blocks input for more than budgetMs at a time */
    chunked: function (items, fn, opts) {
      opts = opts || {};
      var budget = opts.budgetMs || 12, i = 0;
      function step() {
        var start = Date.now();
        while (i < items.length && Date.now() - start < budget) { fn(items[i], i); i++; }
        if (opts.onProgress) opts.onProgress(i, items.length);
        if (i < items.length) return yieldPaint().then(step);
        return i;
      }
      return Promise.resolve().then(step);
    }
  };
})();
