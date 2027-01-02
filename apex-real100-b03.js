/*
 * APEX 100 — Batch 03 (updates 31–45): anatomy / movement / labels.
 * APEX Test only. Pure logic: no DOM, no floating button, no network,
 * no storage writes, and NO invented anatomy. Every function works only
 * on data the caller supplies (loaded parts, supplied joint ranges,
 * supplied keyframes); absent data returns null/empty, never a guess.
 * Browser: window.APEX100B03. Node: module.exports (for tests).
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
  if (root) root.APEX100B03 = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var UPDATES = Object.freeze([
    { n: 31, key: 'searchParts',        titleAr: 'بحث الأجزاء بترتيب الصلة' },
    { n: 32, key: 'counterpart',        titleAr: 'النظير يمين/يسار إن وُجد محمّلًا فقط' },
    { n: 33, key: 'pushRecent',         titleAr: 'آخر الأجزاء الملموسة' },
    { n: 34, key: 'toggleFavorite',     titleAr: 'مفضلة التشريح المحلية' },
    { n: 35, key: 'labelFor',           titleAr: 'اسم واحد على النموذج والجهة في البطاقة' },
    { n: 36, key: 'sampleMovement',     titleAr: 'استيفاء إطارات الحركة دون تجاوز النهايات' },
    { n: 37, key: 'playbackPlan',       titleAr: 'خطة تشغيل الحركة وتخفيفها' },
    { n: 38, key: 'validateAngle',      titleAr: 'فحص زاوية المفصل ضمن مدى مُعطى' },
    { n: 39, key: 'normalizeText',      titleAr: 'تطبيع نص البحث عربي/لاتيني' },
    { n: 40, key: 'labelPlacement',     titleAr: 'موضع التسمية وخط الإشارة داخل الشاشة' },
    { n: 41, key: 'fitScale',           titleAr: 'تكبير ملاءمة النموذج للشاشة' },
    { n: 42, key: 'resolveVisibility',  titleAr: 'إخفاء/عزل الأجزاء' },
    { n: 43, key: 'createHistory',      titleAr: 'تراجع/إعادة لأدوات الأجزاء' },
    { n: 44, key: 'resolveShortcut',    titleAr: 'اختصارات لوحة مفاتيح محروسة' },
    { n: 45, key: 'sanitizePrefs',      titleAr: 'تفضيلات تشريح آمنة ومحفوظة محليًا' }
  ]);

  function isFiniteNumber(v) { return typeof v === 'number' && Number.isFinite(v); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function cleanId(id) {
    if (typeof id !== 'string' && typeof id !== 'number') return null;
    var s = String(id).trim();
    return s ? s : null;
  }
  function dedupeIds(list, max) {
    var out = [], seen = Object.create(null);
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length && out.length < max; i++) {
      var id = cleanId(list[i]);
      if (id && !seen[id]) { seen[id] = true; out.push(id); }
    }
    return out;
  }

  /* 39 — Normalize search text: Latin accents, Arabic harakat/tatweel,
   * alef/ya/ta-marbuta variants, separators. Matching aid only; the
   * original name is never altered for display. */
  function normalizeText(value) {
    if (typeof value !== 'string') return '';
    var s = value.normalize('NFKD');
    s = s.replace(/[\u0300-\u036f]/g, '');            // Latin combining marks
    s = s.replace(/[\u064b-\u065f\u0670\u0674\u0640]/g, ''); // harakat/hamza marks (incl. NFKD-decomposed), tatweel
    s = s.replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    s = s.toLowerCase().replace(/[-_/().,;:]+/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function partFields(part) {
    var fields = [];
    if (!part || typeof part !== 'object') return fields;
    ['name', 'label', 'nameAr', 'id'].forEach(function (k) {
      if (typeof part[k] === 'string' && part[k].trim()) fields.push(part[k]);
    });
    if (Array.isArray(part.aliases)) {
      part.aliases.forEach(function (a) {
        if (typeof a === 'string' && a.trim()) fields.push(a);
      });
    }
    return fields;
  }

  /* 31 — Search supplied parts only. Every query token must match;
   * ranking: exact field > field prefix > token prefix > substring.
   * Empty query or empty catalogue => [] (nothing invented). */
  function searchParts(parts, query, options) {
    var limit = 20;
    if (options && isFiniteNumber(options.limit)) {
      limit = clamp(Math.floor(options.limit), 1, 200);
    }
    var phrase = normalizeText(query);
    if (!Array.isArray(parts) || !phrase) return [];
    var tokens = phrase.split(' ');
    var results = [];
    parts.forEach(function (part) {
      var fields = partFields(part).map(normalizeText).filter(Boolean);
      if (!fields.length) return;
      var joined = fields.join(' ');
      var allMatch = tokens.every(function (t) { return joined.indexOf(t) !== -1; });
      if (!allMatch) return;
      var score = 0;
      fields.forEach(function (f) {
        if (f === phrase) score = Math.max(score, 100);
        else if (f.indexOf(phrase) === 0) score = Math.max(score, 80);
        else if (f.indexOf(phrase) !== -1) score = Math.max(score, 60);
      });
      tokens.forEach(function (t) {
        var tokenPrefix = fields.some(function (f) {
          return f.split(' ').some(function (w) { return w.indexOf(t) === 0; });
        });
        score += tokenPrefix ? 5 : 1;
      });
      results.push({ part: part, score: score });
    });
    results.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      var an = normalizeText(a.part && a.part.name), bn = normalizeText(b.part && b.part.name);
      return an < bn ? -1 : an > bn ? 1 : 0;
    });
    return results.slice(0, limit);
  }

  function sideOfText(text) {
    var t = ' ' + normalizeText(text) + ' ';
    if (/ (left|l) /.test(t)) return 'left';
    if (/ (right|r) /.test(t)) return 'right';
    return null;
  }
  function swapSide(text) {
    return String(text)
      .replace(/\bleft\b/i, '\u0001').replace(/\bright\b/i, 'left').replace(/\u0001/g, 'right')
      .replace(/(^|[\s._\-(\[])l($|[\s._\-)\]])/i, '$1\u0002$2')
      .replace(/(^|[\s._\-(\[])r($|[\s._\-)\]])/i, '$1l$2')
      .replace(/\u0002/g, 'r');
  }

  /* 32 — Opposite-side counterpart, returned ONLY if it exists in the
   * supplied loaded parts (matched by swapped id or swapped name).
   * No side in the name, or no loaded counterpart => null. */
  function counterpart(partOrName, parts) {
    if (!Array.isArray(parts) || !parts.length) return null;
    var source = null, sourceText = null;
    if (partOrName && typeof partOrName === 'object') {
      source = partOrName;
      sourceText = partOrName.id || partOrName.name || partOrName.label || null;
    } else if (typeof partOrName === 'string') {
      sourceText = partOrName;
      source = parts.filter(function (p) {
        return p && (p.id === partOrName || p.name === partOrName || p.label === partOrName);
      })[0] || null;
      if (source) sourceText = source.id || source.name;
    }
    if (!sourceText || typeof sourceText !== 'string') return null;
    var nameText = (source && (source.name || source.label)) || sourceText;
    if (!sideOfText(sourceText) && !sideOfText(nameText)) return null;
    var wantedId = normalizeText(swapSide(sourceText));
    var wantedName = normalizeText(swapSide(nameText));
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p || p === source) continue;
      if (p.id && normalizeText(p.id) === wantedId) return p;
      var pn = p.name || p.label;
      if (pn && normalizeText(pn) === wantedName &&
          normalizeText(pn) !== normalizeText(nameText)) return p;
    }
    return null;
  }

  /* 33 — Recent parts: newest first, de-duplicated, capped. Immutable. */
  function pushRecent(list, id, max) {
    var clean = cleanId(id);
    var cap = isFiniteNumber(max) ? clamp(Math.floor(max), 1, 50) : 8;
    var current = dedupeIds(list, 50);
    if (!clean) return current.slice(0, cap);
    return [clean].concat(current.filter(function (x) { return x !== clean; })).slice(0, cap);
  }

  /* 34 — Favorites toggle. Immutable; invalid id leaves list unchanged. */
  function toggleFavorite(list, id) {
    var current = dedupeIds(list, 200);
    var clean = cleanId(id);
    if (!clean) return current;
    if (current.indexOf(clean) !== -1) {
      return current.filter(function (x) { return x !== clean; });
    }
    return current.concat([clean]);
  }
  function isFavorite(list, id) {
    var clean = cleanId(id);
    return !!clean && dedupeIds(list, 200).indexOf(clean) !== -1;
  }

  /* 35 — Exactly ONE label for the model: short main name without the
   * side word; the card keeps the full name plus side (from supplied
   * data only). A part with no real name => null, never an empty label. */
  function labelFor(part) {
    if (!part || typeof part !== 'object') return null;
    var raw = (typeof part.label === 'string' && part.label.trim()) ? part.label
      : (typeof part.name === 'string' ? part.name : '');
    var name = raw.replace(/\s+/g, ' ').trim();
    if (!name) return null;
    var side = null;
    if (typeof part.side === 'string') {
      var s = part.side.trim().toLowerCase();
      if (s === 'left' || s === 'l') side = 'left';
      else if (s === 'right' || s === 'r') side = 'right';
    }
    if (!side) side = sideOfText(name);
    var onModel = name
      .replace(/\(\s*(left|right|l|r)\s*\)/i, ' ')
      .replace(/\b(left|right)\b/i, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!onModel) onModel = name;
    var card = name;
    if (side && !sideOfText(name)) {
      card = name + ' (' + (side === 'left' ? 'Left' : 'Right') + ')';
    }
    return {
      onModel: onModel,
      card: card,
      side: side,
      nameAr: (typeof part.nameAr === 'string' && part.nameAr.trim())
        ? part.nameAr.replace(/\s+/g, ' ').trim() : null
    };
  }

  /* 36 — Sample a movement at normalized t in [0,1] from supplied
   * keyframes [{t, angle}] or [{t, angles:{joint:deg}}]. Linear between
   * neighbouring keyframes; outside the range it clamps to the end
   * keyframes — it never extrapolates an invented pose. */
  function sampleMovement(frames, t) {
    if (!Array.isArray(frames) || !isFiniteNumber(t)) return null;
    var clean = frames.filter(function (f) {
      return f && isFiniteNumber(f.t) &&
        (isFiniteNumber(f.angle) || (f.angles && typeof f.angles === 'object'));
    }).slice().sort(function (a, b) { return a.t - b.t; });
    if (!clean.length) return null;
    var at = clamp(t, 0, 1);
    function pose(frame) {
      if (isFiniteNumber(frame.angle)) return { t: at, angle: frame.angle };
      var angles = {};
      Object.keys(frame.angles).forEach(function (k) {
        if (isFiniteNumber(frame.angles[k])) angles[k] = frame.angles[k];
      });
      return { t: at, angles: angles };
    }
    if (at <= clean[0].t) return pose(clean[0]);
    var last = clean[clean.length - 1];
    if (at >= last.t) return pose(last);
    for (var i = 0; i < clean.length - 1; i++) {
      var a = clean[i], b = clean[i + 1];
      if (at < a.t || at > b.t) continue;
      var span = b.t - a.t;
      var k = span > 0 ? (at - a.t) / span : 0;
      if (isFiniteNumber(a.angle) && isFiniteNumber(b.angle)) {
        return { t: at, angle: a.angle + (b.angle - a.angle) * k };
      }
      if (a.angles && b.angles) {
        var angles = {};
        Object.keys(a.angles).forEach(function (joint) {
          if (isFiniteNumber(a.angles[joint]) && isFiniteNumber(b.angles[joint])) {
            angles[joint] = a.angles[joint] + (b.angles[joint] - a.angles[joint]) * k;
          } else if (isFiniteNumber(a.angles[joint])) {
            angles[joint] = a.angles[joint];
          }
        });
        return { t: at, angles: angles };
      }
      return pose(a);
    }
    return pose(last);
  }

  /* 37 — Easing + playback plan. Speed/fps are clamped to sane bounds;
   * invalid duration => null instead of a fake plan. */
  function ease(name, t) {
    if (!isFiniteNumber(t)) return null;
    var x = clamp(t, 0, 1);
    if (name === 'easeInOut') return x * x * (3 - 2 * x);
    if (name === 'easeOut') return 1 - Math.pow(1 - x, 3);
    if (name === 'easeIn') return x * x * x;
    return x; // linear (default for unknown names, documented)
  }
  function playbackPlan(durationMs, speed, fps) {
    if (!isFiniteNumber(durationMs) || durationMs <= 0) return null;
    var sp = isFiniteNumber(speed) ? clamp(speed, 0.1, 4) : 1;
    var rate = isFiniteNumber(fps) ? clamp(Math.round(fps), 1, 120) : 60;
    var effectiveMs = durationMs / sp;
    var intervalMs = 1000 / rate;
    return {
      durationMs: durationMs,
      speed: sp,
      fps: rate,
      effectiveMs: effectiveMs,
      intervalMs: intervalMs,
      frameCount: Math.ceil(effectiveMs / intervalMs) + 1
    };
  }

  /* 38 — Validate a joint angle against a range the CALLER supplies
   * (from real movement data). No range is built in here, so no range
   * of motion is ever invented. */
  function validateAngle(value, range) {
    if (!range || !isFiniteNumber(range.min) || !isFiniteNumber(range.max) ||
        range.min > range.max) {
      return { ok: false, clamped: null, deviation: null, reason: 'invalid-range' };
    }
    if (!isFiniteNumber(value)) {
      return { ok: false, clamped: null, deviation: null, reason: 'invalid-value' };
    }
    var clamped = clamp(value, range.min, range.max);
    return {
      ok: value >= range.min && value <= range.max,
      clamped: clamped,
      deviation: Math.abs(value - clamped),
      reason: value < range.min ? 'below-min' : value > range.max ? 'above-max' : 'within'
    };
  }

  /* 40 — Place the single label inside the viewport next to its anchor,
   * with a leader line to the nearest label edge. Pure geometry; the
   * caller draws it in-flow (nothing here creates a floating button). */
  function labelPlacement(anchor, viewport, label, margin) {
    if (!anchor || !viewport || !label ||
        !isFiniteNumber(anchor.x) || !isFiniteNumber(anchor.y) ||
        !isFiniteNumber(viewport.w) || !isFiniteNumber(viewport.h) ||
        !isFiniteNumber(label.w) || !isFiniteNumber(label.h) ||
        viewport.w <= 0 || viewport.h <= 0 || label.w <= 0 || label.h <= 0) {
      return null;
    }
    var m = isFiniteNumber(margin) ? clamp(margin, 0, 64) : 8;
    var gap = 12;
    var fitsRight = anchor.x + gap + label.w <= viewport.w - m;
    var side = fitsRight ? 'right' : 'left';
    var rawX = fitsRight ? anchor.x + gap : anchor.x - gap - label.w;
    var maxX = viewport.w - m - label.w;
    var overflow = maxX < m || (viewport.h - m - label.h) < m;
    var x = overflow && maxX < m ? m : clamp(rawX, m, Math.max(m, maxX));
    var maxY = viewport.h - m - label.h;
    var y = maxY < m ? m : clamp(anchor.y - label.h / 2, m, maxY);
    return {
      x: x, y: y, side: side, overflow: overflow,
      leader: {
        from: { x: anchor.x, y: anchor.y },
        to: {
          x: side === 'right' ? x : x + label.w,
          y: clamp(anchor.y, y, y + label.h)
        }
      }
    };
  }

  /* 41 — Zoom helpers: clamp, and scale-to-fit supplied model bounds
   * into the viewport with padding (largest practical model area). */
  function clampZoom(zoom, min, max) {
    var lo = isFiniteNumber(min) ? min : 0.5;
    var hi = isFiniteNumber(max) ? max : 4;
    if (lo > hi) { var tmp = lo; lo = hi; hi = tmp; }
    if (!isFiniteNumber(zoom)) return clamp(1, lo, hi);
    return clamp(zoom, lo, hi);
  }
  function fitScale(bounds, viewport, padding) {
    if (!bounds || !viewport ||
        !isFiniteNumber(bounds.w) || !isFiniteNumber(bounds.h) ||
        !isFiniteNumber(viewport.w) || !isFiniteNumber(viewport.h) ||
        bounds.w <= 0 || bounds.h <= 0 || viewport.w <= 0 || viewport.h <= 0) {
      return null;
    }
    var pad = isFiniteNumber(padding) ? clamp(padding, 0, 256) : 16;
    var availW = Math.max(1, viewport.w - pad * 2);
    var availH = Math.max(1, viewport.h - pad * 2);
    var scale = Math.min(availW / bounds.w, availH / bounds.h);
    return { scale: scale, width: bounds.w * scale, height: bounds.h * scale, padding: pad };
  }

  /* 42 — Hide/isolate resolution over supplied parts. Isolation applies
   * only if the isolated id really exists; unknown hidden ids ignored. */
  function resolveVisibility(parts, state) {
    var out = {};
    if (!Array.isArray(parts)) return out;
    var ids = [];
    parts.forEach(function (p) {
      var id = p && cleanId(p.id);
      if (id) ids.push(id);
    });
    var hidden = {};
    dedupeIds(state && state.hidden, 10000).forEach(function (id) { hidden[id] = true; });
    var isolated = state ? cleanId(state.isolatedId) : null;
    if (isolated && ids.indexOf(isolated) === -1) isolated = null;
    ids.forEach(function (id) {
      out[id] = isolated ? id === isolated : !hidden[id];
    });
    return out;
  }

  /* 43 — Undo/redo history for part-tool states (hide/isolate/selection).
   * Bounded; a new push truncates the redo branch. */
  function createHistory(limit) {
    var cap = isFiniteNumber(limit) ? clamp(Math.floor(limit), 1, 200) : 30;
    var stack = [], index = -1;
    return {
      push: function (state) {
        stack = stack.slice(0, index + 1);
        stack.push(state);
        if (stack.length > cap) stack.shift();
        index = stack.length - 1;
        return state;
      },
      undo: function () {
        if (index <= 0) return null;
        index -= 1;
        return stack[index];
      },
      redo: function () {
        if (index >= stack.length - 1) return null;
        index += 1;
        return stack[index];
      },
      current: function () { return index >= 0 ? stack[index] : null; },
      canUndo: function () { return index > 0; },
      canRedo: function () { return index < stack.length - 1; },
      size: function () { return stack.length; }
    };
  }

  /* 44 — Guarded keyboard shortcuts for the anatomy page (tablet).
   * Inert while typing, outside anatomy, or with Ctrl/Meta/Alt held
   * (browser shortcuts are never hijacked). Selection actions require
   * a selection; key-repeat never re-fires a toggle. */
  function resolveShortcut(event, context) {
    if (!event || typeof event.key !== 'string' || !context) return null;
    if (!context.inAnatomy || context.typing) return null;
    if (event.ctrlKey || event.metaKey || event.altKey) return null;
    var key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    var needsSelection = { i: 'isolate', h: 'hide', f: 'favorite' };
    if (key === 'Escape') return { action: 'close', preventDefault: false };
    if (key === '/') return { action: 'focus-search', preventDefault: true };
    if (key === 'r' || key === '0') return { action: 'reset-view', preventDefault: false };
    if (Object.prototype.hasOwnProperty.call(needsSelection, key)) {
      if (!context.hasSelection || event.repeat) return null;
      return { action: needsSelection[key], preventDefault: false };
    }
    return null;
  }

  /* 45 — Anatomy preferences: sanitize anything read from local storage
   * before use. Unknown keys dropped, numbers clamped, lists deduped.
   * Defaults match APEX today (skin 0.15, single label on). */
  var DEFAULT_PREFS = Object.freeze({
    skinOpacity: 0.15,
    movementSpeed: 1,
    showSingleLabel: true,
    reducedMotion: false,
    recent: Object.freeze([]),
    favorites: Object.freeze([])
  });
  function sanitizePrefs(raw) {
    var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    return {
      skinOpacity: isFiniteNumber(src.skinOpacity)
        ? clamp(src.skinOpacity, 0, 1) : DEFAULT_PREFS.skinOpacity,
      movementSpeed: isFiniteNumber(src.movementSpeed)
        ? clamp(src.movementSpeed, 0.1, 4) : DEFAULT_PREFS.movementSpeed,
      showSingleLabel: typeof src.showSingleLabel === 'boolean'
        ? src.showSingleLabel : DEFAULT_PREFS.showSingleLabel,
      reducedMotion: typeof src.reducedMotion === 'boolean'
        ? src.reducedMotion : DEFAULT_PREFS.reducedMotion,
      recent: dedupeIds(src.recent, 8),
      favorites: dedupeIds(src.favorites, 200)
    };
  }
  function serializePrefs(prefs) { return JSON.stringify(sanitizePrefs(prefs)); }
  function parsePrefs(json) {
    if (typeof json !== 'string' || !json.trim()) return sanitizePrefs(null);
    try { return sanitizePrefs(JSON.parse(json)); }
    catch (e) { return sanitizePrefs(null); }
  }

  return {
    UPDATES: UPDATES,
    DEFAULT_PREFS: DEFAULT_PREFS,
    normalizeText: normalizeText,
    searchParts: searchParts,
    counterpart: counterpart,
    pushRecent: pushRecent,
    toggleFavorite: toggleFavorite,
    isFavorite: isFavorite,
    labelFor: labelFor,
    sampleMovement: sampleMovement,
    ease: ease,
    playbackPlan: playbackPlan,
    validateAngle: validateAngle,
    labelPlacement: labelPlacement,
    clampZoom: clampZoom,
    fitScale: fitScale,
    resolveVisibility: resolveVisibility,
    createHistory: createHistory,
    resolveShortcut: resolveShortcut,
    sanitizePrefs: sanitizePrefs,
    serializePrefs: serializePrefs,
    parsePrefs: parsePrefs
  };
});
