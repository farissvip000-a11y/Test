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
const escXml = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* ---------- schema v2 migration (idempotent, non-destructive) ---------- */
function migrate(map) {
  if (!map || typeof map !== 'object') throw new Error('invalid map');
  map.schema = SCHEMA;
  map.title = map.title || 'خريطة بلا عنوان';
  map.layout = map.layout || 'radial';           // radial|tree-right|tree-left|org|free
  map.styleId = map.styleId || 'fariss-dark';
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
function layout(map, kind, opt={}) { kind = kind || map.layout || 'radial'; map.layout=kind;
  if (kind==='free') return map;                       // user positions untouched
  const GX=opt.gapX||230, GY=opt.gapY||64;
  const placeTree=(id,x,y,dir)=>{ const n=map.nodes[id]; n.x=x; n.y=y;
    if(n.collapsed||!n.children.length) return;
    let cur=y-(leafWeight(map,id)-1)*GY/2;
    for(const c of n.children){ const w=leafWeight(map,c);
      placeTree(c,x+dir*GX,cur+(w-1)*GY/2,dir); cur+=w*GY; } };
  if (kind==='tree-right'||kind==='tree-left'){ const dir=kind==='tree-right'?1:-1; let y=0;
    for(const r of map.roots){ placeTree(r,0,y,dir); y+=leafWeight(map,r)*GY+GY; } return map; }
  if (kind==='org'){ const place=(id,x,y)=>{ const n=map.nodes[id]; n.x=x; n.y=y;
      if(n.collapsed||!n.children.length) return;
      let cur=x-(leafWeight(map,id)-1)*GX/2;
      for(const c of n.children){ const w=leafWeight(map,c);
        place(c,cur+(w-1)*GX/2,y+110); cur+=w*GX; } };
    let x=0; for(const r of map.roots){ place(r,x,0); x+=leafWeight(map,r)*GX+GX; } return map; }
  /* radial (default, SimpleMind-like both sides) */
  for(const r of map.roots){ const root=map.nodes[r]; root.x=0; root.y=0;
    const kids=root.collapsed?[]:root.children;
    const right=kids.filter((c,i)=>(map.nodes[c].side?map.nodes[c].side==='right':i%2===0));
    const left=kids.filter(c=>!right.includes(c));
    const side=(list,dir)=>{ const total=list.reduce((a,c)=>a+leafWeight(map,c),0);
      let cur=-(total-1)*GY/2;
      for(const c of list){ const w=leafWeight(map,c);
        placeTree(c,dir*GX,cur+(w-1)*GY/2,dir); cur+=w*GY; } };
    side(right,1); side(left,-1); }
  return map; }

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

/* ---------- style sheets (R2): data only, renderer applies ---------- */
const STYLES = [
 {id:'fariss-dark', name:'داكن فارس', bg:'#141416', nodeBg:'#232328', text:'#f2f2f2', lineWidth:3, radius:14, font:16},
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
  STYLES,toOPML,toMarkdown,toPrintHTML,store,autosaver};
g.MindParity=api;
if (typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
