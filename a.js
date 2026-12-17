__d['js/features/whiteboard/whiteboard.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
Object.defineProperty(exports,'_test',{enumerable:true,get:()=>_test});
// ===================================================================================================================
// APEX SMART WHITEBOARD (v5.128) — one self-contained module, loaded on demand by the router (whiteboard.js).
// One Canvas-2D engine serves every mode. AI is used ONLY to plan/explain and to produce small structured JSON; all drawing,
// panning, zooming, erasing, selecting, undo/redo and saving run locally. Nothing from the model is ever executed or injected
// as HTML: it is parsed, validated against a whitelist, clamped to the workspace and only then turned into elements.
// ===================================================================================================================
const db = __r('js/database/db.js');
const { h, download, clamp, esc, stripHtml, safeFileName } = __r('js/services/utils.js');
const { getLang, t } = __r('js/services/i18n.js');
const { toast, modal, confirmDialog, formDialog } = __r('js/components/ui.js');
const { icon } = __r('js/services/icons.js');
const ai = __r('js/services/ai-generate.js');
const L = (a, e) => (getLang() === 'ar' ? a : e);

// ---------- limits & constants ----------
const WS = { w: 3600, h: 2200 };                       // workspace (world units)
const LIM = { els: 1200, imgs: 10, imgChars: 560000, text: 800, label: 140, say: 500, pts: 1500, steps: 40, file: 8e6, src: 6000, nodes: 60, links: 90, hist: 60, aiSteps: 12 };
const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Arabic","Noto Naskh Arabic",Tahoma,sans-serif';
const COLORS = { red: '#dc2626', orange: '#ea580c', yellow: '#ca8a04', green: '#16a34a', teal: '#0891b2', blue: '#2563eb', purple: '#7c3aed', pink: '#db2777', gray: '#64748b' };
const PALETTE = ['auto', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777', '#64748b'];
const MODES = ['explain', 'free', 'mindmap', 'flow', 'diagram', 'lecture', 'study'];
const GRID = { cols: 10, rows: 6, cw: 300, ch: 210, x0: 150, y0: 150 };
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const isAr = (s) => /[\u0600-\u06FF\u0750-\u077F]/.test(String(s || ''));
const num = (v, d = 0) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : d);
const str = (v, n) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, n);
const cx = (v, lo = 0, hi = WS.w) => clamp(num(v), lo, hi);
const cy = (v) => clamp(num(v), 0, WS.h);

// ---------- text measuring / wrapping (one shared offscreen context) ----------
let _mc = null; const mctx = () => _mc || (_mc = document.createElement('canvas').getContext('2d'));
function wrapText(text, fs, maxW, bold) {
  const c = mctx(); c.font = (bold ? '700 ' : '') + fs + 'px ' + FONT; const out = [];
  for (const para of String(text || '').split('\n')) {
    const words = para.split(/\s+/).filter(Boolean); if (!words.length) { out.push(''); continue; }
    let line = '';
    for (const w of words) { const tt = line ? line + ' ' + w : w; if (!line || c.measureText(tt).width <= maxW) line = tt; else { out.push(line); line = w; } }
    out.push(line);
  }
  return out.slice(0, 14);
}
const lineW = (lines, fs, bold) => { const c = mctx(); c.font = (bold ? '700 ' : '') + fs + 'px ' + FONT; return lines.reduce((m, l) => Math.max(m, c.measureText(l).width), 0); };
function sizeNode(label, sh, fs = 20) {
  const dia = sh === 'diamond', ell = sh === 'ellipse';
  const lines = wrapText(label, fs, dia ? 160 : 210); const tw = lineW(lines, fs);
  let w = clamp(tw + 36, 120, 270), hh = Math.max(60, lines.length * fs * 1.35 + 26);
  if (dia) { w = Math.max(w * 1.4, 180); hh = Math.max(hh * 1.55, 104); } else if (ell) { w *= 1.2; hh *= 1.25; }
  return { w: Math.round(w), h: Math.round(hh) };
}
function sizeText(text, fs) { const lines = wrapText(text, fs, 520); return { w: Math.round(Math.max(24, lineW(lines, fs)) + 8), h: Math.round(lines.length * fs * 1.35 + 6) }; }

// ---------- element model + whitelist sanitiser ----------
const TYPES = ['shape', 'text', 'line', 'arrow', 'path', 'image'];
const SHAPES = ['rect', 'round', 'ellipse', 'diamond', 'note', 'pill'];
const isCol = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
function cleanEl(e, st) {
  if (!e || typeof e !== 'object' || !TYPES.includes(e.t)) return null;
  const o = { id: /^[\w-]{1,40}$/.test(e.id || '') ? e.id : uid(), t: e.t, c: e.c === 'auto' || isCol(e.c) ? e.c : 'auto', sw: clamp(num(e.sw, 2), 1, 24) };
  if (isCol(e.f) || e.f === 'note') o.f = e.f;
  if (e.g && /^[\w-]{1,40}$/.test(e.g)) o.g = e.g;
  if (e.s && /^[\w-]{1,40}$/.test(e.s)) o.s = e.s;
  if (e.hid) o.hid = 1;
  if (e.t === 'path') {
    const src = Array.isArray(e.pts) ? e.pts.slice(0, LIM.pts * 2) : []; const pts = [];
    for (let i = 0; i + 1 < src.length; i += 2) { const px = cx(src[i]), py = cy(src[i + 1]); pts.push(Math.round(px * 10) / 10, Math.round(py * 10) / 10); }
    if (pts.length < 4) return null; o.pts = pts; if (e.hl) o.hl = 1; pathBox(o); return o;
  }
  if (e.t === 'line' || e.t === 'arrow') {
    o.x1 = cx(e.x1); o.y1 = cy(e.y1); o.x2 = cx(e.x2); o.y2 = cy(e.y2);
    if (e.from && /^[\w-]{1,40}$/.test(e.from)) o.from = e.from; if (e.to && /^[\w-]{1,40}$/.test(e.to)) o.to = e.to;
    if (e.tx) o.tx = str(e.tx, LIM.label); if (e.t === 'arrow' || e.hd) o.hd = 1; return o;
  }
  o.x = cx(e.x); o.y = cy(e.y); o.w = clamp(num(e.w, 100), 8, 2400); o.h = clamp(num(e.h, 60), 8, 1600);
  o.x = Math.min(o.x, WS.w - 8); o.y = Math.min(o.y, WS.h - 8);
  if (e.t === 'text') { o.tx = str(e.tx, LIM.text); o.fs = clamp(num(e.fs, 22), 8, 120); if (!o.tx) return null; }
  if (e.t === 'shape') { o.sh = SHAPES.includes(e.sh) ? e.sh : 'rect'; o.tx = str(e.tx, LIM.label * 2); o.fs = clamp(num(e.fs, 20), 8, 80); }
  if (e.t === 'image') {
    const d = typeof e.img === 'string' ? e.img : '';
    if (!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > LIM.imgChars) return null;
    if (st) { st.imgs = (st.imgs || 0) + 1; if (st.imgs > LIM.imgs) return null; }
    o.img = d;
  }
  return o;
}
function pathBox(o) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const p = o.pts;
  for (let i = 0; i < p.length; i += 2) { if (p[i] < a) a = p[i]; if (p[i] > c) c = p[i]; if (p[i + 1] < b) b = p[i + 1]; if (p[i + 1] > d) d = p[i + 1]; }
  o.bx = [a, b, c, d]; return o;
}
// Whole-document sanitiser: used for loading from the DB, importing files and AI output alike.
function cleanDoc(raw) {
  const d = raw && typeof raw === 'object' ? raw : {}; const st = { imgs: 0 };
  const ids = new Map(); const els = [];
  for (const e of (Array.isArray(d.els) ? d.els : []).slice(0, LIM.els * 2)) {
    if (els.length >= LIM.els) break; const c = cleanEl(e, st); if (!c) continue;
    if (ids.has(c.id)) { const old = c.id; c.id = uid(); if (!ids.get(old).dup) ids.get(old).dup = c.id; }
    ids.set(c.id, c); els.push(c);
  }
  // drop connector bindings to elements that do not exist
  for (const e of els) { if (e.from && !ids.has(e.from)) delete e.from; if (e.to && !ids.has(e.to)) delete e.to; }
  const steps = []; const sid = new Set();
  for (const s of (Array.isArray(d.steps) ? d.steps : []).slice(0, LIM.steps)) {
    if (!s || typeof s !== 'object') continue; let id = /^[\w-]{1,40}$/.test(s.id || '') ? s.id : uid(); if (sid.has(id)) id = uid(); sid.add(id);
    steps.push({ id, text: str(s.text, LIM.say) });
  }
  for (const e of els) if (e.s && !sid.has(e.s)) delete e.s;
  const v = d.view && typeof d.view === 'object' ? { x: clamp(num(d.view.x), -1e5, 1e5), y: clamp(num(d.view.y), -1e5, 1e5), z: clamp(num(d.view.z, 1), 0.1, 5) } : null;
  const study = d.study && typeof d.study === 'object' ? { summary: str(d.study.summary, 4000), quiz: cleanQuiz(d.study.quiz) } : { summary: '', quiz: [] };
  return { v: 1, els, steps, view: v, study, topic: str(d.topic, 300) };
}
function cleanQuiz(q) {
  const out = []; for (const x of (Array.isArray(q) ? q : []).slice(0, 12)) {
    if (!x || typeof x !== 'object') continue; const o = (Array.isArray(x.o) ? x.o : []).slice(0, 5).map((s) => str(s, 160)).filter(Boolean);
    const a = Math.floor(num(x.a, -1)); const qq = str(x.q, 300); if (!qq || o.length < 2 || a < 0 || a >= o.length) continue;
    out.push({ q: qq, o, a, e: str(x.e, 300) });
  } return out;
}

// ---------- AI output → elements (grid layout, radial mind map, layered flowchart) ----------
// Reads a model reply even when it is cut off by the token limit or has stray text around it.
function closeAt(s) {
  const st = []; let inS = false, esc = false;
  for (const ch of s) {
    if (inS) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inS = false; continue; }
    if (ch === '"') inS = true; else if (ch === '{') st.push('}'); else if (ch === '[') st.push(']'); else if (ch === '}' || ch === ']') st.pop();
  }
  return inS ? null : s + st.reverse().join('');
}
function parseJsonLoose(s) {
  const clean = (x) => x.replace(/,\s*([}\]])/g, '$1');
  try { return JSON.parse(clean(s)); } catch (e) { /* try the repairs below */ }
  let tries = 0;
  for (let i = s.length - 1; i > 0 && tries < 400; i--) {
    const ch = s[i]; if (ch !== ',' && ch !== '}' && ch !== ']') continue; tries++;
    const fixed = closeAt(ch === ',' ? s.slice(0, i) : s.slice(0, i + 1)); if (fixed == null) continue;
    try { return JSON.parse(clean(fixed)); } catch (e) { /* keep looking */ }
  }
  throw new Error('bad json');
}
function parseJson(raw) {
  let s = String(raw || '').replace(/```(?:json)?/gi, '').trim(); const a = s.indexOf('{');
  if (a < 0) throw new ai.AiError('parse', 'no json'); s = s.slice(a);
  try { return parseJsonLoose(s); } catch (e) { throw new ai.AiError('parse', 'bad json'); }
}
const KIND_SH = { box: 'rect', rect: 'rect', round: 'round', oval: 'ellipse', ellipse: 'ellipse', diamond: 'diamond', note: 'note', start: 'pill', end: 'pill', io: 'round', step: 'rect', decision: 'diamond', process: 'rect' };
const colName = (c) => COLORS[String(c || '').toLowerCase()] || 'auto';
function nodeEl(n, pos, sh, step) {
  const label = str(n.t, LIM.label); const kind = sh;
  if (n.k === 'text') { const s = sizeText(label, 22); return { id: uid(), t: 'text', x: pos.x - s.w / 2, y: pos.y - s.h / 2, w: s.w, h: s.h, tx: label, fs: 22, c: colName(n.col), sw: 2, s: step }; }
  const sz = sizeNode(label, kind); const col = colName(n.col);
  return { id: uid(), t: 'shape', sh: kind, x: pos.x - sz.w / 2, y: pos.y - sz.h / 2, w: sz.w, h: sz.h, tx: label, fs: 20, c: col, f: kind === 'note' ? 'note' : (col === 'auto' ? '' : col), sw: 2, s: step };
}
function linkEl(l, map, step, noHead) {
  const a = map.get(str(l.a, 40)), b = map.get(str(l.b, 40)); if (!a || !b || a === b) return null;
  return { id: uid(), t: noHead ? 'line' : 'arrow', x1: 0, y1: 0, x2: 0, y2: 0, from: a.id, to: b.id, tx: str(l.t, 40), hd: noHead ? 0 : 1, c: 'auto', sw: 2, s: step };
}
// Free "diagram / explain" layout: the model gives grid cells (c,r); collisions are moved to the nearest free cell.
// Field-name tolerance: models sometimes use label/edges/stages instead of the schema names.
function pick(o, ...ks) { for (const k of ks) if (o && o[k] != null && o[k] !== '') return o[k]; return undefined; }
function arr(o, ...ks) { for (const k of ks) if (o && Array.isArray(o[k])) return o[k]; return []; }
function layoutExplain(j) {
  const steps = []; const map = new Map(); const used = new Set(); let nodes = 0, links = 0;
  const free = (c, r) => {
    c = clamp(Math.round(num(c, 0)), 0, GRID.cols - 1); r = clamp(Math.round(num(r, 0)), 0, GRID.rows - 1);
    for (let d = 0; d < 12; d++) for (let dc = -d; dc <= d; dc++) for (let dr = -d; dr <= d; dr++) {
      if (Math.max(Math.abs(dc), Math.abs(dr)) !== d) continue; const cc = c + dc, rr = r + dr;
      if (cc < 0 || rr < 0 || cc >= GRID.cols || rr >= GRID.rows || used.has(cc + ',' + rr)) continue; used.add(cc + ',' + rr); return [cc, rr];
    } return [c, r];
  };
  for (const s0 of arr(j, 'steps', 'stages', 'sections').slice(0, LIM.aiSteps)) {
    const s = s0 || {}; if (!s0 || typeof s0 !== 'object') continue; const sid = uid(); const els = [];
    for (const n0 of arr(s, 'nodes', 'elements', 'items')) { const n = { ...(n0 || {}), t: pick(n0, 't', 'label', 'text', 'name') || '' };
      if (!n || typeof n !== 'object' || nodes >= LIM.nodes) continue; const key = str(n.id, 40); if (!str(n.t, 5) || map.has(key)) continue;
      const [c, r] = free(n.c, n.r); const sh = n.k === 'text' ? 'text' : (KIND_SH[n.k] || 'round');
      const el = nodeEl(n, { x: GRID.x0 + c * GRID.cw + GRID.cw / 2, y: GRID.y0 + r * GRID.ch + GRID.ch / 2 }, sh, sid);
      if (key) map.set(key, el); els.push(el); nodes++;
    }
    for (const l0 of arr(s, 'links', 'edges', 'connections', 'arrows')) { const l = l0 && typeof l0 === 'object' ? { ...l0, a: pick(l0, 'a', 'from', 'source'), b: pick(l0, 'b', 'to', 'target'), t: pick(l0, 't', 'label', 'text') || '' } : null; if (!l || links >= LIM.links) continue; const e = linkEl(l, map, sid, false); if (e) { els.push(e); links++; } }
    // a step with no nodes of its own still narrates (its text just highlights nothing)
    steps.push({ id: sid, text: str(pick(s, 'say', 'text', 'narration'), LIM.say), els });
  }
  return { title: str(j.title, 100), steps };
}
// Radial mind map: nodes are placed on elliptical rings; each branch owns a sector that its children subdivide.
function layoutMind(j) {
  const steps = []; const ox = WS.w / 2, oy = WS.h / 2; const RX = 420, RY = 270; let count = 1;
  const ctr = str(j.center || j.title, 60) || L('الموضوع', 'Topic');
  const sid0 = uid(); const root = nodeEl({ t: ctr, k: 'oval', col: 'purple' }, { x: ox, y: oy }, 'ellipse', sid0); root.f = '#7c3aed'; root.c = '#7c3aed';
  steps.push({ id: sid0, text: str(j.intro || ctr, LIM.say), els: [root] });
  const br = (Array.isArray(j.branches) ? j.branches : []).slice(0, 8); const n = br.length || 1; const pal = ['blue', 'green', 'orange', 'pink', 'teal', 'red', 'yellow', 'gray'];
  const place = (node, depth, a0, a1, parent, sid, col, out) => {
    if (count >= LIM.nodes) return; count++; const ang = (a0 + a1) / 2;
    const el = nodeEl({ t: node.t, col }, { x: ox + Math.cos(ang) * RX * depth, y: oy + Math.sin(ang) * RY * depth }, depth === 1 ? 'round' : 'rect', sid);
    if (depth > 1) { el.f = ''; } out.push(el);
    out.push({ id: uid(), t: 'line', x1: 0, y1: 0, x2: 0, y2: 0, from: parent.id, to: el.id, hd: 0, c: colName(col), sw: depth === 1 ? 3 : 2, s: sid });
    const kids = (Array.isArray(node.kids) ? node.kids : []).slice(0, depth === 1 ? 6 : 3); if (depth >= 3 || !kids.length) return;
    const span = (a1 - a0) / kids.length; kids.forEach((k, i) => { if (k && typeof k === 'object' && str(k.t, 3)) place(k, depth + 1, a0 + span * i, a0 + span * (i + 1), el, sid, col, out); });
  };
  const sector = (Math.PI * 2) / n;
  br.forEach((b, i) => {
    if (!b || typeof b !== 'object' || !str(b.t, 3)) return; const sid = uid(); const out = []; const a0 = -Math.PI / 2 + sector * i - sector / 2 + 0.02, a1 = a0 + sector - 0.04;
    place(b, 1, a0, a1, root, sid, pal[i % pal.length], out); steps.push({ id: sid, text: str(b.say, LIM.say) || str(b.t, 80), els: out });
  });
  return { title: str(j.title, 100) || ctr, steps };
}
// Layered flowchart: longest-path layering (cycles tolerated), barycentre ordering, top-to-bottom.
function layoutFlow(j) {
  const raw = []; const keyOf = new Map(); const stepNodes = [];
  for (const s of (Array.isArray(j.steps) ? j.steps : []).slice(0, LIM.aiSteps)) {
    if (!s || typeof s !== 'object') continue; const mine = [];
    for (const n of (Array.isArray(s.nodes) ? s.nodes : [])) { if (!n || typeof n !== 'object' || raw.length >= LIM.nodes) continue; const k = str(n.id, 40); if (!k || keyOf.has(k) || !str(n.t, 3)) continue; const o = { k, n, layer: 0, ord: 0, x: 0 }; keyOf.set(k, o); raw.push(o); mine.push(o); }
    stepNodes.push({ s, mine });
  }
  const edges = []; for (const { s } of stepNodes) for (const l of (Array.isArray(s.links) ? s.links : [])) { if (!l || edges.length >= LIM.links) continue; const a = keyOf.get(str(l.a, 40)), b = keyOf.get(str(l.b, 40)); if (a && b && a !== b) edges.push({ a, b, t: str(l.t, 40), s }); }
  // DFS to drop back-edges, then longest path
  const out = new Map(raw.map((r) => [r, []])); edges.forEach((e) => out.get(e.a).push(e)); const state = new Map(); const back = new Set();
  const dfs = (v) => { state.set(v, 1); for (const e of out.get(v)) { const st = state.get(e.b); if (st === 1) back.add(e); else if (!st) dfs(e.b); } state.set(v, 2); };
  raw.forEach((r) => { if (!state.get(r)) dfs(r); });
  const fw = edges.filter((e) => !back.has(e)); let ch = true, guard = 0;
  while (ch && guard++ < 80) { ch = false; for (const e of fw) if (e.b.layer < e.a.layer + 1) { e.b.layer = e.a.layer + 1; ch = true; } }
  const layers = []; raw.forEach((r) => { (layers[r.layer] = layers[r.layer] || []).push(r); });
  const dx = 290, dy = 170; const cxm = WS.w / 2, y0 = 160;
  layers.forEach((ly) => { if (!ly) return; ly.forEach((r, i) => { r.ord = i; }); });
  for (let pass = 0; pass < 2; pass++) layers.forEach((ly, li) => {
    if (!ly || !li) return; ly.forEach((r) => { const ps = fw.filter((e) => e.b === r).map((e) => e.a.ord); r.bc = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : r.ord; });
    ly.sort((a, b) => a.bc - b.bc).forEach((r, i) => { r.ord = i; });
  });
  const els = new Map(); const steps = [];
  layers.forEach((ly, li) => { if (!ly) return; ly.forEach((r, i) => { r.x = cxm + (i - (ly.length - 1) / 2) * dx; r.y = y0 + li * dy; }); });
  for (const { s, mine } of stepNodes) {
    const sid = uid(); const list = [];
    for (const r of mine) { const sh = KIND_SH[r.n.k] || 'rect'; const el = nodeEl({ t: r.n.t, col: r.n.col }, { x: r.x, y: r.y }, sh, sid); els.set(r.k, el); list.push(el); }
    steps.push({ id: sid, text: str(s.say, LIM.say), els: list, s });
  }
  for (const e of edges) { const A = els.get(e.a.k), B = els.get(e.b.k); if (!A || !B) continue; const st = steps.find((x) => x.s === e.s); const el = { id: uid(), t: 'arrow', x1: 0, y1: 0, x2: 0, y2: 0, from: A.id, to: B.id, tx: e.t, hd: 1, c: 'auto', sw: 2, s: st ? st.id : A.s }; (st || steps[steps.length - 1]).els.push(el); }
  steps.forEach((s) => delete s.s);
  return { title: str(j.title, 100), steps };
}
function aiToBoard(raw, mode) {
  const j = parseJson(raw); const r = mode === 'mindmap' ? layoutMind(j) : mode === 'flow' ? layoutFlow(j) : layoutExplain(j);
  const total = r.steps.reduce((a, s) => a + s.els.length, 0); if (!total) throw new ai.AiError('parse', 'empty');
  const doc = cleanDoc({ els: r.steps.flatMap((s) => s.els), steps: r.steps.map((s) => ({ id: s.id, text: s.text })) });
  return { title: r.title, els: doc.els, steps: doc.steps };
}
const _test = { cleanDoc, cleanEl, aiToBoard, parseJson, layoutFlow, layoutMind, layoutExplain, WS, LIM };
