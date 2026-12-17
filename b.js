
// ===================================================================================================================
// ENGINE — scene graph + Canvas 2D renderer + pointer input. No AI, no network: everything here works offline.
// Elements are treated as immutable (copy-on-write), so an undo snapshot is just a shallow array copy.
// ===================================================================================================================
const BOXY = (e) => e.t === 'shape' || e.t === 'text' || e.t === 'image';
const lcache = new WeakMap();
function rrect(g, x, y, w, hh, r) { r = Math.min(r, w / 2, hh / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function edgePt(e, tx, ty) {
  const w2 = e.w / 2, h2 = e.h / 2, mx = e.x + w2, my = e.y + h2, dx = tx - mx, dy = ty - my; if (!dx && !dy) return [mx, my];
  let k; if (e.sh === 'ellipse') k = 1 / Math.sqrt((dx / w2) ** 2 + (dy / h2) ** 2); else if (e.sh === 'diamond') k = 1 / (Math.abs(dx) / w2 + Math.abs(dy) / h2); else k = 1 / Math.max(Math.abs(dx) / w2, Math.abs(dy) / h2);
  return [mx + dx * k, my + dy * k];
}
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let u = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; u = Math.max(0, Math.min(1, u)); return Math.hypot(px - (ax + u * dx), py - (ay + u * dy)); };

function createEngine(host, cb) {
  const cv = h('canvas', { class: 'wb-cv', 'aria-label': L('سبورة الرسم', 'Drawing board') }); host.append(cv);
  const ctx = cv.getContext('2d', { alpha: false });
  const S = { detail: 'pro', els: [], steps: [], by: new Map(), view: { x: 0, y: 0, z: 1 }, sel: new Set(), tool: 'select', shape: 'rect', color: 'auto', sw: 3, fill: false,
    undo: [], redo: [], live: null, drag: null, marq: null, focus: null, cache: null, W: 1, H: 1, dpr: 1, raf: 0, imgs: new Map(), erased: false, readonly: false };
  const ptrs = new Map(); let gest = null; let lastTap = { id: '', t: 0 };
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const ink = () => (dark() ? '#e8edf8' : '#182235');
  const bg = () => (dark() ? '#0b1220' : '#ffffff');
  const col = (c) => (c === 'auto' ? ink() : c);
  const reindex = () => { S.by = new Map(S.els.map((e) => [e.id, e])); };
  const req = () => { if (!S.raf) S.raf = requestAnimationFrame(() => { S.raf = 0; draw(); }); };
  const changed = (what) => { cb.changed && cb.changed(what); };

  // ----- geometry -----
  const toW = (sx, sy) => [(sx - S.view.x) / S.view.z, (sy - S.view.y) / S.view.z];
  const ends = (e) => {
    const A = e.from && S.by.get(e.from), B = e.to && S.by.get(e.to); const okA = A && BOXY(A), okB = B && BOXY(B);
    const ca = okA ? [A.x + A.w / 2, A.y + A.h / 2] : [e.x1, e.y1], cbb = okB ? [B.x + B.w / 2, B.y + B.h / 2] : [e.x2, e.y2];
    return [okA ? edgePt(A, cbb[0], cbb[1]) : ca, okB ? edgePt(B, ca[0], ca[1]) : cbb];
  };
  const bounds = (e) => {
    if (BOXY(e)) return [e.x, e.y, e.x + e.w, e.y + e.h];
    if (e.t === 'path') return e.bx; const [p, q] = ends(e); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])];
  };
  const union = (list) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const e of list) { const r = bounds(e); if (r[0] < a) a = r[0]; if (r[1] < b) b = r[1]; if (r[2] > c) c = r[2]; if (r[3] > d) d = r[3]; } return list.length ? [a, b, c, d] : null; };
  function hit(e, x, y, tol) {
    if (e.hid && S.tool !== 'select') return false;
    if (BOXY(e)) return x >= e.x - tol && x <= e.x + e.w + tol && y >= e.y - tol && y <= e.y + e.h + tol;
    if (e.t === 'path') { const b = e.bx, m = tol + e.sw; if (x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) return false; const p = e.pts; if (p.length === 2) return Math.hypot(x - p[0], y - p[1]) <= m; for (let i = 0; i + 3 < p.length; i += 2) if (segDist(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= m) return true; return false; }
    const [p, q] = ends(e); return segDist(x, y, p[0], p[1], q[0], q[1]) <= tol + e.sw + 2;
  }
  const topAt = (x, y, tol = 6 / S.view.z, skip) => { for (let i = S.els.length - 1; i >= 0; i--) { const e = S.els[i]; if (skip && skip === e.id) continue; if (lecHidden(e)) continue; if (hit(e, x, y, tol)) return e; } return null; };
  const boxAt = (x, y, skip) => { for (let i = S.els.length - 1; i >= 0; i--) { const e = S.els[i]; if (e.t === 'shape' && e.id !== skip && !e.hid && x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h) return e; } return null; };
  const groupOf = (e) => (e.g ? S.els.filter((o) => o.g === e.g).map((o) => o.id) : [e.id]);
  const selEls = () => S.els.filter((e) => S.sel.has(e.id));
  const lecHidden = (e) => !!(S.focus && S.focus.shown && e.s && !S.focus.shown.has(e.s));

  // ----- history -----
  function snap() { S.undo.push({ els: S.els.slice(), steps: S.steps.slice() }); if (S.undo.length > LIM.hist) S.undo.shift(); S.redo.length = 0; }
  function restore(s) { S.els = s.els.slice(); S.steps = s.steps.slice(); reindex(); S.sel = new Set([...S.sel].filter((id) => S.by.has(id))); S.cache = null; req(); changed('hist'); cb.selection && cb.selection(); }
  const undo = () => { if (!S.undo.length) return; S.redo.push({ els: S.els.slice(), steps: S.steps.slice() }); restore(S.undo.pop()); };
  const redo = () => { if (!S.redo.length) return; S.undo.push({ els: S.els.slice(), steps: S.steps.slice() }); restore(S.redo.pop()); };
  const put = (e) => { const i = S.els.findIndex((o) => o.id === e.id); if (i >= 0) { S.els[i] = e; S.by.set(e.id, e); } };
  const addEls = (list, sel) => { const room = LIM.els - S.els.length; if (room <= 0) { toast(L('بلغت الحد الأقصى لعدد العناصر', 'Element limit reached'), 'err'); return []; } const add = list.slice(0, room); S.els.push(...add); add.forEach((e) => S.by.set(e.id, e)); if (sel) S.sel = new Set(add.map((e) => e.id)); S.cache = null; req(); changed('add'); cb.selection && cb.selection(); return add; };
  const mkBase = (o) => ({ id: uid(), c: S.color, sw: S.sw, ...o });

  // ----- rendering -----
  function drawEl(g, e, alpha) {
    g.save(); g.globalAlpha = alpha * (e.hid ? 0.15 : 1); g.lineCap = 'round'; g.lineJoin = 'round';
    if (e.t === 'shape') {
      g.beginPath();
      if (e.sh === 'ellipse') g.ellipse(e.x + e.w / 2, e.y + e.h / 2, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
      else if (e.sh === 'diamond') { g.moveTo(e.x + e.w / 2, e.y); g.lineTo(e.x + e.w, e.y + e.h / 2); g.lineTo(e.x + e.w / 2, e.y + e.h); g.lineTo(e.x, e.y + e.h / 2); g.closePath(); }
      else if (e.sh === 'round') rrect(g, e.x, e.y, e.w, e.h, 18); else if (e.sh === 'pill') rrect(g, e.x, e.y, e.w, e.h, e.h / 2); else g.rect(e.x, e.y, e.w, e.h);
      if (e.f === 'note') { g.fillStyle = '#fef08a'; g.fill(); } else if (e.f) { g.save(); g.globalAlpha *= 0.16; g.fillStyle = e.f; g.fill(); g.restore(); }
      g.strokeStyle = e.f === 'note' ? '#ca8a04' : col(e.c); g.lineWidth = e.sw; g.stroke();
      if (e.tx) drawLabel(g, e, e.f === 'note' ? '#1f2937' : ink());
    } else if (e.t === 'text') {
      const key = e.tx + '|' + e.fs + '|' + e.w; let c = lcache.get(e); if (!c || c.k !== key) { c = { k: key, lines: wrapText(e.tx, e.fs, e.w) }; lcache.set(e, c); }
      const rtl = isAr(e.tx); g.fillStyle = col(e.c); g.font = e.fs + 'px ' + FONT; g.textBaseline = 'middle'; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = rtl ? 'right' : 'left';
      c.lines.forEach((ln, i) => g.fillText(ln, rtl ? e.x + e.w - 4 : e.x + 4, e.y + 3 + (i + 0.5) * e.fs * 1.35));
    } else if (e.t === 'path') {
      g.strokeStyle = col(e.c); g.lineWidth = e.sw; if (e.hl) g.globalAlpha *= 0.35; strokePts(g, e.pts);
    } else if (e.t === 'line' || e.t === 'arrow') {
      const [p, q] = ends(e); g.strokeStyle = col(e.c); g.fillStyle = col(e.c); g.lineWidth = e.sw;
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      if (e.hd) { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), s = 11 + e.sw * 2.2; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] - s * Math.cos(a - 0.45), q[1] - s * Math.sin(a - 0.45)); g.lineTo(q[0] - s * Math.cos(a + 0.45), q[1] - s * Math.sin(a + 0.45)); g.closePath(); g.fill(); }
      if (e.tx) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; g.font = '600 17px ' + FONT; g.direction = isAr(e.tx) ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(e.tx).width + 12; g.fillStyle = bg(); g.fillRect(mx - tw / 2, my - 12, tw, 24); g.fillStyle = ink(); g.fillText(e.tx, mx, my + 1); }
    } else if (e.t === 'image') {
      let im = S.imgs.get(e.img); if (!im) { im = new Image(); im.decoding = 'async'; im.onload = req; im.src = e.img; S.imgs.set(e.img, im); }
      if (im.complete && im.naturalWidth) g.drawImage(im, e.x, e.y, e.w, e.h); else { g.strokeStyle = col('auto'); g.strokeRect(e.x, e.y, e.w, e.h); }
    }
    g.restore();
  }
  function drawLabel(g, e, color) {
    const key = e.tx + '|' + e.fs + '|' + e.w; let c = lcache.get(e); if (!c || c.k !== key) { c = { k: key, lines: wrapText(e.tx, e.fs, e.w - 16) }; lcache.set(e, c); }
    g.fillStyle = color; g.font = e.fs + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = isAr(e.tx) ? 'rtl' : 'ltr';
    const lh = e.fs * 1.35, y0 = e.y + e.h / 2 - ((c.lines.length - 1) * lh) / 2; c.lines.forEach((ln, i) => g.fillText(ln, e.x + e.w / 2, y0 + i * lh));
  }
  function strokePts(g, p) {
    g.beginPath(); g.moveTo(p[0], p[1]);
    if (p.length <= 4) g.lineTo(p[p.length - 2], p[p.length - 1]);
    else { for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); g.lineTo(p[p.length - 2], p[p.length - 1]); }
    g.stroke();
  }
  function setT(g, ox, oy, z, d) { g.setTransform(d * z, 0, 0, d * z, d * ox, d * oy); }
  function drawScene(g, list, view, W, Hh, skip, d, forExport) {
    const z = view.z, x0 = -view.x / z - 40, y0 = -view.y / z - 40, x1 = x0 + W / z + 80, y1 = y0 + Hh / z + 80;
    const rv = !forExport && S.reveal && S.focus && S.reveal.cur === S.focus.cur ? S.reveal : null;
    const seq = rv ? list.filter((e) => e.s === rv.cur && !e.hid) : [];
    const pos = rv ? rv.p * seq.length : 0; const rank = new Map(seq.map((e, i) => [e.id, i]));
    let pen = null;
    for (const e of list) {
      if (skip && skip.has(e.id)) continue; if (forExport && e.hid) continue; if (!forExport && lecHidden(e)) continue;
      const b = bounds(e); if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue;
      if (rv && rank.has(e.id)) {
        const i = rank.get(e.id);
        if (i >= pos) continue;
        if (i + 1 > pos) {
          const f = pos - i, flat = tracePts(e);
          if (flat) { pen = drawTrace(g, e, flat, f); continue; }
          const pad = 12 / z, bx = b[0] - pad, by = b[1] - pad, bw = b[2] - b[0] + 2 * pad, bh = b[3] - b[1] + 2 * pad;
          g.save(); g.beginPath(); g.rect(bx, by, bw * f, bh); g.clip(); drawEl(g, e, 1); g.restore();
          pen = { x: bx + bw * f, y: b[1] + (b[3] - b[1]) / 2 }; continue;
        }
      }
      const dim = !forExport && S.focus && e.s && e.s !== S.focus.cur ? 0.3 : 1; drawEl(g, e, dim);
    }
    if (pen && S.pen !== false) drawPen(g, pen.x, pen.y, z);
  }
  function tracePts(e) {
    const dens = S.detail === 'max' ? 3 : S.detail === 'std' ? 12 : 6;
    const P = [];
    if ((e.t === 'line' || e.t === 'arrow') && [e.x1, e.y1, e.x2, e.y2].every(Number.isFinite)) P.push(e.x1, e.y1, e.x2, e.y2);
    else if (e.t === 'shape' && [e.x, e.y, e.w, e.h].every(Number.isFinite)) {
      const x = e.x, y = e.y, w = e.w, hh = e.h;
      if (e.sh === 'ellipse' || e.sh === 'oval') { const n = Math.max(32, Math.round((w + hh) / dens)); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; P.push(x + w / 2 + Math.cos(a) * w / 2, y + hh / 2 + Math.sin(a) * hh / 2); } }
      else if (e.sh === 'diamond') P.push(x + w / 2, y, x + w, y + hh / 2, x + w / 2, y + hh, x, y + hh / 2, x + w / 2, y);
      else P.push(x, y, x + w, y, x + w, y + hh, x, y + hh, x, y);
    } else return null;
    return P;
  }
  function drawTrace(g, e, flat, f) {
    const Pt = []; for (let i = 0; i < flat.length; i += 2) Pt.push([flat[i], flat[i + 1]]);
    const lens = []; let L = 0;
    for (let k = 1; k < Pt.length; k++) { const d = Math.hypot(Pt[k][0] - Pt[k - 1][0], Pt[k][1] - Pt[k - 1][1]); lens.push(d); L += d; }
    let left = Math.max(0, Math.min(1, f)) * L; const out = [Pt[0]]; let tip = Pt[0];
    for (let k = 1; k < Pt.length; k++) {
      const d = lens[k - 1];
      if (left >= d) { out.push(Pt[k]); left -= d; tip = Pt[k]; }
      else { if (d > 0) { const t = left / d; tip = [Pt[k - 1][0] + (Pt[k][0] - Pt[k - 1][0]) * t, Pt[k - 1][1] + (Pt[k][1] - Pt[k - 1][1]) * t]; out.push(tip); } break; }
    }
    if (out.length > 1) {
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col(e.c);
      g.lineWidth = (e.sw || 3) * (0.8 + 0.35 * Math.min(1, f * 5));
      g.beginPath(); g.moveTo(out[0][0], out[0][1]); for (let k = 1; k < out.length; k++) g.lineTo(out[k][0], out[k][1]); g.stroke(); g.restore();
    }
    return { x: tip[0], y: tip[1] };
  }
  function drawPen(g, x, y, z) {
    g.save(); g.fillStyle = '#f59e0b'; g.strokeStyle = '#1f2937'; g.lineWidth = 1.5 / z;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 / z, y - 26 / z); g.lineTo(x + 22 / z, y - 16 / z); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  function drawBase(g, skip) {
    const d = S.dpr, v = S.view; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = bg(); g.fillRect(0, 0, cv.width, cv.height);
    setT(g, v.x, v.y, v.z, d);
    // dot grid + workspace border (cheap, view-culled)
    const step = v.z < 0.35 ? 400 : v.z < 0.7 ? 200 : 100; g.fillStyle = dark() ? 'rgba(255,255,255,.13)' : 'rgba(15,23,42,.14)';
    const gx0 = Math.max(0, Math.floor(-v.x / v.z / step) * step), gx1 = Math.min(WS.w, -v.x / v.z + S.W / v.z), gy0 = Math.max(0, Math.floor(-v.y / v.z / step) * step), gy1 = Math.min(WS.h, -v.y / v.z + S.H / v.z); const ds = 2.4 / v.z;
    for (let x = gx0; x <= gx1; x += step) for (let y = gy0; y <= gy1; y += step) g.fillRect(x - ds / 2, y - ds / 2, ds, ds);
    g.strokeStyle = dark() ? 'rgba(255,255,255,.25)' : 'rgba(15,23,42,.25)'; g.lineWidth = 1.5 / v.z; g.setLineDash([10 / v.z, 8 / v.z]); g.strokeRect(0, 0, WS.w, WS.h); g.setLineDash([]);
    drawScene(g, S.els, v, S.W, S.H, skip, d, false);
  }
  const vkey = () => S.view.x + '|' + S.view.y + '|' + S.view.z + '|' + S.W + '|' + dark();
  function beginCache(skipIds) {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { alpha: false });
    const skip = new Set(skipIds); drawBase(g, skip); S.cache = { cv: c, skip, key: vkey() };
  }
  const endCache = () => { S.cache = null; req(); };
  function draw() {
    const g = ctx; const d = S.dpr, v = S.view;
    if (S.cache && !S.reveal && S.cache.key === vkey()) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(S.cache.cv, 0, 0); setT(g, v.x, v.y, v.z, d); for (const e of S.els) if (S.cache.skip.has(e.id) && !lecHidden(e)) drawEl(g, e, 1); }
    else { if (S.cache) S.cache = null; drawBase(g, null); setT(g, v.x, v.y, v.z, d); }
    if (S.live) drawLive(g);
    g.setTransform(d, 0, 0, d, 0, 0); drawOverlay(g);
  }
  function drawLive(g) {
    const l = S.live;
    if (l.t === 'path') { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col(l.c); g.lineWidth = l.sw; if (l.hl) g.globalAlpha = 0.35; strokePts(g, l.pts.length < 4 ? [l.pts[0], l.pts[1], l.pts[0] + 0.01, l.pts[1]] : l.pts); g.restore(); }
    else if (l.t === 'shape') drawEl(g, { ...l, x: Math.min(l.x0, l.x1), y: Math.min(l.y0, l.y1), w: Math.abs(l.x1 - l.x0), h: Math.abs(l.y1 - l.y0) }, 0.85);
    else if (l.t === 'line' || l.t === 'arrow') drawEl(g, { ...l, x1: l.x0, y1: l.y0, x2: l.x1, y2: l.y1, from: undefined, to: undefined }, 0.85);
  }
  function drawOverlay(g) {
    const v = S.view; const sx = (x) => x * v.z + v.x, sy = (y) => y * v.z + v.y; const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#7656D6';
    if (S.focus && S.focus.cur) { const r = union(S.els.filter((e) => e.s === S.focus.cur && !e.hid)); if (r) { g.save(); g.strokeStyle = '#f59e0b'; g.lineWidth = 3; g.setLineDash([]); g.shadowColor = '#f59e0b'; g.shadowBlur = 14; g.strokeRect(sx(r[0]) - 8, sy(r[1]) - 8, (r[2] - r[0]) * v.z + 16, (r[3] - r[1]) * v.z + 16); g.restore(); } }
    const sel = selEls();
    if (sel.length) {
      g.save(); g.strokeStyle = acc; g.fillStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([6, 4]);
      for (const e of sel) { const r = bounds(e); g.strokeRect(sx(r[0]) - 4, sy(r[1]) - 4, (r[2] - r[0]) * v.z + 8, (r[3] - r[1]) * v.z + 8); }
      g.setLineDash([]); const hd = handles(); for (const p of hd) { g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fill(); g.stroke(); } g.restore();
    }
    if (S.marq) { const m = S.marq; g.save(); g.strokeStyle = acc; g.fillStyle = acc + '22'; g.setLineDash([5, 4]); const x = sx(Math.min(m.x0, m.x1)), y = sy(Math.min(m.y0, m.y1)), w = Math.abs(m.x1 - m.x0) * v.z, hh = Math.abs(m.y1 - m.y0) * v.z; g.fillRect(x, y, w, hh); g.strokeRect(x, y, w, hh); g.restore(); }
  }
  function handles() {
    if (S.sel.size !== 1 || S.readonly) return []; const e = S.by.get([...S.sel][0]); if (!e) return []; const v = S.view;
    if (e.t === 'line' || e.t === 'arrow') { const [p, q] = ends(e); return [{ k: 'p1', x: p[0] * v.z + v.x, y: p[1] * v.z + v.y }, { k: 'p2', x: q[0] * v.z + v.x, y: q[1] * v.z + v.y }]; }
    if (e.t === 'path') return []; return [{ k: 'size', x: (e.x + e.w) * v.z + v.x + 4, y: (e.y + e.h) * v.z + v.y + 4 }];
  }

  // ----- view -----
  function resize() {
    const r = host.getBoundingClientRect(); const W = Math.max(40, Math.round(r.width)), Hh = Math.max(40, Math.round(r.height)); const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (W === S.W && Hh === S.H && dpr === S.dpr) return; S.W = W; S.H = Hh; S.dpr = dpr; cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); cv.style.width = W + 'px'; cv.style.height = Hh + 'px'; S.cache = null; req();
  }
  function fit(list, pad = 60) {
    let r = union((list || S.els).filter((e) => !e.hid)); if (!r) r = [0, 0, 1600, 1000]; const bw = Math.max(80, r[2] - r[0]), bh = Math.max(80, r[3] - r[1]);
    const z = clamp(Math.min((S.W - pad) / bw, (S.H - pad) / bh), 0.12, 1.6); S.view.z = z; S.view.x = S.W / 2 - ((r[0] + r[2]) / 2) * z; S.view.y = S.H / 2 - ((r[1] + r[3]) / 2) * z; S.cache = null; req(); cb.view && cb.view();
  }
  function zoomAt(f, px = S.W / 2, py = S.H / 2) { const v = S.view; const z = clamp(v.z * f, 0.1, 5); const k = z / v.z; v.x = px - (px - v.x) * k; v.y = py - (py - v.y) * k; v.z = z; S.cache = null; req(); cb.view && cb.view(); }

  // ----- pointer input -----
  const pos = (ev) => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  function handleAt(sx, sy) { for (const hd of handles()) if (Math.hypot(sx - hd.x, sy - hd.y) <= 22) return hd; return null; }
  function cancelOp() {
    const d = S.drag; S.live = null; S.marq = null;
    if (d && d.k === 'move' && d.moved && d.base) { S.els = d.base.els.slice(); reindex(); S.undo.pop(); }
    if (d && (d.k === 'resize' || d.k === 'p1' || d.k === 'p2') && d.moved && d.base) { S.els = d.base.els.slice(); reindex(); S.undo.pop(); }
    S.drag = null; if (S.cache) endCache(); req();
  }
  function down(ev) {
    if (S.readonly) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    const [sx, sy] = pos(ev); ptrs.set(ev.pointerId, { x: sx, y: sy });
    if (ptrs.size === 2) { cancelOp(); const [a, b] = [...ptrs.values()]; gest = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, v0: { ...S.view } }; return; }
    if (ptrs.size > 2) return; if (ev.button === 2) return;
    const [x, y] = toW(sx, sy); const tool = (ev.button === 1) ? 'hand' : S.tool;
    if (tool === 'hand') { S.drag = { k: 'pan', sx, sy, v0: { ...S.view } }; return; }
    if (tool === 'pen' || tool === 'hl') {
      S.live = { t: 'path', pts: [x, y], c: S.color, sw: tool === 'hl' ? Math.max(14, S.sw * 4) : S.sw, hl: tool === 'hl' ? 1 : 0 }; S.drag = { k: 'stroke' }; beginCache([]); req(); return;
    }
    if (tool === 'erase') { S.drag = { k: 'erase', snapped: false, any: false }; eraseAt(x, y); return; }
    if (tool === 'text') { S.drag = { k: 'tap', sx, sy, x, y, tool }; return; }
    if (tool === 'shape' || tool === 'note') { S.live = { t: 'shape', sh: tool === 'note' ? 'note' : S.shape, x0: x, y0: y, x1: x, y1: y, c: S.color, sw: S.sw, f: tool === 'note' ? 'note' : (S.fill ? (S.color === 'auto' ? '#64748b' : S.color) : ''), tx: '', fs: 20, w: 0, h: 0 }; S.drag = { k: 'shape', tool, sx, sy }; req(); return; }
    if (tool === 'line' || tool === 'arrow') { const a = boxAt(x, y); S.live = { t: tool, x0: x, y0: y, x1: x, y1: y, c: S.color, sw: S.sw, hd: tool === 'arrow' ? 1 : 0, from: a ? a.id : undefined }; S.drag = { k: 'line', tool }; req(); return; }
    // select tool
    const hd = handleAt(sx, sy);
    if (hd) { const e = S.by.get([...S.sel][0]); S.drag = { k: hd.k === 'size' ? 'resize' : hd.k, id: e.id, orig: e, moved: false, base: { els: S.els.slice() }, x, y }; return; }
    const e = topAt(x, y, 8 / S.view.z);
    if (e) {
      const ids = groupOf(e); if (ev.shiftKey) { ids.forEach((i) => (S.sel.has(i) ? S.sel.delete(i) : S.sel.add(i))); } else if (!S.sel.has(e.id)) S.sel = new Set(ids);
      S.drag = { k: 'move', sx, sy, x, y, moved: false, hitId: e.id, base: { els: S.els.slice() } }; cb.selection && cb.selection(); req(); return;
    }
    if (!ev.shiftKey) { S.sel.clear(); cb.selection && cb.selection(); }
    S.marq = { x0: x, y0: y, x1: x, y1: y }; S.drag = { k: 'marq' }; req();
  }
  function move(ev) {
    const p = ptrs.get(ev.pointerId); if (!p || S.readonly) return; const [sx, sy] = pos(ev); p.x = sx; p.y = sy;
    if (gest && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()]; const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const z = clamp(gest.v0.z * dist / gest.d0, 0.1, 5); const k = z / gest.v0.z;
      S.view.z = z; S.view.x = mx - (gest.mx - gest.v0.x) * k; S.view.y = my - (gest.my - gest.v0.y) * k; S.cache = null; req(); cb.view && cb.view(); return;
    }
    const d = S.drag; if (!d) return; const [x, y] = toW(sx, sy);
    switch (d.k) {
      case 'pan': S.view.x = d.v0.x + (sx - d.sx); S.view.y = d.v0.y + (sy - d.sy); S.cache = null; req(); break;
      case 'stroke': {
        const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev]; const pts = S.live.pts; const minD = 1.4 / S.view.z;
        for (const e2 of (evs.length ? evs : [ev])) { if (pts.length >= LIM.pts * 2) break; const [qx, qy] = toW(...pos(e2)); const lx = pts[pts.length - 2], ly = pts[pts.length - 1]; if (Math.hypot(qx - lx, qy - ly) >= minD) pts.push(qx, qy); }
        req(); break;
      }
      case 'erase': eraseAt(x, y); break;
      case 'shape': case 'line': { S.live.x1 = x; S.live.y1 = y; req(); break; }
      case 'marq': { S.marq.x1 = x; S.marq.y1 = y; req(); break; }
      case 'tap': break;
      case 'move': {
        if (!d.moved) { if (Math.hypot(sx - d.sx, sy - d.sy) < 6) break; d.moved = true; snap(); beginCache([...S.sel]); }
        let dx = x - d.x, dy = y - d.y; const sel = d.base.els.filter((e) => S.sel.has(e.id)); const r = union(sel);
        if (r) { dx = clamp(dx, -r[0], WS.w - r[2]); dy = clamp(dy, -r[1], WS.h - r[3]); }
        for (const e of sel) { if ((e.t === 'line' || e.t === 'arrow') && e.from && e.to) continue; put(shifted(e, dx, dy)); }
        req(); cb.live && cb.live(); break;
      }
      case 'resize': {
        if (!d.moved) { if (Math.hypot(x - d.x, y - d.y) * S.view.z < 4) break; d.moved = true; snap(); beginCache([d.id]); }
        const o = d.orig; if (o.t === 'text') { const f = clamp((x - o.x) / o.w, 0.3, 6); const fs = clamp(Math.round(o.fs * f), 8, 120); const sz = sizeText(o.tx, fs); put({ ...o, fs, w: sz.w, h: sz.h }); }
        else if (o.t === 'image') { const w = clamp(x - o.x, 30, 2000); put({ ...o, w, h: Math.round(w * o.h / o.w) }); }
        else put({ ...o, w: clamp(x - o.x, 30, WS.w - o.x), h: clamp(y - o.y, 24, WS.h - o.y) });
        req(); break;
      }
      case 'p1': case 'p2': {
        if (!d.moved) { if (Math.hypot(x - d.x, y - d.y) * S.view.z < 4) break; d.moved = true; snap(); beginCache([d.id]); }
        const o = d.orig, [pp, qq] = ends(o); const base = { ...o, x1: pp[0], y1: pp[1], x2: qq[0], y2: qq[1] };
        if (d.k === 'p1') { base.x1 = cx(x); base.y1 = cy(y); delete base.from; } else { base.x2 = cx(x); base.y2 = cy(y); delete base.to; }
        put(base); req(); break;
      }
    }
  }
  function shifted(e, dx, dy) {
    if (BOXY(e)) return { ...e, x: e.x + dx, y: e.y + dy };
    if (e.t === 'path') { const pts = e.pts.slice(); for (let i = 0; i < pts.length; i += 2) { pts[i] += dx; pts[i + 1] += dy; } return pathBox({ ...e, pts }); }
    return { ...e, x1: e.x1 + dx, y1: e.y1 + dy, x2: e.x2 + dx, y2: e.y2 + dy };
  }
  function up(ev) {
    const had = ptrs.delete(ev.pointerId); if (!had) return; try { cv.releasePointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    if (gest) { if (ptrs.size < 2) gest = ptrs.size ? gest : null; if (ptrs.size === 0) gest = null; return; }
    const d = S.drag; S.drag = null; if (!d) return; const [sx, sy] = pos(ev); const [x, y] = toW(sx, sy);
    switch (d.k) {
      case 'stroke': {
        const l = S.live; S.live = null; let pts = l.pts; if (pts.length < 4) pts = [pts[0], pts[1], pts[0] + 0.1, pts[1] + 0.1];
        snap(); const e = pathBox({ id: uid(), t: 'path', pts: pts.map((v, i) => Math.round((i % 2 ? clamp(v, 0, WS.h) : clamp(v, 0, WS.w)) * 10) / 10), c: l.c, sw: l.sw, hl: l.hl }); if (l.hl) e.hl = 1; S.cache = null; addEls([e], false); break;
      }
      case 'erase': endCache(); if (d.any) { S.cache = null; changed('erase'); } break;
      case 'shape': {
        const l = S.live; S.live = null; let w = Math.abs(l.x1 - l.x0), hh = Math.abs(l.y1 - l.y0), px = Math.min(l.x0, l.x1), py = Math.min(l.y0, l.y1);
        if (w < 14 && hh < 14) { w = d.tool === 'note' ? 200 : 170; hh = d.tool === 'note' ? 130 : 100; px = l.x0 - w / 2; py = l.y0 - hh / 2; }
        px = clamp(px, 0, WS.w - w); py = clamp(py, 0, WS.h - hh); snap(); const e = { id: uid(), t: 'shape', sh: l.sh, x: px, y: py, w, h: hh, c: l.c, sw: l.sw, tx: '', fs: 20 }; if (l.f) e.f = l.f; addEls([e], true); setTool('select'); if (d.tool === 'note' && cb.editText) cb.editText(S.by.get(e.id)); break;
      }
      case 'line': {
        const l = S.live; S.live = null; if (Math.hypot(l.x1 - l.x0, l.y1 - l.y0) * S.view.z < 12) { req(); break; }
        const b = boxAt(x, y, l.from); snap(); const e = { id: uid(), t: l.t, x1: cx(l.x0), y1: cy(l.y0), x2: cx(l.x1), y2: cy(l.y1), c: l.c, sw: l.sw, hd: l.hd }; if (l.from) e.from = l.from; if (b) e.to = b.id; addEls([e], true); setTool('select'); break;
      }
      case 'marq': {
        const m = S.marq; S.marq = null; const a = Math.min(m.x0, m.x1), b = Math.min(m.y0, m.y1), c = Math.max(m.x0, m.x1), dd = Math.max(m.y0, m.y1);
        if (c - a > 3 && dd - b > 3) for (const e of S.els) { if (e.hid || lecHidden(e)) continue; const r = bounds(e); if (r[2] >= a && r[0] <= c && r[3] >= b && r[1] <= dd) groupOf(e).forEach((i) => S.sel.add(i)); }
        cb.selection && cb.selection(); req(); break;
      }
      case 'tap': { if (Math.hypot(sx - d.sx, sy - d.sy) < 10 && cb.editText) cb.editText(null, d.x, d.y); break; }
      case 'move': {
        if (d.moved) { endCache(); changed('move'); break; }
        const now = Date.now(); const e = S.by.get(d.hitId); if (e && lastTap.id === e.id && now - lastTap.t < 380 && (e.t === 'text' || e.t === 'shape' || e.t === 'arrow' || e.t === 'line') && cb.editText) { cb.editText(e); lastTap = { id: '', t: 0 }; } else lastTap = { id: d.hitId, t: now };
        req(); break;
      }
      case 'resize': if (d.moved) { endCache(); changed('resize'); } break;
      case 'p1': case 'p2': {
        if (!d.moved) break; endCache(); const e = S.by.get(d.id); const hitB = boxAt(x, y, d.id);
        if (e && hitB) put({ ...e, [d.k === 'p1' ? 'from' : 'to']: hitB.id }); S.cache = null; req(); changed('end'); break;
      }
      case 'pan': cb.view && cb.view(); break;
    }
  }
  function eraseAt(x, y) {
    const d = S.drag; const tol = Math.max(8, 14 / S.view.z); const dead = new Set();
    for (const e of S.els) if (hit(e, x, y, tol) && !lecHidden(e)) dead.add(e.id);
    if (!dead.size) return; for (const e of S.els) if ((e.from && dead.has(e.from)) || (e.to && dead.has(e.to))) dead.add(e.id);
    if (d && !d.snapped) { snap(); d.snapped = true; } if (d) d.any = true;
    S.els = S.els.filter((e) => !dead.has(e.id)); reindex(); dead.forEach((i) => S.sel.delete(i)); S.cache = null; req(); cb.selection && cb.selection();
  }
  function wheel(ev) {
    ev.preventDefault(); const [sx, sy] = pos(ev);
    if (ev.ctrlKey) zoomAt(Math.exp(-ev.deltaY * 0.012), sx, sy); else { S.view.x -= ev.deltaX * (ev.shiftKey ? 0 : 1) + (ev.shiftKey ? ev.deltaY : 0); S.view.y -= ev.shiftKey ? 0 : ev.deltaY; S.cache = null; req(); cb.view && cb.view(); }
  }
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) gest = null; cancelOp(); });
  cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null; if (ro) ro.observe(host); window.addEventListener('resize', resize);

  // ----- operations used by the UI -----
  function setTool(tl, shape) { S.tool = tl; if (shape) S.shape = shape; cv.style.cursor = tl === 'hand' ? 'grab' : tl === 'select' ? 'default' : 'crosshair'; cb.tool && cb.tool(); }
  function selectIds(ids) { S.sel = new Set(ids); cb.selection && cb.selection(); req(); }
  function del() { const ids = new Set(S.sel); if (!ids.size) return; snap(); for (const e of S.els) if ((e.from && ids.has(e.from)) || (e.to && ids.has(e.to))) ids.add(e.id); S.els = S.els.filter((e) => !ids.has(e.id)); reindex(); S.sel.clear(); S.cache = null; req(); changed('del'); cb.selection && cb.selection(); }
  function dup() {
    const src = selEls(); if (!src.length) return; snap(); const map = new Map(), gm = new Map(); src.forEach((e) => map.set(e.id, uid()));
    const out = src.map((e) => { const c = { ...shifted(e, 36, 36), id: map.get(e.id) }; if (e.g) { if (!gm.has(e.g)) gm.set(e.g, uid()); c.g = gm.get(e.g); } if (e.from) { if (map.has(e.from)) c.from = map.get(e.from); else delete c.from; } if (e.to) { if (map.has(e.to)) c.to = map.get(e.to); else delete c.to; } if ((e.from && !map.has(e.from)) || (e.to && !map.has(e.to))) { const [p, q] = ends(e); c.x1 = p[0] + 36; c.y1 = p[1] + 36; c.x2 = q[0] + 36; c.y2 = q[1] + 36; } return c; });
    S.cache = null; addEls(out, true);
  }
  const patchSel = (fn) => { const ids = S.sel; if (!ids.size) return; snap(); S.els = S.els.map((e) => (ids.has(e.id) ? fn(e) : e)); reindex(); S.cache = null; req(); changed('patch'); };
  function setColor(c) { S.color = c; if (S.sel.size) patchSel((e) => (e.t === 'image' ? e : { ...e, c, ...(e.t === 'shape' && e.f && e.f !== 'note' ? { f: c === 'auto' ? '#64748b' : c } : {}) })); cb.tool && cb.tool(); }
  function setSw(w) { S.sw = w; if (S.sel.size) patchSel((e) => (e.t === 'text' || e.t === 'image' ? e : { ...e, sw: w })); cb.tool && cb.tool(); }
  function setFill(on) { S.fill = on; if (S.sel.size) patchSel((e) => { if (e.t !== 'shape' || e.f === 'note') return e; const n = { ...e }; if (on) n.f = e.c === 'auto' ? '#64748b' : e.c; else delete n.f; return n; }); cb.tool && cb.tool(); }
  function setFs(delta) { patchSel((e) => { if (e.t === 'text') { const fs = clamp(e.fs + delta, 8, 120); const z = sizeText(e.tx, fs); return { ...e, fs, w: z.w, h: z.h }; } if (e.t === 'shape') return { ...e, fs: clamp(e.fs + delta, 8, 80) }; return e; }); }
  function setText(id, tx, create) {
    tx = str(tx, LIM.text);
    if (create && !id) { if (!tx.trim()) return; snap(); const fs = clamp(Math.round(24 / Math.max(S.view.z, 0.5)), 18, 48); const z = sizeText(tx, fs); const e = { id: uid(), t: 'text', x: clamp(create.x, 0, WS.w - z.w), y: clamp(create.y, 0, WS.h - z.h), w: z.w, h: z.h, tx, fs, c: S.color, sw: 2 }; addEls([e], true); setTool('select'); return; }
    const e = S.by.get(id); if (!e || e.tx === tx) return; snap();
    if (e.t === 'text') { if (!tx.trim()) { S.els = S.els.filter((o) => o.id !== id); reindex(); S.sel.delete(id); } else { const z = sizeText(tx, e.fs); put({ ...e, tx, w: z.w, h: z.h }); } }
    else put({ ...e, tx: str(tx, LIM.label * 2) });
    S.cache = null; req(); changed('text'); cb.selection && cb.selection();
  }
  function group(on) { const ids = [...S.sel]; if (ids.length < 2 && on) return; const g = on ? uid() : null; patchSel((e) => { const n = { ...e }; if (g) n.g = g; else delete n.g; return n; }); }
  function toggleHide() { const els = selEls(); if (!els.length) return; const hide = !els.every((e) => e.hid); patchSel((e) => { const n = { ...e }; if (hide) n.hid = 1; else delete n.hid; return n; }); }
  function showAll() { if (!S.els.some((e) => e.hid)) return; snap(); S.els = S.els.map((e) => { if (!e.hid) return e; const n = { ...e }; delete n.hid; return n; }); reindex(); S.cache = null; req(); changed('show'); }
  function front() { if (!S.sel.size) return; snap(); S.els = [...S.els.filter((e) => !S.sel.has(e.id)), ...S.els.filter((e) => S.sel.has(e.id))]; reindex(); S.cache = null; req(); changed('z'); }
  function selectAll() { S.sel = new Set(S.els.filter((e) => !e.hid).map((e) => e.id)); cb.selection && cb.selection(); req(); }
  function clearAll() { if (!S.els.length && !S.steps.length) return; snap(); S.els = []; S.steps = []; S.sel.clear(); S.focus = null; reindex(); S.cache = null; req(); changed('clear'); cb.selection && cb.selection(); }
  // steps
  function addStep(text = '') { snap(); const s = { id: uid(), text: str(text, LIM.say) }; if (S.steps.length >= LIM.steps) return null; S.steps = [...S.steps, s]; changed('steps'); return s; }
  function delStep(id) { snap(); S.steps = S.steps.filter((s) => s.id !== id); S.els = S.els.map((e) => { if (e.s !== id) return e; const n = { ...e }; delete n.s; return n; }); reindex(); if (S.focus && S.focus.cur === id) S.focus = null; S.cache = null; req(); changed('steps'); }
  function moveStep(id, dir) { const i = S.steps.findIndex((s) => s.id === id), j = i + dir; if (i < 0 || j < 0 || j >= S.steps.length) return; snap(); const a = S.steps.slice(); [a[i], a[j]] = [a[j], a[i]]; S.steps = a; changed('steps'); }
  function setStepText(id, text) { const i = S.steps.findIndex((s) => s.id === id); if (i < 0 || S.steps[i].text === text) return; S.steps = S.steps.map((s) => (s.id === id ? { ...s, text: str(text, LIM.say) } : s)); changed('steps'); }
  function assignStep(id) { if (!S.sel.size) return; patchSel((e) => { const n = { ...e }; if (id) n.s = id; else delete n.s; return n; }); }
  let rvRaf = 0;
  function revealFreeze() { cancelAnimationFrame(rvRaf); rvRaf = 0; }
  function revealStop() { revealFreeze(); if (S.reveal) { S.reveal = null; S.cache = null; req(); } }
  function revealTo(cur, from, to, ms) {
    revealFreeze(); const t0 = performance.now();
    S.reveal = { cur, p: from }; S.cache = null; req();
    if (!(ms > 0)) return;
    const step = (now) => { const k = Math.min(1, (now - t0) / ms); S.reveal = { cur, p: from + (to - from) * k }; S.cache = null; req(); rvRaf = k < 1 ? requestAnimationFrame(step) : 0; };
    rvRaf = requestAnimationFrame(step);
  }
  function setPen(on) { S.pen = !!on; req(); }
  function setDetail(d) { S.detail = ['std', 'pro', 'max'].includes(d) ? d : 'pro'; S.cache = null; req(); }
  function focusStep(id, shown) { S.focus = id ? { cur: id, shown: shown || null } : null; S.cache = null; req(); }
  const stepEls = (id) => S.els.filter((e) => e.s === id && !e.hid);
  function addImage(src, w, hh) { if (S.els.filter((e) => e.t === 'image').length >= LIM.imgs) { toast(L('الحد الأقصى للصور ' + LIM.imgs, 'Image limit: ' + LIM.imgs), 'err'); return; } const k = Math.min(1, 520 / Math.max(w, hh)); const W = Math.round(w * k), H = Math.round(hh * k); const [x, y] = toW(S.W / 2, S.H / 2); const e = cleanEl({ t: 'image', img: src, x: x - W / 2, y: y - H / 2, w: W, h: H }, { imgs: 0 }); if (!e) { toast(L('الصورة كبيرة جداً', 'Image too large'), 'err'); return; } snap(); addEls([e], true); setTool('select'); }
  function addBlock(els, steps, opts = {}) {
    // AI result: appended under existing content (or replacing it), all as ONE undo step
    snap(); if (opts.replace) { S.els = []; S.steps = []; S.sel.clear(); }
    let dy = 0; if (!opts.replace && S.els.length) { const r = union(S.els); const nr = union(els); if (r && nr) dy = r[3] + 120 - nr[1]; }
    const moved = dy ? els.map((e) => (e.t === 'line' && !e.from ? shifted(e, 0, dy) : BOXY(e) ? { ...e, y: e.y + dy } : e)) : els;
    const room = LIM.els - S.els.length; S.els.push(...moved.slice(0, Math.max(0, room))); S.steps = [...S.steps, ...steps].slice(0, LIM.steps); reindex(); S.cache = null; changed('ai'); fit(moved); cb.selection && cb.selection();
  }
  function setDoc(doc) {
    const d = cleanDoc(doc); S.els = d.els; S.steps = d.steps; S.undo = []; S.redo = []; S.sel.clear(); S.focus = null; S.cache = null; reindex();
    if (d.view) S.view = { ...d.view }; else { resize(); fit(); } S.study = d.study; S.topic = d.topic; req(); cb.selection && cb.selection(); return d;
  }
  function serialize() { return { v: 1, els: S.els, steps: S.steps, view: { x: Math.round(S.view.x), y: Math.round(S.view.y), z: Math.round(S.view.z * 1000) / 1000 } }; }
  function renderCanvas(maxDim = 3200) {
    const list = S.els.filter((e) => !e.hid); const r = union(list) || [0, 0, 800, 500]; const m = 50; const x0 = Math.max(0, r[0] - m), y0 = Math.max(0, r[1] - m), x1 = Math.min(WS.w, r[2] + m), y1 = Math.min(WS.h, r[3] + m);
    const bw = x1 - x0, bh = y1 - y0; const k = Math.min(2, maxDim / Math.max(bw, bh)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bw * k)); c.height = Math.max(1, Math.round(bh * k)); const g = c.getContext('2d');
    g.fillStyle = bg(); g.fillRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); drawScene(g, S.els, { x: x0 * k, y: y0 * k, z: k }, c.width, c.height, null, 1, true); return c;
  }
  function destroy() { if (ro) ro.disconnect(); window.removeEventListener('resize', resize); cancelAnimationFrame(S.raf); S.imgs.clear(); cv.remove(); }
  const onKey = (ev) => {
    const tg = ev.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; const k = ev.key, m = ev.ctrlKey || ev.metaKey;
    if (m && k.toLowerCase() === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo(); } else if (m && k.toLowerCase() === 'y') { ev.preventDefault(); redo(); }
    else if (m && k.toLowerCase() === 'd') { ev.preventDefault(); dup(); } else if (m && k.toLowerCase() === 'a') { ev.preventDefault(); selectAll(); }
    else if (k === 'Delete' || k === 'Backspace') { if (S.sel.size) { ev.preventDefault(); del(); } } else if (k === 'Escape') { S.sel.clear(); cb.selection && cb.selection(); setTool('select'); req(); }
  };
  document.addEventListener('keydown', onKey);
  resize();
  return { S, cv, setDoc, serialize, setTool, undo, redo, del, dup, setColor, setSw, setFill, setFs, setText, group, toggleHide, showAll, front, selectAll, selectIds, clearAll, zoomAt, fit, resize,
    addStep, delStep, moveStep, setStepText, assignStep, focusStep, stepEls, addImage, addBlock, renderCanvas, revealTo, revealFreeze, revealStop, setPen, setDetail, req, selEls, union, bounds, destroy, off: () => document.removeEventListener('keydown', onKey) };
}
