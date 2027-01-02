/* APEX 100 — Batch 07 (updates 91-100): security / quality / release gate.
   Test-only module, not integrated yet. No network, no secrets stored,
   no DOM creation, no floating button, no cancelled features.
   IIFE, Node-safe: exposes window.APEX100B07 in browser, module.exports in Node. */
(function (global) {
  'use strict';

  var UPDATES = [
    { id: 91, key: 'escapeHtml', title: 'تعقيم النص قبل العرض (HTML escaping)' },
    { id: 92, key: 'sanitizeUrl', title: 'تعقيم الروابط وحظر البروتوكولات الخطرة' },
    { id: 93, key: 'sanitizeHtml', title: 'تعقيم HTML بقائمة سماح للوسوم' },
    { id: 94, key: 'validateImport', title: 'حدود الاستيراد: الحجم والعدد والامتداد' },
    { id: 95, key: 'redactSecrets', title: 'إخفاء المفاتيح والأسرار من النصوص والسجلات' },
    { id: 96, key: 'createErrorLog', title: 'سجل أخطاء محلي محدود الحجم مع تنقيح' },
    { id: 97, key: 'safeJsonParse', title: 'تحليل JSON آمن بحدود حجم وعمق' },
    { id: 98, key: 'evaluateReleaseGate', title: 'بوابة إصدار: فحوص إلزامية ومانعات' },
    { id: 99, key: 'scanReleaseRisks', title: 'فحص مخاطر قبل الإصدار في المصدر' },
    { id: 100, key: 'checksum', title: 'بصمة سلامة FNV-1a والتحقق منها' }
  ];

  function toText(v) { return v == null ? '' : String(v); }

  /* 91 — Escape text so it can never break out into markup. */
  function escapeHtml(value) {
    return toText(value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 92 — Allow http/https/mailto/tel and plain relative paths only.
     Returns the cleaned URL or null when blocked/empty. */
  function sanitizeUrl(value) {
    var url = toText(value).replace(/[\u0000-\u0020\u007f]/g, '');
    if (!url) return null;
    if (/^(?:https?|mailto|tel):/i.test(url)) return url;
    if (/^(?:#|\/|\.\/|\.\.\/)/.test(url)) return url;
    if (/^[a-z0-9._~%/-]+(?:[?#].*)?$/i.test(url) && url.indexOf(':') === -1) return url;
    return null; // javascript:, data:, vbscript:, file:, blob:, unknown schemes
  }

  /* 93 — Allowlist sanitizer: safe inline/list tags survive with no
     attributes; everything else is dropped, dangerous blocks removed whole. */
  var ALLOWED_TAGS = { b: 1, strong: 1, i: 1, em: 1, u: 1, br: 1, p: 1, ul: 1, ol: 1, li: 1, code: 1, pre: 1, span: 1, sub: 1, sup: 1 };
  function sanitizeHtml(html) {
    var s = toText(html);
    s = s.replace(/<(script|style|iframe|object|embed|form|noscript|template|svg|math)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, '');
    s = s.replace(/<!--[\s\S]*?-->/g, '');
    return s.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, function (m, slash, tag) {
      var t = tag.toLowerCase();
      if (!ALLOWED_TAGS[t]) return '';
      if (t === 'br') return '<br>';
      return '<' + slash + t + '>';
    });
  }

  /* 94 — Import limits. Pure validation; reads no file content. */
  var DEFAULT_EXT = ['pdf', 'pptx', 'docx', 'txt', 'md', 'json', 'png', 'jpg', 'jpeg', 'webp', 'mp3', 'm4a', 'wav', 'mp4'];
  function extOf(name) {
    var m = /\.([a-z0-9]+)$/i.exec(toText(name).trim());
    return m ? m[1].toLowerCase() : '';
  }
  function validateImport(file, opts) {
    opts = opts || {};
    var maxBytes = opts.maxBytes != null ? opts.maxBytes : 25 * 1024 * 1024;
    var allowed = opts.allowedExtensions || DEFAULT_EXT;
    var errors = [];
    if (!file || typeof file !== 'object') return { ok: false, errors: ['missing-file'] };
    var name = toText(file.name).trim();
    if (!name) errors.push('missing-name');
    if (/[\\/]/.test(name) || name.indexOf('..') !== -1) errors.push('unsafe-name');
    var size = Number(file.size);
    if (!isFinite(size) || size < 0) errors.push('invalid-size');
    else if (size === 0) errors.push('empty-file');
    else if (size > maxBytes) errors.push('too-large');
    var ext = extOf(name);
    if (!ext || allowed.indexOf(ext) === -1) errors.push('extension-not-allowed');
    return { ok: errors.length === 0, errors: errors, extension: ext, size: isFinite(size) ? size : null };
  }
  function validateImportBatch(files, opts) {
    opts = opts || {};
    var maxFiles = opts.maxFiles != null ? opts.maxFiles : 20;
    var maxTotal = opts.maxTotalBytes != null ? opts.maxTotalBytes : 100 * 1024 * 1024;
    var list = Array.isArray(files) ? files : [];
    var errors = [], total = 0, results = list.map(function (f) {
      var r = validateImport(f, opts);
      if (r.size) total += r.size;
      return r;
    });
    if (list.length === 0) errors.push('no-files');
    if (list.length > maxFiles) errors.push('too-many-files');
    if (total > maxTotal) errors.push('total-too-large');
    if (results.some(function (r) { return !r.ok; })) errors.push('invalid-file');
    return { ok: errors.length === 0, errors: errors, totalBytes: total, count: list.length, results: results };
  }

  /* 95 — Mask a single secret; redact secret-looking spans inside text.
     Values are never stored, only replaced. */
  function maskSecret(value) {
    var s = toText(value);
    if (s.length <= 8) return s ? '****' : '';
    return '****' + s.slice(-4);
  }
  function redactSecrets(text) {
    return toText(text)
      .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer ****')
      .replace(/\b(api[_-]?key|access[_-]?token|auth[_-]?token|password|passwd|secret|token)\b(\s*[:=]\s*)([^\s,;"']+)/gi, '$1$2****')
      .replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, 'sk-****')
      .replace(/\bAIza[A-Za-z0-9_-]{10,}\b/g, 'AIza****')
      .replace(/\bgh[pousr]_[A-Za-z0-9]{8,}\b/g, 'gh_****')
      .replace(/\b\d{6,}:[A-Za-z0-9_-]{20,}\b/g, '****:****'); // bot-token shape
  }

  /* 96 — Bounded local error log (in-memory ring). Messages are redacted
     and truncated; nothing is sent anywhere. Caller may persist list(). */
  function createErrorLog(opts) {
    opts = opts || {};
    var capacity = Math.max(1, Math.min(500, opts.capacity != null ? opts.capacity : 50));
    var maxMessage = Math.max(20, opts.maxMessage != null ? opts.maxMessage : 500);
    var entries = [];
    function push(error, context, now) {
      var raw = error && error.message != null ? error.message : toText(error);
      var entry = {
        at: typeof now === 'number' ? now : Date.now(),
        context: redactSecrets(toText(context)).slice(0, 80),
        message: redactSecrets(toText(raw)).slice(0, maxMessage)
      };
      entries.push(entry);
      while (entries.length > capacity) entries.shift();
      return entry;
    }
    return {
      push: push,
      list: function () { return entries.slice(); },
      size: function () { return entries.length; },
      clear: function () { entries = []; },
      capacity: capacity
    };
  }

  /* 97 — JSON parse with size + nesting-depth limits (import safety). */
  function depthOf(value, limit) {
    var stack = [{ v: value, d: 0 }];
    while (stack.length) {
      var cur = stack.pop();
      if (cur.d > limit) return cur.d;
      if (cur.v && typeof cur.v === 'object') {
        var keys = Object.keys(cur.v);
        for (var i = 0; i < keys.length; i++) stack.push({ v: cur.v[keys[i]], d: cur.d + 1 });
      }
    }
    return 0;
  }
  function safeJsonParse(text, opts) {
    opts = opts || {};
    var maxBytes = opts.maxBytes != null ? opts.maxBytes : 1024 * 1024;
    var maxDepth = opts.maxDepth != null ? opts.maxDepth : 20;
    var s = toText(text);
    if (s.length > maxBytes) return { ok: false, error: 'too-large', value: null };
    var value;
    try { value = JSON.parse(s); } catch (e) { return { ok: false, error: 'invalid-json', value: null }; }
    if (depthOf(value, maxDepth) > maxDepth) return { ok: false, error: 'too-deep', value: null };
    return { ok: true, error: null, value: value };
  }

  /* 98 — Release gate: every required check must pass; score is honest
     (passed/total), blockers name the required failures. */
  function evaluateReleaseGate(checks) {
    var list = Array.isArray(checks) ? checks : [];
    var passed = 0, blockers = [], failedOptional = [];
    list.forEach(function (c) {
      var id = toText(c && c.id) || 'unnamed';
      if (c && c.passed) passed++;
      else if (c && c.required) blockers.push(id);
      else failedOptional.push(id);
    });
    return {
      ok: list.length > 0 && blockers.length === 0,
      score: list.length ? Math.round((passed / list.length) * 100) : 0,
      passed: passed, total: list.length,
      blockers: blockers, failedOptional: failedOptional
    };
  }

  /* 99 — Static risk scan of a source string before release.
     forbiddenTerms is caller-supplied (e.g. cancelled feature names). */
  function scanReleaseRisks(source, forbiddenTerms) {
    var s = toText(source), findings = [];
    function hit(code, re) { if (re.test(s)) findings.push(code); }
    hit('inline-event-handler', /\son[a-z]+\s*=/i);
    hit('javascript-url', /javascript\s*:/i);
    hit('eval', /\beval\s*\(/);
    hit('document-write', /document\.write\s*\(/);
    hit('innerhtml-assignment', /\.innerHTML\s*=/);
    hit('secret-shape', /\b(?:sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{10,}|gh[pousr]_[A-Za-z0-9]{8,})\b/);
    (Array.isArray(forbiddenTerms) ? forbiddenTerms : []).forEach(function (term) {
      var t = toText(term).trim();
      if (t && s.toLowerCase().indexOf(t.toLowerCase()) !== -1) findings.push('forbidden:' + t);
    });
    return { ok: findings.length === 0, findings: findings };
  }

  /* 100 — FNV-1a 32-bit checksum (integrity, not cryptography). */
  function checksum(text) {
    var s = toText(text), h = 0x811c9dc5;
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

  var api = {
    UPDATES: UPDATES,
    escapeHtml: escapeHtml,
    sanitizeUrl: sanitizeUrl,
    sanitizeHtml: sanitizeHtml,
    validateImport: validateImport,
    validateImportBatch: validateImportBatch,
    maskSecret: maskSecret,
    redactSecrets: redactSecrets,
    createErrorLog: createErrorLog,
    safeJsonParse: safeJsonParse,
    evaluateReleaseGate: evaluateReleaseGate,
    scanReleaseRisks: scanReleaseRisks,
    checksum: checksum,
    verifyChecksum: verifyChecksum
  };

  global.APEX100B07 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
