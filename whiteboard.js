__d['js/features/whiteboard/whiteboard.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
Object.defineProperty(exports,'_test',{enumerable:true,get:()=>_test});
// ===================================================================================================================
// APEX SMART WHITEBOARD (v5.149) — one self-contained module, loaded on demand by the router (whiteboard.js).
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
  const prov = d.provenance && typeof d.provenance === 'object' ? {
    sourceRefs: (Array.isArray(d.provenance.sourceRefs) ? d.provenance.sourceRefs : []).slice(0, 50).map((r) => ({ id: str(r && r.id, 80), title: str(r && r.title, 240), page: Number.isInteger(r && r.page) && r.page > 0 ? r.page : null, locator: str(r && r.locator, 240) })).filter((r) => r.title || r.page || r.locator),
    citationStatus: str(d.provenance.citationStatus, 60) || 'no-source-refs',
    labelAr: str(d.provenance.labelAr, 300)
  } : null;
  return { v: 1, els, steps, view: v, study, topic: str(d.topic, 300), provenance: prov };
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
      let im = S.imgs.get(e.img); if (!im) { if (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(e.img) || e.img.length > LIM.imgChars) { g.strokeStyle = col('auto'); g.strokeRect(e.x, e.y, e.w, e.h); g.restore(); return; } if (S.imgs.size >= LIM.imgs) S.imgs.delete(S.imgs.keys().next().value); im = new Image(); im.decoding = 'async'; im.onload = req; im.src = e.img; S.imgs.set(e.img, im); }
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

// ===================================================================================================================
// UI — header, mode bar, tool bar, context bar, text editor, side panel (AI / steps / lecture / study).
// All model output goes through aiToBoard()/cleanQuiz(); nothing from the model is ever inserted as HTML.
// ===================================================================================================================
const WI = {
  select: 'M5 3l14 8-6 2-3 6z', hand: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', hl: 'M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4',
  erase: 'M7 21h10M5 13l8-8 6 6-8 8H8z', text: 'M4 7V4h16v3M9 20h6M12 4v16', shape: 'M3 3h10v10H3zM21 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0z',
  note: 'M4 4h16v12l-6 6H4zM14 22v-6h6', line: 'M5 19L19 5', arrow: 'M5 19L19 5M10 5h9v9', image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  more: 'M12 6a1.5 1.5 0 1 0 0-.01M12 13.5a1.5 1.5 0 1 0 0-.01M12 21a1.5 1.5 0 1 0 0-.01', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', copy: 'M9 9h11v11H9zM5 15V4h11',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', group: 'M3 3h8v8H3zM13 13h8v8h-8z',
  ai: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', book: 'M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7',
  speak: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', play: 'M6 4l14 8-14 8z', pause: 'M7 4v16M17 4v16', stop: 'M6 6h12v12H6z',
  next: 'M5 4l10 8-10 8zM19 4v16', prev: 'M19 4L9 12l10 8zM5 4v16', edit: 'M4 20h4L19 9l-4-4L4 16z', flag: 'M5 21V4M5 4h12l-2 4 2 4H5',
  front: 'M8 8h12v12H8zM4 4h12v4', x: 'M6 6l12 12M18 6L6 18', down: 'M12 4v12M7 11l5 5 5-5M5 20h14', up: 'M12 16V4M7 9l5-5 5 5M5 20h14', chev: 'M6 9l6 6 6-6', check: 'M5 12l5 5 9-10'
};
const ic = (n) => '<svg viewBox="0 0 24 24"><path d="' + (WI[n] || '') + '"/></svg>';
const wbtn = (name, title, onclick, o = {}) => h('button', { class: 'wb-btn' + (o.cls ? ' ' + o.cls : ''), type: 'button', title, 'aria-label': title, onclick, html: ic(name) + (o.label ? '<span class="lbl">' + esc(o.label) + '</span>' : '') });
const MODE_LABEL = { explain: ['شرح', 'Explain'], free: ['رسم حر', 'Free draw'], mindmap: ['خريطة ذهنية', 'Mind map'], flow: ['مخطط انسيابي', 'Flowchart'], diagram: ['رسم توضيحي', 'Diagram'], lecture: ['محاضرة', 'Lecture'], study: ['دراسة', 'Study'] };
const AI_KINDS = ['explain', 'mindmap', 'flow', 'diagram'];
const aiCache = new Map(); // same request → same answer, no second call

function aiSystem(kind) {
  const lang = getLang() === 'ar' ? 'Arabic' : 'English';
  const schema = kind === 'mindmap'
    ? '{"title":"","center":"","intro":"","branches":[{"t":"","say":"","kids":[{"t":"","kids":[{"t":""}]}]}]} — at most 6 branches, at most 4 kids per branch.'
    : kind === 'flow'
      ? '{"title":"","steps":[{"say":"","nodes":[{"id":"n1","t":"","k":"start|step|decision|end|io"}],"links":[{"a":"n1","b":"n2","t":"yes/no (optional)"}]}]}. Links go from earlier to later nodes; decisions have two labelled links.'
      : '{"title":"","steps":[{"say":"","nodes":[{"id":"n1","t":"","k":"box|round|oval|diamond|note|text","c":0,"r":0,"col":"red|orange|yellow|green|teal|blue|purple|pink|gray"}],"links":[{"a":"n1","b":"n2","t":"optional label"}]}]}. Grid: c = column 0-9, r = row 0-5; related nodes sit in neighbouring cells; never two nodes in one cell; a link may use nodes from earlier steps; ids are unique across the whole answer.';
  return 'You are a teaching assistant that draws explanations on a whiteboard. Reply with ONE compact JSON object only: no markdown, no comments, nothing outside the JSON. Write every label and narration in ' + lang + ' (medical or scientific terms may keep the English term in parentheses). Labels are short (max 8 words). "say" is a 1-2 sentence narration that will be read aloud for that step. Limits: at most ' + LIM.aiSteps + ' steps, 1-4 new nodes per step, at most ' + LIM.nodes + ' nodes in total. JSON shape: ' + schema;
}
function aiErr(e) {
  const m = String((e && e.message) || e || ''); const c = String((e && e.code) || '');
  if (c === 'parse') return L('تعذّرت قراءة الرد (' + m + '). أعد التوليد.', 'Could not read the reply (' + m + '). Try again.');
  if (/service account|ACCOUNT_STATE/i.test(m)) return L('هذا المفتاح مرتبط بحساب خدمة محذوف أو معطّل عند Google. أنشئ مفتاحًا جديدًا من مشروع جديد في Google AI Studio والصقه في الإعدادات.', 'This key is bound to a deleted/disabled Google service account. Create a fresh key from a new Google AI Studio project and paste it in Settings.');
  if (/401|403|auth|api.?key|invalid.*key|permission/i.test(c + ' ' + m)) return L('مفتاح الذكاء الاصطناعي غير صالح أو غير مسموح.', 'The AI key is invalid or not allowed.');
  if (/429|rate|quota|limit/i.test(c + ' ' + m)) return L('تجاوزت حد الطلبات. انتظر قليلاً ثم أعد المحاولة.', 'Rate limit reached. Wait a moment and retry.');
  if (c === 'model' || /404|no longer available|paid tier/i.test(c + ' ' + m)) return L('النموذج المختار غير متاح لمفتاحك. غيّر النموذج في الإعدادات إلى Gemini 3.5 Flash-Lite.', 'The selected model is not available for your key. Switch to Gemini 3.5 Flash-Lite in Settings.');
  if (/network|fetch|offline|timeout|failed to load/i.test(c + ' ' + m)) return L('تعذّر الاتصال بالذكاء الاصطناعي. تحقق من الإنترنت.', 'Could not reach the AI. Check your connection.');
  return L('فشل الذكاء الاصطناعي: ', 'AI failed: ') + m.slice(0, 160);
}
async function readImage(file) {
  if (!file || file.size > 15e6 || !/^image\/(jpeg|png|webp|gif)$/.test(file.type || '')) throw new Error('size');
  const url = URL.createObjectURL(file); const im = new Image();
  try { await new Promise((res, rej) => { im.onload = res; im.onerror = () => rej(new Error('img')); im.src = url; }); if (im.naturalWidth > 12000 || im.naturalHeight > 12000 || im.naturalWidth * im.naturalHeight > 40e6) throw new Error('size'); } finally { URL.revokeObjectURL(url); }
  let k = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight)); let w = Math.max(1, Math.round(im.naturalWidth * k)), hh = Math.max(1, Math.round(im.naturalHeight * k)); let d = '';
  for (let tries = 0; tries < 4; tries++) {
    const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.drawImage(im, 0, 0, w, hh);
    d = c.toDataURL('image/jpeg', 0.85); if (d.length <= LIM.imgChars) break; d = c.toDataURL('image/jpeg', 0.6); if (d.length <= LIM.imgChars) break; w = Math.round(w * 0.7); hh = Math.round(hh * 0.7);
  }
  if (d.length > LIM.imgChars) throw new Error('size'); return { d, w, h: hh };
}

// ---------- the board UI ----------
function mountBoard(root, o) {
  injectCss(); const meta = o.meta; let destroyed = false; let editor = null; let curCtl = null; const timers = new Set();
  let panelTab = 'ai', panelOpen = false;
  const mobile = () => window.matchMedia && window.matchMedia('(max-width:760px)').matches;
  const eng = (() => null)(); let E = null; // engine, created after the DOM exists

  // --- header
  const nameIn = h('input', { class: 'wb-name', value: meta.name, maxlength: 80, 'aria-label': L('اسم اللوحة', 'Board name'), onchange: () => { meta.name = nameIn.value.trim() || L('لوحة بلا اسم', 'Untitled board'); nameIn.value = meta.name; o.onMeta(); } });
  const undoB = wbtn('undo', L('تراجع', 'Undo'), () => E.undo()), redoB = wbtn('redo', L('إعادة', 'Redo'), () => E.redo());
  const panelB = wbtn('ai', L('اللوحة الجانبية', 'Side panel'), () => { panelOpen = !panelOpen; paintPanel(); }, { cls: '' });
  const menu = h('div', { class: 'wb-menu', hidden: true });
  const moreB = wbtn('more', L('المزيد', 'More'), () => { menu.hidden = !menu.hidden; });
  const head = h('div', { class: 'wb-head' }, wbtn('list', L('كل اللوحات', 'All boards'), () => o.openList()), nameIn, undoB, redoB, wbtn('ai', L('اشرح لي', 'Explain to me'), () => o.explainBoard && o.explainBoard()), panelB, moreB);
  const mi = (label, fn, cls) => h('button', { type: 'button', class: cls || '', onclick: () => { menu.hidden = true; fn(); } }, label);
  menu.append(
    mi(L('تصدير صورة PNG', 'Export PNG'), () => { try { E.renderCanvas().toBlob((b) => { if (b) download(b, safeFileName(meta.name) + '.png'); else toast(L('تعذّر التصدير', 'Export failed'), 'err'); }, 'image/png'); } catch (e) { toast(L('تعذّر التصدير', 'Export failed'), 'err'); } }),
    mi(L('تصدير JSON', 'Export JSON'), () => o.exportJson()),
    mi(L('استيراد لوحة', 'Import board'), () => o.importJson()),
    mi(L('نسخ اللوحة', 'Duplicate board'), () => o.duplicate()),
    mi(L('تحديد الكل', 'Select all'), () => E.selectAll()),
    mi(L('إظهار كل المخفي', 'Show all hidden'), () => E.showAll()),
    mi(L('مسح المحتوى', 'Clear content'), async () => { if (await confirmDialog(L('مسح كل محتوى اللوحة؟ يمكنك التراجع بعدها.', 'Clear the whole board? You can undo.'), { danger: true })) E.clearAll(); }),
    mi(L('حذف اللوحة', 'Delete board'), () => o.remove(), 'danger'));

  // --- modes
  const modes = h('div', { class: 'wb-modes', role: 'tablist' });
  const paintModes = () => { modes.textContent = ''; MODES.forEach((m) => modes.append(h('button', { class: 'wb-chip' + (meta.mode === m ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': meta.mode === m ? 'true' : 'false', onclick: () => setMode(m) }, L(MODE_LABEL[m][0], MODE_LABEL[m][1])))); };
  function setMode(m) {
    meta.mode = m; o.onMeta(); paintModes(); if (lec.state !== 'stop') lecStop();
    panelTab = m === 'lecture' ? 'lecture' : m === 'study' ? 'study' : m === 'free' ? panelTab : 'ai'; if (m === 'free') panelOpen = false; else panelOpen = true;
    if (AI_KINDS.includes(m)) kindSel.value = m; paintPanel();
  }

  // --- canvas area
  const canvasHost = h('div', { class: 'wb-canvas' });
  const emptyEl = h('div', { class: 'wb-empty', hidden: true }, h('div', null, h('h3', null, L('لوحة فارغة', 'Empty board')), h('p', null, L('ارسم بإصبعك أو بالقلم، أو اطلب من الذكاء الاصطناعي شرحاً مرسوماً خطوة بخطوة.', 'Draw with your finger or pen, or ask the AI for a step-by-step drawn explanation.')),
    h('div', { class: 'wb-chips' },
      h('button', { class: 'wb-chip on', type: 'button', onclick: () => { setMode('explain'); } }, L('شرح بالذكاء الاصطناعي', 'AI explanation')),
      h('button', { class: 'wb-chip', type: 'button', onclick: () => { setMode('mindmap'); } }, L('خريطة ذهنية', 'Mind map')),
      h('button', { class: 'wb-chip', type: 'button', onclick: () => { setMode('flow'); } }, L('مخطط انسيابي', 'Flowchart')))));
  const ctxBar = h('div', { class: 'wb-ctx', hidden: true });
  const zoomBox = h('div', { class: 'wb-zoom' }, wbtn('plus', L('تكبير', 'Zoom in'), () => E.zoomAt(1.25)), wbtn('minus', L('تصغير', 'Zoom out'), () => E.zoomAt(0.8)), wbtn('fit', L('ملاءمة الكل', 'Fit all'), () => E.fit()));
  canvasHost.append(emptyEl, ctxBar, zoomBox);

  // --- tool bar
  const toolBar = h('div', { class: 'wb-tools', role: 'toolbar' });
  const toolBtns = {}; const swBtns = []; const swHit = []; let fillB = null; let shapePop = null;
  const SHAPES_UI = [['rect', '▭'], ['round', '▢'], ['ellipse', '◯'], ['diamond', '◇'], ['pill', '⬭']];
  const pickTool = (tl) => { E.setTool(tl); };
  const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; try { const im = await readImage(f); E.addImage(im.d, im.w, im.h); } catch (err) { toast(L('تعذّر إدراج الصورة', 'Could not add the image'), 'err'); } } });
  [['select', L('تحديد', 'Select')], ['hand', L('تحريك الشاشة', 'Pan')], ['pen', L('قلم', 'Pen')], ['hl', L('تمييز', 'Highlighter')], ['erase', L('ممحاة', 'Eraser')], ['text', L('نص', 'Text')]].forEach(([k, lbl]) => { toolBtns[k] = wbtn(k, lbl, () => pickTool(k)); toolBar.append(toolBtns[k]); });
  toolBtns.shape = wbtn('shape', L('شكل', 'Shape'), () => { if (E.S.tool === 'shape') { shapePop.hidden = !shapePop.hidden; } else { pickTool('shape'); } });
  toolBar.append(toolBtns.shape);
  [['note', L('ملاحظة لاصقة', 'Sticky note')], ['line', L('خط', 'Line')], ['arrow', L('سهم', 'Arrow')]].forEach(([k, lbl]) => { toolBtns[k] = wbtn(k, lbl, () => pickTool(k)); toolBar.append(toolBtns[k]); });
  toolBar.append(wbtn('image', L('صورة', 'Image'), () => fileIn.click()), fileIn, h('span', { class: 'wb-sep' }));
  PALETTE.forEach((c) => { const b = h('button', { class: 'wb-sw' + (c === 'auto' ? ' auto' : ''), type: 'button', title: c, 'aria-label': L('لون ', 'Colour ') + c, style: c === 'auto' ? {} : { background: c }, onclick: () => E.setColor(c) }); swBtns.push([c, b]); toolBar.append(b); });
  toolBar.append(h('span', { class: 'wb-sep' }));
  [2, 4, 8].forEach((w) => { const b = h('button', { class: 'wb-btn', type: 'button', title: L('السماكة ', 'Width ') + w, 'aria-label': L('السماكة ', 'Width ') + w, onclick: () => E.setSw(w), html: '<span class="wb-hit"><i style="height:' + w + 'px"></i></span>' }); swHit.push([w, b]); toolBar.append(b); });
  fillB = wbtn('shape', L('تعبئة الأشكال', 'Fill shapes'), () => E.setFill(!E.S.fill)); toolBar.append(fillB);
  shapePop = h('div', { class: 'wb-pop', hidden: true, style: { bottom: '56px', insetInlineStart: '8px' } }, SHAPES_UI.map(([k, g]) => h('button', { class: 'wb-btn', type: 'button', style: { fontSize: '22px' }, title: k, onclick: () => { E.setTool('shape', k); shapePop.hidden = true; } }, g)));
  const stage = h('div', { class: 'wb-stage' }, canvasHost, toolBar, shapePop);

  // --- side panel
  const ptabs = h('div', { class: 'wb-ptabs' }); const pbody = h('div', { class: 'wb-pbody' }); const panel = h('div', { class: 'wb-panel', hidden: true }, ptabs, pbody);
  const body = h('div', { class: 'wb-body' }, stage, panel);
  root.classList.add('wb-root'); root.append(head, menu, modes, body);
  paintModes();

  // ---- engine
  const cb = {
    changed: (what) => { o.onDirty(); paintHist(); paintEmpty(); if (what === 'steps' || what === 'ai' || what === 'hist' || what === 'clear' || what === 'del') { if (panelOpen && (panelTab === 'steps' || panelTab === 'lecture')) paintPanel(true); } },
    selection: () => paintCtx(), tool: () => paintTools(), view: () => {}, live: () => {},
    editText: (el, x, y) => openEditor(el, x, y)
  };
  E = createEngine(canvasHost, cb);
  const d0 = E.setDoc(o.doc); meta.n = E.S.els.length; paintEmpty();
  let provenance = (o.doc && o.doc.provenance) || null;
  const getState = () => ({ meta, doc: { ...E.serialize(), study: E.S.study || { summary: '', quiz: [] }, topic: topicIn.value.slice(0, 300), provenance } });
  E.cv.addEventListener('pointerdown', () => { if (editor) editor.commit(); menu.hidden = true; shapePop.hidden = true; }, true);
  function paintHist() { undoB.disabled = !E.S.undo.length; redoB.disabled = !E.S.redo.length; }
  function paintEmpty() { const off = !!E.S.els.length || !!E.S.live; emptyEl.hidden = off; emptyEl.style.display = off ? 'none' : ''; }
  function paintTools() {
    const S = E.S; Object.entries(toolBtns).forEach(([k, b]) => b.classList.toggle('on', S.tool === k)); swBtns.forEach(([c, b]) => b.classList.toggle('on', S.color === c)); swHit.forEach(([w, b]) => b.classList.toggle('on', S.sw === w)); fillB.classList.toggle('on', !!S.fill);
    if (S.tool !== 'shape') shapePop.hidden = true;
  }

  // ---- context bar (selection)
  function paintCtx() {
    const S = E.S; const sel = E.selEls(); ctxBar.textContent = ''; ctxBar.hidden = !sel.length || !!editor; if (!sel.length) return;
    const one = sel.length === 1 ? sel[0] : null; const grouped = sel.some((e) => e.g); const hidden = sel.every((e) => e.hid);
    const add = (...a) => ctxBar.append(...a);
    if (one && (one.t === 'text' || one.t === 'shape' || one.t === 'arrow' || one.t === 'line')) add(wbtn('edit', L('تحرير النص', 'Edit text'), () => openEditor(E.S.by.get(one.id))));
    add(wbtn('eye', hidden ? L('إظهار', 'Show') : L('إخفاء', 'Hide'), () => E.toggleHide()), wbtn('copy', L('تكرار', 'Duplicate'), () => E.dup()), wbtn('trash', L('حذف', 'Delete'), () => E.del()));
    const colB = h('button', { class: 'wb-sw' + (S.color === 'auto' ? ' auto' : ''), type: 'button', 'aria-label': L('لون', 'Colour'), style: S.color === 'auto' ? { margin: '7px 6px' } : { background: S.color, margin: '7px 6px' }, onclick: () => togglePop(colorPop(colB)) }); add(colB);
    if (sel.some((e) => e.t === 'text' || e.t === 'shape')) add(h('button', { class: 'wb-btn', type: 'button', title: L('تصغير الخط', 'Smaller text'), onclick: () => E.setFs(-2) }, 'A−'), h('button', { class: 'wb-btn', type: 'button', title: L('تكبير الخط', 'Bigger text'), onclick: () => E.setFs(2) }, 'A+'));
    if (sel.length > 1 || grouped) add(wbtn('group', grouped ? L('فك التجميع', 'Ungroup') : L('تجميع', 'Group'), () => E.group(!grouped)));
    add(wbtn('front', L('إلى الأمام', 'Bring to front'), () => E.front()));
    if (E.S.steps.length) { const stB = wbtn('flag', L('تعيين لخطوة', 'Assign to step'), () => togglePop(stepPop(stB))); add(stB); }
    if (sel.some((e) => e.tx)) add(wbtn('ai', L('الذكاء الاصطناعي: شرح / تبسيط / سؤال', 'AI: explain / simplify / ask'), () => togglePop(aiPop())));
  }
  let curPop = null; const togglePop = (p) => { if (curPop) { curPop.remove(); const same = curPop === p; curPop = null; if (same) return; } curPop = p; canvasHost.append(p); };
  const closePop = () => { if (curPop) { curPop.remove(); curPop = null; } };
  const popAt = (anchor, kids) => { const r = anchor.getBoundingClientRect(), c = canvasHost.getBoundingClientRect(); const p = h('div', { class: 'wb-pop' }, kids); p.style.top = Math.min(c.height - 90, r.bottom - c.top + 6) + 'px'; p.style.left = Math.max(4, Math.min(c.width - 264, r.left - c.left)) + 'px'; return p; };
  const colorPop = (anchor) => popAt(anchor, PALETTE.map((c) => h('button', { class: 'wb-sw' + (c === 'auto' ? ' auto' : ''), type: 'button', 'aria-label': c, style: c === 'auto' ? {} : { background: c }, onclick: () => { E.setColor(c); closePop(); } })));
  const stepPop = (anchor) => popAt(anchor, [h('button', { class: 'wb-chip', type: 'button', onclick: () => { E.assignStep(null); closePop(); } }, L('بلا خطوة', 'No step')), ...E.S.steps.map((s, i) => h('button', { class: 'wb-chip', type: 'button', onclick: () => { E.assignStep(s.id); closePop(); } }, String(i + 1)))]);
  const aiPop = () => { const mk = (act, lbl) => h('button', { class: 'wb-chip', type: 'button', onclick: () => { closePop(); selectionAi(act); } }, lbl); const p = h('div', { class: 'wb-pop' }, mk('explain', L('اشرح', 'Explain')), mk('simplify', L('بسّط', 'Simplify')), mk('ask', L('اسأل', 'Ask'))); p.style.top = '60px'; p.style.left = '8px'; return p; };

  // ---- floating text editor
  function openEditor(el, wx, wy) {
    if (editor) editor.commit(); closePop(); const S = E.S, v = S.view; let sx, sy, w = 220;
    if (el) { const b = E.bounds(el); sx = b[0] * v.z + v.x; sy = b[1] * v.z + v.y; w = Math.max(200, (b[2] - b[0]) * v.z); } else { sx = wx * v.z + v.x; sy = wy * v.z + v.y; }
    const ta = h('textarea', { class: 'wb-edit', dir: 'auto', rows: 2, placeholder: L('اكتب هنا…  (Ctrl+Enter للحفظ)', 'Type here…  (Ctrl+Enter to save)'), value: (el && el.tx) || '' });
    ta.style.width = Math.min(w, S.W - 16) + 'px'; ta.style.left = Math.max(6, Math.min(sx, S.W - Math.min(w, S.W - 16) - 6)) + 'px'; ta.style.top = Math.max(6, Math.min(sy, S.H - 120)) + 'px';
    let done = false; const fin = (save) => { if (done) return; done = true; const val = ta.value; ta.remove(); editor = null; if (save) { if (el) E.setText(el.id, val); else E.setText(null, val, { x: wx, y: wy }); } paintCtx(); };
    editor = { commit: () => fin(true) }; ta.addEventListener('blur', () => fin(true));
    ta.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); fin(false); } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); fin(true); } });
    canvasHost.append(ta); paintCtx(); setTimeout(() => { try { ta.focus(); ta.select(); } catch (e) { /* ignore */ } }, 0);
  }

  // ======================= AI =======================
  const topicIn = h('textarea', { rows: 2, maxlength: 300, placeholder: L('مثال: دورة حياة كريات الدم الحمراء', 'e.g. The life cycle of red blood cells'), value: d0.topic || '' });
  topicIn.addEventListener('change', () => o.onDirty());
  const srcIn = h('textarea', { rows: 4, maxlength: LIM.src, placeholder: L('الصق نصاً من المحاضرة (اختياري، حتى 6000 حرف)', 'Paste lecture text (optional, up to 6000 characters)'), value: o.source || '' });
  const kindSel = h('select', null, AI_KINDS.map((k) => h('option', { value: k }, L(MODE_LABEL[k][0], MODE_LABEL[k][1])))); kindSel.value = AI_KINDS.includes(meta.mode) ? meta.mode : 'explain';
  const replaceCb = h('input', { type: 'checkbox', id: 'wb-rep' });
  const aiStatus = h('div', { class: 'wb-status' });
  const selOut = h('div', { class: 'wb-card', hidden: true });
  const setStatus = (el, msg, err) => { el.textContent = ''; el.className = 'wb-status' + (err ? ' err' : ''); if (typeof msg === 'string') el.textContent = msg; else if (msg) el.append(msg); };
  function creds(statusEl) {
    const provider = ai.getProvider(); const apiKey = ai.getKey(provider); const model = ai.getModel(provider);
    if (!ai.PROVIDERS[provider].noKey && !apiKey) { setStatus(statusEl, h('span', null, t('ai_need_key') + ' ', h('a', { href: '#/ai' }, L('افتح إعدادات الذكاء الاصطناعي', 'Open AI settings'))), true); return null; }
    return { provider, apiKey, model };
  }
  const genBtn = h('button', { class: 'wb-btn pri', type: 'button', onclick: () => generate(false) }, L('ولّد على اللوحة', 'Generate on board'));
  const regenBtn = h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => generate(true) }, L('إعادة التوليد', 'Regenerate'));
  const stopBtn = h('button', { class: 'wb-btn ghost', type: 'button', hidden: true, onclick: () => { if (curCtl) curCtl.abort(); } }, L('إلغاء', 'Cancel'));
  async function generate(force) {
    const c = creds(aiStatus); if (!c) return; const kind = kindSel.value; const topic = topicIn.value.trim().slice(0, 300), src = srcIn.value.trim().slice(0, LIM.src);
    if (!topic && !src) { setStatus(aiStatus, L('اكتب موضوعاً أو الصق نصاً أولاً.', 'Enter a topic or paste some text first.'), true); return; }
    const key = [kind, getLang(), c.provider, c.model, topic, src].join('\u0001'); let raw = force ? null : aiCache.get(key);
    if (curCtl) curCtl.abort(); const ctl = new AbortController(); curCtl = ctl; genBtn.disabled = regenBtn.disabled = true; stopBtn.hidden = false;
    try {
      if (!raw) { setStatus(aiStatus, L('يفكّر ويرسم…', 'Thinking and drawing…')); const out = await ai.callModel({ provider: c.provider, apiKey: c.apiKey, model: c.model, system: aiSystem(kind), prompt: 'Topic: ' + (topic || '(see source text)') + (src ? '\n\nSource text:\n' + src : ''), maxTokens: 2500, signal: ctl.signal, zolai: { task: 'whiteboard-lesson', module: 'whiteboard' }, sourceRefs: src ? ([...new Set([...src.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].slice(0, 50).map((pg) => ({ id: 'P' + pg, title: topic || 'pasted source', page: pg })) .length ? [...new Set([...src.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].slice(0, 50).map((pg) => ({ id: 'P' + pg, title: topic || 'pasted source', page: pg })) : [{ id: 'SRC', title: topic || 'pasted source' }]) : [], onAttribution: (a) => { provenance = { sourceRefs: a.sourceRefs, citationStatus: a.citationStatus, labelAr: a.labelAr }; }, onStatus: (x) => { if (curCtl === ctl && typeof x === 'string') setStatus(aiStatus, x); } }); raw = typeof out === 'string' ? out : String((out && (out.text || out.content)) || ''); }
      if (ctl.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const res = aiToBoard(raw, kind); aiCache.set(key, raw); if (aiCache.size > 8) aiCache.delete(aiCache.keys().next().value);
      E.addBlock(res.els, res.steps, { replace: replaceCb.checked }); if (res.title && /^(لوحة|Board|Untitled|لوحة بلا اسم)/.test(meta.name)) { meta.name = res.title.slice(0, 80); nameIn.value = meta.name; o.onMeta(); }
      o.onDirty(); setStatus(aiStatus, L('يرسم الآن بالقلم خطوة بخطوة مع الشرح. · زولاي وجّه وتحقّق آليًا · النموذج ولّد المسودة', 'Drawing now step by step. · Directed and machine-checked by Zolai · model generated the draft'));
      if (res.steps.length) { panelTab = 'lecture'; panelOpen = true; paintPanel(); lecGo(0, 0); }
    } catch (e) { if (ctl.signal.aborted || (e && e.name === 'AbortError')) setStatus(aiStatus, L('أُلغي الطلب.', 'Cancelled.')); else setStatus(aiStatus, aiErr(e), true); }
    finally { if (curCtl === ctl) { curCtl = null; genBtn.disabled = regenBtn.disabled = false; stopBtn.hidden = true; } }
  }
  async function selectionAi(act) {
    const sel = E.selEls().filter((e) => e.tx); const text = sel.map((e) => e.tx).join('\n').slice(0, 1500); if (!text) return;
    let q = ''; if (act === 'ask') { const f = await formDialog({ title: L('اسأل عن التحديد', 'Ask about the selection'), fields: [{ name: 'q', label: L('سؤالك', 'Your question'), type: 'textarea', required: true }] }); if (!f) return; q = f.q.slice(0, 400); }
    panelTab = 'ai'; panelOpen = true; paintPanel(); const c = creds(aiStatus); if (!c) return;
    const lang = getLang() === 'ar' ? 'Arabic' : 'English'; const instr = act === 'explain' ? 'Explain this clearly for a student.' : act === 'simplify' ? 'Rewrite this in much simpler words, then give one everyday analogy.' : 'Answer this question using the text: ' + q;
    if (curCtl) curCtl.abort(); const ctl = new AbortController(); curCtl = ctl; selOut.hidden = false; selOut.textContent = ''; setStatus(aiStatus, L('جارٍ الإجابة…', 'Answering…'));
    try {
      const out = await ai.callModel({ provider: c.provider, apiKey: c.apiKey, model: c.model, system: 'You are a concise tutor. Answer in ' + lang + ', plain text, at most 120 words, no markdown.', prompt: instr + '\n\nText:\n' + text, maxTokens: 700, signal: ctl.signal, zolai: { task: 'whiteboard-selection', module: 'whiteboard' }, sourceRefs: [{ id: 'BOARD', title: meta.name || 'whiteboard', locator: 'selected board text' }] });
      const ans = (typeof out === 'string' ? out : String((out && (out.text || out.content)) || '')).trim().slice(0, 1500); if (!ans) throw new ai.AiError('parse', 'empty');
      selOut.textContent = ''; selOut.append(h('div', { class: 'wb-pre' }, ans), h('div', { class: 'wb-row', style: { marginTop: '8px' } }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { const v = E.S.view; E.setText(null, ans.slice(0, 600), { x: (E.S.W / 2 - v.x) / v.z - 200, y: (E.S.H / 2 - v.y) / v.z - 60 }); toast(L('أضيفت كنص على اللوحة', 'Added to the board'), ''); } }, L('أضِف إلى اللوحة', 'Add to board'))));
      setStatus(aiStatus, L('زولاي وجّه وتحقّق آليًا · النموذج ولّد المسودة', 'Directed and machine-checked by Zolai · model generated the draft'));
    } catch (e) { selOut.hidden = true; if (ctl.signal.aborted || (e && e.name === 'AbortError')) setStatus(aiStatus, L('أُلغي الطلب.', 'Cancelled.')); else setStatus(aiStatus, aiErr(e), true); }
    finally { if (curCtl === ctl) curCtl = null; }
  }
  const aiPane = h('div', { class: 'wb-field', style: { gap: '10px' } },
    h('div', { class: 'wb-field' }, h('label', null, L('نوع الرسم', 'Drawing type')), kindSel),
    h('div', { class: 'wb-field' }, h('label', null, L('الموضوع', 'Topic')), topicIn),
    h('div', { class: 'wb-field' }, h('label', null, L('نص من المحاضرة', 'Lecture text')), srcIn),
    h('label', { class: 'wb-row', style: { fontSize: '.86rem' } }, replaceCb, L('استبدل محتوى اللوحة', 'Replace the board content')),
    h('div', { class: 'wb-row' }, genBtn, regenBtn, stopBtn, h('button', { class: 'wb-btn ghost', type: 'button', onclick: async () => {
      setStatus(aiStatus, L('جارٍ اختبار المفتاح…', 'Testing key…'));
      try {
        const prov = ai.getProvider();
        if (prov === 'gemini' && ai.geminiPing) { const r = await ai.geminiPing({ apiKey: ai.getKey('gemini'), model: ai.getModel('gemini') }); setStatus(aiStatus, (r.ok ? L('✔ المفتاح يعمل: ', '✔ Key works: ') : L('✖ المفتاح لا يعمل: ', '✖ Key failed: ')) + String(r.text).slice(0, 300), !r.ok); }
        else { await ai.callModel({ provider: prov, apiKey: ai.getKey(prov), model: ai.getModel(prov), prompt: 'Reply with exactly: OK', maxTokens: 10 }); setStatus(aiStatus, L('✔ المفتاح يعمل', '✔ Key works')); }
      } catch (e) { setStatus(aiStatus, aiErr(e), true); }
    } }, L('اختبر المفتاح', 'Test key'))), aiStatus, selOut,
    h('div', { class: 'wb-status' }, L('يُرسل الموضوع والنص الملصوق فقط (حتى 6000 حرف). الرسم والتحريك والتكبير تعمل بدون إنترنت.', 'Only the topic and pasted text are sent (up to 6000 characters). Drawing, panning and zooming work offline.')));

  // ======================= steps =======================
  let curStep = null;
  function stepsPane() {
    const S = E.S; const wrap = h('div', { class: 'wb-field', style: { gap: '8px' } });
    wrap.append(h('div', { class: 'wb-row' }, h('button', { class: 'wb-btn pri', type: 'button', onclick: () => { const s = E.addStep(''); if (!s) toast(L('بلغت الحد الأقصى للخطوات', 'Step limit reached'), 'err'); else paintPanel(true); } }, L('+ خطوة', '+ Step')), h('span', { class: 'wb-status' }, L('اربط عناصر اللوحة بخطوات ليظهر الشرح تدريجياً. حدّد عناصر ثم اضغط «عيّن المحدد».', 'Link board items to steps so the explanation appears gradually. Select items, then press “Assign selected”.'))));
    if (!S.steps.length) wrap.append(h('div', { class: 'wb-status' }, L('لا توجد خطوات بعد.', 'No steps yet.')));
    S.steps.forEach((s, i) => {
      const n = E.stepEls(s.id).length; const ta = h('textarea', { dir: 'auto', value: s.text, placeholder: L('نص الشرح لهذه الخطوة…', 'Narration for this step…'), onchange: () => E.setStepText(s.id, ta.value) });
      wrap.append(h('div', { class: 'wb-step' + (curStep === s.id ? ' cur' : '') }, h('div', { class: 'wb-row' }, h('span', { class: 'wb-badge' }, String(i + 1)), h('span', { class: 'wb-status', style: { flex: '1' } }, n + L(' عنصر', ' items')),
        wbtn('up', L('أعلى', 'Move up'), () => { E.moveStep(s.id, -1); paintPanel(true); }), wbtn('down', L('أسفل', 'Move down'), () => { E.moveStep(s.id, 1); paintPanel(true); }), wbtn('x', L('حذف الخطوة', 'Delete step'), () => { E.delStep(s.id); if (curStep === s.id) curStep = null; paintPanel(true); })), ta,
        h('div', { class: 'wb-row' }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { curStep = curStep === s.id ? null : s.id; E.focusStep(curStep, null); const l = E.stepEls(s.id); if (curStep && l.length) E.fit(l, 160); paintPanel(true); } }, curStep === s.id ? L('إلغاء الإبراز', 'Clear focus') : L('أبرز', 'Focus')), h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { if (!E.S.sel.size) { toast(L('حدّد عناصر على اللوحة أولاً', 'Select items on the board first'), 'err'); return; } E.assignStep(s.id); paintPanel(true); } }, L('عيّن المحدد', 'Assign selected')))));
    });
    return wrap;
  }

  // ======================= lecture (speechSynthesis, data-synced) =======================
  const lec = { i: 0, j: 0, state: 'stop', rate: 1, token: 0, timer: 0, guard: 0, fallback: false, loop: false, gap: 0, hide: false }; // v5.232 loop/think-gap/hide-text recall
  // v5.232 autosave: lecture settings persist automatically, no save step.
  try { const saved = JSON.parse(localStorage.getItem('apex.wb.lecture.v1') || 'null');
    if (saved) { lec.rate = [0.75,1,1.25,1.5,2].includes(saved.rate) ? saved.rate : 1;
      lec.loop = !!saved.loop; lec.gap = [0,2,5].includes(saved.gap) ? saved.gap : 0; lec.hide = !!saved.hide; } } catch (e) {}
  const saveLec = () => { try { localStorage.setItem('apex.wb.lecture.v1',
    JSON.stringify({ rate: lec.rate, loop: lec.loop, gap: lec.gap, hide: lec.hide }));
    window.__apexAutosave && window.__apexAutosave('wb-lecture'); } catch (e) {} };
  const lecSteps = () => E.S.steps.filter((s) => (s.text || '').trim());
  const sentences = (txt) => (String(txt).replace(/\s+/g, ' ').trim().match(/[^.!?؟…\n]+[.!?؟…]*/g) || []).map((x) => x.trim()).filter(Boolean);
  const sy = () => (typeof window !== 'undefined' && window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined' ? window.speechSynthesis : null);
  const killSpeech = () => { clearTimeout(lec.timer); clearTimeout(lec.guard); const s = sy(); if (s) { try { s.cancel(); } catch (e) { /* ignore */ } } };
  function pickVoice(lang) { const s = sy(); if (!s) return null; const vs = s.getVoices() || []; const p = lang.slice(0, 2).toLowerCase(); return vs.find((v) => v.lang && v.lang.toLowerCase() === lang.toLowerCase()) || vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(p)) || null; }
  function lecFocus(i) {
    const steps = lecSteps(); const st = steps[i]; if (!st) return; const shown = new Set(steps.slice(0, i + 1).map((s) => s.id)); E.S.steps.forEach((s) => { if (!(s.text || '').trim() && E.S.steps.indexOf(s) < E.S.steps.indexOf(st)) shown.add(s.id); });
    curStep = st.id; E.focusStep(st.id, shown); E.revealTo(st.id, 0, 0, 0); const vis = E.S.els.filter((e) => !e.hid && (!e.s || shown.has(e.s))); if (vis.length) E.fit(vis, 120);
  }
  function speak(text, tk, done) {
    const s = sy(); const fb = () => { if (tk !== lec.token) return; lec.fallback = true; paintLecInfo(); lec.timer = setTimeout(() => { if (tk === lec.token) done(); }, Math.max(1800, text.split(/\s+/).length * 430 / lec.rate)); };
    if (!s) return fb();
    let ended = false, started = false; const u = new SpeechSynthesisUtterance(text); u.lang = isAr(text) ? 'ar-SA' : 'en-US'; u.rate = lec.rate; const v = pickVoice(u.lang); if (v) u.voice = v;
    u.onstart = () => { started = true; lec.fallback = false; };
    u.onend = () => { if (ended || tk !== lec.token) return; ended = true; clearTimeout(lec.guard); done(); };
    u.onerror = (ev) => { if (ended || tk !== lec.token) return; if (ev && (ev.error === 'canceled' || ev.error === 'interrupted')) return; ended = true; clearTimeout(lec.guard); fb(); };
    lec.guard = setTimeout(() => { if (!started && !ended && tk === lec.token) { ended = true; try { s.cancel(); } catch (e) { /* ignore */ } fb(); } }, 3500);
    try { s.speak(u); } catch (e) { ended = true; clearTimeout(lec.guard); fb(); }
  }
  function lecRun(tk) {
    if (tk !== lec.token) return; const steps = lecSteps(); if (lec.i >= steps.length) { lecStop(); return; }
    const sents = sentences(steps[lec.i].text); if (lec.j === 0) lecFocus(lec.i);
    if (lec.j >= sents.length) { if (lec.loop) { lec.j = 0; lecRun(tk); return; } lec.i++; lec.j = 0; lecRun(tk); return; }
    const n = sents.length, sj = lec.j, sid = steps[lec.i].id;
    const dur = Math.max(900, sents[sj].split(/\s+/).length * 430 / lec.rate);
    E.revealTo(sid, sj / n, (sj + 1) / n, dur);
    paintLecInfo(); speak(sents[sj], tk, () => { E.revealTo(sid, (sj + 1) / n, (sj + 1) / n, 0);
      const advance = () => { if (tk !== lec.token) return; lec.j++; lecRun(tk); };
      if (lec.gap > 0 && sj < n - 1) lec.timer = setTimeout(advance, lec.gap * 1000); else advance(); });
  }
  function lecGo(i, j = 0) { killSpeech(); lec.token++; const n = lecSteps().length; if (!n) { toast(L('لا توجد خطوات بنص شرح', 'No steps with narration'), 'err'); return; } lec.i = Math.max(0, Math.min(n - 1, i)); lec.j = j; lec.state = 'play'; lec.fallback = false; paintLecInfo(); lecRun(lec.token); }
  function lecPause() { if (lec.state !== 'play') return; killSpeech(); E.revealFreeze(); lec.token++; lec.state = 'pause'; paintLecInfo(); }
  function lecStop() { killSpeech(); E.revealStop(); lec.token++; lec.state = 'stop'; lec.i = 0; lec.j = 0; curStep = null; if (E) E.focusStep(null); paintLecInfo(); }
  let lecInfo = null;
  function paintLecInfo() {
    if (!lecInfo) return; const steps = lecSteps(); const st = steps[lec.i];
    lecInfo.say.textContent = lec.state === 'stop' ? L('اضغط تشغيل لبدء الشرح الصوتي خطوة بخطوة.', 'Press play to start the step-by-step narration.')
      : lec.hide ? L('🙈 النص مخفي — استمع ثم اكتب ما فهمته تحت وقارن.', '🙈 Text hidden — listen, write what you understood below, then compare.')
      : (st ? st.text : '');
    const remainWords = steps.slice(lec.i).reduce((a, x) => a + String(x.text || '').split(/\s+/).filter(Boolean).length, 0);
    const remainMin = Math.max(1, Math.round(remainWords * 430 / lec.rate / 60000));
    lecInfo.pos.textContent = steps.length ? (lec.state === 'stop' ? '0' : String(lec.i + 1)) + ' / ' + steps.length
      + ' · ' + Math.round(100 * Math.min(lec.i, steps.length) / steps.length) + '% · ~' + remainMin + L(' دقيقة متبقية', ' min left') : '';
    lecInfo.note.textContent = lec.fallback ? L('تعذّر الصوت على هذا الجهاز؛ يظهر الشرح كنص مع توقيت تلقائي.', 'Voice unavailable here; the narration is shown as text with automatic timing.') : '';
    lecInfo.play.innerHTML = ic(lec.state === 'play' ? 'pause' : 'play'); lecInfo.play.title = lec.state === 'play' ? L('إيقاف مؤقت', 'Pause') : lec.state === 'pause' ? L('استئناف', 'Resume') : L('تشغيل', 'Play');
  }
  function lecturePane() {
    const steps = lecSteps(); const say = h('div', { class: 'wb-say', dir: 'auto' }), pos = h('span', { class: 'wb-badge' }), note = h('div', { class: 'wb-status' });
    const play = wbtn('play', L('تشغيل', 'Play'), () => { if (lec.state === 'play') lecPause(); else if (lec.state === 'pause') lecGo(lec.i, lec.j); else lecGo(0, 0); }, { cls: 'pri' });
    const rate = h('select', { 'aria-label': L('السرعة', 'Speed'), onchange: () => { lec.rate = Number(rate.value) || 1; saveLec(); if (lec.state === 'play') lecGo(lec.i, lec.j); } }, [0.75, 1, 1.25, 1.5, 2].map((r) => h('option', { value: r, selected: r === lec.rate }, r + '×')));
    lecInfo = { say, pos, note, play };
    const wrap = h('div', { class: 'wb-lec' }, steps.length ? null : h('div', { class: 'wb-status err' }, L('لا توجد خطوات بنص شرح. ولّد شرحاً بالذكاء الاصطناعي أو أضف خطوات من تبويب «الخطوات».', 'No narrated steps. Generate an explanation with AI or add steps in the Steps tab.')),
      h('div', { class: 'wb-row' }, pos, h('span', { class: 'wb-status', style: { flex: '1' } }, L('يتزامن الإبراز مع الخطوة الحالية', 'The highlight follows the current step'))), say, note,
      h('div', { class: 'wb-row' }, wbtn('prev', L('السابق', 'Previous'), () => lecGo(lec.i - 1, 0)), play, wbtn('next', L('التالي', 'Next'), () => lecGo(lec.i + 1, 0)), wbtn('stop', L('إيقاف', 'Stop'), () => lecStop()), h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => lecGo(0, 0) }, L('من البداية', 'Restart')), rate),
      // v5.232 medical listening drills: repeat, loop, think-gap, hide-text recall, transcript
      h('div', { class: 'wb-row' },
        h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => lecGo(lec.i, lec.j) }, L('🔁 كرر الجملة', '🔁 Repeat sentence')),
        h('button', { class: 'wb-btn ghost' + (lec.loop ? ' pri' : ''), type: 'button', 'aria-pressed': String(lec.loop),
          onclick: (e) => { lec.loop = !lec.loop; saveLec(); e.currentTarget.setAttribute('aria-pressed', String(lec.loop)); e.currentTarget.classList.toggle('pri', lec.loop); } },
          L('حلقة الخطوة', 'Loop step')),
        h('select', { 'aria-label': L('وقفة تفكير بين الجمل', 'Think pause between sentences'),
          onchange: (e) => { lec.gap = Number(e.currentTarget.value) || 0; saveLec(); } },
          [[0, L('بلا وقفة', 'No pause')], [2, L('وقفة 2ث', 'Pause 2s')], [5, L('وقفة 5ث', 'Pause 5s')]]
            .map(([v, lbl]) => h('option', { value: v, selected: v === lec.gap }, lbl))),
        h('button', { class: 'wb-btn ghost' + (lec.hide ? ' pri' : ''), type: 'button', 'aria-pressed': String(lec.hide),
          onclick: (e) => { lec.hide = !lec.hide; saveLec(); e.currentTarget.setAttribute('aria-pressed', String(lec.hide)); e.currentTarget.classList.toggle('pri', lec.hide); paintLecInfo(); } },
          L('🙈 أخفِ النص', '🙈 Hide text')),
        h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => {
            const txt = lecSteps().map((x, i) => (i + 1) + '. ' + x.text).join('\n\n');
            download(new Blob([txt], { type: 'text/plain;charset=utf-8' }), safeFileName(meta.name || 'whiteboard') + '-transcript.txt'); } },
          L('⬇ نص المحاضرة', '⬇ Transcript'))),
      (() => { const inp = h('textarea', { dir: 'auto', rows: 2, placeholder: L('استرجاع: اكتب ما سمعته من الخطوة الحالية…', 'Recall: write what you heard from the current step…') });
        const res = h('div', { class: 'wb-status', dir: 'auto' });
        const norm = (x) => String(x || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w.length > 2);
        return h('div', { class: 'wb-field', style: { gap: '6px' } }, inp,
          h('div', { class: 'wb-row' }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => {
            const st = lecSteps()[lec.i]; if (!st) { res.textContent = L('لا خطوة حالية.', 'No current step.'); return; }
            const want = new Set(norm(st.text)); const got = norm(inp.value);
            const hit = got.filter((w) => want.has(w)).length;
            const pct = want.size ? Math.round(100 * new Set(got.filter((w) => want.has(w))).size / want.size) : 0;
            res.textContent = L('تغطية كلمات الخطوة: ', 'Step word coverage: ') + pct + '% (' + hit + '/' + got.length + ')'
              + (pct >= 60 ? L(' — استرجاع قوي ✓', ' — strong recall ✓') : L(' — أعد الاستماع ثم حاول', ' — listen again and retry'));
          } }, L('قارن استرجاعي', 'Check my recall'))), res); })());
    setTimeout(paintLecInfo, 0); return wrap;
  }

  // ======================= study =======================
  let quizState = null;
  function collectText() { const parts = []; if (topicIn.value.trim()) parts.push(topicIn.value.trim()); E.S.steps.forEach((s) => { if (s.text) parts.push(s.text); }); E.S.els.forEach((e) => { if (e.tx && e.t !== 'arrow' && e.t !== 'line') parts.push(e.tx); }); return parts.join('\n').slice(0, LIM.src); }
  const studyStatus = h('div', { class: 'wb-status' });
  async function genStudy() {
    const c = creds(studyStatus); if (!c) return; const text = collectText(); if (text.length < 20) { setStatus(studyStatus, L('أضف محتوى أو ولّد شرحاً أولاً.', 'Add content or generate an explanation first.'), true); return; }
    if (curCtl) curCtl.abort(); const ctl = new AbortController(); curCtl = ctl; setStatus(studyStatus, L('يُعدّ الملخص والاختبار…', 'Preparing summary and quiz…')); const lang = getLang() === 'ar' ? 'Arabic' : 'English';
    try {
      const out = await ai.callModel({ provider: c.provider, apiKey: c.apiKey, model: c.model, system: 'You are a study coach. Reply with ONE compact JSON object only, no markdown. Language: ' + lang + '. Shape: {"summary":"6-10 short lines","quiz":[{"q":"","o":["","","",""],"a":0,"e":"short explanation"}]} with exactly 5 multiple-choice questions, "a" is the index of the correct option.', prompt: 'Study material:\n' + text, maxTokens: 2000, signal: ctl.signal, zolai: { task: 'whiteboard-study', module: 'whiteboard' } });
      const j = parseJson(typeof out === 'string' ? out : String((out && (out.text || out.content)) || '')); const study = { summary: str(j.summary, 4000), quiz: cleanQuiz(j.quiz) }; if (!study.summary && !study.quiz.length) throw new ai.AiError('parse', 'empty');
      E.S.study = study; quizState = null; o.onDirty(); setStatus(studyStatus, ''); paintPanel(true);
    } catch (e) { if (ctl.signal.aborted || (e && e.name === 'AbortError')) setStatus(studyStatus, L('أُلغي الطلب.', 'Cancelled.')); else setStatus(studyStatus, aiErr(e), true); }
    finally { if (curCtl === ctl) curCtl = null; }
  }
  async function saveSummary() {
    const st = E.S.study; if (!st || !st.summary) return; const title = (meta.name || L('ملخص السبورة', 'Whiteboard summary')).slice(0, 100);
    const html = st.summary.split(/\n+/).filter(Boolean).map((l) => '<p>' + esc(l) + '</p>').join('');
    try { await db.create('notes', { title, body: html, subjectId: null, tags: ['whiteboard'], favorite: 0, documentId: null, updated: Date.now() }, 'note'); toast(L('حُفظ الملخص في ملاحظاتك', 'Summary saved to your notes'), ''); } catch (e) { toast(L('تعذّر حفظ الملاحظة', 'Could not save the note'), 'err'); }
  }
  function studyPane() {
    const st = E.S.study || { summary: '', quiz: [] }; const wrap = h('div', { class: 'wb-field', style: { gap: '10px' } });
    wrap.append(h('div', { class: 'wb-row' }, h('button', { class: 'wb-btn pri', type: 'button', onclick: genStudy }, st.summary || st.quiz.length ? L('أعد توليد الملخص والاختبار', 'Regenerate summary & quiz') : L('ولّد ملخصاً واختباراً', 'Generate summary & quiz'))), studyStatus);
    if (st.summary) wrap.append(h('div', { class: 'wb-card' }, h('b', null, L('الملخص', 'Summary')), h('div', { class: 'wb-pre', dir: 'auto', style: { marginTop: '6px' } }, st.summary), h('div', { class: 'wb-row', style: { marginTop: '8px' } }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: saveSummary }, L('احفظ كملاحظة', 'Save as note')))));
    if (st.quiz.length) {
      quizState = quizState || { ans: {} }; const done = Object.keys(quizState.ans).length; const score = st.quiz.reduce((a, q, i) => a + (quizState.ans[i] === q.a ? 1 : 0), 0);
      wrap.append(h('div', { class: 'wb-row' }, h('b', null, L('اختبار', 'Quiz')), h('span', { class: 'wb-badge' }, score + ' / ' + st.quiz.length), done ? h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { quizState = null; paintPanel(true); } }, L('إعادة', 'Reset')) : null));
      st.quiz.forEach((q, i) => { const ans = quizState.ans[i]; wrap.append(h('div', { class: 'wb-q' }, h('div', { dir: 'auto', style: { fontWeight: '600' } }, (i + 1) + '. ' + q.q), q.o.map((op, k) => h('button', { class: 'wb-opt' + (ans !== undefined ? (k === q.a ? ' ok' : k === ans ? ' bad' : '') : ''), type: 'button', dir: 'auto', onclick: () => { if (quizState.ans[i] !== undefined) return; quizState.ans[i] = k; paintPanel(true); } }, op)), ans !== undefined && q.e ? h('div', { class: 'wb-status', dir: 'auto' }, q.e) : null)); });
    }
    return wrap;
  }

  // ======================= panel plumbing =======================
  const TABS = [['ai', L('ذكاء اصطناعي', 'AI')], ['steps', L('الخطوات', 'Steps')], ['lecture', L('محاضرة', 'Lecture')], ['study', L('دراسة', 'Study')]];
  function paintPanel(keep) {
    panel.hidden = !panelOpen; panelB.classList.toggle('on', panelOpen); setTimeout(() => { if (!destroyed) E.resize(); }, 30); if (!panelOpen) return;
    ptabs.textContent = ''; TABS.forEach(([k, lbl]) => ptabs.append(h('button', { class: 'wb-chip' + (panelTab === k ? ' on' : ''), type: 'button', onclick: () => { panelTab = k; paintPanel(); } }, lbl)));
    const sc = pbody.scrollTop; pbody.textContent = ''; lecInfo = null;
    pbody.append(panelTab === 'ai' ? aiPane : panelTab === 'steps' ? stepsPane() : panelTab === 'lecture' ? lecturePane() : studyPane()); if (keep) pbody.scrollTop = sc;
  }

  // ---- startup
  paintHist(); paintEmpty(); paintTools(); paintCtx();
  if (!E.S.els.length && AI_KINDS.includes(meta.mode)) { panelOpen = true; panelTab = 'ai'; } else if (meta.mode === 'lecture') { panelOpen = true; panelTab = 'lecture'; } else if (meta.mode === 'study') { panelOpen = true; panelTab = 'study'; }
  if (mobile() && E.S.els.length && meta.mode !== 'lecture' && meta.mode !== 'study') panelOpen = false;
  paintPanel();
  const onDocClick = (ev) => { if (!menu.hidden && !menu.contains(ev.target) && !moreB.contains(ev.target)) menu.hidden = true; };
  document.addEventListener('pointerdown', onDocClick, true);
  return {
    getState, engine: E,
    destroy() { destroyed = true; killSpeech(); lec.token++; if (curCtl) curCtl.abort(); document.removeEventListener('pointerdown', onDocClick, true); if (editor) editor.commit(); timers.forEach(clearTimeout); try { E.off(); E.destroy(); } catch (e) { /* ignore */ } }
  };
}

// ===================================================================================================================
// STORAGE + ROUTE — IndexedDB stores `whiteboards` (meta) and `wbdocs` (document), autosave, boards list, import/export.
// Routes: #/whiteboard (last board or list), #/whiteboard/list, #/whiteboard/new?note=<id>&doc=<id>, #/whiteboard/<id>
// ===================================================================================================================
const LAST_KEY = 'apex_wb_last';
const metaOf = (m) => ({ id: str(m.id, 40), name: str(m.name, 80) || L('لوحة بلا اسم', 'Untitled board'), mode: MODES.includes(m.mode) ? m.mode : 'free', updated: num(m.updated, Date.now()), created: num(m.created, Date.now()), n: num(m.n, 0), link: m.link && typeof m.link === 'object' ? { type: str(m.link.type, 12), id: str(m.link.id, 60) } : null });
const wbList = async () => (await db.getAll('whiteboards')).sort((a, b) => (b.updated || 0) - (a.updated || 0));
async function wbLoad(id) { const m = await db.get('whiteboards', id); if (!m) return null; const d = await db.get('wbdocs', id); return { meta: metaOf(m), doc: cleanDoc(d && d.doc) }; }
async function wbSave(meta, doc) { meta.updated = Date.now(); meta.n = doc.els.length; await db.put('whiteboards', { ...meta }); await db.put('wbdocs', { id: meta.id, doc }); }
async function wbDelete(id) { await db.remove('whiteboards', id); await db.remove('wbdocs', id); }
async function wbCreate(opts = {}) {
  const now = Date.now(); const meta = metaOf({ id: uid(), name: opts.name, mode: opts.mode || 'free', created: now, updated: now, n: 0, link: opts.link });
  await db.put('whiteboards', { ...meta }); await db.put('wbdocs', { id: meta.id, doc: { v: 1, els: [], steps: [], view: null, study: { summary: '', quiz: [] }, topic: opts.topic || '' } }); return meta;
}
async function wbImport(file) {
  if (!file || file.size > LIM.file) throw new Error(L('الملف كبير جداً (الحد 8MB)', 'File too large (limit 8MB)'));
  let j; try { j = JSON.parse(await file.text()); } catch (e) { throw new Error(L('ملف JSON غير صالح', 'Invalid JSON file')); }
  if (!j || j.format !== 'apex-whiteboard' || !j.doc || typeof j.doc !== 'object') throw new Error(L('ليس ملف سبورة APEX', 'Not an APEX whiteboard file'));
  const doc = cleanDoc(j.doc); const meta = await wbCreate({ name: str(j.name, 80), mode: MODES.includes(j.mode) ? j.mode : 'free' }); await wbSave(meta, doc); return meta;
}
const pickJson = (cb) => { const i = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { const f = i.files && i.files[0]; if (!f) return; try { const m = await wbImport(f); toast(L('تم استيراد اللوحة', 'Board imported'), ''); cb(m); } catch (e) { toast(String((e && e.message) || e), 'err'); } } }); i.click(); };
const goBoard = (id) => { location.hash = '#/whiteboard/' + id; };
const newDialog = async () => {
  const f = await formDialog({ title: L('لوحة جديدة', 'New board'), submitLabel: L('إنشاء', 'Create'), fields: [{ name: 'name', label: L('الاسم', 'Name'), value: '', placeholder: L('لوحة بلا اسم', 'Untitled board') }, { name: 'mode', label: L('النوع', 'Type'), type: 'select', value: 'free', options: MODES.map((m) => ({ value: m, label: L(MODE_LABEL[m][0], MODE_LABEL[m][1]) })) }] });
  if (!f) return; const m = await wbCreate({ name: f.name, mode: f.mode }); goBoard(m.id);
};

function fitRoot(root) {
  const main = document.getElementById('main'); if (!main) return () => {}; const prev = main.style.overflow; main.style.overflow = 'hidden'; root.style.padding = '0';
  const fit = () => { const top = root.getBoundingClientRect().top - main.getBoundingClientRect().top; root.style.height = Math.max(320, main.clientHeight - Math.max(0, top)) + 'px'; };
  fit(); window.addEventListener('resize', fit); setTimeout(fit, 50);
  return () => { window.removeEventListener('resize', fit); main.style.overflow = prev; root.style.height = ''; };
}

async function renderList(root) {
  injectCss(); const restore = fitRoot(root); root.classList.add('wb-root'); const boards = await wbList();
  const grid = h('div', { class: 'wb-list' });
  if (!boards.length) grid.append(h('div', { class: 'wb-card', style: { gridColumn: '1/-1', textAlign: 'center', padding: '28px' } }, h('h3', { style: { margin: '0 0 6px' } }, L('لا توجد لوحات بعد', 'No boards yet')), h('p', { style: { opacity: '.7', margin: '0 0 12px' } }, L('أنشئ لوحة للرسم الحر أو لشرح درس بالذكاء الاصطناعي.', 'Create a board to draw freely or to explain a lesson with AI.')), h('button', { class: 'wb-btn pri', type: 'button', onclick: newDialog }, L('لوحة جديدة', 'New board'))));
  boards.forEach((b) => grid.append(h('div', { class: 'wb-lcard', role: 'button', tabindex: 0, onclick: () => goBoard(b.id), onkeydown: (e) => { if (e.key === 'Enter') goBoard(b.id); } },
    h('b', { dir: 'auto' }, b.name || L('لوحة بلا اسم', 'Untitled board')), h('small', null, L(MODE_LABEL[b.mode] ? MODE_LABEL[b.mode][0] : '', MODE_LABEL[b.mode] ? MODE_LABEL[b.mode][1] : '') + ' · ' + (b.n || 0) + L(' عنصر', ' items')), h('small', null, new Date(b.updated || Date.now()).toLocaleString(getLang() === 'ar' ? 'ar' : 'en')),
    h('div', { class: 'wb-row', style: { marginTop: 'auto' } },
    h('button', { class: 'wb-btn pri', type: 'button', onclick: (e) => { e.stopPropagation(); location.hash = '#/wblesson?explain=' + b.id; } }, L('اشرح لي', 'Explain to me')),
    h('button', { class: 'wb-btn ghost', type: 'button', onclick: async (e) => { e.stopPropagation(); if (await confirmDialog(L('حذف هذه اللوحة نهائياً؟', 'Delete this board permanently?'))) { await wbDelete(b.id); try { if (localStorage.getItem(LAST_KEY) === b.id) localStorage.removeItem(LAST_KEY); } catch (er) { /* ignore */ } renderList(root.cloneNode(false) && root); } } }, L('حذف', 'Delete'))))));
  root.textContent = '';
  root.append(h('div', { class: 'wb-head' }, h('b', { style: { flex: '1', padding: '0 8px', fontSize: '1.05rem' } }, L('لوحاتي', 'My boards')), h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => pickJson((m) => goBoard(m.id)) }, L('استيراد', 'Import')), h('button', { class: 'wb-btn pri', type: 'button', onclick: newDialog }, L('لوحة جديدة', 'New board'))), grid);
  return restore;
}

async function openBoard(root, id, ctx) {
  const loaded = await wbLoad(id); if (!loaded) { location.hash = '#/wblesson?tab=boards'; return () => {}; }
  injectCss(); const restore = fitRoot(root); let { meta, doc } = loaded; let source = '';
  try { localStorage.setItem(LAST_KEY, meta.id); } catch (e) { /* ignore */ }
  if (meta.link && meta.link.type === 'note' && !doc.els.length && !doc.topic) { try { const n = await db.get('notes', meta.link.id); if (n) { source = stripHtml(String(n.body || '')).slice(0, LIM.src); doc = { ...doc, topic: str(n.title, 300) }; } } catch (e) { /* ignore */ } }
  let ui = null, timer = 0, dirty = false, dead = false;
  const persist = async () => { clearTimeout(timer); if (!ui || !dirty) return; dirty = false; const st = ui.getState(); try { await wbSave(st.meta, cleanDoc(st.doc)); } catch (e) { dirty = true; if (!dead) toast(L('تعذّر حفظ اللوحة', 'Could not save the board'), 'err'); } };
  const touch = () => { dirty = true; clearTimeout(timer); timer = setTimeout(persist, 1500); };
  const flush = () => { persist(); };
  const onVis = () => { if (document.hidden) flush(); };
  window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', onVis);
  ui = mountBoard(root, {
    meta, doc, source, onDirty: touch, onMeta: touch,
    openList: async () => { await persist(); location.hash = '#/wblesson?tab=boards'; },
    explainBoard: async () => { await persist(); location.hash = '#/wblesson?explain=' + meta.id; },
    exportJson: () => { const st = ui.getState(); download(new Blob([JSON.stringify({ format: 'apex-whiteboard', v: 1, name: st.meta.name, mode: st.meta.mode, doc: cleanDoc(st.doc) })], { type: 'application/json' }), safeFileName(st.meta.name) + '.json'); },
    importJson: () => pickJson((m) => { persist().then(() => goBoard(m.id)); }),
    duplicate: async () => { dirty = true; await persist(); const st = ui.getState(); const m = await wbCreate({ name: st.meta.name + L(' (نسخة)', ' (copy)'), mode: st.meta.mode }); await wbSave(m, cleanDoc(st.doc)); toast(L('تم النسخ', 'Duplicated'), ''); goBoard(m.id); },
    remove: async () => { if (!(await confirmDialog(L('حذف هذه اللوحة نهائياً؟', 'Delete this board permanently?')))) return; dirty = false; dead = true; await wbDelete(meta.id); try { localStorage.removeItem(LAST_KEY); } catch (e) { /* ignore */ } location.hash = '#/wblesson?tab=boards'; }
  });
  return () => { flush(); dead = true; window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', onVis); try { ui.destroy(); } catch (e) { /* ignore */ } restore(); };
}

async function render(root, ctx) {
  const args = (ctx && ctx.params && ctx.params.__embed) ? ['embed-list'] : ((ctx && ctx.args) || []), params = (ctx && ctx.params) || {}; const a0 = args[0] || '';
  if (a0 === 'embed-list') return renderList(root);
  if (a0 === 'list') { location.replace('#/wblesson?tab=boards'); return () => {}; }
  if (a0 === 'new') {
    const link = params.note ? { type: 'note', id: params.note } : params.doc ? { type: 'doc', id: params.doc } : null; let name = '';
    if (link && link.type === 'note') { try { const n = await db.get('notes', link.id); if (n) name = str(n.title, 80); } catch (e) { /* ignore */ } }
    const m = await wbCreate({ name, mode: link ? 'explain' : 'free', link }); location.replace('#/whiteboard/' + m.id); return () => {};
  }
  if (a0) return openBoard(root, a0, ctx);
  // unified whiteboard: the bare route lands on the boards tab of the unified space
  location.replace('#/wblesson?tab=boards'); return () => {};
}

// ===================================================================================================================
// STYLES — injected once, themed with the app variables (--accent, --surface, --border, --text, --bg); RTL/LTR safe.
// ===================================================================================================================
const WB_CSS = `
.wb-root{display:flex;flex-direction:column;width:100%;min-height:0;position:relative;color:var(--text,#182235);background:var(--bg,#f6f7fb);overflow:hidden}
.wb-root *{box-sizing:border-box}
.wb-head{display:flex;align-items:center;gap:6px;padding:6px 8px;background:var(--surface,#fff);border-bottom:1px solid var(--border,#e2e6ef);flex:0 0 auto;flex-wrap:wrap}.wb-head input{min-width:0;flex:1 1 110px}.wb-head .wb-btn{flex:0 0 auto}
.wb-name{flex:1;min-width:0;height:48px;border:1px solid transparent;border-radius:10px;background:var(--surface,#fff);color:inherit;font:inherit;font-weight:700;font-size:1rem;padding:0 8px;position:relative;z-index:1}
.wb-name:focus{border-color:var(--accent,#7656d6);outline:0;background:var(--bg,#f6f7fb)}
.wb-btn{min-width:48px;height:48px;border:0;border-radius:12px;background:transparent;color:inherit;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;font:inherit;font-size:.86rem;padding:0 8px;flex:0 0 auto;-webkit-tap-highlight-color:transparent}
.wb-btn:hover{background:rgba(120,120,150,.14)}
.wb-btn:active{transform:scale(.94)}
.wb-btn[disabled]{opacity:.35;pointer-events:none}
.wb-btn.on{background:var(--accent,#7656d6);color:#fff}
.wb-btn.pri{background:var(--accent,#7656d6);color:#fff;padding:0 16px;font-weight:700}
.wb-btn.ghost{border:1px solid var(--border,#e2e6ef)}
.wb-btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
.wb-modes{display:flex;gap:6px;overflow-x:auto;padding:6px 8px;background:var(--surface,#fff);border-bottom:1px solid var(--border,#e2e6ef);flex:0 0 auto;scrollbar-width:none}
.wb-modes::-webkit-scrollbar,.wb-tools::-webkit-scrollbar{display:none}
.wb-chip{flex:0 0 auto;height:36px;border-radius:18px;border:1px solid var(--border,#e2e6ef);background:transparent;color:inherit;padding:0 14px;font:inherit;font-size:.84rem;cursor:pointer}
.wb-chip.on{background:var(--accent,#7656d6);border-color:var(--accent,#7656d6);color:#fff;font-weight:700}
.wb-body{flex:1;min-height:0;display:flex;position:relative}
.wb-stage{flex:1;min-width:0;min-height:0;position:relative;display:flex;flex-direction:column}
.wb-canvas{flex:1;min-height:0;position:relative;background:var(--surface,#fff);touch-action:none;overflow:hidden}
.wb-cv{position:absolute;inset:0;display:block;touch-action:none;-webkit-user-select:none;user-select:none}
.wb-tools{display:flex;align-items:center;gap:2px;overflow-x:auto;padding:4px 6px;background:var(--surface,#fff);border-top:1px solid var(--border,#e2e6ef);flex:0 0 auto;scrollbar-width:none}
.wb-sep{width:1px;height:26px;background:var(--border,#e2e6ef);margin:0 4px;flex:0 0 auto}
.wb-sw{width:30px;height:30px;border-radius:50%;border:2px solid var(--border,#d0d6e4);flex:0 0 auto;cursor:pointer;padding:0;margin:0 2px;position:relative}
.wb-sw.on{outline:3px solid var(--accent,#7656d6);outline-offset:1px}
.wb-sw.auto{background:conic-gradient(#182235 0 50%,#fff 50% 100%)}
.wb-hit{position:relative;display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;flex:0 0 auto}
.wb-hit i{display:block;background:currentColor;border-radius:4px;width:24px}
.wb-ctx{position:absolute;left:8px;right:8px;top:8px;z-index:6;display:flex;gap:2px;flex-wrap:nowrap;overflow-x:auto;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:4px;scrollbar-width:none;max-width:calc(100% - 16px);width:max-content;margin:0 auto}
.wb-ctx::-webkit-scrollbar{display:none}
.wb-ctx[hidden]{display:none}
.wb-zoom{position:absolute;inset-inline-start:8px;bottom:8px;z-index:5;display:flex;flex-direction:column;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.15)}
.wb-empty{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:24px;text-align:center}
.wb-empty>div{max-width:420px;pointer-events:auto;opacity:.92}
.wb-empty h3{margin:0 0 6px;font-size:1.15rem}
.wb-empty p{margin:0 0 12px;opacity:.7;font-size:.92rem;line-height:1.6}
.wb-empty .wb-chips{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.wb-edit{position:absolute;z-index:8;min-width:160px;max-width:92%;border:2px solid var(--accent,#7656d6);border-radius:10px;background:var(--surface,#fff);color:var(--text,#182235);font:inherit;font-size:16px;padding:8px 10px;line-height:1.45;resize:both;box-shadow:0 8px 28px rgba(0,0,0,.25)}
.wb-panel{flex:0 0 360px;max-width:44%;display:flex;flex-direction:column;background:var(--surface,#fff);border-inline-start:1px solid var(--border,#e2e6ef);min-height:0}
.wb-panel[hidden]{display:none}
.wb-ptabs{display:flex;gap:4px;padding:6px;border-bottom:1px solid var(--border,#e2e6ef);flex:0 0 auto;overflow-x:auto;scrollbar-width:none}
.wb-pbody{flex:1;min-height:0;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
.wb-field{display:flex;flex-direction:column;gap:4px}
.wb-field label{font-size:.8rem;opacity:.75}
.wb-field textarea,.wb-field input,.wb-field select,.wb-step textarea{width:100%;border:1px solid var(--border,#d0d6e4);border-radius:10px;background:var(--bg,#f6f7fb);color:inherit;font:inherit;font-size:16px;padding:8px 10px;line-height:1.5}
.wb-field textarea{min-height:74px;resize:vertical}
.wb-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.wb-status{font-size:.84rem;min-height:1.2em;opacity:.85;line-height:1.5}
.wb-status.err{color:#dc2626;opacity:1}
.wb-card{border:1px solid var(--border,#e2e6ef);border-radius:12px;padding:10px;background:var(--bg,#f6f7fb)}
.wb-step{border:1px solid var(--border,#e2e6ef);border-radius:12px;padding:8px;background:var(--bg,#f6f7fb);display:flex;flex-direction:column;gap:6px}
.wb-step.cur{border-color:#f59e0b;box-shadow:0 0 0 2px rgba(245,158,11,.35)}
.wb-step textarea{min-height:56px;resize:vertical}
.wb-step .wb-row{gap:2px}
.wb-badge{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;border-radius:13px;background:var(--accent,#7656d6);color:#fff;font-size:.78rem;font-weight:700;padding:0 6px}
.wb-q{border:1px solid var(--border,#e2e6ef);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px}
.wb-opt{text-align:start;border:1px solid var(--border,#d0d6e4);border-radius:10px;background:var(--bg,#f6f7fb);color:inherit;font:inherit;padding:10px;min-height:48px;cursor:pointer}
.wb-opt.ok{background:rgba(22,163,74,.18);border-color:#16a34a}
.wb-opt.bad{background:rgba(220,38,38,.16);border-color:#dc2626}
.wb-pre{white-space:pre-wrap;line-height:1.7;font-size:.94rem}
.wb-lec{display:flex;flex-direction:column;gap:8px}
.wb-say{border-inline-start:4px solid #f59e0b;padding:6px 10px;line-height:1.7;background:rgba(245,158,11,.08);border-radius:6px;min-height:3em}
.wb-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;padding:12px;overflow:auto}
.wb-lcard{border:1px solid var(--border,#e2e6ef);background:var(--surface,#fff);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px;cursor:pointer;min-height:112px}
.wb-lcard:hover{border-color:var(--accent,#7656d6)}
.wb-lcard b{font-size:1rem;overflow-wrap:anywhere}
.wb-lcard small{opacity:.65}
.wb-menu{position:absolute;z-index:20;inset-inline-end:8px;top:56px;min-width:210px;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 10px 32px rgba(0,0,0,.25);padding:6px;display:flex;flex-direction:column}
.wb-menu[hidden]{display:none}
.wb-menu button{text-align:start;border:0;background:transparent;color:inherit;font:inherit;min-height:48px;border-radius:10px;padding:0 12px;cursor:pointer;display:flex;align-items:center;gap:10px}
.wb-menu button:hover{background:rgba(120,120,150,.14)}
.wb-menu button.danger{color:#dc2626}
.wb-pop{position:absolute;z-index:12;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 10px 32px rgba(0,0,0,.25);padding:6px;display:flex;gap:4px;flex-wrap:wrap;max-width:260px}
@media (max-width:760px){
  .wb-body{flex-direction:column}
  .wb-panel{flex:0 0 46%;max-width:none;border-inline-start:0;border-top:1px solid var(--border,#e2e6ef)}
  .wb-btn .lbl{display:none}
}
`;
function injectCss() { if (document.getElementById('wb-css')) return; const s = document.createElement('style'); s.id = 'wb-css'; s.textContent = WB_CSS; document.head.append(s); }
};
