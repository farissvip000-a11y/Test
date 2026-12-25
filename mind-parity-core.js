/* APEX Mind Studio — parity core v5.305 (standalone, no deps, offline).
   DB is apex-mind-studio (NOT apex-mindmaps: that v1 DB belongs to the older
   tree-shaped apex-mindmap.js; sharing it would break both shapes).
   Compatible with v5.299 model: map={id,title,roots:[],nodes:{id:{id,text,parent,children:[],x,y,color,collapsed,side,notes,tasks}}}
   Pure functions + IndexedDB wrapper. Drop-in: <script>…</script> before studio script,
   or import in tests (CommonJS export at bottom). */
(function (g) {
'use strict';
const SCHEMA = 2;
const uid = () => 'n' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const escXml = s => String(s === null || s === undefined ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* ---------- schema v2 migration (idempotent, non-destructive) ---------- */
function migrate(map) {
  if (!map || typeof map !== 'object') throw new Error('invalid map');
  map.schema = SCHEMA;
  map.title = map.title || 'خريطة بلا عنوان';
  // Phase1 detailed layouts; legacy kinds normalize (data preserved).
  const legacyLayout = {'tree-right':['horizontal','right'],'tree-left':['horizontal','left'],
    org:['topdown','auto']};
  if (legacyLayout[map.layout]) { map.layoutDir = map.layoutDir || legacyLayout[map.layout][1];
    map.layout = legacyLayout[map.layout][0]; }
  map.layout = LAYOUT_MODES.includes(map.layout) ? map.layout : 'radial';
  map.layoutDir = LAYOUT_DIRS.includes(map.layoutDir) ? map.layoutDir : 'auto';
  // APEX unified identity replaces the separate black theme (Fariss 2026-12-23).
  map.styleId = (!map.styleId || map.styleId === 'fariss-dark') ? 'apex' : map.styleId;
  map.boundaries = Array.isArray(map.boundaries) ? map.boundaries : []; // {id,nodeId,label,color}
  map.updatedAt = map.updatedAt || Date.now();
  map.roots = Array.isArray(map.roots) ? map.roots : [];
  map.relations = Array.isArray(map.relations) ? map.relations : [];
  map.updated = map.updated || map.updatedAt || Date.now();
  map.nodes = map.nodes || {};
  for (const n of Object.values(map.nodes)) {
    n.children = Array.isArray(n.children) ? n.children.filter(c => map.nodes[c]) : [];
    n.collapsed = !!n.collapsed; n.notes = n.notes || ''; n.tasks = Array.isArray(n.tasks) ? n.tasks : [];
    n.attachments = Array.isArray(n.attachments) ? n.attachments : []; // {kind:'image'|'link'|'file',name,href?,blobId?}
    n.check = n.check || null;                  // null|{done:boolean}
    n.progress = (typeof n.progress === 'number') ? Math.max(0, Math.min(1, n.progress)) : null;
    n.numbered = !!n.numbered;
    n.fmt = normalizeFmt(n.fmt, n.shape);
    if (typeof n.image !== 'string' || !/^data:image\//.test(n.image)) delete n.image;
  }
  return map;
}

/* ---------- traversal helpers ---------- */
function walk(map, fn) { const seen = new Set();
  const go = (id, depth, path) => { if (seen.has(id) || !map.nodes[id]) return; seen.add(id);
    fn(map.nodes[id], depth, path); map.nodes[id].children.forEach((c,i)=>go(c,depth+1,path.concat(i+1))); };
  map.roots.forEach((r,i)=>go(r,0,[i+1])); }
function descendants(map, id, includeSelf) { const out=[]; const seen=new Set();
  const go=i=>{ if(seen.has(i)||!map.nodes[i])return; seen.add(i); if(includeSelf||i!==id)out.push(i);
    map.nodes[i].children.forEach(go); }; go(id); return out; }
function ancestors(map, id) { const out=[]; let p = map.nodes[id] && map.nodes[id].parent;
  while (p && map.nodes[p]) { out.unshift(p); p = map.nodes[p].parent; } return out; }

/* ---------- Outline (R1) : flat rows for list view / editing ---------- */
function outline(map, opts={}) { const rows=[];
  walk(map,(n,depth,path)=>{ if(opts.respectCollapsed && ancestors(map,n.id).some(a=>map.nodes[a].collapsed)) return;
    rows.push({id:n.id,depth,text:n.text,number:path.join('.'),hasChildren:!!n.children.length,
      collapsed:n.collapsed,check:n.check,progress:rollupProgress(map,n.id)}); });
  return rows; }

/* ---------- numbering + progress rollup (R2) ---------- */
function numbering(map) { const out={}; walk(map,(n,d,path)=>{ out[n.id]=path.join('.'); }); return out; }
function rollupProgress(map, id) { const ids=descendants(map,id,true); let sum=0,cnt=0;
  for (const i of ids) { const n=map.nodes[i];
    if (n.check) { sum += n.check.done?1:0; cnt++; }
    else if (typeof n.progress==='number') { sum += n.progress; cnt++; } }
  return cnt ? Math.round(100*sum/cnt) : null; }

/* ---------- focus branch (R2): visible set = ancestors + subtree ---------- */
function focusSet(map, id) { return new Set([...ancestors(map,id), ...descendants(map,id,true)]); }

/* ---------- collapse controls (R1) ---------- */
function setCollapsed(map, id, val) { if (map.nodes[id]) map.nodes[id].collapsed = !!val; }
function collapseToDepth(map, maxDepth) { walk(map,(n,d)=>{ n.collapsed = d>=maxDepth && !!n.children.length; }); }
function expandAll(map) { Object.values(map.nodes).forEach(n=>n.collapsed=false); }

/* ---------- reparent / re-link by drag (R1), cycle-safe ---------- */
function reparent(map, nodeId, newParentId, index) {
  const n=map.nodes[nodeId]; if(!n) return false;
  if (newParentId && descendants(map,nodeId,true).includes(newParentId)) return false; // cycle
  if (n.parent && map.nodes[n.parent]) { const a=map.nodes[n.parent].children; a.splice(a.indexOf(nodeId),1); }
  else map.roots = map.roots.filter(r=>r!==nodeId);
  n.parent = newParentId || null;
  const dest = newParentId ? map.nodes[newParentId].children : map.roots;
  dest.splice(index==null?dest.length:Math.max(0,Math.min(index,dest.length)),0,nodeId);
  if (newParentId) map.nodes[newParentId].collapsed=false;
  return true; }

/* ---------- auto layouts (R1): write x/y only; 'free' = keep user x/y ---------- */
function leafWeight(map,id){ const n=map.nodes[id];
  if(n.collapsed||!n.children.length) return 1;
  return n.children.reduce((a,c)=>a+leafWeight(map,c),0); }
function layout(map, kind, opt={}) {
  const legacy = {'tree-right':['horizontal','right'],'tree-left':['horizontal','left'],
    org:['topdown','auto']};
  if (legacy[kind]) return layoutDetailed(map, legacy[kind][0], legacy[kind][1], opt);
  if (LAYOUT_MODES.includes(kind)) return layoutDetailed(map, kind, map.layoutDir, opt);
  return layoutDetailed(map, map.layout || 'radial', map.layoutDir, opt);
}

/* ---------- boundaries (R2): bbox of a subtree for dashed group rect ---------- */
function boundaryBox(map, nodeId, pad=26) { const ids=descendants(map,nodeId,true)
    .filter(id=>!ancestors(map,id).some(a=>a!==nodeId&&map.nodes[a].collapsed));
  if(!ids.length) return null;
  let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
  for(const id of ids){ const n=map.nodes[id], w=(n.w||150)/2, h=(n.h||44)/2;
    x1=Math.min(x1,n.x-w); x2=Math.max(x2,n.x+w); y1=Math.min(y1,n.y-h); y2=Math.max(y2,n.y+h); }
  return {x:x1-pad,y:y1-pad,w:(x2-x1)+2*pad,h:(y2-y1)+2*pad}; }
function addBoundary(map,nodeId,label,color){ migrate(map);
  const b={id:uid(),nodeId,label:label||'',color:color||'#8ab4f8'}; map.boundaries.push(b); return b; }


/* ---------- Phase1 (Fariss 2026-12-23): detailed layouts, node format,
   child/sibling/reorder ops, legacy apex-mindmap conversion. Pure + tested.
   All layouts and formatting are free — no PRO lock anywhere. ---------- */
const LAYOUT_MODES = ['origin','free','horizontal','vertical','list','topdown','linear','radial','matrix','fishbone','timeline','pyramid','funnel','cycle','quadrant'];
const LAYOUT_DIRS = ['auto','clockwise','right','left','manual'];
const SHAPES = ['rounded','ellipse','dotted','rect','diamond','plain'];
const LINE_STYLES = ['solid','dashed','dotted'];
const IMG_CROPS = ['square','rounded','circle','dotted'];
function defaultFmt() {
  return { bold:false, italic:false, underline:false, strike:false, pt:14,
    align:'center', textColor:null, shape:'rounded', lineStyle:'solid',
    lineWidth:1.5, fill:null, border:null, minW:0, minH:0, imgCrop:'rounded' };
}
const hexOrNull = c => (typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c)) ? c : null;
function normalizeFmt(fmt, legacyShape) {
  const f = Object.assign(defaultFmt(), (fmt && typeof fmt === 'object') ? fmt : {});
  if (!fmt || !fmt.shape) { // carry the pre-Phase1 shape field over
    f.shape = legacyShape === 'pill' ? 'rounded'
      : SHAPES.includes(legacyShape) ? legacyShape : 'rounded';
  }
  if (!SHAPES.includes(f.shape)) f.shape = 'rounded';
  if (!LINE_STYLES.includes(f.lineStyle)) f.lineStyle = 'solid';
  if (!IMG_CROPS.includes(f.imgCrop)) f.imgCrop = 'rounded';
  if (!['start','center','end'].includes(f.align)) f.align = 'center';
  f.bold = !!f.bold; f.italic = !!f.italic; f.underline = !!f.underline; f.strike = !!f.strike;
  f.pt = Math.max(8, Math.min(40, Number(f.pt) || 14));
  f.lineWidth = Math.max(0.5, Math.min(8, Number(f.lineWidth) || 1.5));
  f.minW = Math.max(0, Math.min(420, Number(f.minW) || 0));
  f.minH = Math.max(0, Math.min(240, Number(f.minH) || 0));
  f.textColor = hexOrNull(f.textColor); f.fill = hexOrNull(f.fill); f.border = hexOrNull(f.border);
  return f;
}
/* + فرع مباشر (ابن) / * فرع جانبي (أخ). Root sibling = new root beside it. */
function mkStudioNode(map, text, parent, color) {
  const n = { id: uid(), text: String(text || 'فرع جديد').slice(0, 300),
    parent: parent || null, children: [], x: 0, y: 0, color: color || '#6948CC',
    shape: 'pill', notes: '', tasks: [], collapsed: false, w: 130, h: 46,
    check: null, progress: null, attachments: [], numbered: false, fmt: defaultFmt() };
  map.nodes[n.id] = n; return n;
}
const BRANCH_COLORS = ['#e5484d','#d99a2b','#c9a227','#0E7C66','#2e7cd6','#6948CC','#d6336c','#2a9d8f'];
function addChildNode(map, parentId, text) {
  const p = map.nodes[parentId]; if (!p) return null;
  const color = p.parent ? p.color : BRANCH_COLORS[p.children.length % BRANCH_COLORS.length];
  const n = mkStudioNode(map, text, p.id, color);
  if (!p.parent) n.side = p.children.length % 2 ? 'left' : 'right';
  else if (p.side) n.side = p.side;
  n.x = p.x + (n.side === 'left' ? -196 : 196); n.y = p.y + 60;
  p.children.push(n.id); p.collapsed = false; return n;
}
function addSiblingNode(map, nodeId, text) {
  const s = map.nodes[nodeId]; if (!s) return null;
  if (!s.parent) { // sibling of a root is another root beside it
    const n = mkStudioNode(map, text, null, s.color);
    n.x = s.x + 260; n.y = s.y;
    map.roots.splice(map.roots.indexOf(s.id) + 1, 0, n.id); return n;
  }
  const p = map.nodes[s.parent];
  const n = mkStudioNode(map, text, p.id, s.color);
  if (s.side) n.side = s.side;
  n.x = s.x; n.y = s.y + 56;
  p.children.splice(p.children.indexOf(s.id) + 1, 0, n.id); return n;
}
/* ◀▶ reorder among siblings (or roots). delta -1 earlier, +1 later. */
function moveNode(map, nodeId, delta) {
  const s = map.nodes[nodeId]; if (!s) return false;
  const list = s.parent ? map.nodes[s.parent].children : map.roots;
  const i = list.indexOf(nodeId), j = i + (delta < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= list.length) return false;
  [list[i], list[j]] = [list[j], list[i]]; return true;
}
/* Detailed layout engine: 9 modes x 5 directions, writes x/y only.
   'free' mode or 'manual' direction = user positions untouched. */
function layoutDetailed(map, mode, dir, opt = {}) {
  mode = LAYOUT_MODES.includes(mode) ? mode : (map.layout || 'radial');
  dir = LAYOUT_DIRS.includes(dir) ? dir : (map.layoutDir || 'auto');
  map.layout = mode; map.layoutDir = dir;
  if (mode === 'free' || dir === 'manual') return map;
  const GX = opt.gapX || 204, GY = opt.gapY || 58;
  const kids = id => map.nodes[id].collapsed ? [] : map.nodes[id].children;
  const weight = id => { const k = kids(id);
    return k.length ? k.reduce((a, c) => a + weight(c), 0) : 1; };
  const ordered = list => (dir === 'clockwise' && mode !== 'radial' && mode !== 'origin')
    ? [...list].reverse() : list;
  // side tree (horizontal / origin branches)
  const placeTree = (id, x, y, sgn) => { const n = map.nodes[id]; n.x = x; n.y = y;
    const k = ordered(kids(id)); if (!k.length) return;
    let cur = y - (weight(id) - 1) * GY / 2;
    for (const c of k) { const w = weight(c);
      placeTree(c, x + sgn * GX, cur + (w - 1) * GY / 2, sgn); cur += w * GY; } };
  let rootY = 0;
  if (mode === 'horizontal') {
    const sgn = dir === 'left' ? -1 : 1;
    for (const r of map.roots) { placeTree(r, 0, rootY, sgn);
      rootY += weight(r) * GY + GY; }
    return map;
  }
  if (mode === 'origin') { // من الأصل: branches split around the centre
    for (const r of map.roots) {
      const root = map.nodes[r], all = kids(r);
      let right = [], left = [], rh = 0, lh = 0;
      if (dir === 'right') right = all;
      else if (dir === 'left') left = all;
      else if (dir === 'clockwise') all.forEach((c, i) => (i % 2 ? left : right).push(c));
      else for (const c of all) { const h = weight(c), side = map.nodes[c].side;
        if (side === 'right' || (!side && rh <= lh)) { right.push(c); rh += h; }
        else { left.push(c); lh += h; } }
      const totalH = Math.max(right.reduce((a, c) => a + weight(c), 0),
        left.reduce((a, c) => a + weight(c), 0), 1);
      root.x = 0; root.y = rootY + (totalH - 1) * GY / 2;
      const stack = (list, sgn) => { const tot = list.reduce((a, c) => a + weight(c), 0);
        let cur = root.y - (tot - 1) * GY / 2;
        for (const c of list) { const h = weight(c);
          placeTree(c, sgn * GX, cur + (h - 1) * GY / 2, sgn); cur += h * GY; } };
      stack(right, 1); stack(left, -1);
      rootY += totalH * GY + 140;
    }
    return map;
  }
  if (mode === 'topdown') { // من أعلى إلى أسفل: centred org chart
    const sgn = dir === 'left' ? -1 : 1;
    const place = (id, x, y) => { const n = map.nodes[id]; n.x = x; n.y = y;
      const k = ordered(kids(id)); if (!k.length) return;
      let cur = -(weight(id) - 1) * (GX * 0.82) / 2;
      for (const c of k) { const w = weight(c);
        place(c, x + sgn * (cur + (w - 1) * (GX * 0.82) / 2), y + 118);
        cur += w * GX * 0.82; } };
    let x = 0;
    for (const r of map.roots) { place(r, x, 0); x += sgn * (weight(r) * GX * 0.82 + GX); }
    return map;
  }
  if (mode === 'vertical') { // عمودي: children stacked in a column below-right
    const sgn = dir === 'left' ? -1 : 1;
    const place = (id, x, y) => { const n = map.nodes[id]; n.x = x; n.y = y;
      let cur = y + GY;
      for (const c of ordered(kids(id))) { place(c, x + sgn * 120, cur);
        cur += weight(c) * GY; }
      return Math.max(cur, y + GY); };
    for (const r of map.roots) rootY = place(r, 0, rootY) + GY;
    return map;
  }
  if (mode === 'list') { // قائمة: indented outline rows
    const sgn = dir === 'left' ? -1 : 1; let row = 0;
    const place = (id, depth) => { const n = map.nodes[id];
      n.x = sgn * depth * 84; n.y = row++ * 52;
      ordered(kids(id)).forEach(c => place(c, depth + 1)); };
    map.roots.forEach(r => place(r, 0));
    return map;
  }
  if (mode === 'linear') { // خطي: every node on one line, reading order
    const sgn = dir === 'left' ? -1 : 1; let i = 0;
    const place = id => { const n = map.nodes[id];
      n.x = sgn * i++ * 188; n.y = 0;
      ordered(kids(id)).forEach(place); };
    map.roots.forEach(place);
    return map;
  }
  if (mode === 'matrix') { // مصفوفة: grid in reading order
    const ids = []; const collect = id => { ids.push(id);
      ordered(kids(id)).forEach(collect); };
    map.roots.forEach(collect);
    const cols = Math.max(1, Math.ceil(Math.sqrt(ids.length)));
    const sgn = dir === 'left' ? -1 : 1;
    ids.forEach((id, i) => { const n = map.nodes[id];
      n.x = sgn * (i % cols) * 196; n.y = Math.floor(i / cols) * 84; });
    return map;
  }

  /* v5.340: six more auto-organize methods (15 total, Fariss) */
  const branchesOf = r => ordered(kids(r));
  const stackKids = (id, x, y, dx, dy) => { // descendants in a small column
    let cur = y;
    const place = (cid, depth) => { const n = map.nodes[cid];
      n.x = x + depth * dx; n.y = cur; cur += dy;
      ordered(kids(cid)).forEach(c => place(c, depth + 1)); };
    ordered(kids(id)).forEach(c => place(c, 1));
    return cur;
  };
  if (mode === 'fishbone') { // هيكل السمكة: spine + alternating ribs
    for (const r of map.roots) { const root = map.nodes[r];
      const bs = branchesOf(r);
      root.x = bs.length * 240; root.y = rootY;
      bs.forEach((b, i) => { const up = i % 2 === 0, bx = i * 240;
        map.nodes[b].x = bx; map.nodes[b].y = rootY + (up ? -150 : 150);
        stackKids(b, bx, rootY + (up ? -230 : 210), 46, up ? -56 : 56); });
      rootY += 760; }
    return map;
  }
  if (mode === 'timeline') { // خط زمني: branches along a line, alternating
    for (const r of map.roots) { const root = map.nodes[r];
      root.x = -260; root.y = rootY;
      branchesOf(r).forEach((b, i) => { const up = i % 2 === 0, bx = i * 250;
        map.nodes[b].x = bx; map.nodes[b].y = rootY + (up ? -120 : 120);
        stackKids(b, bx, rootY + (up ? -190 : 180), 40, up ? -54 : 54); });
      rootY += 700; }
    return map;
  }
  if (mode === 'pyramid' || mode === 'funnel') { // هرم / قمع: rows widen/narrow
    for (const r of map.roots) { const root = map.nodes[r];
      const bs = branchesOf(r), rows = bs.length;
      root.x = 0; root.y = rootY - (mode === 'pyramid' ? 0 : rows * 120);
      bs.forEach((b, i) => { const t = rows > 1 ? i / (rows - 1) : 0;
        const spread = (mode === 'pyramid' ? t : 1 - t) * 420;
        const y = rootY + (mode === 'pyramid' ? (i + 1) * 120 : i * 120);
        map.nodes[b].x = -spread; map.nodes[b].y = y;
        stackKids(b, -spread + 190, y, 150, 54); });
      rootY += rows * 120 + 320; }
    return map;
  }
  if (mode === 'cycle') { // دورة: branches on a ring in order
    for (const r of map.roots) { const root = map.nodes[r];
      root.x = 0; root.y = rootY;
      const bs = branchesOf(r), R = Math.max(300, bs.length * 62);
      bs.forEach((b, i) => { const a = -Math.PI / 2 + i / Math.max(1, bs.length) * Math.PI * 2;
        const bx = Math.cos(a) * R, by = rootY + Math.sin(a) * R;
        map.nodes[b].x = bx; map.nodes[b].y = by;
        stackKids(b, bx + Math.cos(a) * 150, by + Math.sin(a) * 60, Math.cos(a) * 60, 54); });
      rootY += R * 2 + 360; }
    return map;
  }
  if (mode === 'quadrant') { // أربعة أرباع: branches into 2x2 zones
    for (const r of map.roots) { const root = map.nodes[r];
      root.x = 0; root.y = rootY;
      const zones = [[-380,-260],[380,-260],[-380,260],[380,260]];
      branchesOf(r).forEach((b, i) => { const z = zones[i % 4], lap = Math.floor(i / 4);
        const bx = z[0], by = rootY + z[1] + lap * 130;
        map.nodes[b].x = bx; map.nodes[b].y = by;
        stackKids(b, bx + (z[0] < 0 ? -60 : 60), by + 62, z[0] < 0 ? -40 : 40, 54); });
      rootY += 900; }
    return map;
  }
  /* radial شعاعي: polar sectors by leaf weight around each root */
  const startAngle = dir === 'right' ? 0 : dir === 'left' ? Math.PI : -Math.PI / 2;
  const sweepDir = dir === 'auto' ? -1 : 1; // auto = counter-clockwise, clockwise explicit
  const span = (dir === 'right' || dir === 'left') ? Math.PI * 1.5 : Math.PI * 2;
  for (const r of map.roots) {
    const root = map.nodes[r]; root.x = 0; root.y = rootY;
    const place = (id, depth, a0, a1) => {
      const mid = (a0 + a1) / 2, radius = depth * 196;
      const n = map.nodes[id];
      n.x = Math.cos(mid) * radius; n.y = rootY + Math.sin(mid) * radius;
      const k = kids(id); if (!k.length) return;
      const tot = k.reduce((a, c) => a + weight(c), 0); let cur = a0;
      for (const c of k) { const w = weight(c) / tot * (a1 - a0);
        place(c, depth + 1, cur, cur + w); cur += w; }
    };
    const k = kids(r), tot = Math.max(1, k.reduce((a, c) => a + weight(c), 0));
    let cur = startAngle - span / 2 * sweepDir;
    for (const c of k) { const w = weight(c) / tot * span * sweepDir;
      place(c, 1, Math.min(cur, cur + w), Math.max(cur, cur + w)); cur += w; }
    rootY += 900;
  }
  return map;
}
/* Legacy apex-mindmap.js map (tree root, apex-mindmaps DB) -> studio map.
   Non-destructive: caller keeps the legacy DB untouched; converted copy
   carries legacyId so re-running never duplicates. */
function convertLegacyMap(legacy) {
  if (!legacy || typeof legacy !== 'object' || !legacy.root) return null;
  const nodes = {}, roots = [];
  const add = (src, parent, color) => {
    const id = 'legacy-' + String(src.id || uid()).slice(0, 80);
    const notes = [src.desc, src.relation ? ('العلاقة: ' + src.relation +
      (src.relationCustom ? ' — ' + src.relationCustom : '')) : '',
      src.relNote, src.relSource ? ('المصدر: ' + src.relSource) : '']
      .filter(Boolean).join('\n');
    const n = { id, text: String(src.text || 'عقدة').slice(0, 300), parent,
      children: [], x: 0, y: 0,
      color: hexOrNull(src.color) || color || '#6948CC', shape: 'pill',
      notes: notes.slice(0, 5000), tasks: [], collapsed: !!src.collapsed,
      w: 130, h: 46, check: null, progress: null, attachments: [],
      numbered: false, fmt: defaultFmt() };
    if (src.fj) n.legacy = { fj: src.fj, en: src.en || src.text,
      side: src.side || '', sys: src.sys || '', linkStatus: src.linkStatus || 'linked' };
    nodes[id] = n;
    (Array.isArray(src.children) ? src.children : []).forEach((c, i) => {
      const cid = add(c, id, parent ? n.color : BRANCH_COLORS[i % BRANCH_COLORS.length]);
      n.children.push(cid);
      if (!parent) nodes[cid].side = i % 2 ? 'left' : 'right';
    });
    return id;
  };
  roots.push(add(legacy.root, null, '#6948CC'));
  const map = { id: uid(), title: String(legacy.title || 'خريطة مستوردة').slice(0, 200),
    updated: Date.now(), nodes, roots, relations: [], layout: 'origin',
    layoutDir: 'auto', styleId: 'apex', boundaries: [], schema: SCHEMA,
    source: 'legacy-mindmap', legacyId: String(legacy.id || '') };
  layoutDetailed(map, 'origin', 'auto');
  return migrate(map);
}

/* ---------- style sheets (R2): data only, renderer applies ---------- */
const STYLES = [
 {id:'apex', name:'هوية APEX', bg:'#EEF1F7', nodeBg:'#FFFFFF', text:'#25334A', lineWidth:2, radius:16, font:16},
 {id:'apex-navy', name:'كحلي APEX', bg:'#172554', nodeBg:'#25334A', text:'#FFFFFF', lineWidth:2, radius:16, font:16},
 {id:'paper-light', name:'ورقي فاتح', bg:'#faf7f0', nodeBg:'#ffffff', text:'#222222', lineWidth:2.5, radius:10, font:16},
 {id:'ocean',       name:'محيط',      bg:'#0b2239', nodeBg:'#123a5c', text:'#eaf4ff', lineWidth:3, radius:16, font:16},
 {id:'forest',      name:'غابة',      bg:'#10241a', nodeBg:'#1c3d2c', text:'#ecfff3', lineWidth:3, radius:16, font:16},
 {id:'sunset',      name:'غروب',      bg:'#2a1420', nodeBg:'#472233', text:'#fff1e6', lineWidth:3, radius:18, font:16},
 {id:'mono-print',  name:'طباعة أبيض/أسود', bg:'#ffffff', nodeBg:'#ffffff', text:'#000000', lineWidth:1.5, radius:6, font:15},
];

/* ---------- exporters (R3): OPML / Markdown / print-HTML(PDF) ---------- */
function toOPML(map){ migrate(map);
  const node=id=>{ const n=map.nodes[id];
    const kids=n.children.map(node).join('');
    const extra=(n.notes?` _note="${escXml(n.notes)}"`:'')+(n.check?` _check="${n.check.done?1:0}"`:'');
    return kids?`<outline text="${escXml(n.text)}"${extra}>${kids}</outline>`
               :`<outline text="${escXml(n.text)}"${extra}/>`; };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>${escXml(map.title)}</title></head>`
       + `<body>${map.roots.map(node).join('')}</body></opml>\n`; }
function toMarkdown(map){ migrate(map); const lines=[`# ${map.title}`,''];
  walk(map,(n,d)=>{ if(d===0) return;
    const box=n.check?(n.check.done?'- [x] ':'- [ ] '):'- ';
    lines.push('  '.repeat(d-1)+box+n.text+(n.notes?` — ${n.notes}`:''));
    for(const a of n.attachments) if(a.href) lines.push('  '.repeat(d)+`- [${a.name||a.href}](${a.href})`); });
  return lines.join('\n')+'\n'; }
/* PDF without a library: printable page (browser "Save as PDF"), SVG embedded by caller. */
function toPrintHTML(map, svgString){ migrate(map);
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">`
   +`<title>${escXml(map.title)}</title><style>@page{size:A4 landscape;margin:10mm}`
   +`body{font-family:system-ui,sans-serif}svg{width:100%;height:auto}h1{font-size:18px}</style></head>`
   +`<body><h1>${escXml(map.title)}</h1>${svgString||''}<pre>${escXml(toMarkdown(map))}</pre>`
   +`<script>window.onload=()=>window.print()<\/script></body></html>`; }

/* ---------- persistent storage (R1): IndexedDB, autosave debounce ---------- */
const DB='apex-mind-studio', STORE='maps', BLOBS='blobs';
function openDB(){ return new Promise((res,rej)=>{ const r=indexedDB.open(DB,1);
  r.onupgradeneeded=()=>{ const db=r.result;
    if(!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE,{keyPath:'id'});
    if(!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS); };
  r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function idb(op, store, arg, key){ const db=await openDB();
  return new Promise((res,rej)=>{ const tx=db.transaction(store, op==='get'||op==='getAll'?'readonly':'readwrite');
    const req = key!==undefined ? tx.objectStore(store)[op](arg,key) : tx.objectStore(store)[op](arg);
    req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error); }); }
const store = {
  save: map => { migrate(map); map.updatedAt=Date.now();
    const copy=JSON.parse(JSON.stringify(map));           // strip transient w/h ok, keep all
    return idb('put',STORE,copy); },
  load: async id => { const m=await idb('get',STORE,id); return m?migrate(m):null; },
  list: async () => (await idb('getAll',STORE)).map(m=>({id:m.id,title:m.title,updatedAt:m.updatedAt,
                    nodes:Object.keys(m.nodes||{}).length})).sort((a,b)=>b.updatedAt-a.updatedAt),
  remove: id => idb('delete',STORE,id),
  putBlob: (blob) => { const id=uid(); return idb('put',BLOBS,blob,id).then(()=>id); },
  getBlob: id => idb('get',BLOBS,id),
};
function autosaver(saveFn, ms=400){ let t=null,pending=null;
  return map=>{ pending=map; clearTimeout(t);
    t=setTimeout(()=>{ const m=pending; pending=null; Promise.resolve(saveFn(m)).catch(()=>{}); },ms); }; }

const api={SCHEMA,uid,migrate,walk,descendants,ancestors,outline,numbering,rollupProgress,
  focusSet,setCollapsed,collapseToDepth,expandAll,reparent,layout,boundaryBox,addBoundary,
  STYLES,toOPML,toMarkdown,toPrintHTML,store,autosaver,
  LAYOUT_MODES,LAYOUT_DIRS,SHAPES,LINE_STYLES,IMG_CROPS,defaultFmt,normalizeFmt,
  addChildNode,addSiblingNode,moveNode,layoutDetailed,convertLegacyMap};
g.MindParity=api;
if (typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
