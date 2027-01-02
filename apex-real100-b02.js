/* APEX 100 — Batch 02 (updates 16–30): offline / data / storage / update.
   IIFE, no DOM required, localStorage guarded, no automatic network,
   no data wiping, no floating buttons, no cancelled features. */
(function (root) {
  'use strict';

  var VERSION = 'batch02-1.0.0';
  var NS = 'apex100b02:';

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
  function nowMs(injected) { return typeof injected === 'number' ? injected : Date.now(); }

  /* 16 — Offline status snapshot (injectable navigator-like object). */
  function offlineStatus(nav) {
    var n = nav || (typeof navigator !== 'undefined' ? navigator : null);
    if (!n || typeof n.onLine !== 'boolean') {
      return { known: false, online: null, offline: null, label: 'unknown' };
    }
    return { known: true, online: n.onLine, offline: !n.onLine,
             label: n.onLine ? 'online' : 'offline' };
  }

  /* 17 — Connection quality classifier (Network Information fields, all optional). */
  function connectionQuality(conn) {
    var c = isObj(conn) ? conn : {};
    var type = typeof c.effectiveType === 'string' ? c.effectiveType.toLowerCase() : '';
    var down = num(c.downlink, NaN), rtt = num(c.rtt, NaN);
    var saveData = c.saveData === true;
    var score = 50;
    if (type === 'slow-2g') score = 5; else if (type === '2g') score = 15;
    else if (type === '3g') score = 45; else if (type === '4g') score = 85;
    if (isFinite(down)) score += clamp((down - 1) * 4, -20, 15);
    if (isFinite(rtt)) score += rtt <= 100 ? 5 : (rtt >= 800 ? -20 : rtt >= 400 ? -10 : 0);
    if (saveData) score -= 10;
    score = Math.round(clamp(score, 0, 100));
    var tier = score >= 75 ? 'fast' : score >= 40 ? 'medium' : score >= 15 ? 'slow' : 'very-slow';
    return { score: score, tier: tier, saveData: saveData,
             effectiveType: type || null,
             downlinkMbps: isFinite(down) ? down : null,
             rttMs: isFinite(rtt) ? rtt : null };
  }

  /* 18 — Storage quota summary from an estimate {usage, quota} (bytes). */
  function storageSummary(estimate) {
    var e = isObj(estimate) ? estimate : {};
    var usage = Math.max(0, num(e.usage)), quota = Math.max(0, num(e.quota));
    var pct = quota > 0 ? clamp(usage / quota * 100, 0, 100) : null;
    return { usageBytes: usage, quotaBytes: quota,
             freeBytes: quota > 0 ? Math.max(0, quota - usage) : null,
             usedPercent: pct === null ? null : Math.round(pct * 10) / 10,
             pressure: pct === null ? 'unknown' : pct >= 90 ? 'critical'
                       : pct >= 75 ? 'high' : pct >= 50 ? 'moderate' : 'low',
             usageHuman: formatBytes(usage), quotaHuman: formatBytes(quota) };
  }
  function formatBytes(bytes) {
    var b = Math.max(0, num(bytes));
    var units = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0;
    while (b >= 1024 && i < units.length - 1) { b /= 1024; i++; }
    return (i === 0 ? String(Math.round(b)) : (Math.round(b * 10) / 10).toString()) + ' ' + units[i];
  }

  /* 19+20 — Guarded, namespaced JSON storage with in-memory fallback.
     Never throws, never clears/wipes anything. */
  function safeStorage(backing) {
    var store = backing;
    if (!store) {
      try { store = (typeof localStorage !== 'undefined') ? localStorage : null; }
      catch (err) { store = null; }
    }
    var mem = {};
    var persistent = false;
    if (store) {
      try { var probe = NS + '__probe__'; store.setItem(probe, '1'); store.removeItem(probe); persistent = true; }
      catch (err) { persistent = false; }
    }
    function key(k) { return NS + String(k); }
    return {
      persistent: persistent,
      namespace: NS,
      get: function (k, fallback) {
        try {
          var raw = persistent ? store.getItem(key(k)) : (key(k) in mem ? mem[key(k)] : null);
          if (raw === null || raw === undefined) return fallback === undefined ? null : fallback;
          return JSON.parse(raw);
        } catch (err) { return fallback === undefined ? null : fallback; }
      },
      set: function (k, value) {
        try {
          var raw = JSON.stringify(value === undefined ? null : value);
          if (persistent) store.setItem(key(k), raw); else mem[key(k)] = raw;
          return { ok: true, persistent: persistent, bytes: raw.length };
        } catch (err) {
          try { mem[key(k)] = JSON.stringify(value === undefined ? null : value);
                return { ok: true, persistent: false, fallback: 'memory', error: String(err && err.name || err) }; }
          catch (e2) { return { ok: false, persistent: false, error: String(e2 && e2.name || e2) }; }
        }
      },
      remove: function (k) { /* single key only — no bulk wipe exists here */
        try { if (persistent) store.removeItem(key(k)); } catch (err) {}
        delete mem[key(k)];
        return { ok: true, removed: String(k) };
      },
      keys: function () {
        var out = [], seen = {};
        if (persistent) {
          try {
            for (var i = 0; i < store.length; i++) {
              var k = store.key(i);
              if (k && k.indexOf(NS) === 0) { var s = k.slice(NS.length); if (!seen[s]) { seen[s] = 1; out.push(s); } }
            }
          } catch (err) {}
        }
        Object.keys(mem).forEach(function (k) {
          var s = k.slice(NS.length); if (!seen[s]) { seen[s] = 1; out.push(s); }
        });
        return out.sort();
      }
    };
  }

  /* 21 — Cache inventory summary from a supplied list (no network, no deletion). */
  function cacheInventory(entries) {
    var list = Array.isArray(entries) ? entries : [];
    var byKind = {}, total = 0, largest = null, count = 0;
    list.forEach(function (e) {
      if (!isObj(e)) return;
      var size = Math.max(0, num(e.bytes !== undefined ? e.bytes : e.size));
      var kind = typeof e.kind === 'string' && e.kind ? e.kind : 'other';
      byKind[kind] = (byKind[kind] || 0) + size;
      total += size; count++;
      if (!largest || size > largest.bytes) largest = { name: String(e.name || ''), bytes: size, kind: kind };
    });
    return { count: count, totalBytes: total, totalHuman: formatBytes(total),
             byKind: byKind, largest: largest };
  }

  /* 22 — Staleness check for cached data (timestamp + TTL). */
  function staleness(savedAtMs, ttlMs, atMs) {
    var saved = num(savedAtMs, NaN), ttl = Math.max(0, num(ttlMs));
    if (!isFinite(saved)) return { known: false, stale: true, ageMs: null, remainingMs: null };
    var age = Math.max(0, nowMs(atMs) - saved);
    return { known: true, stale: age > ttl, ageMs: age,
             remainingMs: Math.max(0, ttl - age),
             freshnessPercent: ttl > 0 ? Math.round(clamp(100 - age / ttl * 100, 0, 100)) : 0 };
  }

  /* 23 — Version/build comparator: "10.20270101.14" style, numeric per segment. */
  function compareVersions(a, b) {
    function parts(v) {
      return String(v === undefined || v === null ? '' : v).trim().replace(/^v/i, '')
        .split(/[.\-_]/).map(function (s) { var n = parseInt(s, 10); return isFinite(n) ? n : 0; });
    }
    var pa = parts(a), pb = parts(b), len = Math.max(pa.length, pb.length);
    for (var i = 0; i < len; i++) {
      var d = (pa[i] || 0) - (pb[i] || 0);
      if (d !== 0) return d > 0 ? 1 : -1;
    }
    return 0;
  }

  /* 24 — Update decision with downgrade guard (decision only; downloads nothing). */
  function updateDecision(current, candidate) {
    var cmp = compareVersions(candidate, current);
    if (cmp > 0) return { action: 'update-available', current: String(current), candidate: String(candidate), safe: true };
    if (cmp === 0) return { action: 'up-to-date', current: String(current), candidate: String(candidate), safe: true };
    return { action: 'downgrade-blocked', current: String(current), candidate: String(candidate), safe: false,
             reason: 'candidate is older than current; refusing to go backwards' };
  }

  /* 25 — Offline action queue: dedupe by id, FIFO, optional persistence via safeStorage. */
  function offlineQueue(storage, storageKey) {
    var items = [];
    var key = storageKey || 'queue';
    if (storage) {
      var saved = storage.get(key, []);
      if (Array.isArray(saved)) items = saved.filter(isObj);
    }
    function persist() { if (storage) storage.set(key, items); }
    return {
      enqueue: function (action) {
        if (!isObj(action) || !action.id || !action.type) return { ok: false, error: 'id and type required' };
        if (items.some(function (i) { return i.id === action.id; }))
          return { ok: true, deduped: true, size: items.length };
        items.push({ id: String(action.id), type: String(action.type),
                     payload: action.payload === undefined ? null : action.payload,
                     queuedAt: typeof action.queuedAt === 'number' ? action.queuedAt : Date.now(),
                     attempts: 0 });
        persist();
        return { ok: true, deduped: false, size: items.length };
      },
      peek: function () { return items.length ? JSON.parse(JSON.stringify(items[0])) : null; },
      ack: function (id) {
        var before = items.length;
        items = items.filter(function (i) { return i.id !== id; });
        if (items.length !== before) persist();
        return { ok: true, removed: before - items.length, size: items.length };
      },
      fail: function (id) {
        var it = items.filter(function (i) { return i.id === id; })[0];
        if (!it) return { ok: false, error: 'not found' };
        it.attempts++; persist();
        return { ok: true, attempts: it.attempts, nextDelayMs: retryDelayMs(it.attempts) };
      },
      list: function () { return JSON.parse(JSON.stringify(items)); },
      size: function () { return items.length; }
    };
  }

  /* 26 — Capped exponential retry backoff (deterministic; jitter opt-in via seed). */
  function retryDelayMs(attempt, opts) {
    var o = isObj(opts) ? opts : {};
    var base = Math.max(1, num(o.baseMs, 1000));
    var cap = Math.max(base, num(o.capMs, 60000));
    var n = Math.max(0, Math.floor(num(attempt)));
    var delay = Math.min(cap, base * Math.pow(2, Math.max(0, n - 1)));
    if (typeof o.jitterSeed === 'number') {
      var x = Math.sin(o.jitterSeed * 999 + n * 131) * 10000;
      var frac = x - Math.floor(x); /* deterministic 0..1 */
      delay = Math.round(delay * (0.75 + frac * 0.5));
    }
    return Math.min(cap, Math.round(delay));
  }

  /* 27 — Data-saver policy: defer large downloads on slow/save-data links.
     Pure decision; starts no network activity. */
  function downloadPolicy(bytes, conn, opts) {
    var o = isObj(opts) ? opts : {};
    var size = Math.max(0, num(bytes));
    var q = connectionQuality(conn);
    var userApproved = o.userApproved === true;
    var largeBytes = Math.max(0, num(o.largeBytes, 5 * 1024 * 1024));
    if (userApproved) return { decision: 'allow', reason: 'user approved', quality: q, sizeHuman: formatBytes(size) };
    if (size >= largeBytes && (q.saveData || q.tier === 'slow' || q.tier === 'very-slow'))
      return { decision: 'defer', reason: 'large download on ' + (q.saveData ? 'data-saver' : q.tier) + ' connection',
               quality: q, sizeHuman: formatBytes(size) };
    if (size >= largeBytes && q.tier === 'medium')
      return { decision: 'ask', reason: 'large download on medium connection', quality: q, sizeHuman: formatBytes(size) };
    return { decision: 'allow', reason: 'within policy', quality: q, sizeHuman: formatBytes(size) };
  }

  /* 28 — Resumable-download chunk plan (ranges only; fetches nothing). */
  function chunkPlan(totalBytes, chunkBytes, alreadyHaveBytes) {
    var total = Math.max(0, Math.floor(num(totalBytes)));
    var chunk = Math.max(1, Math.floor(num(chunkBytes, 256 * 1024)));
    var have = clamp(Math.floor(num(alreadyHaveBytes)), 0, total);
    var ranges = [];
    for (var start = have; start < total; start += chunk) {
      ranges.push({ start: start, end: Math.min(total, start + chunk) - 1,
                    bytes: Math.min(total, start + chunk) - start });
    }
    return { totalBytes: total, chunkBytes: chunk, alreadyHaveBytes: have,
             remainingBytes: total - have, remainingHuman: formatBytes(total - have),
             percentDone: total > 0 ? Math.round(have / total * 1000) / 10 : 100,
             complete: have >= total, ranges: ranges };
  }

  /* 29 — FNV-1a checksum + verify (integrity check for cached/downloaded text). */
  function checksum(text) {
    var s = String(text === undefined || text === null ? '' : text);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
      var hi = s.charCodeAt(i) >> 8;
      if (hi) { h ^= hi; h = Math.imul(h, 0x01000193) >>> 0; }
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function verifyChecksum(text, expected) {
    return typeof expected === 'string' && checksum(text) === expected.toLowerCase();
  }

  /* 30 — Backup envelope: build + validate + merge preview.
     Validation/preview only — importing never overwrites or wipes existing data. */
  function backupEnvelope(data, meta) {
    var m = isObj(meta) ? meta : {};
    var body = JSON.stringify(data === undefined ? null : data);
    return { format: 'apex100-backup', formatVersion: 1,
             createdAt: typeof m.createdAt === 'number' ? m.createdAt : Date.now(),
             appVersion: m.appVersion ? String(m.appVersion) : null,
             checksum: checksum(body), data: data === undefined ? null : data };
  }
  function validateBackup(envelope) {
    if (!isObj(envelope)) return { valid: false, errors: ['not an object'] };
    var errors = [];
    if (envelope.format !== 'apex100-backup') errors.push('unknown format');
    if (envelope.formatVersion !== 1) errors.push('unsupported formatVersion');
    if (!('data' in envelope)) errors.push('missing data');
    if (errors.length === 0 && !verifyChecksum(JSON.stringify(envelope.data), envelope.checksum))
      errors.push('checksum mismatch (corrupt or edited)');
    return { valid: errors.length === 0, errors: errors };
  }
  function mergePreview(current, incoming) {
    var cur = isObj(current) ? current : {}, inc = isObj(incoming) ? incoming : {};
    var added = [], changed = [], unchanged = [];
    Object.keys(inc).forEach(function (k) {
      if (!(k in cur)) added.push(k);
      else if (JSON.stringify(cur[k]) !== JSON.stringify(inc[k])) changed.push(k);
      else unchanged.push(k);
    });
    return { added: added.sort(), changed: changed.sort(), unchanged: unchanged.sort(),
             wouldOverwrite: changed.length, note: 'preview only; nothing was written' };
  }

  var api = {
    VERSION: VERSION,
    updates: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
    offlineStatus: offlineStatus,                 /* 16 */
    connectionQuality: connectionQuality,         /* 17 */
    storageSummary: storageSummary,               /* 18 */
    formatBytes: formatBytes,                     /* 18 helper */
    safeStorage: safeStorage,                     /* 19 + 20 */
    cacheInventory: cacheInventory,               /* 21 */
    staleness: staleness,                         /* 22 */
    compareVersions: compareVersions,             /* 23 */
    updateDecision: updateDecision,               /* 24 */
    offlineQueue: offlineQueue,                   /* 25 */
    retryDelayMs: retryDelayMs,                   /* 26 */
    downloadPolicy: downloadPolicy,               /* 27 */
    chunkPlan: chunkPlan,                         /* 28 */
    checksum: checksum, verifyChecksum: verifyChecksum, /* 29 */
    backupEnvelope: backupEnvelope,               /* 30 */
    validateBackup: validateBackup,               /* 30 */
    mergePreview: mergePreview                    /* 30 */
  };

  if (root) root.APEX100B02 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
