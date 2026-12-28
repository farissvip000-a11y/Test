/* APEX v10 (trial, DEVICE UNVERIFIED) — central Gemini quota gate.
 *
 * ONE gate for every direct Gemini fetch in APEX. Loaded early in
 * index.html (right after apex-controls-max.js, before every other
 * script) and wraps window.fetch, so every existing call site —
 * apex-ai (gemFetch/callGemini/stream/interactions/image/ping),
 * apex-generate (gmFetch), apex-library (upload/transcribe/subtitles),
 * apex-vt + video-translator + audio-lecture, apex-motivator,
 * apex-term-lens, apex-pick-study, apex-pick-video, apex-voice-saver,
 * apex-quality (auth_tokens), and the inline index.html paths
 * (liveWsUrl auth_tokens, read-aloud TTS) — passes through here with
 * zero call-site rewrites. Non-Gemini fetches pass through untouched.
 * The service worker is out of scope (it never calls Gemini).
 * WebSocket Live voice is not fetch and is not gated here; its
 * auth_tokens mint IS a fetch and is gated.
 *
 * Honest counting (Fariss limits: 5/min, 500/day per key):
 *  - Only generation-class requests burn the 5/500 counter:
 *    :generateContent, :streamGenerateContent, :predict, /interactions,
 *    and any unknown generativelanguage POST (conservative default).
 *  - Known non-generation calls (GET models list, auth_tokens mint,
 *    Files upload-start) are routed + budget/cooldown governed but do
 *    NOT burn the generation counter — Google does not count them as
 *    model requests, so counting them would lie about what remains.
 *  - File-status polls (GET /v1beta/files/...) and the upload-data
 *    finalize call (upload URL, no key header) are routed for abort
 *    linking only: no counter, no budget, no cooldown. Polling every
 *    2s must never eat the daily generation quota.
 *  - Keys are fingerprinted (FNV hash + length); the raw key is never
 *    stored, logged, or put in an error. State persists in
 *    localStorage (counts by fingerprint, minute window, cooldowns),
 *    so a reload does not reset the minute window or a cooldown.
 *  - The quota day is the Pacific day (Google resets at midnight
 *    Pacific), matching the existing APEX counters.
 *  - A request counts when it is admitted and fired. If admission
 *    blocks it (daily full / cooldown too long / user abort while
 *    waiting) nothing fires and nothing is counted.
 *
 * Attempt budget (against hidden retries/fallbacks):
 *  - Explicit action: ApexGeminiGate.beginAction({budget}) ->
 *    action.fetch(...) / gate.fetch(url, init, {action}); every
 *    attempt (retry, model fallback, key rotation) counts from the
 *    same budget, success or failure, and the attempt past the limit
 *    never fires — it throws an honest Arabic message instead.
 *  - Implicit burst (uninstrumented call sites): attempts with no
 *    idle gap share one budget (default 16). A successful response
 *    refunds one slot, so a legitimate chunked job (video parts, TTS
 *    parts, slide parts) whose requests succeed is never strangled,
 *    while a failure/retry storm accumulates and stops at the limit.
 *    The burst resets after an idle gap (default 30s) with nothing
 *    in flight.
 *
 * Cancellation + cooldown:
 *  - The caller's AbortSignal is linked to an internal controller
 *    handed to the real fetch: aborting actually cancels the network
 *    request, and aborting while paced/cooled-down rejects promptly
 *    without firing. cancelAll() aborts everything in flight/waiting.
 *  - 403/429 set a per-key-fingerprint cooldown (Retry-After /
 *    retryDelay honoured, per-day quota marks the day honestly full).
 *    The key is never killed, deleted, or labelled dead here; after
 *    the cooldown the same key works again. The 403/429 response
 *    itself is returned unchanged so existing callers classify it.
 *  - Paced/cooldown waits are bounded (default 90s); a longer wait
 *    throws an Arabic gate error (code daily/rate/budget/cooldown,
 *    status 429, local=true, gemGate=<kind>) instead of hanging.
 */
(function (global) {
  'use strict';

  var HOST = 'generativelanguage.googleapis.com';
  var STORE_KEY = 'apex_gemini_gate_v1';
  var DEFAULTS = {
    rpm: 5, rpd: 500, windowMs: 60000,
    maxWaitMs: 90000,               // longest silent pace/cooldown wait
    actionBudget: 16,               // implicit burst budget
    explicitBudget: 12,             // beginAction default budget
    idleMs: 30000,                  // implicit burst idle reset
    cooldown403Ms: 60000,
    cooldown429Ms: 20000,
    cooldownCapMs: 300000
  };

  /* ---------- small helpers ---------- */
  function abortError() {
    try { return new DOMException('Aborted', 'AbortError'); }
    catch (e) { var err = new Error('Aborted'); err.name = 'AbortError'; return err; }
  }
  function cleanKey(k) { return String(k == null ? '' : k).trim().replace(/[^\x21-\x7E]/g, ''); }
  // Fingerprint only: two FNV-1a passes + length. Never the key itself.
  function fingerprint(key) {
    var s = cleanKey(key);
    if (!s) return 'nokey';
    var h1 = 0x811c9dc5, h2 = 0x01000193 ^ s.length;
    for (var i = 0; i < s.length; i++) {
      h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (s.charCodeAt(s.length - 1 - i) + i), 0x85ebca6b) >>> 0;
    }
    return 'g' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') + '-' + s.length;
  }
  function pacificDay(ms) {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
    } catch (e) {
      var d = new Date(ms);
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
  }
  // Next midnight in America/Los_Angeles as epoch ms (Google quota reset).
  function nextPacificMidnight(ms) {
    try {
      var fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      var parts = {};
      fmt.formatToParts(new Date(ms)).forEach(function (p) { parts[p.type] = Number(p.value); });
      var asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute, parts.second);
      var offset = asUtc - Math.floor(ms / 1000) * 1000; // Pacific wall clock minus UTC
      var nextWall = Date.UTC(parts.year, parts.month - 1, parts.day + 1, 0, 0, 0);
      return nextWall - offset;
    } catch (e) { return ms + 3600000; }
  }
  function headerGet(headers, name) {
    if (!headers) return '';
    try {
      if (typeof headers.get === 'function') return headers.get(name) || '';
      if (Array.isArray(headers)) {
        for (var i = 0; i < headers.length; i++) {
          var pair = headers[i];
          if (pair && String(pair[0]).toLowerCase() === name) return String(pair[1] || '');
        }
        return '';
      }
      for (var k in headers) if (Object.prototype.hasOwnProperty.call(headers, k) && k.toLowerCase() === name) return String(headers[k] || '');
    } catch (e) { /* fall through */ }
    return '';
  }
  function urlOf(input) {
    try {
      var raw = typeof input === 'string' ? input : (input && input.url) || String(input || '');
      return new URL(raw, (global && global.location && global.location.href) || 'https://apex.invalid/');
    } catch (e) { return null; }
  }
  // 'quota' | 'metered' | 'status' | 'upload-data' | null (not Gemini)
  function classifyUrl(u, method) {
    if (!u || u.hostname !== HOST) return null;
    var path = u.pathname || '';
    var m = String(method || 'GET').toUpperCase();
    if (path.indexOf('/upload/') === 0 && u.searchParams && u.searchParams.has('upload_id')) return 'upload-data';
    if (m === 'GET' && /\/v1(?:beta|alpha)?\/files(\/[^/]+)?$/.test(path)) return 'status';
    if (/:(generateContent|streamGenerateContent|predict)$/.test(path)) return 'quota';
    if (/\/interactions$/.test(path)) return 'quota';
    if (/\/auth_tokens$/.test(path)) return 'metered';
    if (m === 'GET' && /\/models$/.test(path)) return 'metered';
    if (/^\/upload\/v1(?:beta|alpha)?\/files$/.test(path)) return 'metered'; // upload start
    return 'quota'; // unknown Gemini endpoint: count it, never undercount
  }
  function gateError(kind, message, extra) {
    var e = new Error(message);
    e.name = 'GeminiGateError';
    e.gemGate = kind;
    e.code = kind === 'budget' ? 'budget' : kind === 'daily' ? 'daily' : 'rate';
    e.gemClass = kind === 'daily' ? 'daily' : 'rate';
    e.status = 429;
    e.local = true; // existing retry wrappers must not retry a gate stop
    if (extra) Object.assign(e, extra);
    return e;
  }
  function defaultSleep(ms, signal) {
    return new Promise(function (resolve, reject) {
      if (signal && signal.aborted) return reject(abortError());
      var t = setTimeout(function () { cleanup(); resolve(); }, ms);
      function onAbort() { clearTimeout(t); cleanup(); reject(abortError()); }
      function cleanup() { if (signal) signal.removeEventListener('abort', onAbort); }
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
  }
  function safeStorage() {
    try { return global.localStorage || null; } catch (e) { return null; }
  }

  /* ---------- gate factory (injectable for tests) ---------- */
  function createGate(opts) {
    opts = opts || {};
    var nativeFetch = opts.fetchImpl || (typeof global.fetch === 'function' ? global.fetch.bind(global) : null);
    if (!nativeFetch) throw new Error('ApexGeminiGate: no fetch implementation');
    var storage = opts.storage !== undefined ? opts.storage : safeStorage();
    var now = opts.now || function () { return Date.now(); };
    var sleep = opts.sleep || defaultSleep;
    var L = Object.assign({}, DEFAULTS, opts.limits || {});

    var state = { day: pacificDay(now()), counts: {}, win: {}, cool: {}, coolAt: {} };
    (function load() {
      if (!storage) return;
      try {
        var raw = storage.getItem(STORE_KEY);
        if (!raw) return;
        var j = JSON.parse(raw);
        if (!j || typeof j !== 'object') return;
        state.day = j.day || state.day;
        state.counts = j.counts || {};
        state.win = j.win || {};
        state.cool = j.cool || {};
        state.coolAt = j.coolAt || {};
      } catch (e) { /* corrupted state: start clean rather than block Gemini */ }
    })();
    function save() {
      if (!storage) return;
      try { storage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* in-memory still governs */ }
    }
    function rollDay() {
      var today = pacificDay(now());
      if (state.day !== today) { state.day = today; state.counts = {}; save(); }
    }
    function pruneWin(fp, t) {
      var w = (state.win[fp] || []).filter(function (x) { return t - x < L.windowMs; });
      state.win[fp] = w;
      return w;
    }

    var chains = {};       // fp -> admission promise chain (FIFO per key)
    var active = new Set(); // internal AbortControllers in flight / waiting
    var stats = { quota: 0, metered: 0, status: 0, 'upload-data': 0, blocked: 0, waited: 0 };
    var implicit = { used: 0, budget: L.actionBudget, inflight: 0, lastSettle: 0, implicit: true };
    var explicitStack = [];
    var actionSeq = 0;

    function usageForFp(fp) {
      rollDay();
      var t = now();
      var usedToday = state.counts[fp] || 0;
      var usedMinute = pruneWin(fp, t).length;
      return {
        fingerprint: fp, day: state.day,
        usedToday: usedToday, remainingToday: Math.max(0, L.rpd - usedToday),
        usedLastMinute: usedMinute, remainingMinute: Math.max(0, L.rpm - usedMinute),
        cooldownMs: Math.max(0, (state.cool[fp] || 0) - t),
        limits: { rpm: L.rpm, rpd: L.rpd }
      };
    }

    function budgetError(action) {
      return gateError('budget',
        'بوابة جيمني أوقفت هذا الفعل: استهلك ميزانية محاولاته (' + action.used + ' من ' + action.budget +
        ' محاولة، شاملة الإعادات والبدائل الخفية) فلم تُرسَل طلبات أخرى ولم تُحرَق حصة إضافية. ' +
        'انتظر قليلًا ثم أعد المحاولة بنفسك، أو اختر ' + 'Muse' + ' بدل جيمني.',
        { retryAfterMs: L.idleMs, budgetUsed: action.used, budgetLimit: action.budget });
    }
    function dailyError(fp) {
      var u = usageForFp(fp);
      return gateError('daily',
        'بوابة جيمني: حصة اليوم لهذا المفتاح ممتلئة في عدّاد APEX (' + u.usedToday + ' من ' + L.rpd +
        ' طلب توليد اليوم) فلم يُرسَل الطلب ولم تُحرَق حصة. تتجدد الحصة منتصف الليل بتوقيت لوس أنجلوس؛ ' +
        'أضف مفتاح مشروع آخر أو اختر Muse. المفتاح نفسه ما اتقتل ولا اتحذف.',
        { retryAfterMs: Math.max(0, nextPacificMidnight(now()) - now()) });
    }
    function waitError(kind, waitMs, fp) {
      var secs = Math.ceil(waitMs / 1000);
      var msg = kind === 'cooldown'
        ? 'بوابة جيمني: هذا المفتاح في تبريد مؤقت بعد رفض سابق من Google (صلاحية/حصة)، باقي نحو ' + secs +
          ' ثانية، فلم يُرسَل الطلب ولم تُحرَق حصة. المفتاح ما مات ولا اتحذف؛ انتظر ثم أعد المحاولة أو جرّب مفتاح مشروع آخر.'
        : 'بوابة جيمني: حد الدقيقة لهذا المفتاح ممتلئ (' + L.rpm + ' طلبات في الدقيقة)، باقي نحو ' + secs +
          ' ثانية، فلم يُرسَل الطلب الآن. انتظر ثم أعد المحاولة.';
      return gateError(kind, msg, { retryAfterMs: waitMs, fingerprint: fp });
    }

    /* Admission: pace + cooldown + daily, FIFO per key fingerprint.
       Resolves when the request may fire (quota slot reserved);
       rejects with a gate error / AbortError when it must not fire. */
    function admit(fp, kind, signal) {
      function step() {
        return (async function () {
          for (;;) {
            if (signal && signal.aborted) throw abortError();
            rollDay();
            var t = now();
            if (kind === 'quota' && (state.counts[fp] || 0) >= L.rpd) throw dailyError(fp);
            var coolWait = Math.max(0, (state.cool[fp] || 0) - t);
            var winWait = 0;
            if (kind === 'quota') {
              var w = pruneWin(fp, t);
              if (w.length >= L.rpm) winWait = w[0] + L.windowMs - t;
            }
            var waitMs = Math.max(coolWait, winWait);
            if (waitMs <= 0) break;
            if (waitMs > L.maxWaitMs) throw waitError(coolWait >= winWait ? 'cooldown' : 'rate', waitMs, fp);
            stats.waited++;
            await sleep(waitMs + 25, signal); // abortable: cancel while waiting fires nothing
          }
          if (kind === 'quota') {
            var t2 = now();
            pruneWin(fp, t2).push(t2);
            state.counts[fp] = (state.counts[fp] || 0) + 1;
            save();
          }
        })();
      }
      if (kind !== 'quota') return step(); // metered: cooldown only, no FIFO needed
      var prev = chains[fp] || Promise.resolve();
      var job = prev.then(step, step);
      chains[fp] = job.catch(function () {});
      return job;
    }

    function noteResponse(fp, kind, res, startedAt) {
      if (!res || (kind !== 'quota' && kind !== 'metered')) return Promise.resolve();
      if (res.status >= 200 && res.status < 300) {
        // Success clears an older cooldown, never one set by a parallel
        // request that failed after this one started.
        if ((state.cool[fp] || 0) > 0 && (state.coolAt[fp] || 0) <= startedAt) {
          delete state.cool[fp]; delete state.coolAt[fp]; save();
        }
        return Promise.resolve();
      }
      if (res.status !== 403 && res.status !== 429) return Promise.resolve();
      var retryMs = 0;
      try {
        var ra = Number(res.headers && res.headers.get && res.headers.get('retry-after'));
        if (ra > 0) retryMs = ra * 1000;
      } catch (e) { /* ignore */ }
      var readBody = Promise.resolve('');
      try { if (res.clone) readBody = res.clone().text().catch(function () { return ''; }); } catch (e) { /* ignore */ }
      var raced = Promise.race([readBody, new Promise(function (r) { setTimeout(function () { r(''); }, 1500); })]);
      return raced.then(function (text) {
        var body = String(text || '');
        var m = /"retryDelay"\s*:\s*"([\d.]+)s"/.exec(body);
        if (m) retryMs = Math.max(retryMs, Math.round(Number(m[1]) * 1000));
        var perDay = /PerDay|per day|daily/i.test(body);
        var t = now();
        rollDay();
        if (perDay) {
          // Google says the day is spent: mark the counter honestly full.
          state.counts[fp] = Math.max(state.counts[fp] || 0, L.rpd);
          state.cool[fp] = Math.max(state.cool[fp] || 0, nextPacificMidnight(t));
        } else {
          var base = res.status === 429 ? L.cooldown429Ms : L.cooldown403Ms;
          var dur = Math.min(L.cooldownCapMs, Math.max(base, retryMs));
          state.cool[fp] = Math.max(state.cool[fp] || 0, t + dur);
        }
        state.coolAt[fp] = t;
        save();
      }).catch(function () { /* cooldown is best-effort; response still returns */ });
    }

    function resolveAction(gateOpts) {
      if (gateOpts && gateOpts.action) return gateOpts.action;
      if (explicitStack.length) return explicitStack[explicitStack.length - 1];
      var t = now();
      if (implicit.inflight === 0 && implicit.lastSettle && t - implicit.lastSettle > L.idleMs) implicit.used = 0;
      return implicit;
    }

    async function gateFetch(input, init, gateOpts) {
      var u = urlOf(input);
      var method = (init && init.method) || (input && input.method) || 'GET';
      var kind = classifyUrl(u, method);
      if (!kind) return nativeFetch(input, init); // not Gemini: untouched

      var headers = (init && init.headers) || (input && input.headers);
      var key = headerGet(headers, 'x-goog-api-key') || (u.searchParams && u.searchParams.get('key')) || '';
      var fp = fingerprint(key);
      var callerSignals = [];
      if (init && init.signal) callerSignals.push(init.signal);
      if (input && input.signal && input.signal !== (init && init.signal)) callerSignals.push(input.signal);
      for (var i = 0; i < callerSignals.length; i++) if (callerSignals[i].aborted) throw abortError();

      var budgeted = kind === 'quota' || kind === 'metered';
      var action = budgeted ? resolveAction(gateOpts) : null;
      if (action) {
        if (action.ended) {
          stats.blocked++;
          throw gateError('budget', 'بوابة جيمني: هذا الفعل انتهى أصلًا، فلم يُرسَل طلب جيمني جديد منه. ابدأ الفعل من جديد إن أردت.', {});
        }
        if (action.used >= action.budget) { stats.blocked++; throw budgetError(action); }
        action.used++; // held during admission; refunded if nothing fires
      }
      if (action && action.implicit) implicit.inflight++;

      var ctl = new AbortController();
      active.add(ctl);
      var links = callerSignals.map(function (s) {
        var fn = function () { try { ctl.abort(); } catch (e) {} };
        try { s.addEventListener('abort', fn, { once: true }); } catch (e) {}
        return { s: s, fn: fn };
      });
      var startedAt = now();
      try {
        if (budgeted) {
          try { await admit(fp, kind, ctl.signal); }
          catch (e) {
            if (action) action.used = Math.max(0, action.used - 1); // nothing fired: refund budget
            if (e && e.gemGate) stats.blocked++;
            throw e;
          }
        }
        if (ctl.signal.aborted) throw abortError();
        stats[kind]++;
        var nextInit = Object.assign({}, init || {}, { signal: ctl.signal });
        var res = await nativeFetch(input, nextInit);
        await noteResponse(fp, kind, res, startedAt);
        if (action && action.implicit && res && res.status >= 200 && res.status < 300) {
          action.used = Math.max(0, action.used - 1); // success refunds one burst slot
        }
        return res;
      } finally {
        active.delete(ctl);
        links.forEach(function (l) { try { l.s.removeEventListener('abort', l.fn); } catch (e) {} });
        if (action && action.implicit) { implicit.inflight = Math.max(0, implicit.inflight - 1); implicit.lastSettle = now(); }
      }
    }

    function beginAction(opts2) {
      opts2 = opts2 || {};
      var action = {
        id: ++actionSeq,
        label: String(opts2.label || ''),
        budget: Math.max(1, Math.floor(opts2.budget || L.explicitBudget)),
        used: 0, ended: false, implicit: false,
        fetch: function (input, init) { return gateFetch(input, init, { action: action }); },
        end: function () { action.ended = true; }
      };
      return action;
    }
    async function withAction(opts2, fn) {
      var action = beginAction(opts2);
      explicitStack.push(action);
      try { return await fn(action); }
      finally {
        var ix = explicitStack.indexOf(action);
        if (ix >= 0) explicitStack.splice(ix, 1);
        action.end();
      }
    }

    return {
      version: '10',
      limits: { rpm: L.rpm, rpd: L.rpd, windowMs: L.windowMs, actionBudget: L.actionBudget, explicitBudget: L.explicitBudget, idleMs: L.idleMs, maxWaitMs: L.maxWaitMs },
      fetch: gateFetch,
      beginAction: beginAction,
      withAction: withAction,
      fingerprint: fingerprint,
      classify: function (url, method) { return classifyUrl(urlOf(url), method); },
      usageForKey: function (key) { return usageForFp(fingerprint(key)); },
      usage: function () {
        rollDay();
        var out = { day: state.day, limits: { rpm: L.rpm, rpd: L.rpd }, keys: {} };
        Object.keys(state.counts).concat(Object.keys(state.cool)).forEach(function (fp) { out.keys[fp] = usageForFp(fp); });
        return out;
      },
      cooldownMsForKey: function (key) { return usageForFp(fingerprint(key)).cooldownMs; },
      cancelAll: function () {
        var n = active.size;
        active.forEach(function (ctl) { try { ctl.abort(); } catch (e) {} });
        return n;
      },
      stats: function () { return Object.assign({}, stats); },
      _reset: function () {
        state = { day: pacificDay(now()), counts: {}, win: {}, cool: {}, coolAt: {} };
        implicit.used = 0; implicit.inflight = 0; implicit.lastSettle = 0;
        save();
      }
    };
  }

  /* ---------- install on a global (browser window by default) ---------- */
  function install(target, opts) {
    target = target || global;
    if (target.ApexGeminiGate && target.fetch && target.fetch.__apexGeminiGate) return target.ApexGeminiGate;
    var nativeFetch = (opts && opts.fetchImpl) || (typeof target.fetch === 'function' ? target.fetch.bind(target) : null);
    if (!nativeFetch) return null;
    var gate = createGate(Object.assign({}, opts || {}, { fetchImpl: nativeFetch }));
    gate.createGate = createGate;
    gate.install = install;
    gate.classifyUrl = classifyUrl;
    gate.nextPacificMidnight = nextPacificMidnight;
    gate.pacificDay = pacificDay;
    var wrapped = function (input, init) { return gate.fetch(input, init); };
    wrapped.__apexGeminiGate = true;
    target.fetch = wrapped;
    target.ApexGeminiGate = gate;
    return gate;
  }

  var api = { createGate: createGate, install: install, fingerprint: fingerprint, classifyUrl: classifyUrl, nextPacificMidnight: nextPacificMidnight, pacificDay: pacificDay, DEFAULTS: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  // Browser: install immediately — this script is loaded before all others.
  if (typeof window !== 'undefined' && typeof document !== 'undefined') install(window);
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
