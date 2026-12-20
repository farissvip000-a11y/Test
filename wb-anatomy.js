/* APEX 27 — wb-anatomy.js (v5.149)
   Anatomical whiteboard engine: hand-authored vector organ templates, a hand-drawn
   stroke renderer, a label-placement solver, lesson schema v2 validation and five
   reference lessons. Plain script, no build step. Pure parts (path engine, label
   solver, validator) also run under Node for tests. */
(function (global) {
  'use strict';

  var SCENE_W = 1000, SCENE_H = 620, TITLE_BAND = 86;
  var SOURCE_NOTE = 'hand-authored vector, reviewed against standard anatomy references';
  var VERSION = '5.149';

  // ---------------- utilities ----------------
  function hashStr(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function ellipsePath(cx, cy, rx, ry) {
    var k = 0.5523, x0 = cx - rx, x1 = cx + rx, y0 = cy - ry, y1 = cy + ry;
    return 'M' + cx + ' ' + y0 + ' C' + (cx + k * rx) + ' ' + y0 + ' ' + x1 + ' ' + (cy - k * ry) + ' ' + x1 + ' ' + cy +
      ' C' + x1 + ' ' + (cy + k * ry) + ' ' + (cx + k * rx) + ' ' + y1 + ' ' + cx + ' ' + y1 +
      ' C' + (cx - k * rx) + ' ' + y1 + ' ' + x0 + ' ' + (cy + k * ry) + ' ' + x0 + ' ' + cy +
      ' C' + x0 + ' ' + (cy - k * ry) + ' ' + (cx - k * rx) + ' ' + y0 + ' ' + cx + ' ' + y0 + ' Z';
  }
  function smoothPath(pts, close) {
    if (!pts || pts.length < 2) return '';
    var p = pts.slice(); if (close) p.push(pts[0]);
    var d = 'M' + p[0][0] + ' ' + p[0][1];
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + r1(c1x) + ' ' + r1(c1y) + ' ' + r1(c2x) + ' ' + r1(c2y) + ' ' + p2[0] + ' ' + p2[1];
    }
    return d + (close ? ' Z' : '');
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function spiralPath(cx, cy, r0, r1v, turns, startAngle) {
    var pts = [], steps = Math.round(turns * 16);
    for (var i = 0; i <= steps; i++) { var t = i / steps, a = (startAngle || 0) + t * turns * Math.PI * 2, r = r0 + (r1v - r0) * t; pts.push([r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a) * 0.88)]); }
    return smoothPath(pts, false);
  }
  function coilPath(x0, y0, w, rows, amp) {
    var pts = [], per = 14;
    for (var row = 0; row < rows; row++) {
      var y = y0 + row * amp * 1.55, dir = row % 2 === 0 ? 1 : -1;
      for (var i = 0; i <= per; i++) {
        var t = i / per, x = dir > 0 ? x0 + t * w : x0 + w - t * w;
        pts.push([r1(x), r1(y + Math.sin(t * Math.PI * 5 + row) * amp * 0.32)]);
      }
      if (row < rows - 1) pts.push([r1(dir > 0 ? x0 + w + 14 : x0 - 14), r1(y + amp * 0.78)]);
    }
    return smoothPath(pts, false);
  }
  function branchPath(x, y, angle, len, depth, spread) {
    var x2 = x + Math.cos(angle) * len, y2 = y + Math.sin(angle) * len;
    var mx = x + Math.cos(angle) * len * 0.5 + Math.cos(angle + Math.PI / 2) * len * 0.06;
    var my = y + Math.sin(angle) * len * 0.5 + Math.sin(angle + Math.PI / 2) * len * 0.06;
    var d = 'M' + r1(x) + ' ' + r1(y) + ' Q' + r1(mx) + ' ' + r1(my) + ' ' + r1(x2) + ' ' + r1(y2);
    if (depth > 0) {
      d += ' ' + branchPath(x2, y2, angle - spread, len * 0.72, depth - 1, spread * 0.9);
      d += ' ' + branchPath(x2, y2, angle + spread, len * 0.72, depth - 1, spread * 0.9);
    }
    return d;
  }

  // ---------------- path engine (M/L/C/Q/Z subset, abs + rel, H/V) ----------------
  function parsePath(d) {
    var tokens = String(d || '').match(/[MLCQZHVmlcqzhv]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
    var segs = [], i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0;
    function num() { return parseFloat(tokens[i++]); }
    function isCmd(t) { return /^[MLCQZHVmlcqzhv]$/.test(t || ''); }
    while (i < tokens.length) {
      if (isCmd(tokens[i])) { cmd = tokens[i++]; } else if (!cmd) { break; }
      var rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === 'Z') { segs.push({ t: 'Z' }); cx = sx; cy = sy; cmd = null; continue; }
      if (C === 'M') {
        var x = num(), y = num(); if (rel) { x += cx; y += cy; }
        segs.push({ t: 'M', x: x, y: y }); cx = sx = x; cy = sy = y; cmd = rel ? 'l' : 'L'; continue;
      }
      if (C === 'L') { var lx = num(), ly = num(); if (rel) { lx += cx; ly += cy; } segs.push({ t: 'L', x: lx, y: ly }); cx = lx; cy = ly; continue; }
      if (C === 'H') { var hx = num(); if (rel) hx += cx; segs.push({ t: 'L', x: hx, y: cy }); cx = hx; continue; }
      if (C === 'V') { var vy = num(); if (rel) vy += cy; segs.push({ t: 'L', x: cx, y: vy }); cy = vy; continue; }
      if (C === 'C') {
        var c1x = num(), c1y = num(), c2x = num(), c2y = num(), ex = num(), ey = num();
        if (rel) { c1x += cx; c1y += cy; c2x += cx; c2y += cy; ex += cx; ey += cy; }
        segs.push({ t: 'C', x1: c1x, y1: c1y, x2: c2x, y2: c2y, x: ex, y: ey }); cx = ex; cy = ey; continue;
      }
      if (C === 'Q') {
        var qx = num(), qy = num(), qex = num(), qey = num();
        if (rel) { qx += cx; qy += cy; qex += cx; qey += cy; }
        segs.push({ t: 'Q', x1: qx, y1: qy, x: qex, y: qey }); cx = qex; cy = qey; continue;
      }
      break;
    }
    return segs;
  }
  function cubicAt(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
  }
  function quadAt(p0, p1, p2, t) { var u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }

  var sampleCache = {};
  function samplePath(d) {
    if (sampleCache[d]) return sampleCache[d];
    var segs = parsePath(d), subpaths = [], cur = null, cx = 0, cy = 0, sx = 0, sy = 0;
    function push(pt) {
      if (!cur) { cur = { points: [], cum: [], total: 0, closed: false }; subpaths.push(cur); }
      var last = cur.points[cur.points.length - 1];
      if (last) cur.total += Math.hypot(pt[0] - last[0], pt[1] - last[1]);
      cur.points.push(pt); cur.cum.push(cur.total);
    }
    segs.forEach(function (s) {
      if (s.t === 'M') { cur = null; cx = sx = s.x; cy = sy = s.y; push([cx, cy]); }
      else if (s.t === 'L') {
        var dist = Math.hypot(s.x - cx, s.y - cy), n = Math.max(1, Math.ceil(dist / 14));
        for (var i = 1; i <= n; i++) push([cx + (s.x - cx) * i / n, cy + (s.y - cy) * i / n]);
        cx = s.x; cy = s.y;
      } else if (s.t === 'C') {
        var p0 = [cx, cy], approx = Math.hypot(s.x - cx, s.y - cy) + Math.hypot(s.x1 - cx, s.y1 - cy) * 0.4, cn = clamp(Math.round(approx / 9), 8, 40);
        for (var j = 1; j <= cn; j++) push(cubicAt(p0, [s.x1, s.y1], [s.x2, s.y2], [s.x, s.y], j / cn));
        cx = s.x; cy = s.y;
      } else if (s.t === 'Q') {
        var q0 = [cx, cy], qn = 16;
        for (var k = 1; k <= qn; k++) push(quadAt(q0, [s.x1, s.y1], [s.x, s.y], k / qn));
        cx = s.x; cy = s.y;
      } else if (s.t === 'Z') {
        if (cur) { cur.closed = true; if (Math.hypot(sx - cx, sy - cy) > 0.01) push([sx, sy]); }
        cx = sx; cy = sy;
      }
    });
    var total = subpaths.reduce(function (a, s) { return a + s.total; }, 0);
    var out = { subpaths: subpaths.filter(function (s) { return s.points.length > 1; }), totalLength: total };
    if (Object.keys(sampleCache).length < 400) sampleCache[d] = out;
    return out;
  }
  function pointAtLength(sub, len) {
    var pts = sub.points, cum = sub.cum;
    if (len <= 0) return { p: pts[0], angle: Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) };
    if (len >= sub.total) { var n = pts.length; return { p: pts[n - 1], angle: Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]) }; }
    var lo = 0, hi = cum.length - 1;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (cum[mid] < len) lo = mid + 1; else hi = mid; }
    var i = Math.max(1, lo), segLen = cum[i] - cum[i - 1] || 1, f = (len - cum[i - 1]) / segLen;
    var p = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
    return { p: p, angle: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) };
  }
  function pathBBox(d) {
    var s = samplePath(d), minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    s.subpaths.forEach(function (sp) { sp.points.forEach(function (p) { if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }); });
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  // ---------------- label placement solver (pure) ----------------
  function defaultMeasure(text, fontSize) {
    var w = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], code = text.charCodeAt(i);
      if (ch === ' ') w += fontSize * 0.32;
      else if (code >= 0x0600 && code <= 0x06FF) w += fontSize * 0.58;
      else if (code >= 0x41 && code <= 0x5A) w += fontSize * 0.68;
      else w += fontSize * 0.52;
    }
    return w;
  }
  function wrapLabel(text, maxW, fontSize, measure) {
    var words = String(text || '').split(/\s+/).filter(Boolean), lines = [], cur = '';
    words.forEach(function (w) {
      var test = cur ? cur + ' ' + w : w;
      if (measure(test, fontSize) > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }
  function layoutLabels(parts, opts) {
    opts = opts || {};
    var W = opts.width || SCENE_W, H = opts.height || SCENE_H, titleBand = opts.titleBand != null ? opts.titleBand : TITLE_BAND;
    var ob = opts.organBox || { x: W * 0.27, y: titleBand + 10, w: W * 0.46, h: H - titleBand - 30 };
    var measure = opts.measure || defaultMeasure;
    var maxLabelW = opts.maxLabelW || 215, gap = opts.gap != null ? opts.gap : 10, lang = opts.lang || 'ar';
    var centerX = ob.x + ob.w / 2, top = titleBand + 8, bottom = H - 8, availH = bottom - top;
    var fontSize = opts.fontSize || 25;

    function build(fs) {
      var lh = fs * 1.38;
      var items = (parts || []).map(function (p, idx) {
        var text = p.label || (lang === 'ar' ? (p.nameAr || p.nameEn || p.id) : (p.nameEn || p.nameAr || p.id));
        var lines = wrapLabel(text, maxLabelW, fs, measure);
        var w = Math.min(maxLabelW + 18, Math.max.apply(null, lines.map(function (l) { return measure(l, fs); })) + 18);
        var h = lines.length * lh + 10;
        var anchor = p.anchor || { x: centerX, y: H / 2 };
        var side = p.side || (anchor.x <= centerX ? 'left' : 'right');
        return { id: p.id, text: text, lines: lines, w: w, h: h, anchor: anchor, side: side, order: p.order != null ? p.order : idx, priority: p.priority || 0, y: clamp(anchor.y - h / 2, top, bottom - h) };
      });
      var overflow = [];
      ['left', 'right'].forEach(function (side) {
        var col = items.filter(function (it) { return it.side === side; })
          .sort(function (a, b) { return (a.y - b.y) || (a.order - b.order); });
        var need = col.reduce(function (a, it) { return a + it.h; }, 0) + gap * Math.max(0, col.length - 1);
        if (need > availH) { col.forEach(function (it) { overflow.push(it.id); }); return; }
        // forward stack, then backward correction: guarantees zero overlap inside bounds
        for (var i = 1; i < col.length; i++) col[i].y = Math.max(col[i].y, col[i - 1].y + col[i - 1].h + gap);
        var over = col.length ? (col[col.length - 1].y + col[col.length - 1].h - bottom) : 0;
        if (over > 0) {
          for (var j = col.length - 1; j >= 0; j--) {
            col[j].y -= over;
            if (j > 0) { var maxY = col[j].y - gap - col[j - 1].h; if (col[j - 1].y > maxY) col[j - 1].y = maxY; }
          }
          if (col.length && col[0].y < top) { // shift whole column down from top (need<=availH guarantees it fits)
            var shift = top - col[0].y;
            for (var k = 0; k < col.length; k++) col[k].y += shift;
          }
        }
        // gentle relaxation toward anchors, then re-enforce the stacking guarantee
        for (var it2 = 0; it2 < 24; it2++) {
          for (var m = 0; m < col.length; m++) {
            var want = clamp(col[m].anchor.y - col[m].h / 2, top, bottom - col[m].h);
            var lo = m === 0 ? top : col[m - 1].y + col[m - 1].h + gap;
            var hi = m === col.length - 1 ? bottom - col[m].h : col[m + 1].y - gap - col[m].h;
            col[m].y = clamp(col[m].y + (want - col[m].y) * 0.18, lo, Math.max(lo, hi));
          }
        }
        for (var f1 = 1; f1 < col.length; f1++) col[f1].y = Math.max(col[f1].y, col[f1 - 1].y + col[f1 - 1].h + gap);
        if (col.length && col[col.length - 1].y + col[col.length - 1].h > bottom) {
          for (var b1 = col.length - 1; b1 >= 0; b1--) {
            var cap = b1 === col.length - 1 ? bottom - col[b1].h : col[b1 + 1].y - gap - col[b1].h;
            if (col[b1].y > cap) col[b1].y = cap;
          }
          if (col[0].y < top) { col[0].y = top; for (var f2 = 1; f2 < col.length; f2++) col[f2].y = Math.max(col[f2].y, col[f2 - 1].y + col[f2 - 1].h + gap); }
        }
      });
      return { items: items, overflow: overflow };
    }

    var res = build(fontSize);
    while (res.overflow.length && fontSize > 15) { fontSize = Math.max(15, fontSize - 2); res = build(fontSize); }
    var overflowIds = res.overflow.slice();
    if (overflowIds.length) {
      // alternate layout: rebalance overflow labels to the opposite column, lowest priority first
      var byId = {}; res.items.forEach(function (it) { byId[it.id] = it; });
      var movable = overflowIds.map(function (id) { return byId[id]; }).sort(function (a, b) { return (a.priority - b.priority) || (b.order - a.order); });
      var moved = 0;
      movable.forEach(function (it) { if (moved < Math.ceil(movable.length / 2)) { it.side = it.side === 'left' ? 'right' : 'left'; moved++; } });
      var res2 = build(fontSize);
      // rebuild with flipped sides baked in
      var flipped = {}; res.items.forEach(function (it) { flipped[it.id] = it.side; });
      var parts2 = (parts || []).map(function (p) { var q = Object.assign({}, p); q.side = flipped[p.id]; return q; });
      var saved = res; res = (function () {
        var keep = parts; parts = parts2; var r = build(fontSize); parts = keep; return r;
      })();
      if (res.overflow.length >= saved.overflow.length) res = saved;
      overflowIds = res.overflow.slice();
    }

    var placements = res.items.map(function (it) {
      var x = it.side === 'left' ? Math.max(6, ob.x - 16 - it.w) : Math.min(W - it.w - 6, ob.x + ob.w + 16);
      var lx = it.side === 'left' ? x + it.w : x, ly = it.y + it.h / 2;
      var mx = (lx + it.anchor.x) / 2, my = ly + (it.anchor.y - ly) * 0.3;
      return {
        id: it.id, text: it.text, lines: it.lines, x: x, y: it.y, w: it.w, h: it.h, side: it.side,
        fontSize: fontSize, anchor: { x: it.anchor.x, y: it.anchor.y },
        leader: { x1: lx, y1: ly, cx: mx, cy: my, x2: it.anchor.x, y2: it.anchor.y }
      };
    });
    placements.overflow = overflowIds;
    placements.fontSize = fontSize;
    return placements;
  }
  function labelCapacity(parts, opts) {
    var pl = layoutLabels(parts, opts);
    return { capacity: (parts || []).length - (pl.overflow ? pl.overflow.length : 0), overflow: pl.overflow || [], fits: !(pl.overflow && pl.overflow.length) };
  }
  function splitSentences(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return [];
    // v5.174: 'Dr. Smith gave 0.5 mg. e.g. arteries…' split into
    // 'Dr.' / 'Smith gave…' / 'e.g.' fragments, so lesson scenes stepped
    // through abbreviations as if they were sentences.
    // v5.175: 'القلب... يضخ' split at the ellipsis into a fragment scene.
    var guarded = s.replace(/\.{3,}|…/g, '\u0002')
      .replace(/\b(Dr|Mr|Mrs|Ms|Prof|Sr|Jr|vs|etc|Fig|No|e\.g|i\.e)\./g, '$1\u0001')
      .replace(/\b([A-Z])\.(?=\s+[A-Z])/g, '$1\u0001');
    var parts = guarded.split(/(?<=[.!؟?؛])\s+/).map(function (x) { return x.replace(/\u0001/g, '.').replace(/\u0002/g, '...').trim(); }).filter(Boolean);
    return parts.length ? parts : [s];
  }

  // ---------------- organ templates (1000x620 scene space) ----------------
  var INK = '#334155';
  function P(id, nameAr, nameEn, paths, fill, anchor, layer, order, extra) {
    var o = { id: id, nameAr: nameAr, nameEn: nameEn, paths: Array.isArray(paths) ? paths : [paths], fill: fill || null, stroke: INK, anchor: anchor, layer: layer || 'organ', order: order };
    if (extra) Object.assign(o, extra);
    return o;
  }
  function F(id, nameAr, nameEn, d, color, kind) { return { id: id, nameAr: nameAr, nameEn: nameEn, path: d, color: color, kind: kind || 'flow' }; }

  var TEMPLATES = {};

  // ===== HEART (frontal, anatomical position: patient right on viewer left) =====
  TEMPLATES.heart = {
    id: 'heart', nameAr: 'القلب', nameEn: 'Heart', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 318, y: 104, w: 400, h: 472 },
    parts: [
      P('outline', 'جدار القلب', 'Heart wall', 'M498 242 C472 208 424 196 388 224 C348 256 336 328 354 402 C370 470 396 532 416 566 C434 538 474 516 524 496 C592 468 646 428 661 358 C676 288 660 230 610 206 C564 186 526 206 498 242 Z', '#fff1f2', { x: 362, y: 420 }, 'organ', 1, { strokeWidth: 6, stroke: '#9f1239' }),
      P('svc', 'الوريد الأجوف العلوي', 'Superior vena cava', 'M390 226 C388 192 389 160 392 128 L420 128 C423 160 425 192 427 220 C414 228 400 229 390 226 Z', '#dbeafe', { x: 406, y: 160 }, 'vessel', 2, { stroke: '#1d4ed8' }),
      P('ivc', 'الوريد الأجوف السفلي', 'Inferior vena cava', 'M392 464 C390 496 391 526 394 552 L418 552 C418 522 417 494 414 468 C406 460 398 459 392 464 Z', '#dbeafe', { x: 403, y: 515 }, 'vessel', 3, { stroke: '#1d4ed8' }),
      P('aorta', 'الشريان الأورطي', 'Aorta', ['M480 240 C468 168 492 118 545 104 C600 90 648 122 652 176 C655 214 642 244 620 262 L586 240 C600 214 603 186 592 164 C580 142 554 136 538 150 C520 166 516 204 522 240 Z', 'M620 262 C640 300 646 340 644 380 L612 380 C612 338 604 300 592 272 Z'], '#fee2e2', { x: 558, y: 124 }, 'vessel', 4, { stroke: '#b91c1c' }),
      P('pulmonary-trunk', 'الشريان الرئوي', 'Pulmonary trunk', ['M468 252 C464 218 476 192 502 180 C528 168 556 175 569 196 C560 214 540 224 518 226 C498 228 478 238 468 252 Z', 'M502 188 C460 172 410 164 366 168 L362 192 C404 192 448 200 486 212 Z', 'M556 188 C592 172 632 166 668 172 L664 196 C630 194 596 202 566 212 Z'], '#dbeafe', { x: 516, y: 196 }, 'vessel', 5, { stroke: '#1d4ed8' }),
      P('pulmonary-veins', 'الأوردة الرئوية', 'Pulmonary veins', ['M652 262 C676 252 696 246 714 246 L714 268 C694 270 674 276 656 284 Z', 'M656 318 C678 320 696 326 712 334 L706 354 C688 344 670 338 654 336 Z'], '#fee2e2', { x: 686, y: 292 }, 'vessel', 6, { stroke: '#b91c1c' }),
      P('ra', 'الأذين الأيمن', 'Right atrium', 'M370 252 C360 292 361 322 368 348 L494 340 C492 306 490 274 487 246 C448 226 400 228 370 252 Z', '#bfdbfe', { x: 422, y: 292 }, 'chamber', 7, { stroke: '#1e40af' }),
      P('la', 'الأذين الأيسر', 'Left atrium', 'M506 246 C546 228 610 232 644 258 C655 288 656 318 651 346 L506 340 C503 306 503 274 506 246 Z', '#fecdd3', { x: 582, y: 288 }, 'chamber', 8, { stroke: '#9f1239' }),
      P('rv', 'البطين الأيمن', 'Right ventricle', 'M371 357 C366 424 386 492 419 540 C443 514 473 499 489 494 C492 448 493 400 494 349 L371 357 Z', '#93c5fd', { x: 434, y: 438 }, 'chamber', 9, { stroke: '#1e40af' }),
      P('lv', 'البطين الأيسر', 'Left ventricle', 'M506 349 C505 402 504 450 501 491 C531 500 576 480 615 446 C641 421 651 387 651 353 Z', '#fda4af', { x: 578, y: 428 }, 'chamber', 10, { stroke: '#9f1239' }),
      P('septum', 'الحاجز بين البطينين', 'Interventricular septum', 'M499 252 C495 330 497 418 490 500', null, { x: 494, y: 420 }, 'detail', 11, { strokeWidth: 9, stroke: '#881337' }),
      P('lv-wall', 'جدار البطين الأيسر السميك', 'Thick LV wall', 'M650 360 C648 410 628 452 592 478 C566 497 534 506 508 500', null, { x: 618, y: 452 }, 'detail', 12, { strokeWidth: 13, stroke: '#be123c' }),
      P('tricuspid', 'الصمام ثلاثي الشرفات', 'Tricuspid valve', 'M402 344 C412 366 423 374 431 360 C438 374 451 366 460 344', null, { x: 431, y: 356 }, 'valve', 13, { strokeWidth: 4.5, stroke: '#0f766e' }),
      P('mitral', 'الصمام التاجي', 'Mitral valve', 'M552 344 C562 366 573 374 581 360 C588 374 601 366 610 344', null, { x: 581, y: 356 }, 'valve', 14, { strokeWidth: 4.5, stroke: '#0f766e' }),
      P('pulmonary-valve', 'الصمام الرئوي', 'Pulmonary valve', 'M472 246 C480 232 490 230 496 240 C502 230 512 232 519 246', null, { x: 495, y: 238 }, 'valve', 15, { strokeWidth: 4.5, stroke: '#0f766e' }),
      P('aortic-valve', 'الصمام الأورطي', 'Aortic valve', 'M524 240 C532 226 542 224 548 234 C554 224 564 226 571 240', null, { x: 548, y: 232 }, 'valve', 16, { strokeWidth: 4.5, stroke: '#0f766e' }),
      P('apex', 'قمة القلب', 'Apex', 'M400 516 C406 538 411 554 416 566 C424 550 436 534 452 522', null, { x: 416, y: 552 }, 'detail', 17, { strokeWidth: 4, stroke: '#9f1239' })
    ],
    flows: [
      F('flow-deoxy', 'دم غير مؤكسج', 'Deoxygenated blood', 'M406 132 L408 250 C410 300 422 328 431 356 C440 396 452 430 468 432 C486 434 494 380 495 320 C496 282 494 258 496 240 C505 215 520 200 540 192 C500 178 430 172 372 178', '#2563eb', 'blood'),
      F('flow-oxy', 'دم مؤكسج', 'Oxygenated blood', 'M710 262 C665 268 625 282 600 302 C588 318 584 336 582 354 C581 392 578 424 566 438 C552 450 538 428 538 386 C538 340 542 292 548 252 C552 214 554 182 562 162 C570 142 588 134 600 146 C614 160 616 190 614 222 C613 244 616 262 624 276', '#dc2626', 'blood')
    ]
  };

  // ===== BRAIN / NERVOUS SYSTEM (side view, facing left) =====
  TEMPLATES.brain = {
    id: 'brain', nameAr: 'الجهاز العصبي', nameEn: 'Nervous system', view: 'lateral', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 262, y: 100, w: 488, h: 502 },
    parts: [
      P('cerebrum', 'المخ', 'Cerebrum', 'M302 302 C276 268 280 224 306 192 C322 150 366 122 414 114 C452 94 506 92 548 106 C596 94 650 116 682 152 C722 184 738 238 724 290 C736 330 718 372 684 396 C650 420 600 428 548 426 L372 426 C330 402 308 356 302 302 Z', '#fde8e8', { x: 500, y: 205 }, 'organ', 1, { strokeWidth: 6, stroke: '#9f1239' }),
      P('frontal-lobe', 'الفص الجبهي', 'Frontal lobe', 'M392 128 C372 200 368 300 380 420', null, { x: 338, y: 250 }, 'detail', 2, { stroke: '#be123c', strokeWidth: 3.5 }),
      P('parietal-lobe', 'الفص الجداري', 'Parietal lobe', 'M545 118 C540 200 542 300 550 420', null, { x: 468, y: 180 }, 'detail', 3, { stroke: '#be123c', strokeWidth: 3.5 }),
      P('occipital-lobe', 'الفص القذالي', 'Occipital lobe', 'M648 170 C630 240 626 330 640 405', null, { x: 680, y: 260 }, 'detail', 4, { stroke: '#be123c', strokeWidth: 3.5 }),
      P('temporal-lobe', 'الفص الصدغي', 'Temporal lobe', 'M312 332 C420 358 560 358 692 332', null, { x: 500, y: 385 }, 'detail', 5, { stroke: '#be123c', strokeWidth: 3.5 }),
      P('gyri', 'التلافيف الدماغية', 'Cerebral gyri', [
        smoothPath([[330, 210], [370, 180], [410, 205], [450, 175], [490, 200], [530, 172], [570, 198], [610, 175], [650, 205]], false),
        smoothPath([[325, 265], [365, 240], [405, 262], [445, 238], [485, 260], [525, 236], [565, 258], [605, 240], [645, 262], [680, 245]], false),
        smoothPath([[345, 385], [390, 365], [435, 385], [480, 363], [525, 383], [570, 365], [615, 382]], false)
      ], null, { x: 520, y: 232 }, 'detail', 6, { stroke: '#e11d48', strokeWidth: 3 }),
      P('cerebellum', 'المخيخ', 'Cerebellum', ['M548 446 C552 414 600 394 654 400 C706 406 738 432 734 464 C730 496 682 514 628 510 C580 506 544 482 548 446 Z',
        'M560 432 C608 420 678 420 724 436', 'M558 450 C606 440 678 440 726 454', 'M566 468 C612 458 676 458 720 470', 'M580 486 C622 478 672 478 708 486'], '#fde68a', { x: 648, y: 466 }, 'organ', 7, { stroke: '#b45309', strokeWidth: 5 }),
      P('midbrain', 'الدماغ المتوسط', 'Midbrain', 'M534 416 C552 406 576 412 584 430 C590 446 582 460 564 462 C544 464 526 436 534 416 Z', '#fbcfe8', { x: 558, y: 440 }, 'organ', 8, { stroke: '#be185d' }),
      P('pons', 'الجسر', 'Pons', 'M524 460 C544 448 576 452 586 472 C594 490 582 506 558 508 C532 510 514 484 524 460 Z', '#fbcfe8', { x: 552, y: 482 }, 'organ', 9, { stroke: '#be185d' }),
      P('medulla', 'النخاع المستطيل', 'Medulla oblongata', 'M538 506 C552 500 568 506 572 522 C575 538 566 550 552 552 C538 550 530 522 538 506 Z', '#f9a8d4', { x: 552, y: 526 }, 'organ', 10, { stroke: '#be185d' }),
      P('spinal-cord', 'الحبل الشوكي', 'Spinal cord', 'M538 546 C544 562 544 580 540 600 L562 600 C560 580 560 562 564 548 C556 542 545 542 538 546 Z', '#fbcfe8', { x: 551, y: 578 }, 'organ', 11, { stroke: '#be185d' }),
      P('peripheral-nerves', 'الأعصاب الطرفية', 'Peripheral nerves', [
        smoothPath([[548, 572], [470, 566], [410, 578], [350, 570]], false),
        smoothPath([[470, 566], [440, 548], [405, 544]], false),
        smoothPath([[556, 582], [630, 574], [690, 584], [740, 574]], false),
        smoothPath([[640, 576], [668, 558], [700, 554]], false),
        smoothPath([[540, 472], [468, 464], [408, 472], [348, 460]], false),
        smoothPath([[468, 464], [440, 448], [408, 444]], false)
      ], null, { x: 395, y: 552 }, 'nerve', 12, { stroke: '#d97706', strokeWidth: 4 }),
      P('cranial-nerve', 'العصب القحفي', 'Cranial nerve', [
        smoothPath([[538, 448], [470, 438], [415, 446], [362, 436]], false),
        smoothPath([[470, 438], [445, 420], [415, 416]], false)
      ], null, { x: 440, y: 432 }, 'nerve', 13, { stroke: '#d97706', strokeWidth: 4 })
    ],
    flows: [
      F('flow-nerve', 'إشارة عصبية', 'Nerve signal', 'M430 240 C480 300 530 380 550 450 C556 500 552 540 470 552 C430 558 380 554 338 550', '#d97706', 'nerve'),
      F('flow-sensory', 'إشارة حسية', 'Sensory signal', 'M742 562 C660 570 580 572 556 560 C548 520 552 480 548 445 C540 390 520 320 480 265', '#0d9488', 'nerve')
    ]
  };

  // ===== KIDNEY + NEPHRON INSET =====
  TEMPLATES.kidney = {
    id: 'kidney', nameAr: 'الكلية', nameEn: 'Kidney', view: 'coronal section', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 130, y: 104, w: 612, h: 490 },
    parts: [
      P('capsule', 'المحفظة الكلوية', 'Renal capsule', 'M562 118 C652 118 718 198 724 310 C730 422 664 522 566 548 C502 564 448 532 434 472 C426 436 438 408 462 392 C438 366 428 318 438 256 C450 176 492 118 562 118 Z', '#fff1f2', { x: 700, y: 240 }, 'organ', 1, { strokeWidth: 6, stroke: '#9f1239' }),
      P('cortex', 'القشرة', 'Renal cortex', 'M562 148 C636 148 690 216 694 312 C698 408 644 494 564 516 C512 530 470 506 460 460 C454 430 464 406 484 394 C462 368 454 322 462 264 C472 196 500 148 562 148 Z', '#fecdd3', { x: 640, y: 180 }, 'organ', 2, { stroke: '#be123c' }),
      P('medulla', 'النخاع والأهرامات', 'Medulla & pyramids', [
        'M502 232 C522 222 540 214 552 206 C556 244 556 284 550 320 C534 322 522 312 516 292 C508 270 503 250 502 232 Z',
        'M566 200 C584 206 600 216 612 228 C606 262 598 292 584 316 C570 310 562 296 560 274 C558 248 560 222 566 200 Z',
        'M626 246 C642 258 654 274 662 292 C650 312 636 326 618 334 C610 322 608 304 612 284 C616 268 620 256 626 246 Z',
        'M640 380 C636 404 626 426 610 442 C598 430 592 412 596 392 C600 374 610 362 622 356 C632 362 638 370 640 380 Z',
        'M578 452 C562 460 544 460 530 452 C534 428 542 402 552 380 C566 386 574 400 578 420 C580 432 580 442 578 452 Z',
        'M500 430 C490 410 486 388 490 366 C504 368 516 378 522 394 C526 410 522 426 514 436 C508 434 503 433 500 430 Z'
      ], '#fda4af', { x: 600, y: 270 }, 'organ', 3, { stroke: '#9f1239' }),
      P('calyces', 'الكؤيسات', 'Calyces', ['M536 316 C546 330 560 332 570 322', 'M574 312 C584 324 598 324 606 314', 'M606 330 C616 340 630 340 638 330', 'M584 388 C594 378 606 376 614 384', 'M540 378 C550 368 564 366 572 374'], null, { x: 590, y: 335 }, 'detail', 4, { stroke: '#b45309', strokeWidth: 5 }),
      P('pelvis', 'الحوض الكلوي', 'Renal pelvis', 'M512 318 C540 302 580 306 600 326 C596 354 572 372 542 372 C518 372 500 356 502 338 C503 328 506 322 512 318 Z', '#fef3c7', { x: 552, y: 340 }, 'organ', 5, { stroke: '#b45309' }),
      P('ureter', 'الحالب', 'Ureter', 'M516 362 C496 392 478 430 468 472 C460 510 458 550 462 592 L488 592 C486 548 490 508 500 472 C510 436 524 402 540 376 Z', '#fde68a', { x: 476, y: 520 }, 'organ', 6, { stroke: '#b45309' }),
      P('renal-artery', 'الشريان الكلوي', 'Renal artery', 'M398 318 C430 322 460 328 488 336 L484 356 C456 350 428 344 400 340 Z', '#fee2e2', { x: 440, y: 332 }, 'vessel', 7, { stroke: '#b91c1c' }),
      P('renal-vein', 'الوريد الكلوي', 'Renal vein', 'M396 362 C426 362 454 364 480 368 L478 388 C450 386 424 384 398 382 Z', '#dbeafe', { x: 438, y: 374 }, 'vessel', 8, { stroke: '#1d4ed8' }),
      P('nephron-inset', 'تكبير: النفرون', 'Nephron (magnified)', ellipsePath(252, 452, 118, 118), '#ffffff', { x: 252, y: 348 }, 'inset', 9, { stroke: '#0f766e', strokeWidth: 4 }),
      P('glomerulus', 'الكبيبة', 'Glomerulus', [ellipsePath(214, 402, 20, 16), ellipsePath(240, 396, 18, 15), ellipsePath(228, 420, 19, 15), 'M194 386 C204 394 212 398 222 400'], null, { x: 228, y: 406 }, 'inset', 10, { stroke: '#dc2626', strokeWidth: 4 }),
      P('bowman', 'محفظة بومان', "Bowman's capsule", 'M186 388 C192 358 224 344 250 356 C274 367 282 396 270 420 C258 442 230 450 208 438 C192 428 183 408 186 388 Z', '#ccfbf1', { x: 250, y: 380 }, 'inset', 11, { stroke: '#0f766e', strokeWidth: 4 }),
      P('pct', 'الأنبوبة القريبة', 'Proximal tubule', smoothPath([[268, 410], [292, 396], [306, 412], [290, 428], [306, 442], [292, 456]], false), null, { x: 292, y: 422 }, 'inset', 12, { stroke: '#0d9488', strokeWidth: 6 }),
      P('loop-henle', 'عروة هنلي', 'Loop of Henle', 'M292 456 C288 492 284 522 272 540 C260 552 244 546 240 528 C236 502 240 474 250 456', null, { x: 272, y: 505 }, 'inset', 13, { stroke: '#0d9488', strokeWidth: 5 }),
      P('dct', 'الأنبوبة البعيدة', 'Distal tubule', smoothPath([[250, 456], [228, 472], [210, 458], [196, 474]], false), null, { x: 228, y: 462 }, 'inset', 14, { stroke: '#0d9488', strokeWidth: 6 }),
      P('collecting-duct', 'القناة الجامعة', 'Collecting duct', 'M318 398 C320 440 320 492 318 540 L336 540 C336 490 336 442 334 400 Z', '#fef3c7', { x: 327, y: 480 }, 'inset', 15, { stroke: '#b45309' })
    ],
    flows: [
      F('flow-urine', 'تدفق البول', 'Urine flow', 'M222 408 C252 414 282 414 296 430 C300 470 292 512 276 532 C264 512 258 480 256 458 C240 462 224 464 210 466 C250 490 300 510 327 500 C326 520 326 532 327 538', '#d97706', 'urine'),
      F('flow-renal-blood', 'تدفق الدم الكلوي', 'Renal blood flow', 'M402 330 C450 338 500 344 540 340 C580 336 610 330 628 318', '#dc2626', 'blood')
    ]
  };

  // ===== GI TRACT =====
  TEMPLATES.gi = {
    id: 'gi', nameAr: 'الجهاز الهضمي', nameEn: 'Digestive system', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 288, y: 100, w: 484, h: 500 },
    parts: [
      P('esophagus', 'المريء', 'Esophagus', 'M432 108 L462 108 C464 150 464 196 462 238 L434 238 C432 196 431 152 432 108 Z', '#fde68a', { x: 447, y: 160 }, 'organ', 1, { stroke: '#b45309' }),
      P('stomach', 'المعدة', 'Stomach', ['M460 232 C424 252 404 300 418 348 C432 398 486 426 534 414 C568 406 586 376 574 350 C562 324 528 326 512 306 C496 286 500 252 480 236 C472 230 465 229 460 232 Z', 'M446 300 C470 316 500 320 528 310', 'M452 344 C478 360 508 362 534 350'], '#fecdd3', { x: 478, y: 330 }, 'organ', 2, { stroke: '#9f1239', strokeWidth: 5 }),
      P('liver', 'الكبد', 'Liver', ['M486 204 C562 152 684 146 746 186 C766 206 754 244 700 262 C620 288 524 282 486 252 C470 236 470 216 486 204 Z', 'M606 168 C612 194 612 222 606 248'], '#e8a07a', { x: 640, y: 215 }, 'organ', 3, { stroke: '#9a3412', strokeWidth: 5 }),
      P('gallbladder', 'المرارة', 'Gallbladder', 'M600 262 C622 258 638 272 636 292 C634 312 616 324 602 316 C588 308 586 274 600 262 Z', '#86efac', { x: 612, y: 292 }, 'organ', 4, { stroke: '#15803d' }),
      P('pancreas', 'البنكرياس', 'Pancreas', 'M472 344 C540 324 628 328 664 348 C640 368 544 374 484 362 C466 358 460 350 472 344 Z', '#fde68a', { x: 566, y: 348 }, 'organ', 5, { stroke: '#b45309' }),
      P('duodenum', 'الاثنا عشر', 'Duodenum', 'M570 356 C602 366 618 392 612 420 C606 446 584 460 560 456', null, { x: 602, y: 408 }, 'organ', 6, { stroke: '#db2777', strokeWidth: 11, inner: '#fbcfe8' }),
      P('small-intestine', 'الأمعاء الدقيقة', 'Small intestine', coilPath(390, 444, 256, 5, 20), null, { x: 520, y: 492 }, 'organ', 7, { stroke: '#db2777', strokeWidth: 13, inner: '#fbcfe8' }),
      P('colon', 'الأمعاء الغليظة (القولون)', 'Large intestine (colon)', 'M346 538 C336 496 338 452 348 420 C338 392 340 352 352 322 C358 292 378 276 412 274 C470 284 540 284 600 274 C642 270 670 282 682 308 C694 336 690 372 682 400 C692 432 690 472 682 504 C678 524 670 538 660 546', null, { x: 348, y: 420 }, 'organ', 8, { stroke: '#d97706', strokeWidth: 25, inner: '#fcd34d' }),
      P('rectum', 'المستقيم', 'Rectum', 'M660 546 C640 566 610 576 576 576 C548 576 532 584 528 598', null, { x: 590, y: 580 }, 'organ', 9, { stroke: '#d97706', strokeWidth: 20, inner: '#fcd34d' })
    ],
    flows: [
      F('flow-food', 'رحلة الطعام', 'Food journey', 'M447 116 L448 230 C446 280 450 330 480 360 C510 390 552 390 574 366 C596 388 604 414 592 438 C560 452 520 452 480 456 C440 460 410 462 402 470 C440 486 560 484 636 478 C660 470 690 450 702 420 C710 380 708 330 700 300 C620 288 460 288 368 296 C350 350 348 450 352 530 C420 556 560 570 630 574', '#ea580c', 'food'),
      F('flow-bile', 'العصارة الصفراوية', 'Bile flow', 'M612 300 C606 322 600 340 596 356 C594 372 596 388 602 402', '#16a34a', 'bile')
    ]
  };

  // ===== LUNGS =====
  TEMPLATES.lungs = {
    id: 'lungs', nameAr: 'الرئتان', nameEn: 'Lungs', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 252, y: 100, w: 496, h: 500 },
    parts: [
      P('trachea', 'القصبة الهوائية', 'Trachea', ['M482 106 L518 106 C520 150 520 200 518 248 L484 248 C482 200 481 152 482 106 Z', 'M484 132 L518 132', 'M484 160 L518 160', 'M484 188 L518 188', 'M484 216 L518 216'], '#e0f2fe', { x: 500, y: 160 }, 'organ', 1, { stroke: '#0369a1', strokeWidth: 5 }),
      P('right-lung', 'الرئة اليمنى', 'Right lung', 'M472 258 C402 238 322 268 292 348 C266 422 280 508 330 544 C380 578 450 562 468 502 C480 444 480 342 472 258 Z', '#bae6fd', { x: 362, y: 400 }, 'organ', 2, { stroke: '#0369a1', strokeWidth: 5 }),
      P('left-lung', 'الرئة اليسرى', 'Left lung', 'M528 258 C598 238 678 268 708 348 C734 422 720 508 670 544 C620 578 552 562 534 502 C522 444 520 342 528 258 Z', '#bae6fd', { x: 638, y: 400 }, 'organ', 3, { stroke: '#0369a1', strokeWidth: 5 }),
      P('bronchi', 'الشعب الهوائية', 'Bronchi', ['M500 248 C470 268 440 292 420 320', 'M500 248 C530 268 560 292 580 320', branchPath(420, 320, 2.2, 62, 2, 0.42), branchPath(420, 320, 1.35, 58, 2, 0.4), branchPath(580, 320, 0.95, 62, 2, 0.42), branchPath(580, 320, 1.8, 58, 2, 0.4)], null, { x: 445, y: 300 }, 'detail', 4, { stroke: '#0284c7', strokeWidth: 4.5 }),
      P('lobes', 'فصوص الرئة', 'Lung lobes', ['M300 360 C360 344 430 344 472 356', 'M306 448 C366 432 432 432 470 444', 'M700 360 C640 344 570 344 528 356', 'M694 448 C634 432 568 432 530 444'], null, { x: 380, y: 352 }, 'detail', 5, { stroke: '#0369a1', strokeWidth: 3 }),
      P('diaphragm', 'الحجاب الحاجز', 'Diaphragm', 'M286 556 C380 528 620 528 714 556', null, { x: 500, y: 550 }, 'detail', 6, { stroke: '#b45309', strokeWidth: 7 }),
      P('alveoli-inset', 'تكبير: الحويصلات', 'Alveoli (magnified)', ellipsePath(500, 478, 66, 62), '#ffffff', { x: 500, y: 424 }, 'inset', 7, { stroke: '#0f766e', strokeWidth: 4 }),
      P('alveoli', 'الحويصلات الهوائية', 'Alveoli', [ellipsePath(478, 472, 20, 18), ellipsePath(516, 462, 18, 16), ellipsePath(500, 496, 21, 18), ellipsePath(530, 490, 15, 13)], '#e0f2fe', { x: 500, y: 478 }, 'inset', 8, { stroke: '#0369a1' }),
      P('capillary', 'الشعيرات الدموية', 'Capillaries', ['M452 452 C470 440 530 440 550 456', 'M454 506 C476 520 526 520 548 504'], null, { x: 548, y: 458 }, 'inset', 9, { stroke: '#dc2626', strokeWidth: 4 })
    ],
    flows: [
      F('flow-air', 'تدفق الهواء', 'Air flow', 'M500 112 L500 248 C480 272 452 298 434 326 C420 360 410 400 408 440', '#0284c7', 'air'),
      F('flow-gas', 'تبادل الغازات', 'Gas exchange', 'M566 326 C580 360 592 400 596 440 C560 462 530 470 506 476', '#0d9488', 'air')
    ]
  };

  // ===== LIVER =====
  TEMPLATES.liver = {
    id: 'liver', nameAr: 'الكبد', nameEn: 'Liver', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 216, y: 104, w: 568, h: 452 },
    parts: [
      P('ivc-liver', 'الوريد الأجوف السفلي', 'Inferior vena cava', 'M500 104 L536 104 C538 126 538 146 536 164 L502 164 C500 144 499 124 500 104 Z', '#dbeafe', { x: 518, y: 128 }, 'vessel', 1, { stroke: '#1d4ed8' }),
      P('right-lobe', 'الفص الأيمن', 'Right lobe', 'M238 330 C228 232 308 152 452 140 C560 132 650 150 700 196 C730 226 724 262 676 284 C580 326 420 340 322 344 C270 346 242 356 238 330 Z', '#e8a07a', { x: 380, y: 240 }, 'organ', 2, { stroke: '#9a3412', strokeWidth: 6 }),
      P('left-lobe', 'الفص الأيسر', 'Left lobe', 'M700 196 C736 186 766 204 770 232 C774 260 748 282 700 290 C676 284 676 226 700 196 Z', '#f0b48f', { x: 728, y: 240 }, 'organ', 3, { stroke: '#9a3412' }),
      P('falciform', 'الرباط المنجلي', 'Falciform ligament', 'M668 168 C660 220 662 262 676 296', null, { x: 668, y: 230 }, 'detail', 4, { stroke: '#7c2d12', strokeWidth: 4 }),
      P('gallbladder-l', 'المرارة', 'Gallbladder', 'M356 340 C384 332 406 350 404 376 C402 402 380 416 362 406 C344 396 340 354 356 340 Z', '#86efac', { x: 374, y: 376 }, 'organ', 5, { stroke: '#15803d', strokeWidth: 5 }),
      P('portal-vein', 'الوريد البابي', 'Portal vein', ['M470 520 C480 470 492 420 500 380 L532 380 C528 424 522 472 518 520 Z', 'M512 384 C470 360 420 344 374 340', 'M514 384 C560 356 620 336 668 328'], '#dbeafe', { x: 498, y: 470 }, 'vessel', 6, { stroke: '#1d4ed8', strokeWidth: 5 }),
      P('hepatic-artery', 'الشريان الكبدي', 'Hepatic artery', 'M540 520 C536 472 532 424 530 384 L550 384 C554 428 558 474 562 520 Z', '#fee2e2', { x: 551, y: 470 }, 'vessel', 7, { stroke: '#b91c1c' }),
      P('bile-duct', 'القناة الصفراوية', 'Bile duct', ['M398 400 C430 410 464 412 496 404', 'M496 404 C500 440 502 480 502 520'], null, { x: 500, y: 470 }, 'vessel', 8, { stroke: '#16a34a', strokeWidth: 6 }),
      P('hepatic-veins', 'الأوردة الكبدية', 'Hepatic veins', ['M470 200 C486 180 500 168 516 160', 'M600 210 C578 186 552 168 528 160'], null, { x: 580, y: 196 }, 'vessel', 9, { stroke: '#1d4ed8', strokeWidth: 5 })
    ],
    flows: [
      F('flow-portal', 'دم الوريد البابي', 'Portal blood flow', 'M494 514 C500 460 508 410 514 384 C480 360 428 346 384 342 C440 330 560 326 650 330 C610 300 560 220 524 168', '#2563eb', 'blood'),
      F('flow-bile-l', 'تدفق العصارة الصفراوية', 'Bile flow', 'M374 368 C420 392 462 400 498 402 C501 440 502 484 502 514', '#16a34a', 'bile')
    ]
  };

  // ===== KNEE JOINT + MUSCLE (side view) =====
  TEMPLATES.joint = {
    id: 'joint', nameAr: 'المفصل والعضلات', nameEn: 'Joint & muscle', view: 'lateral knee', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 388, y: 100, w: 300, h: 502 },
    parts: [
      P('femur', 'عظم الفخذ', 'Femur', 'M472 108 L562 108 C558 196 554 268 562 320 C578 350 562 382 526 384 C490 386 464 360 468 324 C470 258 470 180 472 108 Z', '#fef3c7', { x: 518, y: 210 }, 'bone', 1, { stroke: '#92400e', strokeWidth: 5 }),
      P('tibia', 'عظم الساق', 'Tibia', 'M466 408 C500 394 546 394 572 408 C566 472 562 540 564 598 L482 598 C480 532 474 464 466 408 Z', '#fef3c7', { x: 520, y: 505 }, 'bone', 2, { stroke: '#92400e', strokeWidth: 5 }),
      P('patella', 'الرضفة', 'Patella', ellipsePath(444, 362, 24, 36), '#fde68a', { x: 444, y: 362 }, 'bone', 3, { stroke: '#92400e', strokeWidth: 5 }),
      P('cartilage', 'الغضروف', 'Articular cartilage', ['M474 366 C496 384 540 386 562 368', 'M472 406 C500 396 544 396 568 406'], null, { x: 520, y: 382 }, 'detail', 4, { stroke: '#0284c7', strokeWidth: 8 }),
      P('cruciate', 'الأربطة الصليبية', 'Cruciate ligaments', ['M492 384 C510 394 528 402 544 410', 'M544 384 C528 394 510 402 496 410'], null, { x: 520, y: 397 }, 'detail', 5, { stroke: '#7c3aed', strokeWidth: 5 }),
      P('quadriceps', 'العضلة رباعية الرؤوس', 'Quadriceps muscle', ['M446 132 C420 170 410 240 420 306 C426 340 444 356 458 348 C470 340 470 300 468 240 C466 190 462 150 446 132 Z', 'M434 180 C440 230 442 280 446 326', 'M452 176 C456 226 458 276 460 320'], '#fda4af', { x: 440, y: 240 }, 'muscle', 6, { stroke: '#9f1239', strokeWidth: 5 }),
      P('tendon', 'الوتر', 'Tendon', ['M452 348 C448 356 446 360 444 364', 'M446 396 C456 416 470 430 488 438'], null, { x: 464, y: 420 }, 'muscle', 7, { stroke: '#be123c', strokeWidth: 7 }),
      P('hamstring', 'العضلة الخلفية', 'Hamstring muscle', 'M586 150 C606 200 612 270 600 330 C594 356 578 362 570 344 C562 326 566 260 570 210 C573 178 578 158 586 150 Z', '#fda4af', { x: 590, y: 250 }, 'muscle', 8, { stroke: '#9f1239' }),
      P('calf', 'عضلة الساق', 'Calf muscle', 'M576 430 C596 462 602 510 594 552 C588 576 572 578 566 556 C560 530 562 470 576 430 Z', '#fda4af', { x: 584, y: 500 }, 'muscle', 9, { stroke: '#9f1239' })
    ],
    flows: [
      F('flow-contraction', 'اتجاه الانقباض', 'Contraction direction', 'M440 330 C436 270 438 210 448 160', '#dc2626', 'muscle'),
      F('flow-extension', 'حركة المد', 'Extension movement', 'M470 440 C430 470 400 510 386 556', '#0d9488', 'muscle')
    ]
  };

  // ===== EYE (side section, front at left) =====
  TEMPLATES.eye = {
    id: 'eye', nameAr: 'العين', nameEn: 'Eye', view: 'sagittal section', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 286, y: 128, w: 512, h: 428 },
    parts: [
      P('sclera', 'الصلبة', 'Sclera', 'M332 298 C322 198 412 138 522 143 C642 148 722 238 717 350 C712 462 622 542 512 544 C412 546 336 472 331 384', '#ffffff', { x: 640, y: 190 }, 'organ', 1, { stroke: '#334155', strokeWidth: 6 }),
      P('cornea', 'القرنية', 'Cornea', 'M332 298 C298 318 298 362 331 384', '#e0f2fe', { x: 312, y: 340 }, 'organ', 2, { stroke: '#0369a1', strokeWidth: 6 }),
      P('iris', 'القزحية', 'Iris', ['M364 252 C372 282 374 308 372 328 L356 328 C354 302 356 276 364 252 Z', 'M356 360 L372 360 C374 384 372 410 364 436 C356 412 354 386 356 360 Z'], '#b45309', { x: 364, y: 290 }, 'organ', 3, { stroke: '#92400e' }),
      P('pupil', 'حدقة العين', 'Pupil', ellipsePath(364, 344, 9, 17), '#1f2937', { x: 364, y: 344 }, 'detail', 4, { stroke: '#1f2937' }),
      P('lens', 'عدسة العين', 'Lens', 'M398 282 C430 314 430 376 398 408 C376 376 376 314 398 282 Z', '#fde68a', { x: 402, y: 345 }, 'organ', 5, { stroke: '#b45309', strokeWidth: 5 }),
      P('vitreous', 'الجسم الزجاجي', 'Vitreous body', 'M430 230 C520 190 640 220 686 300 C720 360 700 450 620 500 C540 548 440 530 420 460 C404 400 408 280 430 230 Z', '#f0f9ff', { x: 560, y: 340 }, 'organ', 6, { stroke: '#7dd3fc', strokeWidth: 3 }),
      P('retina', 'الشبكية', 'Retina', 'M438 196 C560 156 680 220 700 340 C714 430 640 520 530 532 C480 536 440 516 424 484', null, { x: 690, y: 300 }, 'detail', 7, { stroke: '#ea580c', strokeWidth: 9 }),
      P('optic-nerve', 'العصب البصري', 'Optic nerve', 'M712 324 C742 326 768 332 792 342 L790 372 C764 366 738 362 714 360 Z', '#fde68a', { x: 752, y: 346 }, 'nerve', 8, { stroke: '#b45309' }),
      P('ciliary', 'الجسم الهدبي', 'Ciliary body', ['M386 268 C398 274 406 282 410 292', 'M386 420 C398 414 406 406 410 396'], null, { x: 398, y: 278 }, 'detail', 9, { stroke: '#0f766e', strokeWidth: 6 })
    ],
    flows: [
      F('flow-light', 'مسار الضوء', 'Light path', 'M238 300 C290 316 330 330 364 340 C400 348 440 352 500 350 C570 348 630 348 686 346', '#d97706', 'light')
    ]
  };

  // ===== EAR =====
  TEMPLATES.ear = {
    id: 'ear', nameAr: 'الأذن', nameEn: 'Ear', view: 'lateral section', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 188, y: 116, w: 614, h: 444 },
    parts: [
      P('pinna', 'صيوان الأذن', 'Pinna', ['M252 198 C200 230 194 322 234 392 C264 446 320 462 346 420 C362 394 340 360 320 328 C300 296 306 248 332 224 C312 198 276 188 252 198 Z', 'M262 248 C240 278 240 330 262 372', 'M300 260 C282 292 284 332 302 364'], '#fde8e8', { x: 252, y: 300 }, 'organ', 1, { stroke: '#9f1239', strokeWidth: 5 }),
      P('canal', 'القناة السمعية', 'Ear canal', 'M330 312 C380 308 430 310 472 318 L470 352 C428 346 378 344 332 346 Z', '#fef3c7', { x: 400, y: 330 }, 'organ', 2, { stroke: '#b45309' }),
      P('eardrum', 'طبلة الأذن', 'Eardrum', 'M474 306 C484 328 486 352 480 378', null, { x: 480, y: 342 }, 'detail', 3, { stroke: '#0f766e', strokeWidth: 7 }),
      P('ossicles', 'عظيمات السمع', 'Ossicles', ['M496 322 C506 316 516 322 516 334 C516 346 506 352 498 348 C490 344 488 328 496 322 Z', 'M522 318 C534 314 544 322 542 334 C540 346 528 350 520 342 C514 334 514 322 522 318 Z', 'M550 330 C560 326 570 332 570 342 C570 352 560 358 552 352 C546 346 544 334 550 330 Z'], '#fde68a', { x: 530, y: 336 }, 'detail', 4, { stroke: '#92400e', strokeWidth: 4 }),
      P('semicircular', 'القنوات الهلالية', 'Semicircular canals', ['M596 300 C590 262 612 232 644 230 C676 228 696 256 690 292', 'M620 302 C618 272 634 252 656 252 C676 252 688 272 684 296'], null, { x: 644, y: 256 }, 'detail', 5, { stroke: '#0369a1', strokeWidth: 6 }),
      P('cochlea', 'القوقعة', 'Cochlea', spiralPath(640, 372, 6, 52, 2.4, 2.6), null, { x: 640, y: 372 }, 'organ', 6, { stroke: '#be185d', strokeWidth: 6 }),
      P('auditory-nerve', 'العصب السمعي', 'Auditory nerve', smoothPath([[688, 366], [726, 358], [762, 364], [796, 354]], false), null, { x: 752, y: 360 }, 'nerve', 7, { stroke: '#d97706', strokeWidth: 7 }),
      P('eustachian', 'قناة استاكيوس', 'Eustachian tube', smoothPath([[516, 386], [508, 424], [496, 458], [480, 486]], false), null, { x: 502, y: 438 }, 'detail', 8, { stroke: '#0d9488', strokeWidth: 6 })
    ],
    flows: [
      F('flow-sound', 'مسار الصوت', 'Sound path', 'M268 320 C340 328 420 332 476 340 C510 344 540 344 566 342 C600 346 624 356 640 370 C680 372 740 364 790 356', '#7c3aed', 'sound')
    ]
  };


  // ---------------- microbiology templates ----------------
  function rrectPath(x, y, w, h, r) {
    return 'M' + (x + r) + ' ' + y + ' L' + (x + w - r) + ' ' + y + ' C' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + ' ' + (x + w) + ' ' + (y + r) +
      ' L' + (x + w) + ' ' + (y + h - r) + ' C' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) +
      ' L' + (x + r) + ' ' + (y + h) + ' C' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + ' ' + x + ' ' + (y + h - r) +
      ' L' + x + ' ' + (y + r) + ' C' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' ' + (x + r) + ' ' + y + ' Z';
  }
  function blobPath(cx, cy, rx, ry, wob) {
    var pts = [];
    for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2, k = 1 + (wob || 0.06) * Math.sin(i * 2.7); pts.push([r1(cx + Math.cos(a) * rx * k), r1(cy + Math.sin(a) * ry * k)]); }
    return smoothPath(pts, true);
  }
  function rodPath(cx, cy, len, rad, ang) {
    var dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
    var x1 = cx - dx * len / 2, y1 = cy - dy * len / 2, x2 = cx + dx * len / 2, y2 = cy + dy * len / 2;
    return 'M' + r1(x1 + px * rad) + ' ' + r1(y1 + py * rad) + ' L' + r1(x2 + px * rad) + ' ' + r1(y2 + py * rad) +
      ' C' + r1(x2 + dx * rad * 1.4 + px * rad * 0.4) + ' ' + r1(y2 + dy * rad * 1.4 + py * rad * 0.4) + ' ' + r1(x2 + dx * rad * 1.4 - px * rad * 0.4) + ' ' + r1(y2 + dy * rad * 1.4 - py * rad * 0.4) + ' ' + r1(x2 - px * rad) + ' ' + r1(y2 - py * rad) +
      ' L' + r1(x1 - px * rad) + ' ' + r1(y1 - py * rad) +
      ' C' + r1(x1 - dx * rad * 1.4 - px * rad * 0.4) + ' ' + r1(y1 - dy * rad * 1.4 - py * rad * 0.4) + ' ' + r1(x1 - dx * rad * 1.4 + px * rad * 0.4) + ' ' + r1(y1 - dy * rad * 1.4 + py * rad * 0.4) + ' ' + r1(x1 + px * rad) + ' ' + r1(y1 + py * rad) + ' Z';
  }

  TEMPLATES.bacterium = {
    id: 'bacterium', nameAr: 'الخلية البكتيرية', nameEn: 'Bacterial cell', view: 'section', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 236, y: 150, w: 540, h: 360 },
    parts: [
      P('capsule', 'المحفظة', 'Capsule', rodPath(490, 320, 360, 105, 0), '#f5d0fe', { x: 420, y: 222 }, 'organ', 1, { stroke: '#a21caf', strokeWidth: 5 }),
      P('cell-wall', 'الجدار الخلوي', 'Cell wall', rodPath(490, 320, 344, 92, 0), '#fde68a', { x: 560, y: 238 }, 'organ', 2, { stroke: '#b45309', strokeWidth: 7 }),
      P('membrane', 'الغشاء الخلوي', 'Cell membrane', rodPath(490, 320, 330, 80, 0), '#ccfbf1', { x: 350, y: 260 }, 'organ', 3, { stroke: '#0f766e', strokeWidth: 4 }),
      P('cytoplasm', 'السيتوبلازم', 'Cytoplasm', rodPath(490, 320, 318, 70, 0), '#fef9c3', { x: 490, y: 392 }, 'organ', 4, { stroke: '#eab308', strokeWidth: 2 }),
      P('nucleoid', 'النواة البدائية', 'Nucleoid', [smoothPath([[430, 300], [470, 282], [510, 300], [548, 286], [560, 312], [520, 332], [478, 322], [448, 338], [430, 318]], true), smoothPath([[458, 308], [492, 296], [524, 308]], false)], null, { x: 495, y: 308 }, 'detail', 5, { stroke: '#7c3aed', strokeWidth: 4.5 }),
      P('plasmid', 'البلازميد', 'Plasmid', ellipsePath(398, 348, 26, 20), null, { x: 398, y: 348 }, 'detail', 6, { stroke: '#db2777', strokeWidth: 4.5 }),
      P('ribosomes', 'الريبوسومات', 'Ribosomes', [ellipsePath(448, 272, 7, 6), ellipsePath(540, 348, 7, 6), ellipsePath(586, 292, 7, 6), ellipsePath(372, 300, 7, 6), ellipsePath(616, 330, 7, 6), ellipsePath(500, 366, 7, 6)], '#fda4af', { x: 586, y: 292 }, 'detail', 7, { stroke: '#be123c', strokeWidth: 2.5 }),
      P('flagella', 'الأسواط', 'Flagella', [smoothPath([[688, 292], [724, 268], [756, 282], [786, 258]], false), smoothPath([[692, 320], [730, 320], [760, 338], [792, 330]], false), smoothPath([[688, 348], [722, 366], [754, 358], [784, 378]], false)], null, { x: 752, y: 320 }, 'organ', 8, { stroke: '#0369a1', strokeWidth: 4.5 }),
      P('pili', 'الأهداب', 'Pili', ['M330 252 L316 228', 'M392 232 L386 206', 'M470 222 L470 196', 'M552 226 L560 200', 'M624 242 L640 220', 'M332 388 L318 412', 'M420 404 L414 430', 'M540 402 L548 428'], null, { x: 470, y: 210 }, 'detail', 9, { stroke: '#64748b', strokeWidth: 3.5 })
    ],
    flows: [F('flow-motion', 'حركة البكتيريا', 'Bacterial motility', 'M300 320 C420 300 560 300 680 318 C730 326 770 322 800 310', '#0369a1', 'motion')]
  };

  TEMPLATES.gram = {
    id: 'gram', nameAr: 'موجبة وسالبة الغرام', nameEn: 'Gram-positive vs Gram-negative', view: 'comparison', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 270, y: 130, w: 470, h: 430 },
    parts: [
      P('gram-pos-cell', 'بكتيريا موجبة الغرام', 'Gram-positive cell', rodPath(385, 340, 60, 150, Math.PI / 2), '#ede9fe', { x: 385, y: 340 }, 'organ', 1, { stroke: '#6d28d9', strokeWidth: 5 }),
      P('thick-wall', 'جدار سميك من الببتيدوغليكان', 'Thick peptidoglycan wall', rodPath(385, 340, 44, 136, Math.PI / 2), '#c4b5fd', { x: 320, y: 250 }, 'organ', 2, { stroke: '#7c3aed', strokeWidth: 12 }),
      P('gram-pos-membrane', 'غشاء خلوي واحد', 'Single membrane', rodPath(385, 340, 30, 124, Math.PI / 2), '#fef9c3', { x: 385, y: 430 }, 'organ', 3, { stroke: '#0f766e', strokeWidth: 4 }),
      P('gram-neg-cell', 'بكتيريا سالبة الغرام', 'Gram-negative cell', rodPath(625, 340, 60, 150, Math.PI / 2), '#ffe4e6', { x: 625, y: 340 }, 'organ', 4, { stroke: '#be123c', strokeWidth: 5 }),
      P('outer-membrane', 'الغشاء الخارجي', 'Outer membrane', rodPath(625, 340, 48, 138, Math.PI / 2), '#fecdd3', { x: 690, y: 250 }, 'organ', 5, { stroke: '#e11d48', strokeWidth: 6 }),
      P('thin-wall', 'جدار رقيق', 'Thin peptidoglycan wall', rodPath(625, 340, 36, 128, Math.PI / 2), '#fda4af', { x: 668, y: 340 }, 'organ', 6, { stroke: '#be123c', strokeWidth: 4 }),
      P('periplasm', 'الفراغ البيريبلازمي', 'Periplasmic space', rodPath(625, 340, 42, 133, Math.PI / 2), null, { x: 590, y: 430 }, 'detail', 7, { stroke: '#f59e0b', strokeWidth: 3 }),
      P('lps', 'عديد السكاريد الدهني', 'Lipopolysaccharide (LPS)', ['M660 210 L674 188', 'M682 260 L700 244', 'M684 330 L704 322', 'M676 402 L694 412', 'M590 210 L576 190', 'M566 290 L546 282'], null, { x: 690, y: 240 }, 'detail', 8, { stroke: '#9f1239', strokeWidth: 4 })
    ],
    flows: [F('flow-stain', 'احتفاظ بصبغة الغرام', 'Gram stain retention', 'M385 180 C380 260 380 420 386 500', '#7c3aed', 'stain')]
  };

  TEMPLATES.virus = {
    id: 'virus', nameAr: 'تركيب الفيروس', nameEn: 'Virus structure', view: 'section', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 318, y: 118, w: 364, h: 452 },
    parts: [
      P('envelope', 'الغلاف الفيروسي', 'Viral envelope', blobPath(500, 340, 168, 168, 0.05), '#fef3c7', { x: 386, y: 240 }, 'organ', 1, { stroke: '#b45309', strokeWidth: 6 }),
      P('spikes', 'البروتينات الشوكية', 'Spike proteins', (function () { var d = []; for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2, x1 = 500 + Math.cos(a) * 166, y1 = 340 + Math.sin(a) * 166, x2 = 500 + Math.cos(a) * 196, y2 = 340 + Math.sin(a) * 196; d.push('M' + r1(x1) + ' ' + r1(y1) + ' L' + r1(x2) + ' ' + r1(y2)); d.push(ellipsePath(r1(x2), r1(y2), 11, 11)); } return d; })(), '#fda4af', { x: 660, y: 250 }, 'detail', 2, { stroke: '#be123c', strokeWidth: 4 }),
      P('matrix', 'طبقة المصفوفة', 'Matrix layer', blobPath(500, 340, 138, 138, 0.04), '#fde68a', { x: 412, y: 420 }, 'organ', 3, { stroke: '#d97706', strokeWidth: 4 }),
      P('capsid', 'القفيصة البروتينية', 'Capsid', blobPath(500, 340, 104, 104, 0.03), '#ccfbf1', { x: 500, y: 258 }, 'organ', 4, { stroke: '#0f766e', strokeWidth: 5 }),
      P('genome', 'المادة الوراثية', 'Viral genome', [smoothPath([[452, 316], [486, 296], [520, 316], [548, 300], [552, 332], [518, 352], [484, 340], [456, 356], [444, 332]], true), smoothPath([[470, 330], [500, 318], [530, 330]], false)], null, { x: 500, y: 330 }, 'detail', 5, { stroke: '#7c3aed', strokeWidth: 5 })
    ],
    flows: [F('flow-attach', 'الارتباط بالخلية المضيفة', 'Host-cell attachment', 'M500 560 C500 520 500 480 500 448', '#be123c', 'infection')]
  };

  TEMPLATES['viral-replication'] = {
    id: 'viral-replication', nameAr: 'دورة تكاثر الفيروس', nameEn: 'Viral replication cycle', view: 'staged scene', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 220, y: 130, w: 560, h: 430 },
    parts: [
      P('host-cell', 'الخلية المضيفة', 'Host cell', blobPath(540, 340, 200, 180, 0.04), '#f0f9ff', { x: 540, y: 190 }, 'organ', 1, { stroke: '#0369a1', strokeWidth: 5 }),
      P('host-nucleus', 'نواة الخلية', 'Host nucleus', ellipsePath(560, 350, 62, 52), '#e0e7ff', { x: 560, y: 350 }, 'organ', 2, { stroke: '#4338ca', strokeWidth: 4 }),
      P('attachment', 'الالتصاق', 'Attachment', [ellipsePath(336, 300, 26, 26), 'M356 286 L372 272', 'M360 306 L378 304', 'M354 322 L368 334'], '#fda4af', { x: 336, y: 300 }, 'stage', 3, { stroke: '#be123c', strokeWidth: 4 }),
      P('entry', 'الدخول', 'Entry', [ellipsePath(420, 330, 22, 22), 'M398 318 C410 308 432 308 442 320'], '#fda4af', { x: 420, y: 330 }, 'stage', 4, { stroke: '#be123c', strokeWidth: 4 }),
      P('replication', 'التضاعف', 'Replication', [smoothPath([[540, 330], [562, 318], [584, 332], [576, 352], [550, 356], [538, 344]], true), smoothPath([[548, 366], [570, 356], [590, 368]], false)], null, { x: 562, y: 340 }, 'stage', 5, { stroke: '#7c3aed', strokeWidth: 4.5 }),
      P('assembly', 'التجميع', 'Assembly', [ellipsePath(640, 300, 18, 18), ellipsePath(676, 330, 18, 18), ellipsePath(646, 366, 18, 18)], '#ccfbf1', { x: 658, y: 332 }, 'stage', 6, { stroke: '#0f766e', strokeWidth: 4 }),
      P('release', 'التحرر', 'Release', [ellipsePath(756, 270, 20, 20), ellipsePath(768, 330, 20, 20), ellipsePath(750, 392, 20, 20), 'M726 300 L742 292', 'M728 360 L744 366'], '#fda4af', { x: 762, y: 330 }, 'stage', 7, { stroke: '#be123c', strokeWidth: 4 })
    ],
    flows: [F('flow-cycle', 'تسلسل الدورة', 'Cycle sequence', 'M344 300 C380 316 404 326 420 330 C470 338 520 340 556 342 C600 340 634 336 654 332 C700 330 734 330 756 330', '#be123c', 'infection')]
  };

  TEMPLATES['bacterial-shapes'] = {
    id: 'bacterial-shapes', nameAr: 'أشكال البكتيريا', nameEn: 'Bacterial shapes', view: 'comparison', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 230, y: 140, w: 560, h: 420 },
    parts: [
      P('cocci-chain', 'المكورات في سلاسل', 'Cocci in chains', [ellipsePath(320, 220, 26, 26), ellipsePath(372, 228, 26, 26), ellipsePath(424, 220, 26, 26), ellipsePath(476, 230, 26, 26)], '#fda4af', { x: 398, y: 224 }, 'organ', 1, { stroke: '#be123c', strokeWidth: 4 }),
      P('cocci-cluster', 'المكورات في عناقيد', 'Cocci in clusters', [ellipsePath(640, 200, 26, 26), ellipsePath(690, 216, 26, 26), ellipsePath(650, 248, 26, 26), ellipsePath(700, 262, 26, 26), ellipsePath(622, 240, 24, 24)], '#fda4af', { x: 662, y: 232 }, 'organ', 2, { stroke: '#be123c', strokeWidth: 4 }),
      P('diplococci', 'المكورات الثنائية', 'Diplococci', [ellipsePath(350, 360, 28, 26), ellipsePath(404, 360, 28, 26)], '#fbcfe8', { x: 377, y: 360 }, 'organ', 3, { stroke: '#be185d', strokeWidth: 4 }),
      P('bacilli', 'العصيات', 'Bacilli (rods)', [rodPath(560, 350, 130, 26, -0.25), rodPath(580, 410, 130, 26, 0.18)], '#fde68a', { x: 570, y: 380 }, 'organ', 4, { stroke: '#b45309', strokeWidth: 4 }),
      P('spirilla', 'الحلزونيات', 'Spirilla', [smoothPath([[280, 500], [330, 470], [380, 505], [430, 472], [480, 500]], false), smoothPath([[540, 510], [590, 482], [640, 514], [690, 484], [730, 508]], false)], null, { x: 380, y: 492 }, 'organ', 5, { stroke: '#0369a1', strokeWidth: 9 })
    ],
    flows: []
  };

  TEMPLATES.spore = {
    id: 'spore', nameAr: 'تكوين الأبواغ', nameEn: 'Spore formation', view: 'staged scene', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 220, y: 180, w: 570, h: 300 },
    parts: [
      P('vegetative', 'الخلية الخضرية', 'Vegetative cell', rodPath(300, 330, 120, 52, 0), '#ccfbf1', { x: 300, y: 330 }, 'stage', 1, { stroke: '#0f766e', strokeWidth: 5 }),
      P('forespore', 'البوغ الأولي', 'Forespore', [rodPath(480, 330, 120, 52, 0), ellipsePath(520, 330, 30, 34), 'M492 282 C500 310 500 350 492 378'], '#fef9c3', { x: 520, y: 330 }, 'stage', 2, { stroke: '#b45309', strokeWidth: 4.5 }),
      P('spore-coat', 'غلاف البوغ', 'Spore coat', [rodPath(650, 330, 120, 52, 0), ellipsePath(660, 330, 34, 40), ellipsePath(660, 330, 24, 30)], '#fde68a', { x: 660, y: 330 }, 'stage', 3, { stroke: '#92400e', strokeWidth: 5 }),
      P('free-spore', 'البوغ الحر', 'Free spore', [ellipsePath(800, 320, 36, 44), ellipsePath(800, 320, 25, 33), 'M742 392 C764 378 788 374 812 380'], '#fde68a', { x: 800, y: 320 }, 'stage', 4, { stroke: '#92400e', strokeWidth: 5 })
    ],
    flows: [F('flow-sporulation', 'تسلسل التبوغ', 'Sporulation sequence', 'M360 330 L420 330 L540 330 L600 330 L740 330 L780 324', '#b45309', 'growth')]
  };

  TEMPLATES['antibiotic-sites'] = {
    id: 'antibiotic-sites', nameAr: 'مواقع عمل المضادات الحيوية', nameEn: 'Antibiotic action sites', view: 'diagram', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 260, y: 150, w: 500, h: 380 },
    parts: [
      P('target-cell', 'الخلية البكتيرية', 'Bacterial cell', rodPath(500, 340, 330, 110, 0), '#fef9c3', { x: 500, y: 340 }, 'organ', 1, { stroke: '#b45309', strokeWidth: 6 }),
      P('wall-target', 'بناء الجدار (البنسلين)', 'Cell-wall synthesis (penicillin)', ['M336 268 C420 240 580 240 664 268', 'M344 284 C424 260 576 260 656 284'], null, { x: 500, y: 252 }, 'target', 2, { stroke: '#dc2626', strokeWidth: 7 }),
      P('ribosome-target', 'تصنيع البروتين (الريبوسوم)', 'Protein synthesis (ribosome)', [ellipsePath(402, 336, 15, 12), ellipsePath(446, 372, 15, 12), ellipsePath(492, 330, 15, 12), ellipsePath(520, 392, 15, 12), ellipsePath(584, 398, 15, 12), ellipsePath(636, 352, 15, 12)], '#fda4af', { x: 446, y: 372 }, 'target', 3, { stroke: '#be123c', strokeWidth: 4 }),
      P('dna-target', 'تضاعف الحمض النووي', 'DNA replication', [smoothPath([[516, 342], [548, 318], [586, 336], [616, 322], [622, 352], [588, 372], [548, 362], [522, 366]], true), smoothPath([[544, 344], [568, 334], [592, 346], [578, 358], [554, 356]], true)], null, { x: 570, y: 346 }, 'target', 4, { stroke: '#7c3aed', strokeWidth: 5 }),
      P('membrane-target', 'الغشاء الخلوي', 'Cell membrane', ['M350 406 C430 434 570 434 650 406', 'M358 392 C434 416 566 416 642 392'], null, { x: 500, y: 414 }, 'target', 5, { stroke: '#0f766e', strokeWidth: 6 }),
      P('folate-target', 'مسار حمض الفوليك', 'Folate pathway', [ellipsePath(372, 316, 9, 9), 'M382 316 L404 316', ellipsePath(414, 316, 9, 9), 'M420 308 L438 294', ellipsePath(446, 290, 9, 9)], '#bae6fd', { x: 410, y: 306 }, 'target', 6, { stroke: '#0369a1', strokeWidth: 4 })
    ],
    flows: [F('flow-drug', 'عمل المضاد الحيوي', 'Antibiotic action', 'M500 150 C500 190 500 220 500 246 M470 386 C440 340 420 300 416 262', '#dc2626', 'drug')]
  };

  // ---------------- generalization diagram families ----------------
  TEMPLATES['pharma-receptor'] = {
    id: 'pharma-receptor', nameAr: 'المستقبلات والأدوية', nameEn: 'Receptor drug action', view: 'diagram', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 240, y: 140, w: 520, h: 420 },
    parts: [
      P('membrane', 'غشاء الخلية', 'Cell membrane', ['M260 330 C400 318 600 318 740 330', 'M260 362 C400 350 600 350 740 362'], '#ccfbf1', { x: 300, y: 346 }, 'organ', 1, { stroke: '#0f766e', strokeWidth: 5 }),
      P('receptor', 'المستقبل', 'Receptor', ['M470 250 C462 286 464 316 472 346 L488 346 C496 316 498 286 490 250', 'M470 250 C478 236 490 236 490 250'], '#e0e7ff', { x: 480, y: 300 }, 'organ', 2, { stroke: '#4338ca', strokeWidth: 6 }),
      P('agonist', 'المحفز (الأغونيست)', 'Agonist', [ellipsePath(480, 218, 20, 17), 'M480 235 L480 248'], '#86efac', { x: 480, y: 218 }, 'drug', 3, { stroke: '#15803d', strokeWidth: 4 }),
      P('antagonist', 'المضاد (الأنطاغونيست)', 'Antagonist', [rrectPath(600, 206, 44, 30, 8), 'M622 236 L622 262 C622 290 610 316 596 336'], '#fda4af', { x: 622, y: 220 }, 'drug', 4, { stroke: '#be123c', strokeWidth: 4 }),
      P('blocked-receptor', 'مستقبل محجوب', 'Blocked receptor', ['M596 336 C590 360 592 384 600 404', 'M612 404 C620 384 622 360 616 336'], null, { x: 606, y: 380 }, 'organ', 5, { stroke: '#64748b', strokeWidth: 5 }),
      P('signal', 'الإشارة داخل الخلية', 'Intracellular signal', ['M480 362 C480 400 480 440 480 480', 'M452 440 L480 480 L508 440'], null, { x: 480, y: 430 }, 'detail', 6, { stroke: '#d97706', strokeWidth: 5 }),
      P('effect', 'التأثير الفسيولوجي', 'Physiological effect', blobPath(480, 530, 70, 26, 0.03), '#fef3c7', { x: 480, y: 530 }, 'detail', 7, { stroke: '#b45309', strokeWidth: 4 })
    ],
    flows: [F('flow-signal', 'مسار الإشارة', 'Signal transduction', 'M480 218 C480 280 480 360 480 470 C480 495 480 512 480 524', '#d97706', 'signal')]
  };

  TEMPLATES['dose-response'] = {
    id: 'dose-response', nameAr: 'منحنى الجرعة والاستجابة', nameEn: 'Dose-response curve', view: 'graph', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 280, y: 130, w: 460, h: 430 },
    parts: [
      P('axes', 'المحاور', 'Axes', ['M320 540 L320 160', 'M320 540 L720 540'], null, { x: 320, y: 350 }, 'graph', 1, { stroke: '#334155', strokeWidth: 5 }),
      P('curve', 'منحنى الاستجابة', 'Response curve', 'M330 532 C420 528 470 500 505 420 C535 352 570 240 650 205 C680 192 705 190 718 190', null, { x: 520, y: 360 }, 'graph', 2, { stroke: '#2563eb', strokeWidth: 6 }),
      P('emax', 'الاستجابة القصوى', 'Maximum response (Emax)', 'M320 190 L718 190', null, { x: 620, y: 190 }, 'graph', 3, { stroke: '#dc2626', strokeWidth: 4 }),
      P('ec50', 'التركيز الفعال النصفي', 'EC50', ['M508 540 L508 362', 'M320 362 L508 362', ellipsePath(508, 362, 9, 9)], '#fda4af', { x: 508, y: 362 }, 'graph', 4, { stroke: '#be123c', strokeWidth: 4 }),
      P('threshold', 'العتبة', 'Threshold', ['M392 540 L392 516', ellipsePath(392, 516, 8, 8)], '#fde68a', { x: 392, y: 516 }, 'graph', 5, { stroke: '#b45309', strokeWidth: 4 })
    ],
    flows: [F('flow-dose', 'زيادة الجرعة', 'Increasing dose', 'M340 552 L700 552', '#2563eb', 'graph')]
  };

  TEMPLATES['feedback-loop'] = {
    id: 'feedback-loop', nameAr: 'حلقة التغذية الراجعة السلبية', nameEn: 'Negative feedback loop', view: 'diagram', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 250, y: 140, w: 500, h: 430 },
    parts: [
      P('stimulus', 'المحفز', 'Stimulus', blobPath(320, 210, 62, 36, 0.04), '#fef3c7', { x: 320, y: 210 }, 'node', 1, { stroke: '#b45309', strokeWidth: 4 }),
      P('sensor', 'المستقبل الحسي', 'Sensor', blobPath(520, 190, 70, 38, 0.04), '#e0f2fe', { x: 520, y: 190 }, 'node', 2, { stroke: '#0369a1', strokeWidth: 4 }),
      P('control', 'مركز التحكم', 'Control center', blobPath(690, 320, 74, 42, 0.04), '#ede9fe', { x: 690, y: 320 }, 'node', 3, { stroke: '#6d28d9', strokeWidth: 4 }),
      P('effector', 'العضو المؤثر', 'Effector', blobPath(520, 480, 74, 40, 0.04), '#ccfbf1', { x: 520, y: 480 }, 'node', 4, { stroke: '#0f766e', strokeWidth: 4 }),
      P('response', 'الاستجابة', 'Response', blobPath(320, 450, 66, 38, 0.04), '#ffe4e6', { x: 320, y: 450 }, 'node', 5, { stroke: '#be123c', strokeWidth: 4 }),
      P('negative-feedback', 'التغذية الراجعة السلبية', 'Negative feedback', 'M300 420 C280 360 282 290 306 246', null, { x: 292, y: 330 }, 'detail', 6, { stroke: '#dc2626', strokeWidth: 5 })
    ],
    flows: [F('flow-loop', 'اتجاه الحلقة', 'Loop direction', 'M378 204 C430 196 470 194 506 192 C580 210 640 250 672 300 C650 380 600 440 560 466 C480 478 400 466 360 452', '#2563eb', 'signal')]
  };

  TEMPLATES['action-potential'] = {
    id: 'action-potential', nameAr: 'جهد الفعل', nameEn: 'Action potential', view: 'graph', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 270, y: 130, w: 480, h: 440 },
    parts: [
      P('ap-axes', 'المحاور', 'Axes', ['M310 540 L310 150', 'M310 540 L730 540'], null, { x: 310, y: 350 }, 'graph', 1, { stroke: '#334155', strokeWidth: 5 }),
      P('resting', 'جهد الراحة', 'Resting potential', 'M318 470 L400 470', null, { x: 358, y: 470 }, 'phase', 2, { stroke: '#64748b', strokeWidth: 6 }),
      P('threshold-ap', 'العتبة', 'Threshold', 'M310 430 L730 430', null, { x: 660, y: 430 }, 'phase', 3, { stroke: '#f59e0b', strokeWidth: 3.5 }),
      P('depolarization', 'إزالة الاستقطاب', 'Depolarization', 'M400 470 C424 462 440 420 456 320 C466 258 478 196 500 176', null, { x: 452, y: 330 }, 'phase', 4, { stroke: '#dc2626', strokeWidth: 6 }),
      P('repolarization', 'عودة الاستقطاب', 'Repolarization', 'M500 176 C524 196 542 280 556 360 C566 416 578 452 596 470', null, { x: 552, y: 330 }, 'phase', 5, { stroke: '#2563eb', strokeWidth: 6 }),
      P('hyperpolarization', 'فرط الاستقطاب', 'Hyperpolarization', 'M596 470 C616 486 640 492 664 484 C688 476 706 472 726 470', null, { x: 660, y: 486 }, 'phase', 6, { stroke: '#7c3aed', strokeWidth: 6 })
    ],
    flows: [F('flow-ap', 'انتشار جهد الفعل', 'AP propagation', 'M330 470 C420 466 452 380 500 180 C548 300 580 460 660 486 C690 492 712 478 726 470', '#dc2626', 'signal')]
  };

  TEMPLATES.ecg = {
    id: 'ecg', nameAr: 'تخطيط القلب الكهربائي', nameEn: 'ECG trace', view: 'graph', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 250, y: 180, w: 520, h: 320 },
    parts: [
      P('ecg-baseline', 'الخط القاعدي', 'Baseline', 'M260 360 L740 360', null, { x: 280, y: 360 }, 'graph', 1, { stroke: '#94a3b8', strokeWidth: 3 }),
      P('p-wave', 'الموجة P', 'P wave', 'M300 360 C316 332 340 332 356 360', null, { x: 328, y: 344 }, 'wave', 2, { stroke: '#0369a1', strokeWidth: 6 }),
      P('pr-segment', 'قطعة PR', 'PR segment', 'M356 360 L408 360', null, { x: 382, y: 360 }, 'wave', 3, { stroke: '#64748b', strokeWidth: 6 }),
      P('qrs', 'مركب QRS', 'QRS complex', 'M408 360 L424 374 L446 222 L468 392 L484 360', null, { x: 446, y: 300 }, 'wave', 4, { stroke: '#dc2626', strokeWidth: 6 }),
      P('st-segment', 'قطعة ST', 'ST segment', 'M484 360 L552 360', null, { x: 518, y: 360 }, 'wave', 5, { stroke: '#64748b', strokeWidth: 6 }),
      P('t-wave', 'الموجة T', 'T wave', 'M552 360 C572 306 612 306 632 360', null, { x: 592, y: 330 }, 'wave', 6, { stroke: '#0f766e', strokeWidth: 6 }),
      P('second-beat', 'نبضة ثانية', 'Next beat', 'M660 360 C672 340 690 340 700 360 L710 368 L722 300 L732 380 L740 360', null, { x: 716, y: 340 }, 'wave', 7, { stroke: '#334155', strokeWidth: 4 })
    ],
    flows: [F('flow-ecg', 'اتجاه التخطيط', 'Trace direction', 'M270 360 C330 330 420 330 446 230 C470 330 560 330 600 318 C650 330 700 340 736 356', '#dc2626', 'signal')]
  };

  TEMPLATES.inflammation = {
    id: 'inflammation', nameAr: 'مراحل الالتهاب', nameEn: 'Inflammation sequence', view: 'staged scene', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 220, y: 150, w: 560, h: 400 },
    parts: [
      P('injury', 'الإصابة', 'Injury', ['M280 300 C300 268 340 258 368 276 C392 292 394 330 372 350 C344 374 298 366 282 340 Z', 'M318 300 L340 322 M340 300 L318 322'], '#ffe4e6', { x: 330, y: 312 }, 'stage', 1, { stroke: '#be123c', strokeWidth: 4 }),
      P('invader', 'البكتيريا الغازية', 'Invading bacteria', [rodPath(330, 250, 60, 16, 0.4), rodPath(366, 232, 54, 14, -0.3)], '#fde68a', { x: 346, y: 242 }, 'stage', 2, { stroke: '#b45309', strokeWidth: 4 }),
      P('vessel', 'الوعاء الدموي', 'Blood vessel', 'M250 452 C380 430 620 430 750 452 L750 492 C620 470 380 470 250 492 Z', '#fecdd3', { x: 500, y: 462 }, 'organ', 3, { stroke: '#b91c1c', strokeWidth: 5 }),
      P('vasodilation', 'توسع الأوعية', 'Vasodilation', 'M420 438 C470 424 540 424 586 438', null, { x: 503, y: 432 }, 'stage', 4, { stroke: '#dc2626', strokeWidth: 10 }),
      P('exudation', 'خروج السوائل', 'Exudation', ['M460 440 C458 410 452 388 440 368', 'M540 440 C542 410 550 388 562 368', 'M500 438 C500 408 500 386 500 364'], null, { x: 500, y: 398 }, 'stage', 5, { stroke: '#0284c7', strokeWidth: 5 }),
      P('leukocyte', 'هجرة كريات الدم البيضاء', 'Leukocyte migration', [ellipsePath(500, 316, 30, 27), ellipsePath(500, 316, 14, 11), 'M500 430 C500 396 500 364 500 346'], '#e0e7ff', { x: 500, y: 316 }, 'stage', 6, { stroke: '#4338ca', strokeWidth: 4.5 }),
      P('resolution', 'الشفاء', 'Resolution', ['M640 300 C664 276 704 276 724 300 C740 322 732 352 706 362 C676 374 642 354 636 328 Z', 'M662 322 L682 340 L710 306'], '#ccfbf1', { x: 684, y: 320 }, 'stage', 7, { stroke: '#0f766e', strokeWidth: 4.5 })
    ],
    flows: [F('flow-inflammation', 'تسلسل الالتهاب', 'Inflammation sequence', 'M346 262 C420 300 470 306 500 312 C570 306 636 306 676 316', '#be123c', 'process')]
  };

  TEMPLATES.diagram = {
    id: 'diagram', nameAr: 'مخطط عام', nameEn: 'Generic diagram', view: 'diagram', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 240, y: 150, w: 520, h: 400 },
    parts: [
      P('node-1', 'العنصر الأول', 'Node 1', blobPath(330, 240, 76, 42, 0.03), '#e0f2fe', { x: 330, y: 240 }, 'node', 1, { stroke: '#0369a1', strokeWidth: 4 }),
      P('node-2', 'العنصر الثاني', 'Node 2', blobPath(500, 210, 76, 42, 0.03), '#ede9fe', { x: 500, y: 210 }, 'node', 2, { stroke: '#6d28d9', strokeWidth: 4 }),
      P('node-3', 'العنصر الثالث', 'Node 3', blobPath(670, 240, 76, 42, 0.03), '#ccfbf1', { x: 670, y: 240 }, 'node', 3, { stroke: '#0f766e', strokeWidth: 4 }),
      P('node-4', 'العنصر الرابع', 'Node 4', blobPath(670, 420, 76, 42, 0.03), '#fef3c7', { x: 670, y: 420 }, 'node', 4, { stroke: '#b45309', strokeWidth: 4 }),
      P('node-5', 'العنصر الخامس', 'Node 5', blobPath(500, 460, 76, 42, 0.03), '#ffe4e6', { x: 500, y: 460 }, 'node', 5, { stroke: '#be123c', strokeWidth: 4 }),
      P('node-6', 'العنصر السادس', 'Node 6', blobPath(330, 420, 76, 42, 0.03), '#f1f5f9', { x: 330, y: 420 }, 'node', 6, { stroke: '#475569', strokeWidth: 4 })
    ],
    flows: [
      F('flow-main', 'التسلسل الرئيسي', 'Main sequence', 'M400 232 C440 220 466 214 500 212 C548 214 610 224 656 234 C676 290 676 360 670 404 C620 444 560 458 516 460 C450 458 386 444 348 428', '#2563eb', 'process'),
      F('flow-feedback', 'تغذية راجعة', 'Feedback', 'M316 384 C306 330 310 290 324 268', '#dc2626', 'process')
    ]
  };


  // ---------------- musculoskeletal templates ----------------
  var BONE_FILL = '#fef3c7', BONE_STROKE = '#92400e', MUSCLE_FILL = '#fda4af', MUSCLE_STROKE = '#9f1239', CART_STROKE = '#0284c7', LIG_STROKE = '#7c3aed';

  TEMPLATES.shoulder = {
    id: 'shoulder', nameAr: 'مفصل الكتف', nameEn: 'Shoulder joint', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 250, y: 110, w: 510, h: 490 },
    parts: [
      P('clavicle', 'الترقوة', 'Clavicle', 'M300 176 C380 150 470 148 548 168 C560 172 558 190 544 192 C466 178 386 180 312 198 C298 200 292 184 300 176 Z', BONE_FILL, { x: 420, y: 172 }, 'bone', 1, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('scapula', 'لوح الكتف', 'Scapula', 'M352 210 C320 300 322 410 356 500 C372 540 404 552 420 520 C438 470 440 360 424 260 C416 216 376 192 352 210 Z', BONE_FILL, { x: 382, y: 380 }, 'bone', 2, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('glenoid', 'الجوف العنابي', 'Glenoid cavity', 'M438 268 C462 258 486 270 490 296 C492 322 476 342 452 344 C430 342 420 282 438 268 Z', '#bae6fd', { x: 458, y: 304 }, 'bone', 3, { stroke: CART_STROKE, strokeWidth: 5 }),
      P('humerus-head', 'رأس عظم العضد', 'Head of humerus', ellipsePath(522, 306, 56, 58), BONE_FILL, { x: 522, y: 306 }, 'bone', 4, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('humerus', 'عظم العضد', 'Humerus', 'M552 350 C576 420 592 500 598 588 L640 588 C632 492 612 408 586 344 C574 330 558 334 552 350 Z', BONE_FILL, { x: 596, y: 480 }, 'bone', 5, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('supraspinatus', 'العضلة فوق الشوكة', 'Supraspinatus', 'M420 226 C470 210 528 214 566 240 C540 258 480 262 436 250 C420 244 414 234 420 226 Z', MUSCLE_FILL, { x: 492, y: 234 }, 'muscle', 6, { stroke: MUSCLE_STROKE, strokeWidth: 4 }),
      P('infraspinatus', 'العضلة تحت الشوكة', 'Infraspinatus', 'M428 356 C470 372 530 368 562 344 C566 368 540 392 496 396 C458 398 430 380 428 356 Z', MUSCLE_FILL, { x: 496, y: 374 }, 'muscle', 7, { stroke: MUSCLE_STROKE, strokeWidth: 4 }),
      P('teres-minor', 'العضلة المدورة الصغيرة', 'Teres minor', 'M438 404 C478 420 528 416 556 398 C554 420 528 438 490 438 C460 436 440 424 438 404 Z', MUSCLE_FILL, { x: 498, y: 418 }, 'muscle', 8, { stroke: MUSCLE_STROKE, strokeWidth: 4 }),
      P('subscapularis', 'العضلة تحت اللوح', 'Subscapularis', 'M396 300 C420 288 448 292 462 310 C450 330 420 336 400 326 C388 318 386 306 396 300 Z', MUSCLE_FILL, { x: 424, y: 312 }, 'muscle', 9, { stroke: MUSCLE_STROKE, strokeWidth: 4 }),
      P('shoulder-capsule', 'محفظة المفصل', 'Joint capsule', 'M452 252 C520 232 584 268 592 330 C596 386 560 428 504 430', null, { x: 584, y: 300 }, 'detail', 10, { stroke: LIG_STROKE, strokeWidth: 4 })
    ],
    flows: [F('flow-abduction', 'حركة الإبعاد', 'Abduction movement', 'M610 560 C680 500 716 420 722 330', '#0d9488', 'movement')]
  };

  TEMPLATES.knee = {
    id: 'knee', nameAr: 'مفصل الركبة', nameEn: 'Knee joint', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 410, y: 140, w: 200, h: 430 },
    parts: [
      P('femur-k', 'عظم الفخذ', 'Femur', 'M448 150 L556 150 C562 210 568 262 576 304 C582 336 568 362 544 368 C530 371 519 362 514 346 C510 332 507 324 501 324 C495 324 492 332 488 346 C483 362 472 371 458 368 C434 362 420 336 426 304 C434 262 440 210 448 150 Z', BONE_FILL, { x: 502, y: 240 }, 'bone', 1, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('tibia-k', 'عظم الساق', 'Tibia', ['M434 438 C442 420 468 412 490 416 C494 405 508 405 512 416 C534 412 558 420 566 438 C560 484 556 522 558 560 L446 560 C446 522 440 484 434 438 Z', 'M488 418 C494 408 508 408 514 418'], BONE_FILL, { x: 504, y: 500 }, 'bone', 2, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('fibula-k', 'عظم الشظية', 'Fibula', ['M564 452 C580 448 594 458 594 474 C594 490 582 500 568 498 C556 496 550 484 553 470 C555 460 558 454 564 452 Z', 'M570 498 C572 522 572 542 570 560 L554 560 C554 540 556 518 560 502 Z'], BONE_FILL, { x: 576, y: 520 }, 'bone', 3, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('patella-k', 'الرضفة', 'Patella', 'M501 336 C524 336 539 355 535 378 C531 401 517 416 501 420 C485 416 471 401 467 378 C463 355 478 336 501 336 Z', '#fde68a', { x: 501, y: 378 }, 'bone', 4, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('quad-tendon', 'وتر العضلة الرباعية', 'Quadriceps tendon', 'M472 344 C470 314 474 286 482 264 L520 264 C528 286 532 314 530 344 C514 352 488 352 472 344 Z', '#fecdd3', { x: 501, y: 304 }, 'muscle', 5, { stroke: MUSCLE_STROKE, strokeWidth: 5 }),
      P('meniscus-medial', 'الغضروف الهلالي الإنسي', 'Medial meniscus', 'M438 412 C456 398 484 398 496 412 C484 426 456 426 438 412 Z', '#bae6fd', { x: 467, y: 412 }, 'detail', 6, { stroke: CART_STROKE, strokeWidth: 4 }),
      P('meniscus-lateral', 'الغضروف الهلالي الوحشي', 'Lateral meniscus', 'M508 412 C522 398 550 398 564 412 C550 426 522 426 508 412 Z', '#bae6fd', { x: 536, y: 412 }, 'detail', 7, { stroke: CART_STROKE, strokeWidth: 4 }),
      P('acl', 'الرباط الصليبي الأمامي', 'Anterior cruciate ligament', 'M488 358 C500 376 510 394 518 412', null, { x: 503, y: 386 }, 'ligament', 8, { stroke: LIG_STROKE, strokeWidth: 7 }),
      P('pcl', 'الرباط الصليبي الخلفي', 'Posterior cruciate ligament', 'M518 358 C506 376 496 394 488 412', null, { x: 503, y: 386 }, 'ligament', 9, { stroke: '#db2777', strokeWidth: 7 }),
      P('mcl', 'الرباط الجانبي الإنسي', 'Medial collateral ligament', 'M432 322 C426 358 426 394 434 426', null, { x: 430, y: 374 }, 'ligament', 10, { stroke: LIG_STROKE, strokeWidth: 7 }),
      P('lcl', 'الرباط الجانبي الوحشي', 'Lateral collateral ligament', 'M570 322 C576 358 576 394 568 426', null, { x: 574, y: 374 }, 'ligament', 11, { stroke: LIG_STROKE, strokeWidth: 7 }),
      P('knee-capsule', 'محفظة المفصل', 'Joint capsule', ['M424 304 C416 364 420 416 438 452', 'M578 304 C586 364 582 416 564 452', 'M424 304 C468 288 534 288 578 304'], null, { x: 580, y: 344 }, 'detail', 12, { stroke: '#64748b', strokeWidth: 4 })
    ],
    flows: [F('flow-knee-flexion', 'حركة الثني', 'Flexion movement', 'M560 540 C616 506 646 452 652 396', '#0d9488', 'movement')]
  };

  TEMPLATES.elbow = {
    id: 'elbow', nameAr: 'مفصل الكوع', nameEn: 'Elbow joint', view: 'lateral', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 360, y: 100, w: 320, h: 502 },
    parts: [
      P('humerus-e', 'عظم العضد', 'Humerus', 'M472 108 L556 108 C558 190 558 260 556 316 L474 316 C470 250 470 180 472 108 Z', BONE_FILL, { x: 514, y: 210 }, 'bone', 1, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('trochlea', 'البكرة', 'Trochlea', 'M474 316 C490 336 520 340 540 326 C548 344 534 362 510 362 C486 362 468 340 474 316 Z', BONE_FILL, { x: 508, y: 340 }, 'bone', 2, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('capitulum', 'الرؤيس', 'Capitulum', ellipsePath(552, 336, 22, 20), BONE_FILL, { x: 552, y: 336 }, 'bone', 3, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('olecranon', 'النتوء المرفقي', 'Olecranon', 'M452 330 C438 352 440 380 458 394 C474 384 482 360 474 338 C466 326 458 322 452 330 Z', BONE_FILL, { x: 458, y: 360 }, 'bone', 4, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('ulna', 'عظم الزند', 'Ulna', 'M462 392 C470 460 476 530 478 598 L520 598 C516 524 510 452 502 396 C488 404 472 402 462 392 Z', BONE_FILL, { x: 492, y: 500 }, 'bone', 5, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('radius', 'عظم الكعبرة', 'Radius', ['M540 356 C556 350 570 358 570 374 C570 388 556 396 542 392 C530 386 530 362 540 356 Z', 'M544 392 C550 460 556 530 560 598 L594 598 C588 524 580 452 572 396'], BONE_FILL, { x: 568, y: 500 }, 'bone', 6, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('elbow-ligaments', 'الأربطة الجانبية', 'Collateral ligaments', ['M466 322 C458 352 458 382 466 406', 'M566 322 C574 352 574 382 566 406'], null, { x: 566, y: 364 }, 'ligament', 7, { stroke: LIG_STROKE, strokeWidth: 5 }),
      P('elbow-cartilage', 'الغضروف', 'Articular cartilage', 'M478 352 C496 366 528 366 546 352', null, { x: 512, y: 358 }, 'detail', 8, { stroke: CART_STROKE, strokeWidth: 7 })
    ],
    flows: [F('flow-elbow-flexion', 'حركة الثني', 'Flexion movement', 'M560 560 C620 510 646 440 646 380', '#0d9488', 'movement')]
  };

  TEMPLATES.hip = {
    id: 'hip', nameAr: 'مفصل الورك', nameEn: 'Hip joint', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 300, y: 110, w: 420, h: 492 },
    parts: [
      P('ilium', 'عظم الحرقفة', 'Ilium', 'M330 240 C320 170 380 118 470 112 C560 106 640 140 664 200 C640 226 580 238 520 232 C440 224 360 268 330 240 Z', BONE_FILL, { x: 470, y: 170 }, 'bone', 1, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('acetabulum', 'الحق', 'Acetabulum', 'M452 262 C484 238 536 244 556 278 C572 308 556 344 522 354 C488 362 454 340 448 306 C444 288 444 272 452 262 Z', '#bae6fd', { x: 500, y: 300 }, 'bone', 2, { stroke: CART_STROKE, strokeWidth: 5 }),
      P('labrum', 'الشفة الحقانية', 'Acetabular labrum', 'M448 282 C470 252 528 246 554 276', null, { x: 500, y: 262 }, 'detail', 3, { stroke: '#0369a1', strokeWidth: 8 }),
      P('femoral-head', 'رأس عظم الفخذ', 'Femoral head', ellipsePath(502, 312, 48, 48), BONE_FILL, { x: 502, y: 312 }, 'bone', 4, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('femoral-neck', 'عنق عظم الفخذ', 'Femoral neck', 'M536 340 C566 362 592 386 610 414 L576 438 C556 410 534 386 514 366 Z', BONE_FILL, { x: 562, y: 388 }, 'bone', 5, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('femur-shaft', 'جسم عظم الفخذ', 'Femoral shaft', 'M576 438 C584 490 588 544 590 598 L632 598 C628 536 622 476 610 424 Z', BONE_FILL, { x: 606, y: 510 }, 'bone', 6, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('iliofemoral', 'الرباط الحرقفي الفخذي', 'Iliofemoral ligament', 'M470 252 C500 300 540 350 586 396', null, { x: 528, y: 326 }, 'ligament', 7, { stroke: LIG_STROKE, strokeWidth: 7 }),
      P('hip-capsule', 'محفظة المفصل', 'Joint capsule', 'M438 280 C432 340 460 392 512 410', null, { x: 444, y: 340 }, 'detail', 8, { stroke: '#64748b', strokeWidth: 4 })
    ],
    flows: [F('flow-hip-rotation', 'حركة الدوران', 'Rotation movement', 'M640 560 C700 500 726 430 724 360', '#0d9488', 'movement')]
  };

  TEMPLATES.spine = {
    id: 'spine', nameAr: 'العمود الفقري والقرص', nameEn: 'Vertebral column & disc', view: 'lateral', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 300, y: 110, w: 420, h: 490 },
    parts: [
      P('vertebral-body', 'جسم الفقرة', 'Vertebral body', [rrectPath(380, 150, 150, 84, 16), rrectPath(380, 330, 150, 84, 16), rrectPath(380, 500, 150, 76, 16)], BONE_FILL, { x: 455, y: 192 }, 'bone', 1, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('spinous-process', 'النتوء الشوكي', 'Spinous process', ['M540 176 C580 168 620 176 648 198 C622 212 580 212 544 202 Z', 'M540 356 C580 348 620 356 648 378 C622 392 580 392 544 382 Z'], BONE_FILL, { x: 596, y: 190 }, 'bone', 2, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('transverse-process', 'النتوء المستعرض', 'Transverse process', ['M530 222 L580 240', 'M530 402 L580 420'], null, { x: 556, y: 232 }, 'bone', 3, { stroke: BONE_STROKE, strokeWidth: 7 }),
      P('disc', 'القرص بين الفقرات', 'Intervertebral disc', rrectPath(384, 242, 142, 80, 20), '#e0f2fe', { x: 455, y: 282 }, 'organ', 4, { stroke: CART_STROKE, strokeWidth: 5 }),
      P('nucleus-pulposus', 'النواة اللبية', 'Nucleus pulposus', ellipsePath(455, 282, 38, 24), '#bae6fd', { x: 455, y: 282 }, 'detail', 5, { stroke: '#0369a1', strokeWidth: 4 }),
      P('annulus', 'الحلقة الليفية', 'Annulus fibrosus', [ellipsePath(455, 282, 58, 34), 'M404 262 C430 252 480 252 506 262', 'M404 302 C430 312 480 312 506 302'], null, { x: 506, y: 262 }, 'detail', 6, { stroke: '#0369a1', strokeWidth: 4 }),
      P('spinal-cord-s', 'الحبل الشوكي', 'Spinal cord', 'M560 140 C566 240 566 380 560 580 L588 580 C584 380 584 240 588 140 Z', '#fbcfe8', { x: 574, y: 330 }, 'nerve', 7, { stroke: '#be185d', strokeWidth: 4 }),
      P('spinal-nerve', 'العصب الشوكي', 'Spinal nerve', smoothPath([[578, 282], [626, 274], [668, 282], [700, 272]], false), null, { x: 650, y: 278 }, 'nerve', 8, { stroke: '#d97706', strokeWidth: 6 })
    ],
    flows: [F('flow-nerve-exit', 'خروج العصب الشوكي', 'Spinal nerve exit', 'M574 282 C620 276 664 280 696 274', '#d97706', 'nerve')]
  };

  TEMPLATES['long-bone'] = {
    id: 'long-bone', nameAr: 'تركيب العظم الطويل', nameEn: 'Long bone structure', view: 'longitudinal section', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 380, y: 100, w: 260, h: 502 },
    parts: [
      P('articular-cartilage', 'الغضروف المفصلي', 'Articular cartilage', 'M440 134 C468 112 536 112 564 134 C542 152 462 152 440 134 Z', '#bae6fd', { x: 502, y: 128 }, 'detail', 1, { stroke: CART_STROKE, strokeWidth: 6 }),
      P('epiphysis', 'المشاشة', 'Epiphysis', 'M438 138 C430 180 438 216 458 236 L546 236 C566 216 574 180 566 138 C534 122 470 122 438 138 Z', BONE_FILL, { x: 502, y: 180 }, 'bone', 2, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('cancellous', 'العظم الإسفنجي', 'Cancellous bone', ['M462 160 L486 196 M486 160 L462 196 M506 156 L530 194 M530 156 L506 194 M474 200 L530 200 M470 176 L534 176 M486 206 L518 206'], null, { x: 496, y: 178 }, 'detail', 3, { stroke: '#d97706', strokeWidth: 3.5 }),
      P('distal-epiphysis', 'المشاشة السفلية', 'Distal epiphysis', ['M464 566 C460 592 478 608 502 608 C526 608 544 592 540 566 C522 556 482 556 464 566 Z', 'M482 578 L502 594 M502 578 L482 594 M506 578 L524 592'], BONE_FILL, { x: 502, y: 586 }, 'bone', 3, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('growth-plate', 'صفيحة النمو', 'Growth plate', 'M452 242 C484 232 520 232 552 242', null, { x: 502, y: 238 }, 'detail', 4, { stroke: '#0f766e', strokeWidth: 7 }),
      P('metaphysis', 'الكردوس', 'Metaphysis', 'M458 248 L546 248 C540 282 534 306 530 330 L474 330 C470 306 464 282 458 248 Z', '#fde68a', { x: 502, y: 290 }, 'bone', 5, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('diaphysis', 'جسم العظم', 'Diaphysis', 'M474 330 L530 330 C534 410 534 500 540 566 C522 556 482 556 464 566 C470 500 470 410 474 330 Z', BONE_FILL, { x: 502, y: 470 }, 'bone', 6, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('compact-bone', 'العظم المدمج', 'Compact bone', ['M478 340 C476 430 476 510 478 584', 'M526 340 C528 430 528 510 526 584'], null, { x: 478, y: 460 }, 'detail', 7, { stroke: '#b45309', strokeWidth: 9 }),
      P('marrow', 'تجويف النخاع', 'Marrow cavity', 'M492 344 C490 430 490 510 492 584 L514 584 C516 510 516 430 514 344 Z', '#fda4af', { x: 503, y: 470 }, 'detail', 8, { stroke: '#be123c', strokeWidth: 3.5 }),
      P('periosteum', 'السمحاق', 'Periosteum', ['M466 336 C462 430 462 510 464 570', 'M538 336 C542 430 542 510 540 570'], null, { x: 464, y: 470 }, 'detail', 9, { stroke: '#7c3aed', strokeWidth: 4 })
    ],
    flows: [F('flow-growth', 'اتجاه النمو الطولي', 'Longitudinal growth', 'M502 250 C502 210 502 170 502 140', '#0f766e', 'growth')]
  };

  TEMPLATES['muscle-structure'] = {
    id: 'muscle-structure', nameAr: 'تركيب العضلة الهيكلية', nameEn: 'Skeletal muscle structure', view: 'nested zoom', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 230, y: 130, w: 560, h: 440 },
    parts: [
      P('muscle-belly', 'بطن العضلة', 'Muscle belly', 'M268 300 C300 236 380 214 440 240 C486 260 486 340 440 364 C380 392 300 368 268 300 Z', MUSCLE_FILL, { x: 354, y: 300 }, 'muscle', 1, { stroke: MUSCLE_STROKE, strokeWidth: 5 }),
      P('tendon-m', 'الوتر', 'Tendon', ['M452 268 C486 280 512 292 532 304', 'M452 336 C486 324 512 314 532 306'], null, { x: 492, y: 300 }, 'muscle', 2, { stroke: '#be123c', strokeWidth: 6 }),
      P('fascicle', 'الحزمة العضلية', 'Fascicle', [ellipsePath(330, 300, 44, 40), ellipsePath(318, 288, 10, 9), ellipsePath(344, 296, 10, 9), ellipsePath(330, 316, 10, 9)], '#fecdd3', { x: 330, y: 300 }, 'detail', 3, { stroke: MUSCLE_STROKE, strokeWidth: 4 }),
      P('muscle-fiber', 'الليفة العضلية', 'Muscle fiber', ['M540 262 C600 252 660 252 716 262 L716 292 C660 284 600 284 540 292 Z', 'M570 276 L570 286 M620 274 L620 286 M670 276 L670 286'], '#fda4af', { x: 628, y: 277 }, 'detail', 4, { stroke: MUSCLE_STROKE, strokeWidth: 4 }),
      P('myofibril', 'اللييف العضلي', 'Myofibril', ['M540 330 L716 330', 'M540 344 L716 344', 'M540 358 L716 358'], null, { x: 628, y: 344 }, 'detail', 5, { stroke: '#e11d48', strokeWidth: 4 }),
      P('sarcomere', 'الساركومير', 'Sarcomere', rrectPath(540, 396, 176, 92, 10), '#fff1f2', { x: 628, y: 442 }, 'detail', 6, { stroke: MUSCLE_STROKE, strokeWidth: 4 }),
      P('z-disc', 'قرص Z', 'Z disc', ['M560 404 L560 480', 'M696 404 L696 480'], null, { x: 560, y: 442 }, 'detail', 7, { stroke: '#334155', strokeWidth: 6 }),
      P('actin', 'الأكتين', 'Actin filaments', ['M562 420 L622 420', 'M562 442 L622 442', 'M562 464 L622 464', 'M694 420 L634 420', 'M694 442 L634 442', 'M694 464 L634 464'], null, { x: 592, y: 420 }, 'detail', 8, { stroke: '#0284c7', strokeWidth: 3.5 }),
      P('myosin', 'الميوسين', 'Myosin filaments', ['M600 432 L656 432', 'M600 454 L656 454', 'M612 432 L606 420 M628 432 L622 420 M644 432 L638 420 M612 454 L606 466 M628 454 L622 466 M644 454 L638 466'], null, { x: 628, y: 443 }, 'detail', 9, { stroke: '#dc2626', strokeWidth: 4.5 })
    ],
    flows: [F('flow-zoom', 'التكبير المتدرج', 'Progressive zoom', 'M374 300 C460 296 520 290 560 280 C600 320 620 380 628 430', '#be123c', 'process')]
  };

  TEMPLATES.contraction = {
    id: 'contraction', nameAr: 'انقباض العضلة', nameEn: 'Muscle contraction', view: 'staged scene', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 250, y: 140, w: 520, h: 420 },
    parts: [
      P('relaxed', 'الساركومير في الراحة', 'Relaxed sarcomere', [rrectPath(290, 185, 420, 100, 10), 'M322 192 L330 210 L322 228 L330 246 L322 264 L330 280', 'M678 192 L670 210 L678 228 L670 246 L678 264 L670 280', 'M324 205 L452 205 M324 222 L452 222 M324 239 L452 239 M324 256 L452 256 M324 273 L452 273', 'M676 205 L548 205 M676 222 L548 222 M676 239 L548 239 M676 256 L548 256 M676 273 L548 273', 'M468 214 L532 214 M464 232 L536 232 M468 250 L532 250', 'M486 214 L480 224 M500 214 L494 224 M514 214 L508 224 M486 250 L480 240 M500 250 L494 240 M514 250 L508 240'], '#f0f9ff', { x: 500, y: 235 }, 'stage', 1, { stroke: '#0369a1', strokeWidth: 4 }),
      P('calcium', 'أيونات الكالسيوم', 'Calcium ions (Ca2+)', [ellipsePath(430, 330, 12, 12), ellipsePath(500, 322, 12, 12), ellipsePath(570, 330, 12, 12), 'M430 344 L430 366 M500 336 L500 366 M570 344 L570 366'], '#fde68a', { x: 500, y: 330 }, 'stage', 2, { stroke: '#b45309', strokeWidth: 4 }),
      P('cross-bridge', 'الجسور العرضية', 'Cross-bridges', ['M486 398 L472 386 M514 398 L500 386 M542 398 L528 386', 'M486 430 L472 442 M514 430 L500 442'], null, { x: 500, y: 400 }, 'stage', 3, { stroke: '#dc2626', strokeWidth: 4.5 }),
      P('contracted', 'الساركومير المنقبض', 'Contracted sarcomere', [rrectPath(350, 375, 300, 100, 10), 'M382 382 L390 400 L382 418 L390 436 L382 454 L390 470', 'M618 382 L610 400 L618 418 L610 436 L618 454 L610 470', 'M384 395 L540 395 M384 412 L540 412 M384 429 L540 429 M384 446 L540 446 M384 463 L540 463', 'M616 395 L460 395 M616 412 L460 412 M616 429 L460 429 M616 446 L460 446 M616 463 L460 463', 'M468 404 L532 404 M464 422 L536 422 M468 440 L532 440', 'M486 404 L480 414 M500 404 L494 414 M514 404 L508 414 M486 440 L480 430 M500 440 L494 430 M514 440 L508 430'], '#ffe4e6', { x: 500, y: 425 }, 'stage', 4, { stroke: '#be123c', strokeWidth: 4 }),
      P('atp', 'طاقة ATP', 'ATP energy', [ellipsePath(676, 340, 24, 20), 'M676 310 L676 320 M646 340 L656 340 M706 340 L696 340 M655 319 L662 326 M697 319 L690 326 M655 361 L662 354 M697 361 L690 354'], '#ccfbf1', { x: 676, y: 340 }, 'stage', 5, { stroke: '#0f766e', strokeWidth: 4 })
    ],
    flows: [F('flow-sliding', 'انزلاق الخيوط', 'Sliding filaments', 'M340 426 L420 426 M660 426 L580 426', '#dc2626', 'movement')]
  };

  TEMPLATES.fracture = {
    id: 'fracture', nameAr: 'الكسور والتئامها', nameEn: 'Fractures & healing', view: 'comparison', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 230, y: 140, w: 550, h: 440 },
    parts: [
      P('transverse', 'كسر مستعرض', 'Transverse fracture', ['M262 220 L330 220 L330 252 L262 252 Z', 'M336 220 L404 220 L404 252 L336 252 Z'], BONE_FILL, { x: 333, y: 236 }, 'type', 1, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('oblique', 'كسر مائل', 'Oblique fracture', ['M452 220 L522 220 L500 252 L452 252 Z', 'M530 220 L596 220 L596 252 L508 252 Z'], BONE_FILL, { x: 524, y: 236 }, 'type', 2, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('spiral', 'كسر حلزوني', 'Spiral fracture', ['M640 220 L712 220 L712 236 C690 226 668 246 646 236 L640 252 Z', 'M640 252 L712 252 L712 252 L646 252 Z'], BONE_FILL, { x: 676, y: 236 }, 'type', 3, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('comminuted', 'كسر مفتت', 'Comminuted fracture', ['M262 330 L318 330 L318 362 L262 362 Z', 'M330 326 L352 340 L340 360 L324 346 Z', 'M362 330 L384 344 L374 364 L356 350 Z', 'M396 330 L452 330 L452 362 L396 362 Z'], BONE_FILL, { x: 357, y: 346 }, 'type', 4, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('greenstick', 'كسر الغصن الأخضر', 'Greenstick fracture', ['M500 330 L640 330 L640 344 C590 336 550 336 500 344 Z', 'M500 344 C550 352 590 352 640 344 L640 362 L500 362 Z'], BONE_FILL, { x: 570, y: 346 }, 'type', 5, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('hematoma', 'التجمع الدموي', 'Hematoma', [rrectPath(262, 452, 150, 36, 10), ellipsePath(337, 470, 30, 20)], '#fda4af', { x: 337, y: 470 }, 'healing', 6, { stroke: '#be123c', strokeWidth: 4 }),
      P('soft-callus', 'الدشبذ اللين', 'Soft callus', [rrectPath(452, 452, 150, 36, 10), ellipsePath(527, 470, 36, 24)], '#fde68a', { x: 527, y: 470 }, 'healing', 7, { stroke: '#b45309', strokeWidth: 4 }),
      P('hard-callus', 'الدشبذ الصلب', 'Hard callus', [rrectPath(640, 452, 140, 36, 10), ellipsePath(710, 470, 32, 22)], BONE_FILL, { x: 710, y: 470 }, 'healing', 8, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('remodeling', 'إعادة التشكيل', 'Remodeling', rrectPath(452, 530, 150, 30, 10), BONE_FILL, { x: 527, y: 545 }, 'healing', 9, { stroke: BONE_STROKE, strokeWidth: 4 })
    ],
    flows: [F('flow-healing', 'مراحل الالتئام', 'Healing stages', 'M340 470 L500 470 L680 470 C660 510 600 536 540 542', '#0f766e', 'process')]
  };

  TEMPLATES['brachial-plexus'] = {
    id: 'brachial-plexus', nameAr: 'الضفيرة العضدية', nameEn: 'Brachial plexus', view: 'diagram', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 240, y: 130, w: 540, h: 450 },
    parts: [
      P('roots', 'الجذور', 'Roots (C5-T1)', ['M280 190 L380 240', 'M280 240 L380 262', 'M280 290 L380 284', 'M280 340 L380 306', 'M280 390 L380 328'], null, { x: 330, y: 290 }, 'nerve', 1, { stroke: '#d97706', strokeWidth: 5 }),
      P('trunks', 'الجذوع', 'Trunks', ['M384 244 L470 268', 'M384 288 L470 292', 'M384 330 L470 316'], null, { x: 428, y: 290 }, 'nerve', 2, { stroke: '#b45309', strokeWidth: 6 }),
      P('divisions', 'الأقسام', 'Divisions', ['M474 270 L540 252 M474 270 L540 288', 'M474 294 L540 292 M474 294 L540 310', 'M474 318 L540 316 M474 318 L540 334'], null, { x: 506, y: 292 }, 'nerve', 3, { stroke: '#92400e', strokeWidth: 4 }),
      P('cords', 'الحبال', 'Cords', ['M544 256 L610 272', 'M544 296 L610 296', 'M544 330 L610 320'], null, { x: 578, y: 296 }, 'nerve', 4, { stroke: '#78350f', strokeWidth: 6 }),
      P('axillary-artery', 'الشريان الإبطي', 'Axillary artery', 'M600 230 L600 370', null, { x: 600, y: 300 }, 'vessel', 5, { stroke: '#dc2626', strokeWidth: 7 }),
      P('musculocutaneous', 'العصب العضلي الجلدي', 'Musculocutaneous nerve', smoothPath([[612, 274], [660, 240], [706, 216]], false), null, { x: 664, y: 242 }, 'nerve', 6, { stroke: '#d97706', strokeWidth: 5 }),
      P('axillary-nerve', 'العصب الإبطي', 'Axillary nerve', smoothPath([[612, 282], [664, 272], [710, 268]], false), null, { x: 666, y: 274 }, 'nerve', 7, { stroke: '#d97706', strokeWidth: 5 }),
      P('radial-nerve', 'العصب الكعبري', 'Radial nerve', smoothPath([[612, 300], [668, 306], [716, 320]], false), null, { x: 668, y: 308 }, 'nerve', 8, { stroke: '#d97706', strokeWidth: 5 }),
      P('median-nerve', 'العصب المتوسط', 'Median nerve', smoothPath([[612, 314], [664, 340], [708, 370]], false), null, { x: 664, y: 342 }, 'nerve', 9, { stroke: '#d97706', strokeWidth: 5 }),
      P('ulnar-nerve', 'العصب الزندي', 'Ulnar nerve', smoothPath([[612, 324], [656, 366], [694, 410]], false), null, { x: 658, y: 370 }, 'nerve', 10, { stroke: '#d97706', strokeWidth: 5 })
    ],
    flows: [F('flow-plexus', 'مسار الإشارة', 'Signal path', 'M286 290 C380 290 470 292 540 294 C600 296 660 306 710 318', '#d97706', 'nerve')]
  };

  TEMPLATES['skeleton-regions'] = {
    id: 'skeleton-regions', nameAr: 'مناطق الهيكل العظمي', nameEn: 'Skeleton regions', view: 'anterior', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 300, y: 100, w: 400, h: 502 },
    parts: [
      P('skull', 'الجمجمة', 'Skull', [ellipsePath(500, 150, 42, 46), 'M476 190 L524 190 L518 208 L482 208 Z'], BONE_FILL, { x: 500, y: 150 }, 'axial', 1, { stroke: BONE_STROKE, strokeWidth: 5 }),
      P('vertebral-column', 'العمود الفقري', 'Vertebral column', 'M500 212 L500 420', null, { x: 500, y: 320 }, 'axial', 2, { stroke: BONE_STROKE, strokeWidth: 10 }),
      P('ribs', 'القفص الصدري', 'Rib cage', ['M500 238 C460 246 430 268 424 296 C462 306 538 306 576 296 C570 268 540 246 500 238 Z', 'M500 282 C466 290 442 306 438 326 C472 334 528 334 562 326 C558 306 534 290 500 282 Z'], BONE_FILL, { x: 500, y: 282 }, 'axial', 3, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('sternum', 'عظم القص', 'Sternum', 'M500 236 L500 330', null, { x: 500, y: 282 }, 'axial', 4, { stroke: '#b45309', strokeWidth: 8 }),
      P('shoulder-girdle', 'حزام الكتف', 'Shoulder girdle', ['M424 240 L368 262', 'M576 240 L632 262'], null, { x: 396, y: 252 }, 'appendicular', 5, { stroke: '#0369a1', strokeWidth: 7 }),
      P('arm-bones', 'عظام الذراع', 'Arm bones', ['M368 262 L340 350 L322 440', 'M632 262 L660 350 L678 440'], null, { x: 340, y: 350 }, 'appendicular', 6, { stroke: '#0369a1', strokeWidth: 8 }),
      P('pelvic-girdle', 'حزام الحوض', 'Pelvic girdle', 'M438 420 C470 404 530 404 562 420 C556 448 530 464 500 464 C470 464 444 448 438 420 Z', '#bae6fd', { x: 500, y: 434 }, 'appendicular', 7, { stroke: '#0369a1', strokeWidth: 5 }),
      P('leg-bones', 'عظام الساق', 'Leg bones', ['M470 464 L462 540 L458 596', 'M530 464 L538 540 L542 596'], null, { x: 462, y: 540 }, 'appendicular', 8, { stroke: '#0369a1', strokeWidth: 9 })
    ],
    flows: []
  };

  TEMPLATES['joint-types'] = {
    id: 'joint-types', nameAr: 'أنواع المفاصل الزلالية', nameEn: 'Synovial joint types', view: 'comparison', version: VERSION, source: SOURCE_NOTE,
    organBox: { x: 240, y: 150, w: 520, h: 400 },
    parts: [
      P('ball-socket', 'مفصل كروي', 'Ball-and-socket joint', [ellipsePath(340, 280, 40, 40), 'M300 280 C292 244 316 218 352 216 C380 214 398 236 396 262', 'M368 310 C390 340 404 380 410 424'], BONE_FILL, { x: 340, y: 280 }, 'type', 1, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('hinge', 'مفصل رزي', 'Hinge joint', ['M500 200 L560 200 L560 290 L500 290 Z', 'M500 310 C520 296 544 296 560 310 L560 430 L500 430 Z', 'M500 300 L560 300'], BONE_FILL, { x: 530, y: 300 }, 'type', 2, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('pivot', 'مفصل محوري', 'Pivot joint', [ellipsePath(680, 250, 52, 30), 'M680 250 L680 330', 'M640 330 L720 330 L720 360 L640 360 Z'], BONE_FILL, { x: 680, y: 300 }, 'type', 3, { stroke: BONE_STROKE, strokeWidth: 4 }),
      P('synovial-cartilage', 'الغضروف المفصلي', 'Articular cartilage', 'M500 302 C520 312 544 312 560 302', null, { x: 530, y: 306 }, 'detail', 4, { stroke: CART_STROKE, strokeWidth: 6 }),
      P('synovial-cavity', 'التجويف الزلالي', 'Synovial cavity', ellipsePath(530, 300, 16, 8), '#e0f2fe', { x: 530, y: 300 }, 'detail', 5, { stroke: CART_STROKE, strokeWidth: 3 }),
      P('joint-capsule-t', 'محفظة المفصل', 'Joint capsule', 'M486 280 C480 320 484 360 496 392 M574 280 C580 320 576 360 564 392', null, { x: 574, y: 320 }, 'detail', 6, { stroke: LIG_STROKE, strokeWidth: 4 })
    ],
    flows: [F('flow-rotation', 'حركة الدوران', 'Rotation movement', 'M620 250 C660 222 706 222 736 250', '#0d9488', 'movement')]
  };

  // template families (for the AI planner catalog)
  var FAMILIES = {
    heart: 'anatomy', brain: 'anatomy', kidney: 'anatomy', gi: 'anatomy', lungs: 'anatomy', liver: 'anatomy', joint: 'musculoskeletal', eye: 'anatomy', ear: 'anatomy',
    bacterium: 'microbiology', gram: 'microbiology', virus: 'microbiology', 'viral-replication': 'microbiology', 'bacterial-shapes': 'microbiology', spore: 'microbiology', 'antibiotic-sites': 'microbiology',
    'pharma-receptor': 'pharmacology', 'dose-response': 'pharmacology', 'feedback-loop': 'physiology', 'action-potential': 'physiology', ecg: 'physiology', inflammation: 'pathology', diagram: 'diagram',
    shoulder: 'musculoskeletal', knee: 'musculoskeletal', elbow: 'musculoskeletal', hip: 'musculoskeletal', spine: 'musculoskeletal', 'long-bone': 'musculoskeletal', 'muscle-structure': 'musculoskeletal', contraction: 'musculoskeletal', fracture: 'musculoskeletal', 'brachial-plexus': 'musculoskeletal', 'skeleton-regions': 'musculoskeletal', 'joint-types': 'musculoskeletal'
  };
  Object.keys(TEMPLATES).forEach(function (k) { TEMPLATES[k].family = FAMILIES[k] || 'anatomy'; });

  // v5.156 freeze: hand-drawn organ templates (anatomy + musculoskeletal
  // families) are withdrawn from the AI planner catalog and from pickers
  // until their visual quality is reworked (real anatomy imagery is
  // BodyParts3D, not these vectors). The templates themselves stay in
  // TEMPLATES and getTemplate/validateLessonV2/renderScene keep accepting
  // them, so lessons saved before the freeze still open and play exactly
  // as before — only NEW selection is frozen.
  var FROZEN_FAMILIES = { anatomy: true, musculoskeletal: true };
  Object.keys(TEMPLATES).forEach(function (k) { TEMPLATES[k].frozen = !!FROZEN_FAMILIES[TEMPLATES[k].family]; });
  function isFrozenTemplate(id) { var t = TEMPLATES[id]; return !!(t && t.frozen); }
  // A lesson is picker-visible only when none of its scenes uses a frozen
  // template; frozen lessons remain openable by direct link / saved list.
  function lessonUsesFrozenTemplate(lesson) {
    return !!lesson && Array.isArray(lesson.scenes)
      && lesson.scenes.some(function (sc) { return isFrozenTemplate(sc && sc.templateId); });
  }

  function getTemplate(id) { return TEMPLATES[id] || null; }
  // Catalog for new selection: frozen families excluded by default.
  // listTemplates({ includeFrozen: true }) returns the full library
  // (diagnostics / backward-compat checks), each entry flagged frozen.
  function listTemplates(opts) {
    var includeFrozen = !!(opts && opts.includeFrozen);
    return Object.keys(TEMPLATES).filter(function (k) { return includeFrozen || !TEMPLATES[k].frozen; })
      .map(function (k) { var t = TEMPLATES[k]; return { id: t.id, nameAr: t.nameAr, nameEn: t.nameEn, view: t.view, family: t.family || 'anatomy', frozen: !!t.frozen, parts: t.parts.map(function (p) { return { id: p.id, nameAr: p.nameAr, nameEn: p.nameEn }; }), flows: t.flows.map(function (f) { return { id: f.id, nameAr: f.nameAr, nameEn: f.nameEn }; }) }; });
  }
  function templatePart(tpl, partId) { if (!tpl) return null; for (var i = 0; i < tpl.parts.length; i++) if (tpl.parts[i].id === partId) return tpl.parts[i]; return null; }

  // ---------------- scene state / timeline ----------------
  function visiblePartsOf(scene) {
    var tpl = getTemplate(scene.templateId); if (!tpl) return [];
    var ids = (scene.visibleParts && scene.visibleParts.length) ? scene.visibleParts : tpl.parts.map(function (p) { return p.id; });
    return ids.map(function (id) { return templatePart(tpl, id); }).filter(Boolean).sort(function (a, b) { return a.order - b.order; });
  }
  function sceneState(scene, progress) {
    var parts = visiblePartsOf(scene), n = Math.max(1, parts.length), pp = {}, active = [];
    parts.forEach(function (p, i) {
      var v = clamp(progress * n - i, 0, 1); pp[p.id] = v;
      if (v > 0 && v < 1) active.push(p.id);
    });
    if (!active.length && parts.length) { var done = parts.filter(function (p) { return pp[p.id] >= 1; }); if (done.length) active = [done[done.length - 1].id]; }
    var fp = {};
    (scene.flows || []).forEach(function (fid) { fp[fid] = clamp(progress * 1.15 - 0.1, 0, 1); });
    return { partProgress: pp, activeParts: active, flowProgress: fp, progress: progress };
  }
  function stateFromSentences(scene, sentenceIdx, frac) {
    var steps = scene.sentenceSteps || [];
    var parts = visiblePartsOf(scene), pp = {}, active = [];
    var mention = {};
    steps.forEach(function (st, si) { (st.parts || []).forEach(function (pid) { if (mention[pid] == null) mention[pid] = si; }); });
    var fallbackIdx = steps.length ? steps.length - 1 : 0;
    parts.forEach(function (p) {
      var mi = mention[p.id] != null ? mention[p.id] : fallbackIdx;
      if (mi < sentenceIdx) pp[p.id] = 1;
      else if (mi === sentenceIdx) { pp[p.id] = clamp(frac, 0, 1); if (frac > 0 && frac < 1) active.push(p.id); }
      else pp[p.id] = 0;
    });
    if (!active.length) { var cur = steps[sentenceIdx]; if (cur) active = (cur.parts || []).slice(0, 2); }
    var fp = {}, flowMention = {};
    steps.forEach(function (st, si) { (st.flows || []).forEach(function (fid) { if (flowMention[fid] == null) flowMention[fid] = si; }); });
    (scene.flows || []).forEach(function (fid) {
      var mi = flowMention[fid] != null ? flowMention[fid] : 0;
      fp[fid] = mi < sentenceIdx ? 1 : mi === sentenceIdx ? clamp(frac, 0, 1) : 0;
    });
    var total = Math.max(1, steps.length);
    return { partProgress: pp, activeParts: active, flowProgress: fp, progress: clamp((sentenceIdx + clamp(frac, 0, 1)) / total, 0, 1), sentenceIdx: sentenceIdx };
  }

  // ---------------- hand-drawn renderer ----------------
  function jitteredPoints(sub, seedKey) {
    var rand = rng(hashStr(seedKey)), pts = sub.points, out = [], phase = rand() * 10;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      var dx = next[0] - prev[0], dy = next[1] - prev[1], len = Math.hypot(dx, dy) || 1;
      var amp = 0.85 * Math.sin(i * 0.55 + phase) + 0.35 * Math.sin(i * 1.7 + phase * 2);
      out.push([p[0] + (-dy / len) * amp, p[1] + (dx / len) * amp]);
    }
    return out;
  }
  function strokePartial(ctx, sub, frac, baseWidth, color, seedKey, alpha) {
    if (frac <= 0) return;
    var pts = jitteredPoints(sub, seedKey), cum = sub.cum, target = sub.total * clamp(frac, 0, 1);
    ctx.save(); ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = alpha;
    // faint sketch under-stroke
    ctx.globalAlpha = alpha * 0.16; ctx.lineWidth = baseWidth * 1.2;
    tracePts(ctx, pts, cum, target, 1.7, 1.3);
    ctx.globalAlpha = alpha;
    for (var i = 1; i < pts.length; i++) {
      if (cum[i - 1] >= target) break;
      var t = sub.total ? cum[i] / sub.total : 1;
      var w = baseWidth * (0.62 + 0.55 * Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.98)), 0.6));
      ctx.lineWidth = Math.max(1.2, w);
      var end = pts[i];
      if (cum[i] > target) { var f = (target - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); end = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; }
      ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(end[0], end[1]); ctx.stroke();
    }
    ctx.restore();
  }
  function tracePts(ctx, pts, cum, target, ox, oy) {
    ctx.beginPath(); ctx.moveTo(pts[0][0] + ox, pts[0][1] + oy);
    for (var i = 1; i < pts.length; i++) {
      if (cum[i] <= target) ctx.lineTo(pts[i][0] + ox, pts[i][1] + oy);
      else { var f = (target - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f + ox, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f + oy); break; }
    }
    ctx.stroke();
  }
  function fillSub(ctx, sub, alpha, color) {
    if (!sub.closed || alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(sub.points[0][0], sub.points[0][1]);
    for (var i = 1; i < sub.points.length; i++) ctx.lineTo(sub.points[i][0], sub.points[i][1]);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawFlow(ctx, flow, prog, time) {
    if (prog <= 0) return;
    var s = samplePath(flow.path);
    ctx.save(); ctx.strokeStyle = flow.color; ctx.fillStyle = flow.color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    s.subpaths.forEach(function (sub) {
      var target = sub.total * clamp(prog, 0, 1);
      ctx.globalAlpha = 0.9; ctx.lineWidth = 5; ctx.setLineDash([13, 9]); ctx.lineDashOffset = -((time || 0) / 28 % 22);
      tracePts(ctx, sub.points, sub.cum, target, 0, 0);
      ctx.setLineDash([]);
      for (var k = 0; k < 2; k++) {
        var pos = ((time || 0) / 1600 + k * 0.5) % 1;
        if (pos > prog) continue;
        var at = pointAtLength(sub, pos * sub.total), a = at.angle, sz = 15;
        ctx.globalAlpha = 0.95; ctx.beginPath();
        ctx.moveTo(at.p[0] + Math.cos(a) * sz * 0.6, at.p[1] + Math.sin(a) * sz * 0.6);
        ctx.lineTo(at.p[0] - Math.cos(a - 0.45) * sz, at.p[1] - Math.sin(a - 0.45) * sz);
        ctx.lineTo(at.p[0] - Math.cos(a + 0.45) * sz, at.p[1] - Math.sin(a + 0.45) * sz);
        ctx.closePath(); ctx.fill();
      }
    });
    ctx.restore();
  }
  function drawTitle(ctx, title, subtitle) {
    ctx.save();
    ctx.fillStyle = '#fbfcfe'; ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    ctx.fillStyle = 'rgba(37,99,235,.06)';
    for (var x = 25; x < SCENE_W; x += 50) for (var y = 110; y < SCENE_H; y += 50) { ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.direction = /[؀-ۿ]/.test(title || '') ? 'rtl' : 'ltr';
    ctx.font = '800 37px system-ui, "Segoe UI", Tahoma, sans-serif'; ctx.fillStyle = '#1e3a5f';
    ctx.fillText(String(title || ''), SCENE_W / 2, 36);
    if (subtitle) { ctx.font = '600 19px system-ui, "Segoe UI", Tahoma, sans-serif'; ctx.fillStyle = '#64748b'; ctx.fillText(String(subtitle), SCENE_W / 2, 66); }
    ctx.fillStyle = '#2563eb'; ctx.beginPath(); ctx.roundRect(SCENE_W / 2 - 60, TITLE_BAND - 6, 120, 4, 2); ctx.fill();
    ctx.restore();
  }
  function renderScene(ctx, scene, progressOrState, opts) {
    opts = opts || {};
    var tpl = getTemplate(scene.templateId); if (!tpl) { drawTitle(ctx, scene.title || '', ''); return; }
    var state = (progressOrState && typeof progressOrState === 'object') ? progressOrState : sceneState(scene, clamp(Number(progressOrState) || 0, 0, 1));
    var time = opts.time || 0, lang = opts.lang || 'ar';
    drawTitle(ctx, scene.title || tpl.nameAr, opts.subtitle || (lang === 'ar' ? tpl.nameEn : tpl.nameAr));

    var parts = visiblePartsOf(scene);
    var labelIds = scene.labels && scene.labels.length ? scene.labels : parts.map(function (p) { return p.id; });
    var labelParts = labelIds.map(function (id) { return templatePart(tpl, id); }).filter(Boolean);
    var ob = tpl.organBox;
    var hasLeft = labelParts.some(function (p) { return (p.side || (p.anchor.x <= ob.x + ob.w / 2 ? 'left' : 'right')) === 'left'; });
    var hasRight = labelParts.some(function (p) { return (p.side || (p.anchor.x <= ob.x + ob.w / 2 ? 'left' : 'right')) === 'right'; });
    var rect = { x: hasLeft ? 242 : 40, y: TITLE_BAND + 12, w: SCENE_W - (hasLeft ? 242 : 40) - (hasRight ? 242 : 40), h: SCENE_H - TITLE_BAND - 24 };
    var scale = Math.min(rect.w / ob.w, rect.h / ob.h);
    var ox = rect.x + (rect.w - ob.w * scale) / 2 - ob.x * scale;
    var oy = rect.y + (rect.h - ob.h * scale) / 2 - ob.y * scale;
    function tx(p) { return { x: p.x * scale + ox, y: p.y * scale + oy }; }
    var screenBox = { x: ob.x * scale + ox, y: ob.y * scale + oy, w: ob.w * scale, h: ob.h * scale };
    var screenParts = labelParts.map(function (p) {
      var q = Object.assign({}, p); q.anchor = tx(p.anchor);
      var cl = scene.customLabels && scene.customLabels[p.id];
      if (cl) q.label = (lang === 'ar' ? (cl.ar || cl.en) : (cl.en || cl.ar)) || q.label;
      return q;
    });
    var measure = function (text, fs) {
      try { ctx.font = '700 ' + fs + 'px system-ui, "Segoe UI", Tahoma, sans-serif'; return ctx.measureText(text).width; } catch (e) { return defaultMeasure(text, fs); }
    };
    var placements = layoutLabels(screenParts, { width: SCENE_W, height: SCENE_H, titleBand: TITLE_BAND, organBox: screenBox, measure: measure, lang: lang, fontSize: 25 });
    var placeById = {}; placements.forEach(function (pl) { placeById[pl.id] = pl; });

    ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale);
    var sorted = parts.slice().sort(function (a, b) { return (a.layer === 'inset' ? 1 : 0) - (b.layer === 'inset' ? 1 : 0) || a.order - b.order; });
    sorted.forEach(function (part) {
      var p = state.partProgress[part.id] || 0; if (p <= 0) return;
      var outlineP = clamp(p / 0.72, 0, 1), fillP = clamp((p - 0.5) / 0.5, 0, 1);
      var isActive = state.activeParts && state.activeParts.indexOf(part.id) >= 0;
      part.paths.forEach(function (d, di) {
        var s = samplePath(d);
        s.subpaths.forEach(function (sub, si) {
          if (part.fill && sub.closed) fillSub(ctx, sub, fillP * 0.92, part.fill);
          var bw = (part.strokeWidth || 4.5) / scale * 0.9 + (part.strokeWidth || 4.5) * 0.1;
          if (part.inner) { // tube: outer then inner lighter core
            strokePartial(ctx, sub, outlineP, bw, part.stroke, part.id + di + si, 1);
            strokePartial(ctx, sub, outlineP, bw * 0.58, part.inner, part.id + di + si, 1);
          } else {
            if (isActive) { ctx.save(); ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 16 / scale; strokePartial(ctx, sub, outlineP, bw * 1.25, '#f59e0b', part.id + di + si, 0.55 + 0.25 * Math.sin(time / 180)); ctx.restore(); }
            strokePartial(ctx, sub, outlineP, bw, part.stroke, part.id + di + si, 1);
          }
        });
      });
    });
    (scene.flows || []).forEach(function (fid) {
      var flow = null; tpl.flows.forEach(function (f) { if (f.id === fid) flow = f; });
      if (flow) drawFlow(ctx, flow, state.flowProgress[fid] || 0, time);
    });
    ctx.restore();

    // labels (screen space)
    placements.forEach(function (pl) {
      var p = state.partProgress[pl.id] || 0;
      var alpha = clamp((p - 0.55) / 0.45, 0, 1); if (alpha <= 0) return;
      var isActive = state.activeParts && state.activeParts.indexOf(pl.id) >= 0;
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.strokeStyle = isActive ? '#d97706' : '#64748b'; ctx.lineWidth = isActive ? 2.6 : 1.8;
      ctx.beginPath(); ctx.moveTo(pl.leader.x1, pl.leader.y1); ctx.quadraticCurveTo(pl.leader.cx, pl.leader.cy, pl.leader.x2, pl.leader.y2); ctx.stroke();
      ctx.fillStyle = isActive ? '#d97706' : '#64748b'; ctx.beginPath(); ctx.arc(pl.leader.x2, pl.leader.y2, 4.5, 0, 7); ctx.fill();
      ctx.fillStyle = isActive ? '#fff7ed' : 'rgba(255,255,255,.92)';
      ctx.strokeStyle = isActive ? '#d97706' : '#cbd5e1'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(pl.x, pl.y, pl.w, pl.h, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e293b'; ctx.font = '700 ' + pl.fontSize + 'px system-ui, "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.direction = /[؀-ۿ]/.test(pl.text) ? 'rtl' : 'ltr';
      var lh = pl.fontSize * 1.38, y0 = pl.y + pl.h / 2 - (pl.lines.length - 1) * lh / 2;
      pl.lines.forEach(function (ln, i) { ctx.fillText(ln, pl.x + pl.w / 2, y0 + i * lh); });
      ctx.restore();
    });
  }

  // ---------------- lesson schema v2 validation (pure) ----------------
  var PRIMITIVE_KINDS = ['rect', 'circle', 'ellipse', 'rectangle', 'box', 'square'];
  function scanPrimitives(node, path, errors) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(function (v, i) { scanPrimitives(v, path + '[' + i + ']', errors); }); return; }
    var kind = node.k || node.kind || node.type || node.shape;
    if (kind && PRIMITIVE_KINDS.indexOf(String(kind).toLowerCase()) >= 0) errors.push('primitive organ shape "' + kind + '" at ' + path + ' — organs must use anatomy templates');
    if (node.els || node.elements) errors.push('raw drawing elements at ' + path + ' — schema v2 scenes must reference template parts, not primitives');
    Object.keys(node).forEach(function (k) { scanPrimitives(node[k], path + '.' + k, errors); });
  }
  function validateLessonV2(lesson) {
    var errors = [];
    if (!lesson || typeof lesson !== 'object') return { ok: false, errors: ['lesson is not an object'] };
    if (lesson.schemaVersion !== 2) errors.push('schemaVersion must be 2');
    var title = typeof lesson.title === 'string' ? lesson.title : (lesson.title && (lesson.title.ar || lesson.title.en));
    if (!title || !String(title).trim()) errors.push('missing lesson title');
    if (!Array.isArray(lesson.scenes) || !lesson.scenes.length) errors.push('lesson has no scenes');
    scanPrimitives(lesson, 'lesson', errors);
    (lesson.scenes || []).forEach(function (scene, si) {
      var at = 'scene ' + (si + 1);
      var tpl = getTemplate(scene && scene.templateId);
      if (!tpl) { errors.push(at + ': unknown templateId "' + (scene && scene.templateId) + '"'); return; }
      var narration = typeof scene.narration === 'string' ? scene.narration : (scene.narration && (scene.narration.ar || scene.narration.en));
      if (!narration || !String(narration).trim()) errors.push(at + ': missing narration');
      if (scene.narrationEn != null && typeof scene.narrationEn !== 'string') errors.push(at + ': narrationEn must be a string');
      if (scene.sentenceStepsEn != null && !Array.isArray(scene.sentenceStepsEn)) errors.push(at + ': sentenceStepsEn must be an array');
      var validIds = {}; tpl.parts.forEach(function (p) { validIds[p.id] = true; });
      var validFlows = {}; tpl.flows.forEach(function (f) { validFlows[f.id] = true; });
      (scene.visibleParts || []).forEach(function (id) { if (!validIds[id]) errors.push(at + ': unknown part id "' + id + '" for template ' + tpl.id); });
      (scene.labels || []).forEach(function (id) { if (!validIds[id]) errors.push(at + ': unknown label part id "' + id + '"'); });
      (scene.flows || []).forEach(function (id) { if (!validFlows[id]) errors.push(at + ': unknown flow id "' + id + '"'); });
      if (scene.customLabels != null) {
        if (typeof scene.customLabels !== 'object' || Array.isArray(scene.customLabels)) errors.push(at + ': customLabels must be an object');
        else Object.keys(scene.customLabels).forEach(function (id) {
          if (!validIds[id]) { errors.push(at + ': customLabels for unknown part id "' + id + '"'); return; }
          var cl = scene.customLabels[id] || {};
          var txt = String(cl.ar || cl.en || '').trim();
          if (!txt) errors.push(at + ': custom label for "' + id + '" is empty');
          if (txt.length > 60) errors.push(at + ': custom label for "' + id + '" is too long');
        });
      }
      (scene.sentenceSteps || []).forEach(function (st, i) {
        if (!st || !String(st.text || '').trim()) errors.push(at + ' sentence ' + (i + 1) + ': missing text');
        (st.parts || []).forEach(function (id) { if (!validIds[id]) errors.push(at + ' sentence ' + (i + 1) + ': unknown part id "' + id + '"'); });
        (st.flows || []).forEach(function (id) { if (!validFlows[id]) errors.push(at + ' sentence ' + (i + 1) + ': unknown flow id "' + id + '"'); });
      });
      var labelParts = (scene.labels || []).map(function (id) { return templatePart(tpl, id); }).filter(Boolean).map(function (p) {
        var cl = scene.customLabels && scene.customLabels[p.id];
        return cl ? Object.assign({}, p, { label: cl.ar || cl.en }) : p;
      });
      if (labelParts.length) {
        var cap = labelCapacity(labelParts, { organBox: tpl.organBox });
        if (!cap.fits) errors.push(at + ': label count ' + labelParts.length + ' exceeds solver capacity (overflow: ' + cap.overflow.join(', ') + ')');
      }
      (scene.quiz || []).forEach(function (q, qi) { validateQuizItem(q, at + ' quiz ' + (qi + 1), errors); });
    });
    (lesson.quiz || []).forEach(function (q, qi) { validateQuizItem(q, 'quiz ' + (qi + 1), errors); });
    return { ok: errors.length === 0, errors: errors };
  }
  function validateQuizItem(q, at, errors) {
    if (!q || !String(q.q || '').trim()) { errors.push(at + ': missing question text'); return; }
    var opts = Array.isArray(q.options) ? q.options.filter(function (o) { return String(o || '').trim(); }) : [];
    if (opts.length < 2) errors.push(at + ': needs at least 2 options');
    var ans = Number(q.answer);
    if (!Number.isInteger(ans) || ans < 0 || ans >= opts.length) errors.push(at + ': answer index ' + q.answer + ' is not a valid option');
  }
  // ---- tolerant id resolution: real model output often varies case, spacing or wording.
  // Repair instead of rejecting the whole lesson (owner bug report 2026-12-19: Gemini lessons failed).
  function normIdKey(v) {
    return String(v == null ? '' : v).toLowerCase().replace(/[\u064B-\u065F\u0670]/g, '').replace(/[^a-z0-9\u0600-\u06FF]+/g, '');
  }
  var TEMPLATE_ALIASES = {
    'heartanatomy': 'heart', 'cardiac': 'heart', 'cardiovascular': 'heart', 'kidneys': 'kidney', 'renal': 'kidney',
    'lung': 'lungs', 'respiratory': 'lungs', 'digestive': 'gi', 'gastrointestinal': 'gi', 'gut': 'gi', 'hepatic': 'liver',
    'nervous': 'brain', 'nervoussystem': 'brain', 'neuron': 'action-potential', 'bacteria': 'bacterium', 'bacterial': 'bacterium',
    'viruses': 'virus', 'viral': 'virus', 'antibiotics': 'antibiotic-sites', 'joints': 'joint-types', 'bones': 'long-bone',
    'bone': 'long-bone', 'skeleton': 'skeleton-regions', 'muscles': 'muscle-structure', 'muscle': 'muscle-structure',
    'sarcomere': 'contraction', 'plexus': 'brachial-plexus', 'fractures': 'fracture', 'gramstain': 'gram', 'spores': 'spore',
    'receptor': 'pharma-receptor', 'dose': 'dose-response', 'feedback': 'feedback-loop', 'vertebral': 'spine',
    'generic': 'diagram', 'flow': 'diagram', 'mindmap': 'diagram', 'concept': 'diagram', 'flowchart': 'diagram'
  };
  function resolveTemplateId(id) {
    if (getTemplate(id)) return id;
    var key = normIdKey(id);
    if (!key) return null;
    var ids = Object.keys(TEMPLATES);
    for (var i = 0; i < ids.length; i++) if (normIdKey(ids[i]) === key) return ids[i];
    if (TEMPLATE_ALIASES[key]) return TEMPLATE_ALIASES[key];
    for (var j = 0; j < ids.length; j++) { var k = normIdKey(ids[j]); if (key.indexOf(k) === 0 || k.indexOf(key) === 0) return ids[j]; }
    for (var m = 0; m < ids.length; m++) { var k2 = normIdKey(ids[m]); if (key.indexOf(k2) >= 0 || k2.indexOf(key) >= 0) return ids[m]; }
    // Arabic template names (models sometimes answer with the Arabic name)
    for (var n = 0; n < ids.length; n++) { var t = TEMPLATES[ids[n]]; if (normIdKey(t.nameAr) === key || normIdKey(t.nameEn) === key) return ids[n]; }
    return null;
  }
  function resolvePartId(tpl, id) {
    if (!tpl) return null;
    var raw = (id && typeof id === 'object') ? (id.id || id.partId || id.name || '') : id;
    if (templatePart(tpl, raw)) return raw;
    var key = normIdKey(raw);
    if (!key) return null;
    for (var i = 0; i < tpl.parts.length; i++) {
      var p = tpl.parts[i];
      if (normIdKey(p.id) === key || normIdKey(p.nameEn) === key || normIdKey(p.nameAr) === key) return p.id;
    }
    for (var j = 0; j < tpl.parts.length; j++) {
      var q = tpl.parts[j];
      if (normIdKey(q.nameEn).indexOf(key) >= 0 || key.indexOf(normIdKey(q.id)) >= 0) return q.id;
    }
    return null;
  }
  function resolveFlowId(tpl, id) {
    if (!tpl) return null;
    var raw = (id && typeof id === 'object') ? (id.id || '') : id;
    if (tpl.flows.some(function (f) { return f.id === raw; })) return raw;
    var key = normIdKey(raw);
    if (!key) return null;
    for (var i = 0; i < tpl.flows.length; i++) {
      var f = tpl.flows[i];
      if (normIdKey(f.id) === key || normIdKey(f.nameEn) === key || normIdKey(f.nameAr) === key) return f.id;
    }
    return tpl.flows.length === 1 ? tpl.flows[0].id : null;
  }
  function resolveIdList(tpl, list, resolver) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (id) {
      var r = resolver(tpl, id);
      if (r && !seen[r]) { seen[r] = 1; out.push(r); }
    });
    return out;
  }
  function normalizeLessonV2(raw) {
    var L = (raw && typeof raw === 'object') ? raw : {};
    var title = typeof L.title === 'string' ? L.title : ((L.title && (L.title.ar || L.title.en)) || 'درس سبورة');
    var scenes = (Array.isArray(L.scenes) ? L.scenes : []).slice(0, 8).map(function (s, si) {
      var tplId = resolveTemplateId(s && (s.templateId || s.template || s.type));
      var tpl = tplId ? getTemplate(tplId) : null;
      var narration = typeof (s && s.narration) === 'string' ? s.narration : ((s && s.narration && (s.narration.ar || s.narration.en)) || '');
      var narrationEn = typeof (s && s.narrationEn) === 'string' ? s.narrationEn : ((s && s.narration && s.narration.en) || '');
      var rawStepsEn = Array.isArray(s && s.sentenceStepsEn) ? s.sentenceStepsEn : (Array.isArray(s && s.stepsEn) ? s.stepsEn : []);
      var rawSteps = Array.isArray(s && s.sentenceSteps) ? s.sentenceSteps : (Array.isArray(s && s.steps) ? s.steps : []);
      if (!String(narration).trim()) {
        // models sometimes put the spoken text only in sentenceSteps: rebuild narration from them
        narration = rawSteps.map(function (st) { return String((st && (st.text || st.narration)) || '').trim(); }).filter(Boolean).join(' ');
      }
      if (!tpl) {
        // unresolvable template: keep the teaching content as a labelled concept diagram instead of failing the lesson
        if (!String(narration).trim()) return null;
        tplId = 'diagram'; tpl = getTemplate('diagram');
        var names = (Array.isArray(s && s.visibleParts) ? s.visibleParts : []).map(function (x) { return String((x && x.label) || x || '').trim(); }).filter(Boolean).slice(0, 6);
        if (!names.length) names = [String((s && s.title) || 'مفهوم')];
        var cl = {};
        names.forEach(function (nm, i) { cl['node-' + (i + 1)] = { ar: nm.slice(0, 60), en: '' }; });
        s = Object.assign({}, s, { customLabels: cl });
        var visD = names.map(function (_, i) { return 'node-' + (i + 1); });
        return {
          title: String((s && s.title) || ('المشهد ' + (si + 1))).slice(0, 90),
          templateId: 'diagram', view: 'anterior',
          visibleParts: visD, labels: visD.slice(0, 6), flows: [],
          narration: String(narration).slice(0, 1600), narrationEn: String(narrationEn).slice(0, 1600), customLabels: cl,
          sentenceSteps: splitSentences(narration).map(function (text, i) { return { text: text, parts: visD.slice(i, i + 1), flows: [] }; }),
          sentenceStepsEn: splitSentences(narrationEn).map(function (text, i) { return { text: text, parts: visD.slice(i, i + 1), flows: [] }; }),
          quiz: Array.isArray(s && s.quiz) ? s.quiz : []
        };
      }
      var visible = resolveIdList(tpl, (s && (s.visibleParts || s.parts || s.visible)), resolvePartId);
      if (!visible.length) visible = tpl.parts.map(function (p) { return p.id; });
      var labels = resolveIdList(tpl, (s && s.labels), resolvePartId);
      if (!labels.length) labels = visible.slice(0, 7);
      labels = labels.filter(function (id) { return visible.indexOf(id) >= 0; }).slice(0, 7);
      // trim labels until the layout solver fits them (capacity depends on the template geometry)
      while (labels.length > 1) {
        var lp = labels.map(function (id) { return templatePart(tpl, id); }).filter(Boolean);
        if (labelCapacity(lp, { organBox: tpl.organBox }).fits) break;
        labels.pop();
      }
      var flows = resolveIdList(tpl, (s && s.flows), resolveFlowId);
      var steps = rawSteps.filter(function (st) { return st && String(st.text || st.narration || '').trim(); }).map(function (st) { return { text: st.text || st.narration, parts: st.parts, flows: st.flows }; });
      if (!String(narration).trim() && !steps.length) return null;
      if (!steps.length) {
        var sentences = splitSentences(narration);
        steps = sentences.map(function (text, i) {
          var per = Math.ceil(visible.length / Math.max(1, sentences.length));
          return { text: text, parts: visible.slice(i * per, (i + 1) * per), flows: i === sentences.length - 1 ? flows : [] };
        });
      }
      var stepsEn = rawStepsEn.filter(function (st) { return st && String(st.text || st.narration || '').trim(); }).map(function (st, i) { return { text: String(st.text || st.narration).slice(0, 400), parts: resolveIdList(tpl, st.parts || (steps[i] && steps[i].parts), resolvePartId), flows: resolveIdList(tpl, st.flows, resolveFlowId) }; });
      if (!stepsEn.length && String(narrationEn).trim()) {
        stepsEn = splitSentences(narrationEn).map(function (text, i) { return { text: text, parts: steps[i] ? steps[i].parts : visible.slice(0, 1), flows: [] }; });
      }
      return {
        title: String((s && s.title) || ('المشهد ' + (si + 1))).slice(0, 90),
        templateId: tplId, view: (s && s.view) || (tpl && tpl.view) || 'anterior',
        visibleParts: visible, labels: labels, flows: flows,
        narration: String(narration).slice(0, 1600), narrationEn: String(narrationEn).slice(0, 1600),
        sentenceStepsEn: stepsEn,
        customLabels: (s && s.customLabels && typeof s.customLabels === 'object' && !Array.isArray(s.customLabels))
          ? Object.fromEntries(Object.entries(s.customLabels).map(function (kv) { var rid = resolvePartId(tpl, kv[0]); return rid ? [rid, { ar: String((kv[1] || {}).ar || (typeof kv[1] === 'string' ? kv[1] : '')).slice(0, 60), en: String((kv[1] || {}).en || '').slice(0, 60) }] : null; }).filter(Boolean))
          : undefined,
        sentenceSteps: steps.map(function (st) { return { text: String(st.text).slice(0, 400), parts: resolveIdList(tpl, st.parts, resolvePartId), flows: resolveIdList(tpl, st.flows, resolveFlowId) }; }),
        quiz: Array.isArray(s && s.quiz) ? s.quiz : []
      };
    }).filter(Boolean);
    var quiz = (Array.isArray(L.quiz) ? L.quiz : []).slice(0, 6).map(function (q) {
      var options = (Array.isArray(q && q.options) ? q.options : []).map(function (o) { return String(o || '').trim().slice(0, 160); }).filter(Boolean).slice(0, 5);
      if (!q || !String(q.q || '').trim() || options.length < 2) return null;
      return { q: String(q.q).slice(0, 300), options: options, answer: Math.min(options.length - 1, Math.max(0, Math.floor(Number(q.answer) || 0))), explain: String(q.explain || '').slice(0, 300) };
    }).filter(Boolean);
    return {
      schemaVersion: 2, title: String(title).slice(0, 120), subject: String(L.subject || 'anatomy').slice(0, 60),
      scenes: scenes, quiz: quiz,
      sources: Array.isArray(L.sources) && L.sources.length ? L.sources : [SOURCE_NOTE],
      reviewStatus: L.reviewStatus || 'pending'
    };
  }

  // ---------------- reference lessons ----------------
  function scene(title, templateId, visibleParts, labels, flows, steps) {
    return {
      title: title, templateId: templateId, view: (getTemplate(templateId) || {}).view || 'anterior',
      visibleParts: visibleParts, labels: labels, flows: flows,
      narration: steps.map(function (s) { return s.text; }).join(' '),
      sentenceSteps: steps, quiz: []
    };
  }
  function st(text, parts, flows) { return { text: text, parts: parts || [], flows: flows || [] }; }

  var REFERENCE_LESSONS = [
    {
      id: 'ref-heart', schemaVersion: 2, title: 'القلب والدورة الدموية', subject: 'anatomy', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
      scenes: [
        scene('القلب: مضخة الجسم', 'heart', ['outline', 'svc', 'ivc', 'aorta', 'pulmonary-trunk', 'pulmonary-veins', 'apex'], ['svc', 'aorta', 'pulmonary-trunk', 'pulmonary-veins', 'ivc', 'apex'], [], [
          st('القلب عضلة مجوفة قوية تعمل كمضخة لا تتوقف، وحجمه قريب من حجم قبضة اليد.', ['outline']),
          st('يستقبل القلب الدم من الجسم عبر الوريدين الأجوفين العلوي والسفلي.', ['svc', 'ivc']),
          st('ثم يضخ الدم إلى الرئتين عبر الشريان الرئوي، وإلى كل الجسم عبر الشريان الأورطي.', ['pulmonary-trunk', 'aorta']),
          st('ويعود الدم المؤكسج من الرئتين إلى القلب عبر الأوردة الرئوية، وتتجه قمة القلب إلى الأسفل واليسار.', ['pulmonary-veins', 'apex'])
        ]),
        scene('حجرات القلب الأربع', 'heart', ['outline', 'ra', 'la', 'rv', 'lv', 'septum', 'lv-wall', 'tricuspid', 'mitral', 'pulmonary-valve', 'aortic-valve'], ['ra', 'la', 'rv', 'lv', 'septum', 'tricuspid', 'mitral'], [], [
          st('يتكون القلب من أربع حجرات: أذينين في الأعلى يستقبلان الدم، وبطينين في الأسفل يضخان الدم.', ['ra', 'la']),
          st('الأذين الأيمن يستقبل الدم غير المؤكسج من الجسم، والأذين الأيسر يستقبل الدم المؤكسج من الرئتين.', ['rv', 'lv']),
          st('يفصل الحاجز بين الجانبين الأيمن والأيسر فلا يختلط الدم المؤكسج بغير المؤكسج.', ['septum']),
          st('بين الأذين والبطين صمامات تمنع رجوع الدم: ثلاثي الشرفات في اليمين والتاجي في اليسار، وجدار البطين الأيسر هو الأسمك لأنه يضخ للجسم كله.', ['tricuspid', 'mitral', 'lv-wall'])
        ]),
        scene('الدورة الصغرى: إلى الرئتين', 'heart', ['outline', 'svc', 'ivc', 'ra', 'rv', 'tricuspid', 'pulmonary-valve', 'pulmonary-trunk', 'pulmonary-veins', 'la', 'lv', 'septum', 'aorta'], ['svc', 'ra', 'rv', 'pulmonary-trunk', 'pulmonary-veins', 'la'], ['flow-deoxy'], [
          st('تبدأ الدورة الصغرى عندما يصل الدم غير المؤكسج من الجسم إلى الأذين الأيمن عبر الوريدين الأجوفين.', ['svc', 'ivc', 'ra']),
          st('ينقبض الأذين الأيمن فيدفع الدم عبر الصمام ثلاثي الشرفات إلى البطين الأيمن.', ['tricuspid', 'rv'], ['flow-deoxy']),
          st('ثم ينقبض البطين الأيمن فيضخ الدم عبر الصمام الرئوي إلى الشريان الرئوي المتجه إلى الرئتين.', ['pulmonary-valve', 'pulmonary-trunk']),
          st('في الرئتين يأخذ الدم الأكسجين ويطرح ثاني أكسيد الكربون، ثم يعود عبر الأوردة الرئوية إلى الأذين الأيسر.', ['pulmonary-veins', 'la'])
        ]),
        scene('الدورة الكبرى: إلى الجسم', 'heart', ['outline', 'la', 'lv', 'mitral', 'aortic-valve', 'aorta', 'lv-wall', 'ra', 'rv', 'septum', 'svc', 'ivc', 'pulmonary-trunk', 'pulmonary-veins'], ['la', 'lv', 'mitral', 'aorta', 'lv-wall'], ['flow-oxy'], [
          st('في الدورة الكبرى ينتقل الدم المؤكسج من الأذين الأيسر عبر الصمام التاجي إلى البطين الأيسر.', ['la', 'mitral', 'lv'], ['flow-oxy']),
          st('ينقبض البطين الأيسر بقوة فيدفع الدم عبر الصمام الأورطي إلى الشريان الأورطي.', ['aortic-valve', 'aorta', 'lv-wall']),
          st('يتفرع الأورطي ليوزع الدم المؤكسج والغذاء على كل خلايا الجسم.', ['aorta']),
          st('ثم يعود الدم غير المؤكسج عبر الأوردة إلى الأذين الأيمن، وتبدأ الرحلة من جديد.', ['svc', 'ivc', 'ra'])
        ])
      ],
      quiz: [
        { q: 'أي حجرة تستقبل الدم المؤكسج القادم من الرئتين؟', options: ['الأذين الأيمن', 'الأذين الأيسر', 'البطين الأيمن', 'البطين الأيسر'], answer: 1, explain: 'الأوردة الرئوية تصب في الأذين الأيسر.' },
        { q: 'ما ترتيب مرور الدم غير المؤكسج داخل القلب؟', options: ['أذين أيسر ثم بطين أيسر', 'بطين أيمن ثم أذين أيمن', 'أذين أيمن ثم بطين أيمن ثم الشريان الرئوي', 'الأورطي ثم الأذين الأيمن'], answer: 2, explain: 'الدم يصل الأذين الأيمن، يمر للبطين الأيمن، ثم يضخ إلى الشريان الرئوي.' },
        { q: 'لماذا جدار البطين الأيسر هو الأسمك؟', options: ['لأنه يستقبل الدم من الرئتين', 'لأنه يضخ الدم إلى الجسم كله بضغط عالٍ', 'لأنه يحتوي صمامات أكثر', 'لأنه أكبر الحجرات حجمًا دائمًا'], answer: 1, explain: 'البطين الأيسر يضخ ضد مقاومة الدورة الكبرى كلها.' },
        { q: 'ما وظيفة الصمام التاجي؟', options: ['ضخ الدم إلى الرئتين', 'منع رجوع الدم من البطين الأيسر إلى الأذين الأيسر', 'تنقية الدم', 'صنع خلايا الدم'], answer: 1, explain: 'الصمام التاجي يسمح بالمرور من الأذين الأيسر إلى البطين الأيسر ويمنع الرجوع.' }
      ]
    },
    {
      id: 'ref-nervous', schemaVersion: 2, title: 'الجهاز العصبي', subject: 'anatomy', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
      scenes: [
        scene('أجزاء الجهاز العصبي المركزي', 'brain', ['cerebrum', 'gyri', 'cerebellum', 'midbrain', 'pons', 'medulla', 'spinal-cord'], ['cerebrum', 'cerebellum', 'pons', 'medulla', 'spinal-cord'], [], [
          st('يتكون الجهاز العصبي المركزي من الدماغ والحبل الشوكي، وهو مركز التحكم في الجسم كله.', ['cerebrum', 'gyri']),
          st('المخ هو الجزء الأكبر، وتحته في الخلف يقع المخيخ المسؤول عن التوازن وتنسيق الحركة.', ['cerebellum']),
          st('يربط جذع الدماغ المخ بالحبل الشوكي، ويتكون من الدماغ المتوسط والجسر والنخاع المستطيل.', ['midbrain', 'pons', 'medulla']),
          st('يمتد الحبل الشوكي داخل العمود الفقري وينقل الإشارات بين الدماغ وبقية الجسم.', ['spinal-cord'])
        ]),
        scene('فصوص المخ والتلافيف', 'brain', ['cerebrum', 'frontal-lobe', 'parietal-lobe', 'temporal-lobe', 'occipital-lobe', 'gyri'], ['frontal-lobe', 'parietal-lobe', 'temporal-lobe', 'occipital-lobe', 'gyri'], [], [
          st('سطح المخ مليء بثنيات تسمى التلافيف، وهي تزيد مساحة القشرة المسؤولة عن التفكير والذاكرة.', ['gyri']),
          st('الفص الجبهي في الأمام مسؤول عن الحركة الإرادية واتخاذ القرار والشخصية.', ['frontal-lobe']),
          st('الفص الجداري يستقبل الإحساس باللمس والحرارة والألم من الجسم.', ['parietal-lobe']),
          st('الفص الصدغي يعالج السمع واللغة، والفص القذالي في الخلف مسؤول عن الرؤية.', ['temporal-lobe', 'occipital-lobe'])
        ]),
        scene('جذع الدماغ والحبل الشوكي', 'brain', ['cerebrum', 'cerebellum', 'midbrain', 'pons', 'medulla', 'spinal-cord', 'cranial-nerve'], ['midbrain', 'pons', 'medulla', 'spinal-cord', 'cranial-nerve'], [], [
          st('الدماغ المتوسط ينظم منعكسات العين والسمع ويمرر الإشارات بين المخ وبقية الجذع.', ['midbrain']),
          st('الجسر يصل المخ بالمخيخ ويساعد في تنظيم التنفس.', ['pons']),
          st('النخاع المستطيل يتحكم في وظائف حيوية مثل نبض القلب وضغط الدم والتنفس.', ['medulla']),
          st('تخرج الأعصاب القحفية من جذع الدماغ إلى الرأس، بينما يكمل الحبل الشوكي الطريق إلى الجسم.', ['cranial-nerve', 'spinal-cord'])
        ]),
        scene('رحلة الإشارة العصبية', 'brain', ['cerebrum', 'gyri', 'cerebellum', 'midbrain', 'pons', 'medulla', 'spinal-cord', 'peripheral-nerves'], ['cerebrum', 'spinal-cord', 'peripheral-nerves'], ['flow-nerve', 'flow-sensory'], [
          st('عندما تقرر تحريك يدك، تنطلق إشارة حركية من قشرة المخ.', ['cerebrum', 'gyri', 'cerebellum'], ['flow-nerve']),
          st('تسير الإشارة عبر جذع الدماغ ثم تنزل في الحبل الشوكي.', ['midbrain', 'pons', 'medulla', 'spinal-cord']),
          st('تخرج الإشارة عبر الأعصاب الطرفية لتصل إلى العضلة فتنقبض.', ['peripheral-nerves']),
          st('وفي الاتجاه العكسي تحمل الإشارات الحسية معلومات اللمس والألم من الجسم إلى المخ.', ['peripheral-nerves'], ['flow-sensory'])
        ])
      ],
      quiz: [
        { q: 'أي جزء مسؤول عن التوازن وتنسيق الحركة؟', options: ['المخيخ', 'الفص القذالي', 'النخاع المستطيل', 'الدماغ المتوسط'], answer: 0, explain: 'المخيخ ينسق الحركة ويحافظ على التوازن.' },
        { q: 'أين يقع مركز التحكم في نبض القلب والتنفس؟', options: ['الفص الجبهي', 'المخيخ', 'النخاع المستطيل', 'الفص الصدغي'], answer: 2, explain: 'النخاع المستطيل في جذع الدماغ ينظم الوظائف الحيوية.' },
        { q: 'ما مسار الإشارة الحركية من المخ إلى العضلة؟', options: ['عضلة ثم عصب ثم مخ', 'مخ ثم جذع دماغ ثم حبل شوكي ثم عصب طرفي ثم عضلة', 'حبل شوكي ثم مخ ثم عضلة', 'عصب قحفي ثم مخيخ ثم عضلة'], answer: 1, explain: 'الإشارة تنزل من القشرة عبر الجذع والحبل الشوكي إلى الأعصاب الطرفية.' },
        { q: 'أي فص مسؤول أساسًا عن الرؤية؟', options: ['الجبهي', 'الجداري', 'الصدغي', 'القذالي'], answer: 3, explain: 'الفص القذالي في مؤخرة المخ يعالج الرؤية.' }
      ]
    },
    {
      id: 'ref-kidney', schemaVersion: 2, title: 'الكلية والجهاز البولي', subject: 'anatomy', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
      scenes: [
        scene('تشريح الكلية', 'kidney', ['capsule', 'cortex', 'medulla', 'pelvis', 'ureter'], ['capsule', 'cortex', 'medulla', 'pelvis', 'ureter'], [], [
          st('الكلية عضو على شكل حبة الفول، يحيط بها غشاء ليفي يسمى المحفظة الكلوية.', ['capsule']),
          st('الطبقة الخارجية من نسيج الكلية تسمى القشرة، وفيها تبدأ عملية ترشيح الدم.', ['cortex']),
          st('في الداخل يقع النخاع الذي يحتوي أهرامات كلوية تتجه قممها نحو مركز الكلية.', ['medulla']),
          st('يتجمع البول في الحوض الكلوي ثم يخرج عبر الحالب إلى المثانة.', ['pelvis', 'ureter'])
        ]),
        scene('داخل الكلية: الأهرامات والكؤيسات', 'kidney', ['capsule', 'cortex', 'medulla', 'calyces', 'pelvis', 'renal-artery', 'renal-vein'], ['cortex', 'medulla', 'calyces', 'pelvis', 'renal-artery', 'renal-vein'], [], [
          st('يصل الدم إلى الكلية عبر الشريان الكلوي، ويخرج منها منقى عبر الوريد الكلوي.', ['renal-artery', 'renal-vein']),
          st('في القشرة والنخاع تعمل ملايين الوحدات الصغيرة على ترشيح الدم وإنتاج البول.', ['cortex', 'medulla']),
          st('يُفرغ البول من قمم الأهرامات إلى أكواب صغيرة تسمى الكؤيسات.', ['calyces']),
          st('تجتمع الكؤيسات لتصب في الحوض الكلوي، وهو بداية الحالب.', ['pelvis'])
        ]),
        scene('النفرون: وحدة الترشيح', 'kidney', ['capsule', 'cortex', 'nephron-inset', 'glomerulus', 'bowman', 'pct', 'loop-henle', 'dct', 'collecting-duct'], ['glomerulus', 'bowman', 'pct', 'loop-henle', 'dct', 'collecting-duct'], [], [
          st('النفرون هو وحدة الترشيح في الكلية، ويبدأ بكتلة شعيرات دموية تسمى الكبيبة.', ['nephron-inset', 'glomerulus']),
          st('تحيط بالكبيبة محفظة بومان التي تستقبل السائل المرشح من الدم.', ['bowman']),
          st('يمر السائل في الأنبوبة القريبة ثم ينزل في عروة هنلي ويصعد منها.', ['pct', 'loop-henle']),
          st('بعد الأنبوبة البعيدة يصل السائل إلى القناة الجامعة التي تصب في النهاية في الحوض الكلوي.', ['dct', 'collecting-duct'])
        ]),
        scene('رحلة البول من الدم إلى الحالب', 'kidney', ['capsule', 'cortex', 'medulla', 'calyces', 'pelvis', 'ureter', 'nephron-inset', 'glomerulus', 'collecting-duct'], ['cortex', 'calyces', 'pelvis', 'ureter'], ['flow-urine', 'flow-renal-blood'], [
          st('يدخل الدم الكلية عبر الشريان الكلوي ويتوزع على الكبيبات في القشرة.', ['cortex'], ['flow-renal-blood']),
          st('يُرشح السائل في النفرون، وتعيد الأنابيب امتصاص الماء والمواد النافعة إلى الدم.', ['glomerulus'], ['flow-urine']),
          st('ما تبقى هو البول، يمر عبر القنوات الجامعة إلى الكؤيسات ثم الحوض الكلوي.', ['collecting-duct', 'calyces', 'pelvis']),
          st('أخيرًا ينزل البول عبر الحالب إلى المثانة حيث يُخزن حتى الإخراج.', ['ureter'])
        ])
      ],
      quiz: [
        { q: 'ما وحدة الترشيح الوظيفية في الكلية؟', options: ['الكؤيس', 'النفرون', 'الحوض الكلوي', 'الحالب'], answer: 1, explain: 'النفرون هو الوحدة التي ترشح الدم وتنتج البول.' },
        { q: 'أين يبدأ ترشيح الدم داخل النفرون؟', options: ['عروة هنلي', 'القناة الجامعة', 'الكبيبة داخل محفظة بومان', 'الأنبوبة البعيدة'], answer: 2, explain: 'الترشيح يحدث في الكبيبة ويستقبل السائل في محفظة بومان.' },
        { q: 'ما الترتيب الصحيح لمسار البول؟', options: ['حوض كلوي ثم كؤيسات ثم حالب', 'كؤيسات ثم حوض كلوي ثم حالب ثم مثانة', 'حالب ثم كؤيسات ثم حوض', 'مثانة ثم حالب ثم كلية'], answer: 1, explain: 'البول يمر من الكؤيسات إلى الحوض الكلوي ثم الحالب إلى المثانة.' },
        { q: 'أي وعاء يحمل الدم إلى الكلية؟', options: ['الوريد الكلوي', 'الشريان الكلوي', 'الحالب', 'الوريد الأجوف'], answer: 1, explain: 'الشريان الكلوي يوصل الدم إلى الكلية للترشيح.' }
      ]
    },
    {
      id: 'ref-muscles', schemaVersion: 2, title: 'العضلات والعظام والمفاصل', subject: 'anatomy', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
      scenes: [
        scene('العظام التي تلتقي في مفصل الركبة', 'joint', ['femur', 'tibia', 'patella'], ['femur', 'tibia', 'patella'], [], [
          st('مفصل الركبة يربط عظم الفخذ في الأعلى بعظم الساق في الأسفل.', ['femur', 'tibia']),
          st('عظم الفخذ هو أطول عظام الجسم، وينتهي في الأسفل بلقمتين تستقران على الساق.', ['femur']),
          st('عظم الساق يحمل وزن الجسم وينقل الحمل إلى القدم.', ['tibia']),
          st('في مقدمة الركبة تقع الرضفة، وهي عظم صغير يحمي المفصل ويزيد قوة العضلة.', ['patella'])
        ]),
        scene('الغضاريف والأربطة', 'joint', ['femur', 'tibia', 'patella', 'cartilage', 'cruciate'], ['cartilage', 'cruciate', 'patella'], [], [
          st('تغطي الغضاريف نهايات العظام داخل المفصل لتقليل الاحتكاك وامتصاص الصدمات.', ['cartilage']),
          st('الأربطة الصليبية داخل الركبة تربط الفخذ بالساق وتمنع انزلاقهما عن بعضهما.', ['cruciate']),
          st('بدون الغضاريف والأربطة يصبح المفصل مؤلمًا وغير مستقر.', ['cartilage', 'cruciate']),
          st('تعمل الرضفة كبكرة توجه قوة العضلة الأمامية عبر المفصل.', ['patella'])
        ]),
        scene('العضلة والوتر', 'joint', ['femur', 'tibia', 'patella', 'quadriceps', 'tendon', 'hamstring', 'calf'], ['quadriceps', 'tendon', 'hamstring', 'calf'], [], [
          st('العضلة رباعية الرؤوس في مقدمة الفخذ هي العضلة الرئيسية لمد الركبة.', ['quadriceps']),
          st('ترتبط العضلة بالعظم عبر الوتر، وهو نسيج قوي ينقل قوة الانقباض.', ['tendon']),
          st('في الخلف تعمل العضلة الخلفية على ثني الركبة، فتعمل العضلتان كزوج متعاكس.', ['hamstring']),
          st('عضلة الساق في الأسفل تساعد على دفع الجسم أثناء المشي والجري.', ['calf'])
        ]),
        scene('آلية الانقباض والحركة', 'joint', ['femur', 'tibia', 'patella', 'quadriceps', 'tendon', 'hamstring'], ['quadriceps', 'tendon', 'tibia'], ['flow-contraction', 'flow-extension'], [
          st('عندما تصل إشارة عصبية إلى العضلة رباعية الرؤوس تنقبض أليافها وتقصر.', ['quadriceps'], ['flow-contraction']),
          st('يشد الوتر الرضفة وعظم الساق إلى الأمام بقوة الانقباض.', ['tendon', 'patella']),
          st('تتحرك الساق إلى الأمام فتمتد الركبة، كما يحدث عند ركل الكرة.', ['tibia'], ['flow-extension']),
          st('وعند انقباض العضلة الخلفية تنثني الركبة، وهكذا تتناوب العضلات لتحريك المفصل.', ['hamstring'])
        ])
      ],
      quiz: [
        { q: 'أي عظم يقع في مقدمة مفصل الركبة؟', options: ['الفخذ', 'الساق', 'الرضفة', 'الشظية'], answer: 2, explain: 'الرضفة عظم صغير في مقدمة الركبة داخل وتر العضلة الرباعية.' },
        { q: 'ما وظيفة الغضروف داخل المفصل؟', options: ['إنتاج الدم', 'تقليل الاحتكاك وامتصاص الصدمات', 'ربط العضلة بالعظم', 'تخزين الكالسيوم فقط'], answer: 1, explain: 'الغضروف يغطي نهايات العظام فيقلل الاحتكاك ويحمي المفصل.' },
        { q: 'كيف تنقل العضلة قوتها إلى العظم؟', options: ['عبر الأربطة الصليبية', 'عبر الوتر', 'عبر الغضروف', 'عبر الجلد'], answer: 1, explain: 'الوتر يربط العضلة بالعظم وينقل قوة الانقباض.' },
        { q: 'عند انقباض العضلة رباعية الرؤوس، ماذا يحدث للركبة؟', options: ['تنثني', 'تمتد', 'تدور', 'تثبت تمامًا'], answer: 1, explain: 'العضلة الرباعية تمد الركبة بشد الساق إلى الأمام.' }
      ]
    },
    {
      id: 'ref-digestive', schemaVersion: 2, title: 'الجهاز الهضمي', subject: 'anatomy', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
      scenes: [
        scene('بداية رحلة الطعام: المريء والمعدة', 'gi', ['esophagus', 'stomach'], ['esophagus', 'stomach'], [], [
          st('يبدأ الهضم في الفم، ثم يدفع البلع الطعام إلى المريء.', ['esophagus']),
          st('ينقل المريء الطعام بحركات عضلية إلى المعدة.', ['esophagus']),
          st('المعدة كيس عضلي على شكل حرف J يخلط الطعام بالعصارات الهاضمة.', ['stomach']),
          st('يتحول الطعام في المعدة إلى سائل يسمى الكيموس قبل مروره إلى الأمعاء.', ['stomach'])
        ]),
        scene('الكبد والمرارة والبنكرياس', 'gi', ['esophagus', 'stomach', 'liver', 'gallbladder', 'pancreas', 'duodenum'], ['liver', 'gallbladder', 'pancreas', 'duodenum'], ['flow-bile'], [
          st('الكبد أكبر عضو داخلي، ينتج العصارة الصفراوية وينقي الدم من السموم.', ['liver']),
          st('تخزن المرارة العصارة الصفراوية وتفرغها عند الحاجة لهضم الدهون.', ['gallbladder'], ['flow-bile']),
          st('البنكرياس يفرز إنزيمات هاضمة وهرمون الإنسولين المنظم لسكر الدم.', ['pancreas']),
          st('تصب هذه العصارات في الاثنا عشر، وهو أول جزء من الأمعاء الدقيقة.', ['duodenum'])
        ]),
        scene('الأمعاء الدقيقة والامتصاص', 'gi', ['stomach', 'duodenum', 'small-intestine', 'pancreas'], ['duodenum', 'small-intestine'], [], [
          st('يمر الكيموس من المعدة إلى الاثنا عشر حيث تختلط به عصارات الكبد والبنكرياس.', ['duodenum']),
          st('الأمعاء الدقيقة أنبوب طويل ملتف يصل طوله إلى نحو ستة أمتار.', ['small-intestine']),
          st('على جدرانها ملايين الزغابات التي تمتص الغذاء المهضوم إلى الدم.', ['small-intestine']),
          st('بهذا الامتصاص يحصل الجسم على الطاقة ومواد البناء من الطعام.', ['small-intestine'])
        ]),
        scene('القولون ونهاية الرحلة', 'gi', ['small-intestine', 'colon', 'rectum', 'liver', 'stomach', 'esophagus'], ['colon', 'rectum', 'small-intestine'], ['flow-food'], [
          st('ما تبقى من الطعام ينتقل من الأمعاء الدقيقة إلى الأمعاء الغليظة أو القولون.', ['colon'], ['flow-food']),
          st('القولون يحيط بالأمعاء الدقيقة كإطار، ويمتص الماء والأملاح من البقايا.', ['colon']),
          st('تتجمع الفضلات في المستقيم قبل إخراجها من الجسم.', ['rectum']),
          st('وهكذا تكتمل رحلة الطعام: مريء، معدة، أمعاء دقيقة للامتصاص، ثم قولون لامتصاص الماء.', ['esophagus', 'stomach'])
        ])
      ],
      quiz: [
        { q: 'أين يحدث معظم امتصاص الغذاء؟', options: ['المعدة', 'الأمعاء الدقيقة', 'القولون', 'المريء'], answer: 1, explain: 'الزغابات في الأمعاء الدقيقة تمتص الغذاء المهضوم إلى الدم.' },
        { q: 'ما العضو الذي ينتج العصارة الصفراوية؟', options: ['المرارة', 'البنكرياس', 'الكبد', 'المعدة'], answer: 2, explain: 'الكبد ينتج العصارة الصفراوية والمرارة تخزنها فقط.' },
        { q: 'ما الترتيب الصحيح لرحلة الطعام؟', options: ['معدة ثم مريء ثم قولون', 'مريء ثم معدة ثم أمعاء دقيقة ثم قولون', 'قولون ثم أمعاء دقيقة ثم معدة', 'أمعاء دقيقة ثم مريء ثم معدة'], answer: 1, explain: 'الطعام يمر بالمريء فالمعدة فالأمعاء الدقيقة فالقولون.' },
        { q: 'ما وظيفة القولون الرئيسية؟', options: ['هضم البروتين', 'امتصاص الماء والأملاح', 'إنتاج الإنسولين', 'خلط الطعام بالحمض'], answer: 1, explain: 'القولون يمتص الماء والأملاح ويكون الفضلات.' }
      ]
    }
  ];



  // ---- MSK-rich replacement of the muscles/bones overview + microbiology & MSK course lessons ----
  (function () {
    var muscles = REFERENCE_LESSONS.find(function (l) { return l.id === 'ref-muscles'; });
    if (muscles) {
      muscles.scenes = [
        scene('مناطق الهيكل العظمي', 'skeleton-regions', ['skull', 'vertebral-column', 'ribs', 'sternum', 'shoulder-girdle', 'arm-bones', 'pelvic-girdle', 'leg-bones'], ['skull', 'vertebral-column', 'ribs', 'arm-bones', 'pelvic-girdle', 'leg-bones'], [], [
          st('ينقسم الهيكل العظمي إلى هيكل محوري في المنتصف وهيكل طرفي في الأطراف.', ['skull', 'vertebral-column']),
          st('الهيكل المحوري يشمل الجمجمة والعمود الفقري والقفص الصدري وعظم القص، ويحمي الأعضاء الحيوية.', ['ribs', 'sternum']),
          st('الهيكل الطرفي يشمل حزام الكتف وعظام الذراعين في الأعلى.', ['shoulder-girdle', 'arm-bones']),
          st('وفي الأسفل يشمل حزام الحوض وعظام الساقين التي تحمل وزن الجسم وتمكننا من المشي.', ['pelvic-girdle', 'leg-bones'])
        ]),
        scene('أنواع المفاصل الزلالية', 'joint-types', ['ball-socket', 'hinge', 'pivot', 'synovial-cartilage', 'synovial-cavity', 'joint-capsule-t'], ['ball-socket', 'hinge', 'pivot', 'synovial-cartilage', 'joint-capsule-t'], ['flow-rotation'], [
          st('المفصل الكروي مثل مفصل الكتف يسمح بالحركة في كل الاتجاهات.', ['ball-socket'], ['flow-rotation']),
          st('المفصل الرزي مثل الكوع والركبة يسمح بالثني والمد فقط كحركة الباب.', ['hinge']),
          st('المفصل المحوري في الرقبة يسمح بتدوير الرأس يمينًا ويسارًا.', ['pivot']),
          st('تغطي الغضاريف نهايات العظام، وتحيط محفظة المفصل بتجويف زلالي يقلل الاحتكاك.', ['synovial-cartilage', 'synovial-cavity', 'joint-capsule-t'])
        ]),
        scene('تركيب العضلة الهيكلية', 'muscle-structure', ['muscle-belly', 'tendon-m', 'fascicle', 'muscle-fiber', 'myofibril', 'sarcomere', 'z-disc', 'actin', 'myosin'], ['muscle-belly', 'fascicle', 'muscle-fiber', 'sarcomere', 'actin', 'myosin'], ['flow-zoom'], [
          st('تتكون العضلة من حزم عضلية، وكل حزمة تضم أليافًا عضلية طويلة.', ['muscle-belly', 'fascicle'], ['flow-zoom']),
          st('داخل الليفة العضلية توجد لييفات عضلية مرتبة طوليًا.', ['muscle-fiber', 'myofibril']),
          st('الوحدة الوظيفية للانقباض هي الساركومير، المحصور بين قرصي Z.', ['sarcomere', 'z-disc']),
          st('داخل الساركومير خيوط رفيعة من الأكتين وخيوط سميكة من الميوسين تنزلق فوق بعضها.', ['actin', 'myosin'])
        ]),
        scene('كيف تنقبض العضلة؟', 'contraction', ['relaxed', 'calcium', 'cross-bridge', 'contracted', 'atp'], ['relaxed', 'calcium', 'cross-bridge', 'contracted', 'atp'], ['flow-sliding'], [
          st('في حالة الراحة تكون خيوط الأكتين والميوسين متباعدة والساركومير طويلًا.', ['relaxed']),
          st('عند وصول الإشارة العصبية تتحرر أيونات الكالسيوم داخل الليفة العضلية.', ['calcium']),
          st('يرتبط الميوسين بالأكتين مكونًا جسورًا عرضية تسحب خيوط الأكتين نحو المركز.', ['cross-bridge'], ['flow-sliding']),
          st('يقصر الساركومير وتنقبض العضلة، ثم تفك طاقة ATP الجسور فتعود العضلة للاسترخاء.', ['contracted', 'atp'])
        ])
      ];
      muscles.quiz = [
        { q: 'أي مما يلي ينتمي إلى الهيكل المحوري؟', options: ['عظم الفخذ', 'الجمجمة', 'عظم العضد', 'حزام الحوض'], answer: 1, explain: 'الجمجمة والعمود الفقري والقفص الصدري تكون الهيكل المحوري.' },
        { q: 'أي مفصل يسمح بالحركة في كل الاتجاهات؟', options: ['المفصل الرزي', 'المفصل المحوري', 'المفصل الكروي', 'المفصل الليفي'], answer: 2, explain: 'المفصل الكروي مثل الكتف يتحرك في كل الاتجاهات.' },
        { q: 'ما الوحدة الوظيفية لانقباض العضلة؟', options: ['الحزمة العضلية', 'الساركومير', 'الوتر', 'الليفة العصبية'], answer: 1, explain: 'الساركومير بين قرصي Z هو وحدة الانقباض.' },
        { q: 'ماذا يحدث عند انقباض العضلة؟', options: ['تطول خيوط الأكتين', 'تنزلق خيوط الأكتين نحو مركز الساركومير فيقصر', 'يختفي الميوسين', 'يتوقف الكالسيوم عن العمل'], answer: 1, explain: 'نظرية الخيوط المنزلقة: الأكتين ينزلق فوق الميوسين فيقصر الساركومير.' }
      ];
    }
    REFERENCE_LESSONS.push(
      {
        id: 'ref-bacteria', schemaVersion: 2, title: 'البكتيريا: التركيب والتصنيف', subject: 'microbiology', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
        scenes: [
          scene('تركيب الخلية البكتيرية', 'bacterium', ['capsule', 'cell-wall', 'membrane', 'cytoplasm', 'nucleoid', 'plasmid', 'ribosomes', 'flagella', 'pili'], ['capsule', 'cell-wall', 'membrane', 'nucleoid', 'plasmid', 'ribosomes', 'flagella'], ['flow-motion'], [
            st('البكتيريا كائن وحيد الخلية بدائي النواة، يحيط بها جدار خلوي وغشاء خلوي.', ['cell-wall', 'membrane']),
            st('بعض البكتيريا تحيط بها محفظة لزجة تحميها من الجفاف ومن خلايا المناعة.', ['capsule']),
            st('داخل السيتوبلازم توجد المادة الوراثية في منطقة تسمى النواة البدائية، إضافة إلى بلازميدات صغيرة تحمل جينات إضافية مثل مقاومة المضادات.', ['cytoplasm', 'nucleoid', 'plasmid']),
            st('تنتشر الريبوسومات لتصنيع البروتين، وتساعد الأسواط البكتيريا على الحركة بينما تساعد الأهداب على الالتصاق.', ['ribosomes', 'flagella', 'pili'], ['flow-motion'])
          ]),
          scene('موجبة وسالبة الغرام', 'gram', ['gram-pos-cell', 'thick-wall', 'gram-pos-membrane', 'gram-neg-cell', 'outer-membrane', 'thin-wall', 'periplasm', 'lps'], ['thick-wall', 'gram-pos-membrane', 'outer-membrane', 'thin-wall', 'lps'], ['flow-stain'], [
            st('تصبغ البكتيريا بصبغة غرام لتصنيفها حسب تركيب جدارها الخلوي.', ['gram-pos-cell', 'gram-neg-cell'], ['flow-stain']),
            st('البكتيريا موجبة الغرام لها جدار سميك من الببتيدوغليكان يحتفظ بالصبغة البنفسجية.', ['thick-wall', 'gram-pos-membrane']),
            st('البكتيريا سالبة الغرام جدارها رقيق، لكن لها غشاء خارجي إضافي وفراغ بيريبلازمي.', ['thin-wall', 'outer-membrane', 'periplasm']),
            st('يحتوي الغشاء الخارجي على عديد السكاريد الدهني الذي قد يعمل كسم داخلي عند تحرره.', ['lps'])
          ]),
          scene('أشكال البكتيريا', 'bacterial-shapes', ['cocci-chain', 'cocci-cluster', 'diplococci', 'bacilli', 'spirilla'], ['cocci-chain', 'cocci-cluster', 'diplococci', 'bacilli', 'spirilla'], [], [
            st('المكورات بكتيريا كروية الشكل، قد تنتظم في سلاسل كما في المكورات السبحية.', ['cocci-chain']),
            st('وقد تتجمع في عناقيد كما في المكورات العنقودية، أو في أزواج كما في المكورات الثنائية.', ['cocci-cluster', 'diplococci']),
            st('العصيات بكتيريا على شكل قضبان، ومنها عصيات السل والقولون.', ['bacilli']),
            st('أما الحلزونيات فشكلها لولبي يساعدها على الحركة في السوائل اللزجة.', ['spirilla'])
          ]),
          scene('أين تعمل المضادات الحيوية؟', 'antibiotic-sites', ['target-cell', 'wall-target', 'ribosome-target', 'dna-target', 'membrane-target', 'folate-target'], ['wall-target', 'ribosome-target', 'dna-target', 'membrane-target', 'folate-target'], ['flow-drug'], [
            st('تعمل المضادات الحيوية على أهداف خاصة بالبكتيريا لا توجد في خلايا الإنسان.', ['target-cell'], ['flow-drug']),
            st('البنسلين يمنع بناء الجدار الخلوي فتنفجر الخلية البكتيرية.', ['wall-target']),
            st('أدوية أخرى توقف تصنيع البروتين في الريبوسوم، أو تمنع تضاعف الحمض النووي.', ['ribosome-target', 'dna-target']),
            st('وبعضها يتلف الغشاء الخلوي أو يعطل مسار حمض الفوليك اللازم لنمو البكتيريا.', ['membrane-target', 'folate-target'])
          ])
        ],
        quiz: [
          { q: 'أين توجد المادة الوراثية في البكتيريا؟', options: ['داخل نواة محاطة بغشاء', 'في النواة البدائية داخل السيتوبلازم', 'في الميتوكوندريا', 'في المحفظة'], answer: 1, explain: 'البكتيريا بدائية النواة: مادتها الوراثية في النواة البدائية دون غشاء نووي.' },
          { q: 'ما الفرق الرئيسي بين موجبة وسالبة الغرام؟', options: ['وجود الأسواط', 'سمك الجدار ووجود غشاء خارجي', 'حجم الخلية', 'وجود البلازميد'], answer: 1, explain: 'موجبة الغرام جدارها سميك، وسالبة الغرام جدارها رقيق مع غشاء خارجي.' },
          { q: 'أي شكل بكتيري يشبه القضبان؟', options: ['المكورات', 'العصيات', 'الحلزونيات', 'العنقوديات'], answer: 1, explain: 'العصيات بكتيريا قضيبية الشكل.' },
          { q: 'كيف يعمل البنسلين؟', options: ['يوقف الريبوسوم', 'يمنع بناء الجدار الخلوي', 'يدمر الغشاء النووي', 'يوقف الميتوكوندريا'], answer: 1, explain: 'البنسلين يثبط بناء الببتيدوغليكان في الجدار الخلوي.' }
        ]
      },
      {
        id: 'ref-knee', schemaVersion: 2, title: 'مفصل الركبة', subject: 'musculoskeletal', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
        scenes: [
          scene('عظام مفصل الركبة', 'knee', ['femur-k', 'tibia-k', 'fibula-k', 'patella-k', 'quad-tendon'], ['femur-k', 'tibia-k', 'fibula-k', 'patella-k', 'quad-tendon'], [], [
            st('مفصل الركبة أكبر مفاصل الجسم، ويربط عظم الفخذ بعظم الساق، وبجانبها عظم الشظية الرفيع.', ['femur-k', 'tibia-k', 'fibula-k']),
            st('في مقدمة المفصل تقع الرضفة داخل وتر العضلة رباعية الرؤوس.', ['patella-k', 'quad-tendon']),
            st('تعمل الرضفة كبكرة تزيد قوة العضلة الرباعية عند مد الركبة.', ['patella-k']),
            st('يحمل المفصل وزن الجسم كله أثناء الوقوف والمشي والجري.', ['tibia-k'])
          ]),
          scene('الغضاريف الهلالية', 'knee', ['femur-k', 'tibia-k', 'patella-k', 'meniscus-medial', 'meniscus-lateral'], ['meniscus-medial', 'meniscus-lateral', 'patella-k'], [], [
            st('بين الفخذ والساق غضروفان هلاليان: إنسي ووحشي على شكل حرف C.', ['meniscus-medial', 'meniscus-lateral']),
            st('يعمق الغضروفان سطح الساق فيستقر الفخذ عليه بثبات أكبر.', ['meniscus-medial']),
            st('يمتص الغضروفان الصدمات ويوزعان الحمل على سطح أوسع.', ['meniscus-lateral']),
            st('إصابة الغضروف الهلالي من الإصابات الشائعة عند الرياضيين وتسبب ألمًا وطقطقة.', ['meniscus-medial', 'meniscus-lateral'])
          ]),
          scene('الأربطة الصليبية والجانبية', 'knee', ['femur-k', 'tibia-k', 'acl', 'pcl', 'mcl', 'lcl', 'knee-capsule'], ['acl', 'pcl', 'mcl', 'lcl', 'knee-capsule'], [], [
            st('داخل المفصل رباطان صليبيان يتقاطعان: أمامي وخلفي.', ['acl', 'pcl']),
            st('الرباط الصليبي الأمامي يمنع انزلاق الساق إلى الأمام، وقطعه إصابة رياضية مشهورة.', ['acl']),
            st('الرباط الصليبي الخلفي أقوى ويمنع انزلاق الساق إلى الخلف.', ['pcl']),
            st('على الجانبين الرباطان الجانبيان الإنسي والوحشي، وتحيط بالمفصل محفظة ليفية.', ['mcl', 'lcl', 'knee-capsule'])
          ]),
          scene('حركة الركبة وإصاباتها', 'knee', ['femur-k', 'tibia-k', 'patella-k', 'quad-tendon', 'acl', 'meniscus-medial'], ['quad-tendon', 'acl', 'meniscus-medial'], ['flow-knee-flexion'], [
            st('الركبة مفصل رزي يتحرك أساسًا في الثني والمد.', ['femur-k', 'tibia-k'], ['flow-knee-flexion']),
            st('تنقبض العضلة الرباعية فتشد الوتر والرضفة لتمد الركبة.', ['quad-tendon', 'patella-k']),
            st('الالتواء المفاجئ مع ثبات القدم قد يقطع الرباط الصليبي الأمامي والغضروف الإنسي معًا.', ['acl', 'meniscus-medial']),
            st('تقوية العضلات حول الركبة تحمي المفصل وتقلل خطر الإصابات.', ['quad-tendon'])
          ])
        ],
        quiz: [
          { q: 'ما وظيفة الغضروفين الهلاليين؟', options: ['إنتاج السائل الزلالي', 'امتصاص الصدمات وتوزيع الحمل وزيادة ثبات المفصل', 'ربط العضلة بالعظم', 'منع ثني الركبة'], answer: 1, explain: 'الهلاليان يعمقان سطح الساق ويمتصان الصدمات ويوزعان الحمل.' },
          { q: 'أي رباط يمنع انزلاق الساق إلى الأمام؟', options: ['الصليبي الخلفي', 'الصليبي الأمامي', 'الجانبي الوحشي', 'وتر الرباعية'], answer: 1, explain: 'الرباط الصليبي الأمامي يقاوم تقدم الساق للأمام.' },
          { q: 'أين تقع الرضفة؟', options: ['خلف الركبة', 'داخل وتر العضلة الرباعية في مقدمة الركبة', 'أسفل الساق', 'داخل الفخذ'], answer: 1, explain: 'الرضفة عظم سمسمي داخل وتر العضلة رباعية الرؤوس.' },
          { q: 'ما نوع مفصل الركبة من حيث الحركة؟', options: ['كروي', 'محوري', 'رزي', 'ليفي'], answer: 2, explain: 'الركبة مفصل رزي معدّل يتحرك في الثني والمد أساسًا.' }
        ]
      },
      {
        id: 'ref-contraction', schemaVersion: 2, title: 'انقباض العضلة', subject: 'musculoskeletal', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
        scenes: [
          scene('الساركومير: وحدة الانقباض', 'muscle-structure', ['muscle-belly', 'muscle-fiber', 'myofibril', 'sarcomere', 'z-disc', 'actin', 'myosin'], ['sarcomere', 'z-disc', 'actin', 'myosin', 'myofibril'], ['flow-zoom'], [
            st('تتكون الليفة العضلية من لييفات عضلية مرتبة على طولها.', ['muscle-fiber', 'myofibril'], ['flow-zoom']),
            st('كل لييف مقسم إلى وحدات متكررة تسمى الساركومير بين قرصي Z.', ['sarcomere', 'z-disc']),
            st('خيوط الأكتين الرفيعة مثبتة في قرصي Z وتتجه نحو المركز.', ['actin']),
            st('خيوط الميوسين السميكة في المركز تحمل رؤوسًا قادرة على الارتباط بالأكتين.', ['myosin'])
          ]),
          scene('وصول الإشارة والكالسيوم', 'contraction', ['relaxed', 'calcium'], ['relaxed', 'calcium'], [], [
            st('في الراحة يكون الساركومير طويلًا وخيوط الأكتين والميوسين متباعدة.', ['relaxed']),
            st('تصل الإشارة العصبية إلى الليفة العضلية عبر الوصلة العصبية العضلية.', ['relaxed']),
            st('يتحرر الكالسيوم من الشبكة الساركوبلازمية إلى داخل الليفة.', ['calcium']),
            st('يرتبط الكالسيوم بمواقع على الأكتين فيكشف مواقع ارتباط الميوسين.', ['calcium'])
          ]),
          scene('الجسور العرضية وضربة القوة', 'contraction', ['relaxed', 'calcium', 'cross-bridge', 'contracted'], ['cross-bridge', 'contracted'], ['flow-sliding'], [
            st('ترتبط رؤوس الميوسين بالأكتين مكونة جسورًا عرضية.', ['cross-bridge']),
            st('تنثني رؤوس الميوسين في ضربة قوة تسحب الأكتين نحو مركز الساركومير.', ['cross-bridge'], ['flow-sliding']),
            st('تقترب أقراص Z من بعضها فيقصر الساركومير دون أن تقصر الخيوط نفسها.', ['contracted']),
            st('تتكرر الدورة ما دام الكالسيوم موجودًا فتنقبض العضلة كلها.', ['contracted'])
          ]),
          scene('الاسترخاء ودور الطاقة', 'contraction', ['contracted', 'atp', 'relaxed'], ['atp', 'contracted', 'relaxed'], [], [
            st('ترتبط جزيئات ATP برؤوس الميوسين فتنفصل عن الأكتين.', ['atp']),
            st('يُضخ الكالسيوم عائدًا إلى مخازنه فتختفي مواقع الارتباط.', ['atp', 'contracted']),
            st('تنزلق الخيوط عائدة إلى وضعها فيطول الساركومير وتسترخي العضلة.', ['relaxed']),
            st('بدون ATP لا تنفصل الجسور، وهذا ما يحدث في التيبس الرمي بعد الوفاة.', ['atp'])
          ])
        ],
        quiz: [
          { q: 'ما الذي يقصر فعليًا أثناء الانقباض؟', options: ['خيوط الأكتين', 'خيوط الميوسين', 'الساركومير', 'قرص Z'], answer: 2, explain: 'الخيوط تنزلق دون أن تقصر؛ الساركومير هو الذي يقصر.' },
          { q: 'ما دور الكالسيوم في الانقباض؟', options: ['يمنح الطاقة', 'يكشف مواقع ارتباط الميوسين على الأكتين', 'يبني خيوطًا جديدة', 'يوقف الإشارة العصبية'], answer: 1, explain: 'الكالسيوم يزيح التروبوميوسين فيكشف مواقع الارتباط.' },
          { q: 'ما ضربة القوة؟', options: ['ارتباط ATP بالميوسين', 'انثناء رأس الميوسين ساحبًا الأكتين نحو المركز', 'تحرر الكالسيوم', 'عودة الكالسيوم لمخازنه'], answer: 1, explain: 'ضربة القوة هي سحب الميوسين للأكتين نحو مركز الساركومير.' },
          { q: 'لماذا تحتاج العضلة إلى ATP للاسترخاء؟', options: ['لبناء الأكتين', 'لفصل رؤوس الميوسين عن الأكتين وضخ الكالسيوم', 'لزيادة الكالسيوم', 'لتقصير الساركومير'], answer: 1, explain: 'ATP يفصل الجسور العرضية ويشغل مضخة الكالسيوم.' }
        ]
      },
      {
        id: 'ref-bones-fractures', schemaVersion: 2, title: 'العظام الطويلة والكسور', subject: 'musculoskeletal', reviewStatus: 'reviewed', sources: [SOURCE_NOTE],
        scenes: [
          scene('تركيب العظم الطويل', 'long-bone', ['articular-cartilage', 'epiphysis', 'distal-epiphysis', 'cancellous', 'growth-plate', 'metaphysis', 'diaphysis', 'compact-bone', 'marrow', 'periosteum'], ['epiphysis', 'growth-plate', 'diaphysis', 'compact-bone', 'marrow', 'periosteum'], ['flow-growth'], [
            st('ينتهي العظم الطويل بمشاشة مغطاة بغضروف مفصلي أملس.', ['epiphysis', 'distal-epiphysis', 'articular-cartilage']),
            st('داخل المشاشة عظم إسفنجي خفيف، وتفصل صفيحة النمو المشاشة عن جسم العظم عند الأطفال.', ['cancellous', 'growth-plate'], ['flow-growth']),
            st('جسم العظم أنبوب من العظم المدمج القوي يحيط بتجويف النخاع.', ['diaphysis', 'compact-bone', 'marrow']),
            st('يغطي العظم من الخارج غشاء السمحاق الغني بالأوعية ويساعد في النمو والالتئام.', ['periosteum', 'metaphysis'])
          ]),
          scene('أنواع الكسور', 'fracture', ['transverse', 'oblique', 'spiral', 'comminuted', 'greenstick'], ['transverse', 'oblique', 'spiral', 'comminuted', 'greenstick'], [], [
            st('الكسر المستعرض خطه عمودي على محور العظم، والمائل خطه بزاوية.', ['transverse', 'oblique']),
            st('الكسر الحلزوني ينتج عن قوة التوائية ويلتف خطه حول العظم.', ['spiral']),
            st('الكسر المفتت يتكسر فيه العظم إلى قطع متعددة ويحتاج غالبًا إلى تثبيت جراحي.', ['comminuted']),
            st('كسر الغصن الأخضر يحدث عند الأطفال لأن عظامهم مرنة فتنثني ولا تنكسر كليًا.', ['greenstick'])
          ]),
          scene('مراحل التئام الكسر', 'fracture', ['hematoma', 'soft-callus', 'hard-callus', 'remodeling'], ['hematoma', 'soft-callus', 'hard-callus', 'remodeling'], ['flow-healing'], [
            st('عند الكسر يتمزق السمحاق والأوعية فيتكون تجمع دموي حول طرفي الكسر.', ['hematoma'], ['flow-healing']),
            st('يتكون الدشبذ اللين من غضروف ونسيج ليفي يربط الطرفين مؤقتًا.', ['soft-callus']),
            st('يتحول الدشبذ إلى عظم صلب فيثبت الكسر تدريجيًا.', ['hard-callus']),
            st('في إعادة التشكيل يعاد تشكيل العظم ليعود لشكله وقوته الأصلية.', ['remodeling'])
          ]),
          scene('النمو الطولي للعظم', 'long-bone', ['epiphysis', 'distal-epiphysis', 'articular-cartilage', 'growth-plate', 'metaphysis', 'diaphysis', 'periosteum'], ['growth-plate', 'metaphysis', 'periosteum'], ['flow-growth'], [
            st('يطول العظم من صفيحة النمو الغضروفية بين المشاشة والكردوس.', ['growth-plate'], ['flow-growth']),
            st('تنقسم خلايا الغضروف ثم تتحول إلى عظم فيطول جسم العظم.', ['metaphysis', 'diaphysis']),
            st('يزيد السمحاق سمك العظم بإضافة طبقات جديدة على سطحه.', ['periosteum']),
            st('عند البلوغ تتحول صفيحة النمو إلى عظم ويتوقف النمو الطولي.', ['epiphysis', 'growth-plate'])
          ])
        ],
        quiz: [
          { q: 'أين يحدث النمو الطولي للعظم؟', options: ['تجويف النخاع', 'صفيحة النمو', 'السمحاق', 'الغضروف المفصلي'], answer: 1, explain: 'صفيحة النمو الغضروفية هي موقع إطالة العظم.' },
          { q: 'أي كسر ينتج عن قوة التوائية؟', options: ['المستعرض', 'المائل', 'الحلزوني', 'الغصن الأخضر'], answer: 2, explain: 'الالتواء ينتج كسرًا حلزونيًا.' },
          { q: 'ما أول مرحلة في التئام الكسر؟', options: ['الدشبذ الصلب', 'إعادة التشكيل', 'التجمع الدموي', 'الدشبذ اللين'], answer: 2, explain: 'يبدأ الالتئام بتكون التجمع الدموي حول الكسر.' },
          { q: 'لماذا يحدث كسر الغصن الأخضر عند الأطفال؟', options: ['عظامهم أكثر صلابة', 'عظامهم مرنة فتنثني قبل أن تنكسر كليًا', 'نقص الكالسيوم دائمًا', 'غياب السمحاق'], answer: 1, explain: 'مرونة عظام الأطفال تجعلها تنثني وتنكسر جزئيًا.' }
        ]
      }
    );
  })();

  // ---------------- board conversion (shared element model with the free whiteboard) ----------------
  // Converts a lesson scene's final drawing into free-board elements (whiteboard.js model:
  // path/text/line/arrow elements on the 3600x2200 workspace). Template parts become grouped
  // path elements (movable together), labels become text elements with leader lines, flows
  // become path + arrow elements, and sentence steps become board steps so the free board's
  // step-focus mode can replay the lesson's reveal order.
  function lessonSceneToBoard(scene, opts) {
    opts = opts || {};
    var tpl = getTemplate(scene.templateId); if (!tpl) return { els: [], steps: [], title: scene.title || '' };
    var lang = opts.lang || 'ar';
    var SCALE = 2.9, OX = (3600 - SCENE_W * SCALE) / 2, OY = (2200 - SCENE_H * SCALE) / 2;
    var X = function (x) { return Math.round((x * SCALE + OX) * 10) / 10; };
    var Y = function (y) { return Math.round((y * SCALE + OY) * 10) / 10; };
    var uidN = 0; var uid = function (p) { return (p || 'el') + '-' + (++uidN).toString(36) + '-' + hashStr(scene.title + uidN).toString(36).slice(0, 4); };
    var steps = (scene.sentenceSteps || []).map(function (st, i) { return { id: 'step-' + (i + 1), text: String(st.text || '').slice(0, 500) }; });
    var stepOf = {};
    (scene.sentenceSteps || []).forEach(function (st, i) { (st.parts || []).forEach(function (pid) { if (stepOf[pid] == null) stepOf[pid] = 'step-' + (i + 1); }); });
    var els = [];
    // title as a text element inside the reserved band area
    els.push({ id: uid('title'), t: 'text', x: X(300), y: Y(8), w: 400 * SCALE, h: 60 * SCALE, tx: String(scene.title || tpl.nameAr).slice(0, 120), fs: 44, c: '#1e3a5f', sw: 2 });
    var parts = visiblePartsOf(scene);
    var placements = layoutLabels(parts.filter(function (p) { return (scene.labels || []).indexOf(p.id) >= 0; }).map(function (p) {
      var cl = scene.customLabels && scene.customLabels[p.id];
      return cl ? Object.assign({}, p, { label: lang === 'ar' ? (cl.ar || cl.en) : (cl.en || cl.ar) }) : p;
    }), { organBox: tpl.organBox, lang: lang });
    var placeById = {}; placements.forEach(function (pl) { placeById[pl.id] = pl; });
    parts.forEach(function (part) {
      var g = 'part-' + part.id;
      part.paths.forEach(function (d) {
        var s = samplePath(d);
        s.subpaths.forEach(function (sub) {
          var pts = [];
          var step = Math.max(1, Math.floor(sub.points.length / 160));
          for (var i = 0; i < sub.points.length; i += step) pts.push(X(sub.points[i][0]), Y(sub.points[i][1]));
          var last = sub.points[sub.points.length - 1]; pts.push(X(last[0]), Y(last[1]));
          if (pts.length < 4) return;
          var el = { id: uid('path'), t: 'path', pts: pts, c: part.stroke, sw: Math.max(2, Math.min(24, Math.round((part.strokeWidth || 4.5) * SCALE * 0.8))), g: g };
          if (part.fill && sub.closed) el.f = part.fill;
          if (stepOf[part.id]) el.s = stepOf[part.id];
          els.push(el);
        });
      });
      var pl = placeById[part.id];
      if (pl) {
        els.push({ id: uid('lead'), t: 'line', x1: X(pl.leader.x1), y1: Y(pl.leader.y1), x2: X(pl.leader.x2), y2: Y(pl.leader.y2), c: '#64748b', sw: 3, g: g });
        els.push({ id: uid('label'), t: 'text', x: X(pl.x), y: Y(pl.y), w: Math.max(60, pl.w * SCALE), h: Math.max(30, pl.h * SCALE), tx: pl.text.slice(0, 140), fs: Math.round(pl.fontSize * SCALE * 0.62), c: '#1e293b', sw: 2, g: g });
      }
    });
    (scene.flows || []).forEach(function (fid) {
      var flow = null; tpl.flows.forEach(function (f) { if (f.id === fid) flow = f; }); if (!flow) return;
      var s = samplePath(flow.path);
      s.subpaths.forEach(function (sub) {
        var pts = [], step = Math.max(1, Math.floor(sub.points.length / 120));
        for (var i = 0; i < sub.points.length; i += step) pts.push(X(sub.points[i][0]), Y(sub.points[i][1]));
        var last = sub.points[sub.points.length - 1]; pts.push(X(last[0]), Y(last[1]));
        if (pts.length >= 4) els.push({ id: uid('flow'), t: 'path', pts: pts, c: flow.color, sw: 6, g: 'flow-' + fid });
        var n = sub.points.length;
        if (n > 2) els.push({ id: uid('arr'), t: 'arrow', x1: X(sub.points[n - 3][0]), y1: Y(sub.points[n - 3][1]), x2: X(last[0]), y2: Y(last[1]), hd: 1, c: flow.color, sw: 5, g: 'flow-' + fid });
      });
    });
    return { els: els, steps: steps, title: String(scene.title || tpl.nameAr) };
  }
  function lessonToBoard(lesson, sceneIdx, opts) {
    var scenes = (lesson && lesson.scenes) || [];
    var idx = Math.min(scenes.length - 1, Math.max(0, sceneIdx || 0));
    var conv = lessonSceneToBoard(scenes[idx] || {}, opts);
    // Frame the drawing on open (phone-sized viewport assumption; the editor can re-fit).
    var view = null;
    if (conv.els.length) {
      var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      conv.els.forEach(function (e) {
        var pts = e.pts || (e.t === 'text' || e.t === 'shape' ? [e.x - 30, e.y, e.x + (e.w || 0) + 30, e.y + (e.h || 0)] : (e.x1 != null ? [e.x1, e.y1, e.x2, e.y2] : []));
        for (var i = 0; i + 1 < pts.length; i += 2) { minX = Math.min(minX, pts[i]); maxX = Math.max(maxX, pts[i]); minY = Math.min(minY, pts[i + 1]); maxY = Math.max(maxY, pts[i + 1]); }
      });
      if (maxX > minX) {
        var z = Math.max(0.08, Math.min(1, Math.min(430 / (maxX - minX), 620 / (maxY - minY)) * 0.84));
        view = { x: 215 - ((minX + maxX) / 2) * z, y: 310 - ((minY + maxY) / 2) * z, z: z };
      }
    }
    return { name: String((lesson && lesson.title) || conv.title).slice(0, 80), doc: { v: 1, els: conv.els, steps: conv.steps, view: view, study: { summary: '', quiz: [] }, topic: conv.title } };
  }
  // Collects explainable content from a free-board document (texts, labels, element summary, images).
  function boardSource(doc) {
    var els = (doc && doc.els) || [];
    var texts = [], images = [], counts = {};
    els.forEach(function (e) {
      if (!e || !e.t) return;
      counts[e.t] = (counts[e.t] || 0) + 1;
      if ((e.t === 'text' || e.t === 'shape') && e.tx && String(e.tx).trim()) texts.push(String(e.tx).trim());
      if (e.t === 'arrow' && e.tx && String(e.tx).trim()) texts.push(String(e.tx).trim());
      if (e.t === 'image' && typeof e.img === 'string' && e.img.indexOf('data:image/') === 0) images.push(e.img);
    });
    var stepsText = ((doc && doc.steps) || []).map(function (s) { return s.text; }).filter(Boolean);
    var summary = Object.keys(counts).map(function (k) { return counts[k] + ' ' + k; }).join(', ');
    var text = ['Board topic: ' + String((doc && doc.topic) || ''), 'Board texts and labels:', texts.join(' | ') || '(no text elements)', stepsText.length ? 'Board step notes: ' + stepsText.join(' | ') : '', 'Element summary: ' + summary].filter(Boolean).join('\n');
    return { text: text.slice(0, 30000), images: images.slice(0, 3), texts: texts, counts: counts };
  }

  // ---------------- exports ----------------

  // v5.139: English narration for the 9 reference lessons, aligned 1:1 with the Arabic sentenceSteps.
  var REF_EN = {
    'ref-heart': [
      ['The heart is a strong hollow muscle that works as a pump that never stops, and its size is close to a fist.', 'The heart receives blood from the body through the superior and inferior venae cavae.', 'Then it pumps blood to the lungs through the pulmonary artery, and to the whole body through the aorta.', 'Oxygenated blood returns from the lungs to the heart through the pulmonary veins, and the apex of the heart points downward and to the left.'],
      ['The heart consists of four chambers: two atria on top that receive blood, and two ventricles below that pump blood.', 'The right atrium receives deoxygenated blood from the body, and the left atrium receives oxygenated blood from the lungs.', 'The septum separates the right and left sides so oxygenated and deoxygenated blood do not mix.', 'Between each atrium and ventricle are valves that prevent backflow: the tricuspid on the right and the mitral on the left, and the left ventricular wall is the thickest because it pumps to the whole body.'],
      ['The pulmonary circuit begins when deoxygenated blood from the body reaches the right atrium through the two venae cavae.', 'The right atrium contracts and pushes blood through the tricuspid valve into the right ventricle.', 'Then the right ventricle contracts and pumps blood through the pulmonary valve into the pulmonary artery heading to the lungs.', 'In the lungs the blood takes up oxygen and releases carbon dioxide, then returns through the pulmonary veins to the left atrium.'],
      ['In the systemic circuit, oxygenated blood moves from the left atrium through the mitral valve into the left ventricle.', 'The left ventricle contracts strongly and pushes blood through the aortic valve into the aorta.', 'The aorta branches to distribute oxygenated blood and nutrients to every cell of the body.', 'Then deoxygenated blood returns through the veins to the right atrium, and the journey begins again.']
    ],
    'ref-nervous': [
      ['The central nervous system consists of the brain and the spinal cord, and it is the control center of the whole body.', 'The cerebrum is the largest part, and below it at the back lies the cerebellum, responsible for balance and coordination of movement.', 'The brainstem connects the cerebrum to the spinal cord, and consists of the midbrain, the pons and the medulla oblongata.', 'The spinal cord runs inside the vertebral column and carries signals between the brain and the rest of the body.'],
      ['The surface of the cerebrum is full of folds called gyri, which increase the area of the cortex responsible for thinking and memory.', 'The frontal lobe at the front is responsible for voluntary movement, decision making and personality.', 'The parietal lobe receives sensations of touch, temperature and pain from the body.', 'The temporal lobe processes hearing and language, and the occipital lobe at the back is responsible for vision.'],
      ['The midbrain regulates eye and hearing reflexes and passes signals between the cerebrum and the rest of the brainstem.', 'The pons connects the cerebrum with the cerebellum and helps regulate breathing.', 'The medulla oblongata controls vital functions such as heartbeat, blood pressure and breathing.', 'The cranial nerves emerge from the brainstem to the head, while the spinal cord continues the path to the body.'],
      ['When you decide to move your hand, a motor signal starts from the cerebral cortex.', 'The signal travels through the brainstem and then descends in the spinal cord.', 'The signal exits through the peripheral nerves to reach the muscle, which then contracts.', 'In the opposite direction, sensory signals carry touch and pain information from the body to the brain.']
    ],
    'ref-kidney': [
      ['The kidney is a bean-shaped organ surrounded by a fibrous membrane called the renal capsule.', 'The outer layer of kidney tissue is called the cortex, and blood filtration begins there.', 'Inside lies the medulla, which contains renal pyramids whose apices point toward the center of the kidney.', 'Urine collects in the renal pelvis and then exits through the ureter to the bladder.'],
      ['Blood reaches the kidney through the renal artery, and leaves it purified through the renal vein.', 'In the cortex and medulla, millions of tiny units filter the blood and produce urine.', 'Urine drains from the apices of the pyramids into small cups called calyces.', 'The calyces join to pour into the renal pelvis, which is the beginning of the ureter.'],
      ['The nephron is the filtering unit of the kidney, and it begins with a tuft of capillaries called the glomerulus.', 'Bowman capsule surrounds the glomerulus and receives the filtrate from the blood.', 'The fluid passes through the proximal tubule, then descends into the loop of Henle and ascends from it.', 'After the distal tubule, the fluid reaches the collecting duct, which finally pours into the renal pelvis.'],
      ['Blood enters the kidney through the renal artery and is distributed to the glomeruli in the cortex.', 'The fluid is filtered in the nephron, and the tubules reabsorb water and useful substances back into the blood.', 'What remains is urine, which passes through the collecting ducts to the calyces and then the renal pelvis.', 'Finally, urine descends through the ureter to the bladder, where it is stored until excretion.']
    ],
    'ref-muscles': [
      ['The skeleton is divided into an axial skeleton in the center and an appendicular skeleton in the limbs.', 'The axial skeleton includes the skull, the vertebral column, the rib cage and the sternum, and it protects the vital organs.', 'The appendicular skeleton includes the shoulder girdle and the bones of the arms above.', 'Below, it includes the pelvic girdle and the leg bones that carry the body weight and enable us to walk.'],
      ['The ball-and-socket joint, such as the shoulder, allows movement in all directions.', 'The hinge joint, such as the elbow and knee, allows only flexion and extension, like a door.', 'The pivot joint in the neck allows rotating the head right and left.', 'Cartilage covers the ends of the bones, and the joint capsule surrounds a synovial cavity that reduces friction.'],
      ['A muscle is made of fascicles, and each fascicle contains long muscle fibers.', 'Inside the muscle fiber are myofibrils arranged lengthwise.', 'The functional unit of contraction is the sarcomere, bounded by two Z discs.', 'Inside the sarcomere, thin actin filaments and thick myosin filaments slide over each other.'],
      ['At rest, the actin and myosin filaments are far apart and the sarcomere is long.', 'When the nerve signal arrives, calcium ions are released inside the muscle fiber.', 'Myosin binds to actin, forming cross-bridges that pull the actin filaments toward the center.', 'The sarcomere shortens and the muscle contracts; then ATP energy detaches the bridges so the muscle relaxes again.']
    ],
    'ref-digestive': [
      ['Digestion begins in the mouth, then swallowing pushes food into the esophagus.', 'The esophagus moves food with muscular movements to the stomach.', 'The stomach is a J-shaped muscular sac that mixes food with digestive juices.', 'Food in the stomach becomes a liquid called chyme before passing to the intestines.'],
      ['The liver is the largest internal organ; it produces bile and purifies the blood of toxins.', 'The gallbladder stores bile and releases it when needed to digest fats.', 'The pancreas secretes digestive enzymes and the hormone insulin that regulates blood sugar.', 'These juices pour into the duodenum, the first part of the small intestine.'],
      ['Chyme passes from the stomach to the duodenum, where liver and pancreatic juices mix with it.', 'The small intestine is a long coiled tube reaching about six meters in length.', 'On its walls are millions of villi that absorb digested food into the blood.', 'Through this absorption the body obtains energy and building materials from food.'],
      ['What remains of the food moves from the small intestine to the large intestine, the colon.', 'The colon surrounds the small intestine like a frame and absorbs water and salts from the residue.', 'Waste collects in the rectum before being expelled from the body.', 'Thus the food journey is complete: esophagus, stomach, small intestine for absorption, then colon for water absorption.']
    ],
    'ref-bacteria': [
      ['A bacterium is a single-celled prokaryote surrounded by a cell wall and a cell membrane.', 'Some bacteria are surrounded by a slimy capsule that protects them from drying and from immune cells.', 'Inside the cytoplasm, the genetic material lies in a region called the nucleoid, in addition to small plasmids carrying extra genes such as antibiotic resistance.', 'Ribosomes are spread for protein synthesis; flagella help bacteria move while pili help them attach.'],
      ['Bacteria are stained with the Gram stain to classify them by their cell wall structure.', 'Gram-positive bacteria have a thick peptidoglycan wall that retains the purple stain.', 'Gram-negative bacteria have a thin wall, but an extra outer membrane and a periplasmic space.', 'The outer membrane contains lipopolysaccharide, which can act as an endotoxin when released.'],
      ['Cocci are spherical bacteria that may arrange in chains, as in streptococci.', 'They may gather in clusters, as in staphylococci, or in pairs, as in diplococci.', 'Bacilli are rod-shaped bacteria, including the bacilli of tuberculosis and the colon.', 'Spirilla have a spiral shape that helps them move in viscous fluids.'],
      ['Antibiotics act on bacterial targets that do not exist in human cells.', 'Penicillin prevents cell wall construction, so the bacterial cell bursts.', 'Other drugs stop protein synthesis in the ribosome or prevent DNA replication.', 'Some damage the cell membrane or block the folic acid pathway needed for bacterial growth.']
    ],
    'ref-knee': [
      ['The knee is the largest joint in the body; it connects the femur to the tibia, with the thin fibula beside them.', 'At the front of the joint lies the patella inside the quadriceps tendon.', 'The patella acts as a pulley that increases quadriceps force when extending the knee.', 'The joint carries the whole body weight during standing, walking and running.'],
      ['Between the femur and tibia are two menisci, medial and lateral, shaped like the letter C.', 'The menisci deepen the tibial surface so the femur sits on it more stably.', 'The menisci absorb shocks and distribute the load over a wider surface.', 'Meniscal injury is common in athletes and causes pain and clicking.'],
      ['Inside the joint are two cruciate ligaments that cross each other: anterior and posterior.', 'The anterior cruciate ligament prevents the tibia sliding forward, and its tear is a famous sports injury.', 'The posterior cruciate ligament is stronger and prevents the tibia sliding backward.', 'On the sides are the medial and lateral collateral ligaments, and a fibrous capsule surrounds the joint.'],
      ['The knee is a hinge joint that moves mainly in flexion and extension.', 'The quadriceps contracts and pulls the tendon and patella to extend the knee.', 'A sudden twist with the foot fixed can tear the anterior cruciate ligament and the medial meniscus together.', 'Strengthening the muscles around the knee protects the joint and reduces injury risk.']
    ],
    'ref-contraction': [
      ['The muscle fiber consists of myofibrils arranged along its length.', 'Each myofibril is divided into repeating units called sarcomeres between two Z discs.', 'The thin actin filaments are anchored in the Z discs and point toward the center.', 'The thick myosin filaments in the center carry heads able to bind actin.'],
      ['At rest the sarcomere is long and the actin and myosin filaments are far apart.', 'The nerve signal reaches the muscle fiber through the neuromuscular junction.', 'Calcium is released from the sarcoplasmic reticulum into the fiber.', 'Calcium binds sites on actin and exposes the myosin binding sites.'],
      ['Myosin heads bind actin, forming cross-bridges.', 'The myosin heads bend in a power stroke that pulls actin toward the sarcomere center.', 'The Z discs come closer, so the sarcomere shortens without the filaments themselves shortening.', 'The cycle repeats as long as calcium is present, so the whole muscle contracts.'],
      ['ATP molecules bind the myosin heads, so they detach from actin.', 'Calcium is pumped back into its stores, so the binding sites disappear.', 'The filaments slide back to their position, the sarcomere lengthens and the muscle relaxes.', 'Without ATP the bridges do not detach, which is what happens in rigor mortis after death.']
    ],
    'ref-bones-fractures': [
      ['A long bone ends with an epiphysis covered by smooth articular cartilage.', 'Inside the epiphysis is light spongy bone, and the growth plate separates the epiphysis from the shaft in children.', 'The shaft is a tube of strong compact bone surrounding the medullary cavity.', 'The bone is covered outside by the periosteum, rich in vessels, which helps in growth and healing.'],
      ['A transverse fracture line is perpendicular to the bone axis, and an oblique line is at an angle.', 'A spiral fracture results from a twisting force and its line wraps around the bone.', 'In a comminuted fracture the bone breaks into multiple pieces and often needs surgical fixation.', 'A greenstick fracture occurs in children because their bones are flexible, so they bend without breaking completely.'],
      ['When a fracture occurs, the periosteum and vessels tear and a hematoma forms around the fracture ends.', 'A soft callus of cartilage and fibrous tissue forms, temporarily connecting the two ends.', 'The callus transforms into hard bone, so the fracture gradually stabilizes.', 'In remodeling, the bone is reshaped to return to its original shape and strength.'],
      ['The bone lengthens from the cartilaginous growth plate between the epiphysis and the metaphysis.', 'Cartilage cells divide and then turn into bone, so the shaft lengthens.', 'The periosteum increases bone thickness by adding new layers on its surface.', 'At puberty the growth plate turns into bone and longitudinal growth stops.']
    ]
  };
  REFERENCE_LESSONS.forEach(function (l) {
    var en = REF_EN[l.id]; if (!en) return;
    (l.scenes || []).forEach(function (sc, i) {
      var texts = en[i] || [];
      sc.narrationEn = texts.join(' ');
      sc.sentenceStepsEn = texts.map(function (text, j) { var st = (sc.sentenceSteps || [])[j]; return { text: text, parts: st ? st.parts : [], flows: st ? st.flows : [] }; });
    });
  });

  /* Exploded study layout (v5.162): per-part offset away from the model
   * centre, proportional to distance, amount clamped 0..1. Pure: the
   * BodyParts3D viewer feeds these offsets to its vertex shader, so
   * picking (id pass, same shader) stays exact and names still appear
   * only after a tap. Parts at the centre barely move; nothing is
   * renamed, reordered or invented. */
  function explodedOffsets(parts, center, amount) {
    var amt = clamp(Number(amount) || 0, 0, 1);
    var c = Array.isArray(center) && center.length === 3 ? center : [0, 0, 0];
    return (Array.isArray(parts) ? parts : []).map(function (part) {
      var pc = part && Array.isArray(part.center) && part.center.length === 3 ? part.center : c;
      return { id: part && part.id != null ? part.id : null,
        offset: [0, 1, 2].map(function (k) {
          var v = (Number(pc[k]) - Number(c[k])) * 0.55 * amt;
          return Math.round((Number.isFinite(v) ? v : 0) * 10000) / 10000;
        }) };
    });
  }

  /* Concept search (v5.163): group matching BodyParts3D parts by their
   * FMA concept (concept_ar/concept/fma), so searching «عضلة» shows
   * concepts with part counts instead of a flat part flood. Pure:
   * reads name/ar/en/concept fields only, invents nothing. */
  // Arabic folding (hamza/ta-marbuta/ya/diacritics/tatweel/digits) so
  // «الاحاله» finds «الإحالة» here exactly as in library search.
  function foldAr(text) {
    return String(text == null ? '' : text)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .toLowerCase().trim();
  }
  function searchAnatomyConcepts(parts, query, limit) {
    var q = foldAr(query);
    // v5.174: 'شرايين/أوردة' found no 'الشريان/الوريد' part (substring
    // only). Compare on article-stripped, broken-plural-folded tokens.
    var BP = { 'شرايين': 'شريان', 'رجلان': 'رجل', 'رجلين': 'رجل', 'السنه': 'لسان', 'اورده': 'وريد', 'عظام': 'عظم', 'اعصاب': 'عصب', 'غدد': 'غده',
      'عضلات': 'عضله', 'اوعيه': 'وعاء', 'امعاء': 'معي', 'كلي': 'كليه',
      // v5.177: خلايا/أنسجة/أدوية/وظائف/نتائج/ضغوط/مثنى missed here (1/12).
      'خلايا': 'خليه', 'انسجه': 'نسيج', 'ادويه': 'دواء', 'اعراض': 'عرض', 'وظايف': 'وظيفه',
      'نتايج': 'نتيجه', 'ضغوط': 'ضغط', 'كليتين': 'كليه', 'كليتان': 'كليه', 'ريتين': 'ريه',
      'ريتان': 'ريه', 'عينين': 'عين', 'يدين': 'يد', 'امراض': 'مرض', 'اعضاء': 'عضو',
      // v5.176: قلوب/عيون/أسنان… found no singular part (0/18).
      'قلوب': 'قلب', 'عيون': 'عين', 'اسنان': 'سن', 'اضلاع': 'ضلع', 'مفاصل': 'مفصل', 'اربطه': 'رباط',
      'اوتار': 'وتر', 'غضاريف': 'غضروف', 'اغشيه': 'غشاء', 'احماض': 'حمض', 'املاح': 'ملح', 'معادن': 'معدن',
      'عناصر': 'عنصر', 'اكباد': 'كبد', 'ادمغه': 'دماغ', 'اذان': 'اذن', 'دهون': 'دهن', 'سوايل': 'سايل', 'فحوصات': 'فحص', 'تحاليل': 'تحليل', 'فطريات': 'فطر', 'كسور': 'كسر', 'جروح': 'جرح', 'حروق': 'حرق', 'بكتيريا': 'بكتيري', 'اورام': 'ورم', 'مناعه': 'مناعي', 'التهابات': 'التهاب', 'تهابات': 'التهاب', 'الياف': 'ليفه', 'ياف': 'ليف', 'اجهزه': 'جهاز', 'مراحل': 'مرحله', 'مخاطر': 'خطر', 'عوامل': 'عامل', 'اسيله': 'سوال', 'مراجع': 'مرجع', 'مصادر': 'مصدر', 'رسومات': 'رسم', 'جداول': 'جدول', 'لقاحات': 'لقاح', 'بطينات': 'بطين', 'فقرات': 'فقره', 'انواع': 'نوع', 'اشكال': 'شكل', 'اسباب': 'سبب', 'محاليل': 'محلول', 'صفايح': 'صفيحه', 'تجاويف': 'تجويف', 'قنوات': 'قناه', 'فتحات': 'فتحه', 'جدران': 'جدار', 'اسطح': 'سطح', 'حواف': 'حافه', 'زوايا': 'زاويه', 'فروع': 'فرع', 'جذور': 'جذر', 'سيقان': 'ساق', 'رووس': 'راس', 'اعناق': 'عنق', 'اجسام': 'جسم', 'ذيول': 'ذيل', 'اجنحه': 'جناح', 'قرون': 'قرن', 'حبال': 'حبل', 'شرايط': 'شريط', 'اكياس': 'كيس', 'جيوب': 'جيب', 'ثقوب': 'ثقب', 'شقوق': 'شق', 'اخاديد': 'اخدود', 'نوي': 'نواه', 'شفاه': 'شفه', 'خدود': 'خد', 'جفون': 'جفن', 'رموش': 'رمش', 'حواجب': 'حاجب', 'كواحل': 'كاحل', 'معاصم': 'معصم', 'صدور': 'صدر', 'بطون': 'بطن', 'ظهور': 'ظهر', 'رقاب': 'رقبه', 'وجوه': 'وجه', 'جباه': 'جبهه', 'انوف': 'انف', 'حناجر': 'حنجره', 'اطحله': 'طحال', 'مبايض': 'مبيض', 'اثداء': 'ثدي', 'اطراف': 'طرف', 'اصابع': 'اصبع', 'اظافر': 'ظفر', 'اكتاف': 'كتف', 'اقدام': 'قدم', 'ارحام': 'رحم', 'ضلوع': 'ضلع', 'احشاء': 'حشا', 'اهداب': 'هدب', 'سموم': 'سم', 'جراثيم': 'جرثومه', 'ديدان': 'دوده', 'وجنتان': 'وجنه', 'فخذان': 'فخذ', 'ساقان': 'ساق', 'ذراعان': 'ذراع', 'ركبتان': 'ركبه', 'شفتان': 'شفه', 'خصيتان': 'خصيه', 'مبيضان': 'مبيض', 'عينان': 'عين', 'اذنان': 'اذن', 'يدان': 'يد', 'قدمان': 'قدم', 'كتفان': 'كتف', 'ثنايا': 'ثنيه', 'تلافيف': 'تلفيف', 'بطينان': 'بطين', 'اذينان': 'اذين', 'حاجبان': 'حاجب', 'جفنان': 'جفن', 'منخران': 'منخر', 'وركان': 'ورك', 'ابهامان': 'ابهام', 'فكان': 'فك', 'خدان': 'خد', 'صدغان': 'صدغ', 'كوعان': 'كوع', 'رسغان': 'رسغ', 'كاحلان': 'كاحل', 'وجنتين': 'وجنه', 'شفتين': 'شفه', 'خصيتين': 'خصيه', 'ركبتين': 'ركبه', 'فخذين': 'فخذ', 'بطينين': 'بطين', 'وركين': 'ورك', 'اشواك': 'شوكه', 'انياب': 'ناب', 'اضراس': 'ضرس', 'قواطع': 'قاطع', 'اشعار': 'شعر', 'اظلاف': 'ظلف', 'حوافر': 'حافر', 'مخالب': 'مخلب', 'مناقير': 'منقار', 'قشور': 'قشره', 'زعانف': 'زعنفه', 'خياشيم': 'خيشوم', 'ايدي': 'يد', 'ارجل': 'رجل', 'افخاذ': 'فخذ', 'كعوب': 'كعب', 'اكف': 'كف', 'مرافق': 'مرفق', 'ابطان': 'ابط', 'اباط': 'ابط', 'احبال': 'حبل', 'جماجم': 'جمجمه', 'فكوك': 'فك', 'وجنات': 'وجنه', 'مناخر': 'منخر', 'ريات': 'ريه', 'قضبان': 'قضيب', 'مهابل': 'مهبل', 'اذرع': 'ذراع', 'اشرطه': 'شريط', 'اياد': 'يد', 'اعين': 'عين', 'اذيال': 'ذيل', 'اجفان': 'جفن', 'انويه': 'نواه', 'اشفار': 'شفر', 'اصداغ': 'صدغ', 'اكواع': 'كوع', 'ارساغ': 'رسغ', 'اكواحل': 'كاحل', 'اوراك': 'ورك', 'اضلع': 'ضلع', 'اقفاص': 'قفص', 'احواض': 'حوض', 'اجساد': 'جسد', 'ارواح': 'روح', 'انفس': 'نفس', 'اكبد': 'كبد', 'اطحال': 'طحال', 'اروس': 'راس', 'ضلعان': 'ضلع', 'شريانان': 'شريان', 'وريدان': 'وريد', 'عصبان': 'عصب', 'غدتان': 'غده', 'خليتان': 'خليه', 'نسيجان': 'نسيج', 'عظمان': 'عظم', 'صمامان': 'صمام', 'قصبتان': 'قصبه', 'حويصلتان': 'حويصله', 'كبيبتان': 'كبيبه', 'ضلعين': 'ضلع', 'شريانين': 'شريان', 'وريدين': 'وريد', 'عصبين': 'عصب', 'غدتين': 'غده', 'خليتين': 'خليه', 'نسيجين': 'نسيج', 'عظمين': 'عظم', 'صمامين': 'صمام', 'قصبتين': 'قصبه', 'حويصلتين': 'حويصله', 'كبيبتين': 'كبيبه', 'اجوبه': 'جواب', 'دروس': 'درس', 'كتب': 'كتاب', 'رسوم': 'رسم', 'امثله': 'مثال', 'مرضي': 'مريض', 'طلاب': 'طالب', 'سنوات': 'سنه', 'ايام': 'يوم', 'دقايق': 'دقيقه', 'ثواني': 'ثانيه', 'اقسام': 'قسم', 'اجزاء': 'جزء', 'اطباء': 'طبيب' ,
    'فصول': 'فصل', 'ابواب': 'باب', 'عناوين': 'عنوان', 'وحدات': 'وحده', 'اسابيع': 'اسبوع', 'شهور': 'شهر', 'ليالي': 'ليله', 'مرات': 'مره', 'اخطاء': 'خطا', 'خصايص': 'خاصيه', 'طرق': 'طريقه', 'وسايل': 'وسيله', 'ادوات': 'اداه', 'مراكز': 'مركز', 'انابيب': 'انبوب', 'فصوص': 'فص', 'اسماء':'اسم','تمارين':'تمرين','مواضيع':'موضوع','نقاط':'نقطه','افكار':'فكره','مفاهيم':'مفهوم','قوانين':'قانون','الوان':'لون','احجام':'حجم','اوزان':'وزن','اطوال':'طول','خطوط':'خط','دواير':'دايره','روابط':'رابط','شرايح':'شريحه','قوايم':'قايمه','اوراق':'ورقه','بذور':'بذره','ثمار':'ثمره','ازهار':'زهره','جوانب':'جانب','جلود':'جلد','عروق':'عرق','مجاري':'مجري','مسالك':'مسلك','مدارس':'مدرسه','صيادله':'صيدلي','اساتذه':'استاذ','تلاميذ':'تلميذ','زملاء':'زميل','اصدقاء':'صديق','ابناء':'ابن','بنات':'بنت','نساء':'مراه','رجال':'رجل','اطفال':'طفل','علماء':'عالم','ادباء':'اديب','شعراء':'شاعر','اخوه':'اخ','شيوخ':'شيخ','قراء':'قاري','مصاعد':'مصعد','نوافذ':'نافذه','مفاتيح':'مفتاح','اقفال':'قفل','حقايب':'حقيبه','اقلام':'قلم','دفاتر':'دفتر','كراسي':'كرسي','وسايد':'وساده','اغطيه':'غطاء','احذيه':'حذاء','هواتف':'هاتف','حواسيب':'حاسوب','ازرار':'زر','اسلاك':'سلك','مصابيح':'مصباح','مراوح':'مروحه','سلالم':'سلم','سفن':'سفينه','جسور':'جسر','انهار':'نهر','بحار':'بحر','جبال':'جبل','وديان':'وادي','صحاري':'صحراء','حدايق':'حديقه','اشجار':'شجره','ورود':'ورده','فواكه':'فاكهه','ثياب':'ثوب','ملابس':'ملبس','محامون':'محامي','قضاه':'قاضي','وزراء':'وزير','روساء':'رييس','ملوك':'ملك','امراء':'امير','جنود':'جندي','ضباط':'ضابط','عمال':'عامل','تجار':'تاجر','فلاحون':'فلاح','والدون':'والد','والدات':'والده','امهات':'ام','اباء':'اب','اخوات':'اخت','اعمام':'عم','عمات':'عمه','اخوال':'خال','خالات':'خاله','اجداد':'جد','جدات':'جده','احفاد':'حفيد','ازواج':'زوج','ايتام':'يتيم','ارامل':'ارمله','اقارب':'قريب','جيران':'جار','ضيوف':'ضيف','جرحي':'جريح','قتلي':'قتيل','اسري':'اسير','فقراء':'فقير','اغنياء':'غني','اهداف':'هدف','اماكن':'مكان','اوقات':'وقت','قواعد':'قاعده','زوار':'زاير','عملاء':'عميل','زباين':'زبون','خبراء':'خبير','حكماء':'حكيم','مكاتب':'مكتب','شوارع':'شارع','خضروات':'خضار','اطعمه':'طعام','اولاد':'ولد','اسقف':'سقف','اشعه':'شعاع','سكريات':'سكر','افواه':'فم','مواد':'ماده','جزييات':'جزيء','مناطق':'منطقه','حدود':'حد','ضفاير':'ضفيره','كهوف':'كهف','تلاليف':'تلفيف','امشاط':'مشط','الواح':'لوح','اقواس':'قوس','اقنيه':'قناه','تراقي':'ترقوه','دهاليز':'دهليز','اسناخ':'سنخ','فصيصات':'فصيص','محاور':'محور','مشابك':'مشبك','سرر':'سره','برابخ':'بربخ','جزر':'جزيره','انفاق':'نفق','اعشاب':'عشبه','ثدييات':'ثدي','شعور':'شعر','سحايا':'سحاء','وروك':'ورك','ذقون':'ذقن','شرجيات':'شرج','بواسير':'باسور','فتوق':'فتق','قروح':'قرحه','التواءات':'التواء','ندوب':'ندبه','بثور':'بثره','دمامل':'دمل','ثاليل':'ثولول' // v5.201 ثدييات/شعور/سحايا/بواسير/فتوق/ثآليل // v5.197 حكماء/مكاتب/شوارع/أولاد // v5.196 أهداف/أماكن/زوار/عملاء // v5.195 أعمام/عمات/أجداد/جيران // v5.194 والدات/أمهات/آباء/أخوات (v5.193 والدون) والدون محامون/قضاة/وزراء/جنود مدارس/صيادلة/نوافذ/سفن
    // v5.190 اسماء/تمارين/مواضيع/نقاط
  }; // v5.188 أجوبة/دروس/أطباء
    var BP_SING = {}; Object.keys(BP).forEach(function (k) { BP_SING[BP[k]] = 1; });
    var stemAr = function (t) {
      var a = t.replace(/^(وال|فال|بال|كال|لل|ال)/, function (m) { var r = t.slice(m.length); return BP[t] ? m : (r.length >= 3 || BP_SING[r] || BP[r] ? '' : m); });
      if (BP[a]) a = BP[a];
      // v5.177: suffix fixpoint like library search (هرمونات/خلايا).
      for (var i = 0; i < 3; i++) { var b = a.replace(/(ات|ون|ين|ها|هم|هن|ه)$/, function (m) { return a.length - m.length >= 3 ? '' : m; }); if (b === a) break; a = BP[b] || b; }
      return a;
    };
    var qToks = q.split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 8);
    var lim = Math.max(1, Math.min(200, Math.round(Number(limit)) || 50));
    if (!qToks.length || !Array.isArray(parts)) return [];
    var groups = {};
    parts.forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var hay = foldAr([p.ar, p.en, p.name, p.concept_ar, p.concept, p.fma, p.group]
        .map(function (v) { return String(v == null ? '' : v); }).join(' '));
      // Every query token must match (order-free): «قلب عضلة» works.
      var hayToks = {};
      // v5.175: Latin plurals ('arteries/muscles/bones') found no singular
      // part (substring only) — stem English plurals like library search.
      var stemEn = function (t) {
        if (!/^[a-z][a-z'-]*$/.test(t) || t.length < 5) return t;
        if (/ies$/.test(t)) return t.slice(0, -3) + 'y';
        if (/(?:s|x|z|ch|sh)es$/.test(t)) return t.slice(0, -2);
        if (/ss$/.test(t)) return t;
        return t.replace(/(ing|edly|ed|s)$/, function (m, suf, off, whole) { return whole.length - suf.length >= 3 ? '' : m; });
      };
      hay.split(/[^\p{L}\p{N}]+/u).filter(Boolean).forEach(function (t) { hayToks[stemAr(t)] = 1; hayToks[stemEn(t)] = 1; });
      if (!qToks.every(function (t) { return hay.indexOf(t) >= 0 || hayToks[stemAr(t)] || hayToks[stemEn(t)]; })) return;
      var key = String(p.concept_ar || p.concept || p.fma || p.ar || p.en || p.name || '');
      if (!key) return;
      if (!groups[key]) groups[key] = { concept: key, conceptEn: p.concept || '', fma: p.fma || '',
        count: 0, exact: false, sample: [] };
      var g = groups[key]; g.count++;
      if (foldAr(p.concept_ar) === q || foldAr(p.concept) === q) g.exact = true;
      if (g.sample.length < 3 && (p.ar || p.en)) g.sample.push(p.ar || p.en);
    });
    return Object.keys(groups).map(function (k) { return groups[k]; })
      .sort(function (a, b) { return (b.exact - a.exact) || (b.count - a.count) || a.concept.localeCompare(b.concept); })
      .slice(0, lim);
  }
  /* System isolation (v5.163): which parts stay visible when isolating one
   * system/layer. Pure plan (no mutation): caller applies visibility. */
  function isolateSystemParts(parts, system) {
    var list = Array.isArray(parts) ? parts : [];
    var visible = [], seen = {}, hidden = 0;
    list.forEach(function (p, i) {
      if (p && system && (p.layer === system || p.cat === system)) {
        var id = p.id != null ? p.id : i;
        if (!seen[id]) { seen[id] = 1; visible.push(id); }
      } else hidden++;
    });
    // matched=false tells the caller the system name is unknown (typo /
    // not downloaded) instead of silently blanking the whole viewer.
    return { system: system || null, matched: visible.length > 0,
      visibleIds: visible, visibleCount: visible.length, hiddenCount: hidden };
  }

  var ApexAnatomy = {
    VERSION: VERSION, SOURCE_NOTE: SOURCE_NOTE, SCENE_W: SCENE_W, SCENE_H: SCENE_H, TITLE_BAND: TITLE_BAND,
    TEMPLATES: TEMPLATES, getTemplate: getTemplate, listTemplates: listTemplates, templatePart: templatePart,
    FROZEN_FAMILIES: FROZEN_FAMILIES, isFrozenTemplate: isFrozenTemplate,
    lessonUsesFrozenTemplate: lessonUsesFrozenTemplate,
    parsePath: parsePath, samplePath: samplePath, pointAtLength: pointAtLength, pathBBox: pathBBox,
    layoutLabels: layoutLabels, labelCapacity: labelCapacity, splitSentences: splitSentences,
    sceneState: sceneState, stateFromSentences: stateFromSentences, renderScene: renderScene,
    validateLessonV2: validateLessonV2, normalizeLessonV2: normalizeLessonV2,
    REFERENCE_LESSONS: REFERENCE_LESSONS,
    lessonSceneToBoard: lessonSceneToBoard, lessonToBoard: lessonToBoard, boardSource: boardSource, explodedOffsets: explodedOffsets,
    searchAnatomyConcepts: searchAnatomyConcepts, isolateSystemParts: isolateSystemParts
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = ApexAnatomy;
  global.ApexAnatomy = ApexAnatomy;
})(typeof window !== 'undefined' ? window : globalThis);
