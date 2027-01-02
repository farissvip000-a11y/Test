/*
 * APEX 100 — Batch 01 (updates 1-15): opening speed / performance / boot.
 *
 * Scope and safety:
 * - Standalone IIFE for APEX Test integration later; this file alone does not
 *   modify the Test tree and is not published by this task.
 * - No network calls of its own: no fetch/XHR/WebSocket, no preconnect, and
 *   no remote URL is created. Item 5 only promotes an already-present
 *   data-apex-lazy-src attribute to src when its element becomes visible;
 *   integrators must point that attribute at an already-cached/local asset
 *   if they want the offline guarantee to remain absolute.
 * - No feature is removed, no floating button/UI is created (Zolai remains
 *   the only floating button), and no cancelled feature is reintroduced.
 * - Every DOM/browser API is feature-detected. The same file loads in Node
 *   with no DOM: helpers work, DOM-only apply() calls return a guarded
 *   { ok:false, reason:'no-dom' }-style result instead of throwing.
 * - applyAll() isolates failures per item so one optimisation can never
 *   break boot or offline use.
 */
(function (global) {
  'use strict';

  var VERSION = 'batch01-1.0.0';

  function isFn(v) { return typeof v === 'function'; }
  function nowOf(env) {
    if (env && env.performance && isFn(env.performance.now)) {
      return function () { return env.performance.now(); };
    }
    return function () { return Date.now(); };
  }
  function docOf(env) { return (env && env.document) || null; }
  function noDom(id) { return { ok: false, id: id, reason: 'no-dom' }; }

  /* 1 — Boot timing marks (measure, never block) ----------------------- */
  function createBootTimer(env, cap) {
    var now = nowOf(env || global);
    var limit = typeof cap === 'number' && cap > 0 ? cap : 50;
    var marks = Object.create(null);
    var order = [];
    return {
      mark: function (name) {
        var t = now();
        if (!Object.prototype.hasOwnProperty.call(marks, name)) {
          order.push(name);
          while (order.length > limit) { delete marks[order.shift()]; }
        }
        marks[name] = t;
        try {
          if (env && env.performance && isFn(env.performance.mark)) env.performance.mark('apex100:' + name);
        } catch (e) { /* timing must never break boot */ }
        return t;
      },
      measure: function (start, end) {
        if (!(start in marks) || !(end in marks)) return null;
        return marks[end] - marks[start];
      },
      has: function (name) { return name in marks; },
      snapshot: function () {
        var out = {};
        order.forEach(function (n) { out[n] = marks[n]; });
        return out;
      }
    };
  }

  /* 2 — Idle scheduler with priorities (defer non-critical boot work) -- */
  function createIdleScheduler(env) {
    env = env || global;
    var queue = [];
    var seq = 0;
    var scheduled = null; // {kind:'idle'|'timeout', id}
    var disposed = false;

    function sortQueue() {
      queue.sort(function (a, b) { return (b.priority - a.priority) || (a.seq - b.seq); });
    }
    function schedule() {
      if (disposed || scheduled || !queue.length) return;
      if (isFn(env.requestIdleCallback)) {
        scheduled = { kind: 'idle', id: env.requestIdleCallback(run, { timeout: 1000 }) };
      } else if (isFn(env.setTimeout)) {
        scheduled = { kind: 'timeout', id: env.setTimeout(function () { run(null); }, 16) };
      }
    }
    function run(deadline) {
      scheduled = null;
      if (disposed) return;
      sortQueue();
      while (queue.length) {
        if (deadline && isFn(deadline.timeRemaining) && deadline.timeRemaining() <= 0 && !deadline.didTimeout) break;
        var task = queue.shift();
        if (!task.cancelled) task.fn();
      }
      schedule();
    }
    return {
      enqueue: function (fn, priority) {
        if (!isFn(fn)) throw new TypeError('enqueue expects a function');
        var task = { id: ++seq, seq: seq, fn: fn, priority: priority || 0, cancelled: false };
        queue.push(task);
        schedule();
        return task.id;
      },
      cancel: function (id) {
        var found = false;
        queue = queue.filter(function (t) {
          if (t.id === id) { found = true; t.cancelled = true; return false; }
          return true;
        });
        return found;
      },
      size: function () { return queue.length; },
      flush: function (deadline) { run(deadline || null); },
      dispose: function () {
        disposed = true;
        queue = [];
        if (scheduled) {
          try {
            if (scheduled.kind === 'idle' && isFn(env.cancelIdleCallback)) env.cancelIdleCallback(scheduled.id);
            if (scheduled.kind === 'timeout' && isFn(env.clearTimeout)) env.clearTimeout(scheduled.id);
          } catch (e) { /* ignore */ }
          scheduled = null;
        }
      }
    };
  }

  /* 3 — Lazy init registry (initialise heavy modules on first use) ----- */
  function createLazyRegistry() {
    var factories = Object.create(null);
    var instances = Object.create(null);
    return {
      register: function (name, factory) {
        if (!isFn(factory)) throw new TypeError('register expects a factory function');
        if (name in factories) return false; // first registration wins; never silently replace
        factories[name] = factory;
        return true;
      },
      get: function (name) {
        if (!(name in factories)) return undefined;
        if (!(name in instances)) instances[name] = factories[name]();
        return instances[name];
      },
      has: function (name) { return name in factories; },
      isInitialized: function (name) { return name in instances; },
      names: function () { return Object.keys(factories); }
    };
  }

  /* 4 — Visibility gate (pause non-critical work while hidden) --------- */
  function createVisibilityGate(env) {
    env = env || global;
    var doc = docOf(env);
    var listeners = [];
    var attached = false;
    function isHidden() { return !!(doc && doc.hidden); }
    function emit() {
      var hidden = isHidden();
      listeners.slice().forEach(function (fn) { fn(hidden); });
    }
    if (doc && isFn(doc.addEventListener)) {
      doc.addEventListener('visibilitychange', emit);
      attached = true;
    }
    return {
      ok: attached,
      isHidden: isHidden,
      shouldRunNonCritical: function () { return !isHidden(); },
      onChange: function (fn) {
        listeners.push(fn);
        return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
      },
      // Test/integration seam: re-read document.hidden and notify.
      notify: emit,
      dispose: function () {
        listeners = [];
        if (attached && doc && isFn(doc.removeEventListener)) {
          doc.removeEventListener('visibilitychange', emit);
        }
        attached = false;
      }
    };
  }

  /* 5 — Intersection-gated lazy media (load only when near viewport) --- */
  function lazyReveal(env, selector) {
    env = env || global;
    var doc = docOf(env);
    if (!doc || !isFn(doc.querySelectorAll)) return noDom('B01-05');
    var els = Array.prototype.slice.call(doc.querySelectorAll(selector || '[data-apex-lazy-src]'));
    var loaded = 0;
    function load(el) {
      var src = el.dataset && el.dataset.apexLazySrc;
      if (!src) return false;
      el.src = src;
      delete el.dataset.apexLazySrc;
      if (isFn(el.removeAttribute)) el.removeAttribute('data-apex-lazy-src');
      loaded += 1;
      return true;
    }
    if (!isFn(env.IntersectionObserver)) {
      // Fallback: no observer support -> load immediately rather than
      // leaving content permanently blank.
      els.forEach(load);
      return { ok: true, id: 'B01-05', observed: 0, loaded: loaded, fallback: true, dispose: function () {} };
    }
    var observer = new env.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          load(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '200px' });
    els.forEach(function (el) { observer.observe(el); });
    return {
      ok: true, id: 'B01-05', observed: els.length,
      loadedCount: function () { return loaded; },
      dispose: function () { if (isFn(observer.disconnect)) observer.disconnect(); }
    };
  }

  /* 6 — Debounce / throttle for resize & scroll handlers --------------- */
  function debounce(fn, wait, timers) {
    timers = timers || global;
    var id = null;
    var lastArgs = null;
    var lastThis = null;
    function debounced() {
      lastArgs = arguments; lastThis = this;
      if (id !== null && isFn(timers.clearTimeout)) timers.clearTimeout(id);
      id = timers.setTimeout(function () {
        id = null;
        fn.apply(lastThis, lastArgs);
      }, wait || 0);
    }
    debounced.cancel = function () {
      if (id !== null && isFn(timers.clearTimeout)) timers.clearTimeout(id);
      id = null;
    };
    debounced.pending = function () { return id !== null; };
    return debounced;
  }
  function throttle(fn, wait, env) {
    env = env || global;
    var now = nowOf(env);
    var last = -Infinity;
    var trailingId = null;
    var lastArgs = null;
    var lastThis = null;
    function throttled() {
      var t = now();
      lastArgs = arguments; lastThis = this;
      var remaining = (wait || 0) - (t - last);
      if (remaining <= 0) {
        last = t;
        fn.apply(lastThis, lastArgs);
      } else if (trailingId === null && isFn(env.setTimeout)) {
        trailingId = env.setTimeout(function () {
          trailingId = null;
          last = now();
          fn.apply(lastThis, lastArgs);
        }, remaining);
      }
    }
    throttled.cancel = function () {
      if (trailingId !== null && isFn(env.clearTimeout)) env.clearTimeout(trailingId);
      trailingId = null;
    };
    return throttled;
  }

  /* 7 — rAF-batched, key-coalesced DOM writes -------------------------- */
  function createRafBatcher(env) {
    env = env || global;
    var pending = Object.create(null);
    var frameId = null;
    var usingRaf = isFn(env.requestAnimationFrame);
    function scheduleFrame() {
      if (frameId !== null) return;
      if (usingRaf) frameId = env.requestAnimationFrame(flush);
      else if (isFn(env.setTimeout)) frameId = env.setTimeout(flush, 16);
    }
    function flush() {
      frameId = null;
      var batch = pending;
      pending = Object.create(null);
      Object.keys(batch).forEach(function (k) { batch[k](); });
    }
    return {
      schedule: function (key, fn) {
        if (!isFn(fn)) throw new TypeError('schedule expects a function');
        pending[key] = fn; // same key coalesces: only the latest write runs
        scheduleFrame();
      },
      pendingCount: function () { return Object.keys(pending).length; },
      flush: flush,
      cancel: function () {
        pending = Object.create(null);
        if (frameId !== null) {
          try {
            if (usingRaf && isFn(env.cancelAnimationFrame)) env.cancelAnimationFrame(frameId);
            else if (isFn(env.clearTimeout)) env.clearTimeout(frameId);
          } catch (e) { /* ignore */ }
          frameId = null;
        }
      }
    };
  }

  /* 8 — Passive listeners for scroll/touch (never block scrolling) ----- */
  var PASSIVE_TYPES = { scroll: 1, touchstart: 1, touchmove: 1, wheel: 1 };
  function addPassiveListener(target, type, handler, options) {
    if (!target || !isFn(target.addEventListener)) return { ok: false, reason: 'no-target', remove: function () {} };
    var opts = {};
    if (options && typeof options === 'object') {
      Object.keys(options).forEach(function (k) { opts[k] = options[k]; });
    }
    if (PASSIVE_TYPES[type] && opts.passive === undefined) opts.passive = true;
    target.addEventListener(type, handler, opts);
    return {
      ok: true, options: opts,
      remove: function () {
        if (isFn(target.removeEventListener)) target.removeEventListener(type, handler, opts);
      }
    };
  }

  /* 9 — Offline shell-cache readiness check (read-only, no fetch) ------ */
  function checkShellCache(env, cacheName) {
    env = env || global;
    if (!env.caches || !isFn(env.caches.keys)) {
      return Promise.resolve({ ok: false, supported: false, reason: 'no-cache-api' });
    }
    // Deliberately read-only: keys()/has() only. caches.open() is never
    // called here because it would create a cache as a side effect.
    if (cacheName && isFn(env.caches.has)) {
      return env.caches.has(cacheName).then(function (has) {
        return { ok: true, supported: true, cacheName: cacheName, present: !!has };
      });
    }
    return env.caches.keys().then(function (names) {
      return { ok: true, supported: true, caches: names.slice(), count: names.length };
    });
  }

  /* 10 — Long-task monitor (evidence for jank, capped ring buffer) ----- */
  function createLongTaskMonitor(env, thresholdMs, cap) {
    env = env || global;
    var threshold = typeof thresholdMs === 'number' ? thresholdMs : 50;
    var limit = typeof cap === 'number' && cap > 0 ? cap : 50;
    var entries = [];
    var observer = null;
    function record(entry) {
      if (!entry || typeof entry.duration !== 'number' || entry.duration < threshold) return false;
      entries.push({ name: entry.name || 'longtask', duration: entry.duration, startTime: entry.startTime || 0 });
      while (entries.length > limit) entries.shift();
      return true;
    }
    var supported = false;
    try {
      if (isFn(env.PerformanceObserver)) {
        observer = new env.PerformanceObserver(function (list) {
          var got = isFn(list.getEntries) ? list.getEntries() : [];
          got.forEach(record);
        });
        observer.observe({ entryTypes: ['longtask'] });
        supported = true;
      }
    } catch (e) { supported = false; observer = null; }
    return {
      ok: true, supported: supported, thresholdMs: threshold,
      record: record,
      snapshot: function () { return entries.slice(); },
      worst: function () {
        return entries.reduce(function (m, e) { return Math.max(m, e.duration); }, 0);
      },
      dispose: function () { if (observer && isFn(observer.disconnect)) observer.disconnect(); }
    };
  }

  /* 11 — Chunked work processor (yield between time slices) ------------ */
  function processInChunks(list, worker, options) {
    options = options || {};
    var budgetMs = typeof options.budgetMs === 'number' ? options.budgetMs : 8;
    var now = options.now || nowOf(global);
    var yieldFn = options.yieldFn || function () {
      return new Promise(function (resolve) { setTimeout(resolve, 0); });
    };
    var token = options.token || null;
    var onProgress = isFn(options.onProgress) ? options.onProgress : null;
    var items = Array.prototype.slice.call(list || []);
    var index = 0;
    function step() {
      var sliceStart = now();
      while (index < items.length) {
        if (token && token.cancelled) {
          return { ok: true, processed: index, total: items.length, cancelled: true };
        }
        worker(items[index], index);
        index += 1;
        if (now() - sliceStart >= budgetMs && index < items.length) {
          if (onProgress) onProgress(index, items.length);
          return Promise.resolve(yieldFn()).then(step);
        }
      }
      if (onProgress) onProgress(index, items.length);
      return { ok: true, processed: index, total: items.length, cancelled: false };
    }
    return Promise.resolve().then(step);
  }

  /* 12 — Image loading hints (lazy + async decode, preserve explicit) -- */
  function optimizeImages(root) {
    if (!root || !isFn(root.querySelectorAll)) return noDom('B01-12');
    var imgs = Array.prototype.slice.call(root.querySelectorAll('img'));
    var changed = 0;
    imgs.forEach(function (img) {
      var eager = img.dataset && (img.dataset.eager !== undefined);
      var touched = false;
      if (!eager && isFn(img.hasAttribute) && !img.hasAttribute('loading')) {
        img.setAttribute('loading', 'lazy'); touched = true;
      }
      if (isFn(img.hasAttribute) && !img.hasAttribute('decoding')) {
        img.setAttribute('decoding', 'async'); touched = true;
      }
      if (!eager && isFn(img.hasAttribute) && !img.hasAttribute('fetchpriority')) {
        img.setAttribute('fetchpriority', 'low'); touched = true;
      }
      if (touched) changed += 1;
    });
    return { ok: true, id: 'B01-12', images: imgs.length, changed: changed };
  }

  /* 13 — Reserve media space from data-w/data-h (prevent layout shift) - */
  function reserveMediaSpace(root) {
    if (!root || !isFn(root.querySelectorAll)) return noDom('B01-13');
    var els = Array.prototype.slice.call(root.querySelectorAll('img, video'));
    var changed = 0;
    els.forEach(function (el) {
      var w = el.dataset && (el.dataset.width || el.dataset.w);
      var h = el.dataset && (el.dataset.height || el.dataset.h);
      if (!w || !h || !isFn(el.hasAttribute) || !isFn(el.setAttribute)) return;
      var touched = false;
      if (!el.hasAttribute('width')) { el.setAttribute('width', String(w)); touched = true; }
      if (!el.hasAttribute('height')) { el.setAttribute('height', String(h)); touched = true; }
      if (el.style && !el.style.aspectRatio) { el.style.aspectRatio = w + ' / ' + h; touched = true; }
      if (touched) changed += 1;
    });
    return { ok: true, id: 'B01-13', media: els.length, changed: changed };
  }

  /* 14 — Memoised JSON storage reads with TTL (no repeated parse) ------ */
  function createStorageCache(storage, options) {
    options = options || {};
    var ttlMs = typeof options.ttlMs === 'number' ? options.ttlMs : 30000;
    var now = options.now || function () { return Date.now(); };
    var cache = Object.create(null);
    var hits = 0;
    var misses = 0;
    return {
      getJSON: function (key, fallback) {
        var hit = cache[key];
        if (hit && now() - hit.at < ttlMs) { hits += 1; return hit.value; }
        misses += 1;
        if (!storage || !isFn(storage.getItem)) return fallback;
        var raw;
        try { raw = storage.getItem(key); } catch (e) { return fallback; }
        if (raw === null || raw === undefined) return fallback;
        try {
          var value = JSON.parse(raw);
          cache[key] = { value: value, at: now() };
          return value;
        } catch (e) { return fallback; } // corrupt value: fallback, never throw, never delete it
      },
      setJSON: function (key, value) {
        cache[key] = { value: value, at: now() };
        if (!storage || !isFn(storage.setItem)) return false;
        try { storage.setItem(key, JSON.stringify(value)); return true; }
        catch (e) { return false; } // quota/private mode: in-memory copy still serves reads
      },
      invalidate: function (key) { delete cache[key]; },
      stats: function () { return { hits: hits, misses: misses, keys: Object.keys(cache).length }; }
    };
  }
  function safeLocalStorage(env) {
    try { return (env && env.localStorage) || null; } catch (e) { return null; }
  }

  /* 15 — Boot watchdog + connection-state flag (no UI, no network) ----- */
  function createBootWatchdog(options) {
    options = options || {};
    var timers = options.timers || global;
    var timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 4000;
    var onTimeout = isFn(options.onTimeout) ? options.onTimeout : function () {};
    var state = 'idle';
    var id = null;
    return {
      start: function () {
        if (state === 'pending') return state;
        state = 'pending';
        id = timers.setTimeout(function () {
          if (state !== 'pending') return;
          state = 'timed-out';
          onTimeout();
        }, timeoutMs);
        return state;
      },
      ready: function () {
        if (state === 'pending' && id !== null && isFn(timers.clearTimeout)) timers.clearTimeout(id);
        if (state !== 'timed-out') state = 'ready';
        id = null;
        return state;
      },
      state: function () { return state; }
    };
  }
  function applyConnectionFlag(env) {
    env = env || global;
    var doc = docOf(env);
    if (!doc || !doc.documentElement || !isFn(env.addEventListener)) return noDom('B01-15');
    function update() {
      var online = !env.navigator || env.navigator.onLine !== false;
      if (!doc.documentElement.dataset) doc.documentElement.dataset = {};
      doc.documentElement.dataset.connection = online ? 'online' : 'offline';
      return online;
    }
    env.addEventListener('online', update);
    env.addEventListener('offline', update);
    update();
    return {
      ok: true, id: 'B01-15', update: update,
      dispose: function () {
        if (isFn(env.removeEventListener)) {
          env.removeEventListener('online', update);
          env.removeEventListener('offline', update);
        }
      }
    };
  }

  /* Item registry ------------------------------------------------------- */
  var items = [
    { id: 'B01-01', titleAr: 'قياس زمن الإقلاع بعلامات خفيفة دون حجب الفتح',
      apply: function (env) { var t = createBootTimer(env || global); t.mark('boot-start'); return { ok: true, id: 'B01-01', timer: t }; } },
    { id: 'B01-02', titleAr: 'جدولة الأعمال غير الحرجة في وقت الخمول بالأولوية',
      apply: function (env) { return { ok: true, id: 'B01-02', scheduler: createIdleScheduler(env || global) }; } },
    { id: 'B01-03', titleAr: 'تهيئة الوحدات الثقيلة عند أول استخدام فقط',
      apply: function () { return { ok: true, id: 'B01-03', registry: createLazyRegistry() }; } },
    { id: 'B01-04', titleAr: 'إيقاف الأعمال غير الحرجة عند إخفاء التطبيق',
      apply: function (env) { var g = createVisibilityGate(env || global); return { ok: g.ok, id: 'B01-04', gate: g, dispose: g.dispose }; } },
    { id: 'B01-05', titleAr: 'تحميل الوسائط الكسولة عند اقترابها من الشاشة فقط',
      apply: function (env) { return lazyReveal(env || global); } },
    { id: 'B01-06', titleAr: 'تهدئة معالجات التمرير وتغيير الحجم (debounce/throttle)',
      apply: function (env) { env = env || global; return { ok: true, id: 'B01-06',
        debounce: function (fn, wait) { return debounce(fn, wait, env); },
        throttle: function (fn, wait) { return throttle(fn, wait, env); } }; } },
    { id: 'B01-07', titleAr: 'تجميع كتابات DOM في إطار رسم واحد مع دمج المكرر',
      apply: function (env) { var b = createRafBatcher(env || global); return { ok: true, id: 'B01-07', batcher: b, dispose: b.cancel }; } },
    { id: 'B01-08', titleAr: 'مستمعات لمس وتمرير سلبية لا تحجب التمرير',
      apply: function () { return { ok: true, id: 'B01-08', add: addPassiveListener }; } },
    { id: 'B01-09', titleAr: 'فحص جاهزية كاش هيكل الأوفلاين قراءةً فقط دون شبكة',
      apply: function (env) { env = env || global; return { ok: true, id: 'B01-09',
        check: function (name) { return checkShellCache(env, name); } }; } },
    { id: 'B01-10', titleAr: 'رصد المهام الطويلة المسببة للتقطيع بسجل محدود',
      apply: function (env) { var m = createLongTaskMonitor(env || global); return { ok: true, id: 'B01-10', monitor: m, dispose: m.dispose }; } },
    { id: 'B01-11', titleAr: 'معالجة القوائم الكبيرة بشرائح زمنية تتنازل للواجهة',
      apply: function () { return { ok: true, id: 'B01-11', processInChunks: processInChunks }; } },
    { id: 'B01-12', titleAr: 'تلميحات تحميل الصور الكسول وفك الترميز غير المتزامن',
      apply: function (env) { var d = docOf(env || global); return d ? optimizeImages(d) : noDom('B01-12'); } },
    { id: 'B01-13', titleAr: 'حجز مساحة الوسائط مسبقاً لمنع قفز التخطيط',
      apply: function (env) { var d = docOf(env || global); return d ? reserveMediaSpace(d) : noDom('B01-13'); } },
    { id: 'B01-14', titleAr: 'تخزين قراءات JSON مؤقتاً بمهلة بدل إعادة التحليل',
      apply: function (env) { env = env || global; return { ok: true, id: 'B01-14',
        cache: createStorageCache(safeLocalStorage(env)) }; } },
    { id: 'B01-15', titleAr: 'حارس إقلاع يكشف بطء الفتح وعلم حالة الاتصال دون واجهة',
      apply: function (env) {
        env = env || global;
        var flag = applyConnectionFlag(env);
        var watchdog = createBootWatchdog({
          timers: env,
          onTimeout: function () {
            var d = docOf(env);
            if (d && d.documentElement) {
              if (!d.documentElement.dataset) d.documentElement.dataset = {};
              d.documentElement.dataset.boot = 'slow';
            }
          }
        });
        watchdog.start();
        return { ok: true, id: 'B01-15', watchdog: watchdog, connection: flag,
          ready: function () { return watchdog.ready(); },
          dispose: function () { watchdog.ready(); if (flag.dispose) flag.dispose(); } };
      } }
  ];

  function applyAll(env) {
    env = env || global;
    return items.map(function (item) {
      try {
        var result = item.apply(env) || {};
        return { id: item.id, ok: result.ok !== false, result: result };
      } catch (e) {
        // Isolation: a failed optimisation is reported, never fatal to boot.
        return { id: item.id, ok: false, error: String(e && e.message || e) };
      }
    });
  }

  global.APEX100B01 = {
    version: VERSION,
    items: items,
    applyAll: applyAll,
    // Pure helpers, exported for integration and Node tests.
    createBootTimer: createBootTimer,
    createIdleScheduler: createIdleScheduler,
    createLazyRegistry: createLazyRegistry,
    createVisibilityGate: createVisibilityGate,
    lazyReveal: lazyReveal,
    debounce: debounce,
    throttle: throttle,
    createRafBatcher: createRafBatcher,
    addPassiveListener: addPassiveListener,
    checkShellCache: checkShellCache,
    createLongTaskMonitor: createLongTaskMonitor,
    processInChunks: processInChunks,
    optimizeImages: optimizeImages,
    reserveMediaSpace: reserveMediaSpace,
    createStorageCache: createStorageCache,
    createBootWatchdog: createBootWatchdog,
    applyConnectionFlag: applyConnectionFlag
  };
})(typeof window !== 'undefined' ? window : globalThis);
