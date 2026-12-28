/* APEX v10 (trial, DEVICE UNVERIFIED) — parallel Gemini generation
 * across ALL of the user's saved keys (Fariss: «توليد بالتوازي
 * للاستفادة من كل المفاتيح»).
 *
 * Independent parts/tasks are distributed over the saved keys and run
 * truly in parallel: one worker per key, each worker bound to its own
 * key, pulling the next part from a shared queue. Every request still
 * passes the central quota gate (apex-gemini-gate.js wraps fetch:
 * 5/min + 500/day PER KEY, fingerprinted, never the raw key), so
 * parallelism multiplies throughput by the number of keys without any
 * key exceeding its own limits.
 *
 * Failure handling: a part that fails on one key with a key-class
 * error (403 perm/quota, 429 rate/daily, dead/auth) cools that key
 * down locally (never kills/deletes/labels it dead) and the SAME part
 * is redistributed to another key — inside the action's attempt
 * budget, so redistribution can never burn unbounded quota. Results
 * keep part order regardless of finish order. cancel() / the caller's
 * AbortSignal stops everything (queued parts never fire).
 *
 * UI text is Arabic, counts only: working keys + parts done/total.
 * Keys themselves are never shown, logged, or put in an error.
 */
(function (global) {
  'use strict';

  function splitKeys(raw) {
    var seen = {}, out = [];
    String(raw == null ? '' : raw).split(/[\s,;،]+/).forEach(function (k) {
      k = k.trim().replace(/[^\x21-\x7E]/g, '');
      if (k && !seen[k]) { seen[k] = 1; out.push(k); }
    });
    return out;
  }
  function abortError() {
    try { return new DOMException('Aborted', 'AbortError'); }
    catch (e) { var err = new Error('Aborted'); err.name = 'AbortError'; return err; }
  }
  // Key-class failure: this key should rest, another key may succeed.
  function isKeyError(e) {
    if (!e) return false;
    if (e.gemGate) return true; // central gate stop for that key (daily/rate/cooldown/budget)
    var cls = e.gemClass || '';
    if (cls === 'perm' || cls === 'rate' || cls === 'daily' || cls === 'dead') return true;
    if (e.code === 'auth' || e.code === 'rate') return true;
    if (e.status === 403 || e.status === 429 || e.status === 401) return true;
    return false;
  }
  function isFatalError(e) { // no key change can fix these
    if (!e) return false;
    if (e.name === 'AbortError') return true;
    var cls = e.gemClass || '';
    return cls === 'bad' || cls === 'model' || cls === 'size' || e.code === 'nokey' || e.code === 'consent';
  }
  function statusText(s) {
    // Arabic, counts only — never a key.
    var base = 'توليد متوازي: ' + s.workingKeys + ' مفتاح شغال · الأجزاء ' + s.done + '/' + s.total;
    if (s.cooledKeys) base += ' · ' + s.cooledKeys + ' مفتاح في تبريد مؤقت (ما مات)';
    if (s.redistributed) base += ' · أُعيد توزيع ' + s.redistributed + ' جزء لمفتاح آخر';
    return base;
  }

  /* runParallel({ keys, tasks, worker, budget, signal, onProgress, gate })
   *  keys:   raw saved-keys string or array (deduped here)
   *  tasks:  array of independent parts (any values)
   *  worker: async (task, key, ctx{index, attempt, signal, keyIndex}) => result
   *  budget: max total attempts for the whole action (default:
   *          tasks + keys, i.e. one redistribution per key)
   * Resolves { results (part order, null for failed), failed:[indices],
   *            attempts, workingKeys, cooledKeys, redistributed }.
   * Rejects only on cancel/abort. The returned promise has .cancel(). */
  function runParallel(opts) {
    opts = opts || {};
    var keys = Array.isArray(opts.keys) ? splitKeys(opts.keys.join(',')) : splitKeys(opts.keys);
    var tasks = Array.isArray(opts.tasks) ? opts.tasks : [];
    var worker = opts.worker;
    if (typeof worker !== 'function') throw new Error('ApexGeminiParallel: worker required');
    var gate = opts.gate || global.ApexGeminiGate || null;
    var budget = Math.max(tasks.length, Math.floor(opts.budget || (tasks.length + Math.max(1, keys.length))));
    var ctl = new AbortController();
    var caller = opts.signal || null;
    var onCallerAbort = function () { try { ctl.abort(); } catch (e) {} };
    if (caller) {
      if (caller.aborted) ctl.abort();
      else try { caller.addEventListener('abort', onCallerAbort, { once: true }); } catch (e) {}
    }

    var results = new Array(tasks.length).fill(null);
    var failed = [];
    var queue = tasks.map(function (_, i) { return { index: i, tries: 0, triedKeys: {} }; });
    var attempts = 0, done = 0, redistributed = 0;
    var cooled = {}; // keyIndex -> true (resting, NEVER killed)
    var working = {}; // keyIndex -> true (ran at least one part)

    function keyUsable(ki) {
      if (cooled[ki]) return false;
      if (gate && gate.usageForKey) {
        try {
          var u = gate.usageForKey(keys[ki]);
          if (u.remainingToday <= 0) return false; // day spent: rest it, redistribute
          if (u.cooldownMs > 90000) return false;  // long gate cooldown: another key first
        } catch (e) { /* gate readout is advisory; the gate still paces fetch */ }
      }
      return true;
    }
    function emit() {
      if (typeof opts.onProgress !== 'function') return;
      var s = {
        done: done, total: tasks.length, attempts: attempts, budget: budget,
        workingKeys: Object.keys(working).length || Math.min(keys.length, tasks.length),
        cooledKeys: Object.keys(cooled).length, redistributed: redistributed
      };
      s.text = statusText(s);
      try { opts.onProgress(s); } catch (e) {}
    }

    async function keyWorker(ki) {
      for (;;) {
        if (ctl.signal.aborted) return;
        if (!queue.length) return;
        if (!keyUsable(ki)) {
          // This key rests; only stop if no other worker can take the queue.
          var others = keys.some(function (_, j) { return j !== ki && keyUsable(j); });
          if (others) return;
          if (!queue.length) return;
          // Every key is resting/spent: fail the remaining parts honestly
          // instead of firing into a known refusal or hanging forever.
          while (queue.length) { var rest = queue.shift(); failed.push(rest.index); done++; }
          emit(); return;
        }
        var item = queue.shift();
        if (!item) return;
        if (attempts >= budget) { // budget spent: nothing else fires
          failed.push(item.index); done++;
          while (queue.length) { failed.push(queue.shift().index); done++; }
          emit(); return;
        }
        attempts++; item.tries++; item.triedKeys[ki] = 1; working[ki] = 1; emit();
        try {
          results[item.index] = await worker(tasks[item.index], keys[ki], {
            index: item.index, attempt: item.tries, keyIndex: ki, signal: ctl.signal
          });
          done++; emit();
        } catch (e) {
          if (ctl.signal.aborted || (e && e.name === 'AbortError')) { queue.unshift(item); return; }
          if (isFatalError(e)) { failed.push(item.index); done++; emit(); continue; }
          if (isKeyError(e)) cooled[ki] = 1; // rest this key, never kill it
          var anotherKey = keys.some(function (_, j) { return !item.triedKeys[j] && keyUsable(j); });
          if (anotherKey && attempts < budget) {
            redistributed++; queue.unshift(item); emit();
            if (isKeyError(e)) return; // this worker's key rests; others continue
            continue;
          }
          failed.push(item.index); done++; emit();
          if (isKeyError(e)) return;
        }
      }
    }

    var promise = (async function () {
      if (!tasks.length) return { results: [], failed: [], attempts: 0, workingKeys: 0, cooledKeys: 0, redistributed: 0 };
      if (!keys.length) {
        var e = new Error('ما في مفاتيح جيمني محفوظة للتوليد المتوازي — أضف مفتاحًا في الإعدادات أو اختر Muse.');
        e.code = 'nokey'; throw e;
      }
      emit();
      var nWorkers = Math.min(keys.length, tasks.length);
      await Promise.all(Array.from({ length: nWorkers }, function (_, ki) { return keyWorker(ki); }));
      // A part redistributed while every key then cooled must not be
      // orphaned: it fails honestly instead of vanishing or hanging.
      while (queue.length && !ctl.signal.aborted) { failed.push(queue.shift().index); done++; }
      if (caller) try { caller.removeEventListener('abort', onCallerAbort); } catch (e) {}
      if (ctl.signal.aborted) throw abortError();
      failed.sort(function (a, b) { return a - b; });
      return {
        results: results, failed: failed, attempts: attempts, budget: budget,
        workingKeys: Object.keys(working).length,
        cooledKeys: Object.keys(cooled).length, redistributed: redistributed
      };
    })();
    promise.cancel = function () { try { ctl.abort(); } catch (e) {} };
    return promise;
  }

  var api = { splitKeys: splitKeys, runParallel: runParallel, statusText: statusText, isKeyError: isKeyError, version: '10' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.ApexGeminiParallel = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
