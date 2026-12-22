/* APEX 27 Anatomy Mind Maps v5.296 trial — lazy module, IDB local data, FJ-linked 3D summon. */
(function () {
  'use strict';
  if (window.ApexMindMap) return;

  var SCHEMA = 1;
  var LINK_SOURCE = 'BodyParts3D 4.0 overlay index';
  var MODEL_VERSION = 'BodyParts3D 4.0';
  var INDEX_URL = 'apex-anatomy-overlay-index.json';
  var ANATOMY_CACHE = 'apex-anatomy-bp3d-v2';
  var RELATIONS = ['Derivative of', 'Part of', 'Contains', 'Supplied by', 'Drained by',
    'Innervated by', 'Originates from', 'Develops into', 'Connected to',
    'Functionally related to', 'Custom'];
  var COLORS = ['#2e7cd6', '#e4572e', '#17a398', '#e8a100', '#7c4dbd', '#e63946', '#2a9d8f', '#4361ee'];
  var MAX_IMPORT_BYTES = 2 * 1024 * 1024, MAX_DEPTH = 12, MAX_NODES = 2000, MAX_TEXT = 300;

  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };
  var uid = function () { return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9); };
  var nowISO = function () { return new Date().toISOString(); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(cls, text, onclick, label) {
    var b = el('button', cls, text); b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    if (onclick) b.addEventListener('click', onclick);
    return b;
  }
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function createNode(text, opts) {
    opts = opts || {};
    var n = { id: opts.id || uid(), text: String(text || '').slice(0, MAX_TEXT), children: [] };
    if (opts.relation) n.relation = opts.relation;
    if (opts.color) n.color = opts.color;
    if (opts.collapsed) n.collapsed = true;
    if (opts.fj) {
      n.fj = opts.fj; n.en = opts.en || n.text;
      if (opts.side) n.side = opts.side;
      if (opts.sys) n.sys = opts.sys;
      n.linkSource = LINK_SOURCE; n.modelVersion = MODEL_VERSION;
      n.linkStatus = opts.linkStatus || 'linked';
    }
    return n;
  }
  function createMap(title, centerNode, meta) {
    meta = meta || {};
    return {
      id: meta.id || ('map-' + uid()), title: String(title || '').slice(0, 200) || L('خريطة جديدة', 'New map'),
      schemaVersion: SCHEMA, createdAt: meta.createdAt || nowISO(), updatedAt: nowISO(),
      source: meta.source || '', objective: meta.objective || '', note: meta.note || '',
      root: centerNode
    };
  }
  function walk(node, fn, depth, parent, path) {
    depth = depth || 0; path = path || [];
    fn(node, depth, parent || null, path);
    (node.children || []).forEach(function (c) { walk(c, fn, depth + 1, node, path.concat(node)); });
  }
  function countNodes(root) { var n = 0; walk(root, function () { n++; }); return n; }
  function findNode(root, id) {
    var hit = null;
    walk(root, function (node, depth, parent, path) {
      if (!hit && node.id === id) hit = { node: node, parent: parent, depth: depth, path: path };
    });
    return hit;
  }
  function addNode(map, parentId, text, opts) {
    var hit = findNode(map.root, parentId);
    if (!hit) throw new Error('parent not found: ' + parentId);
    var n = createNode(text, opts);
    hit.node.children.push(n);
    hit.node.collapsed = false;
    map.updatedAt = nowISO();
    return n;
  }
  function findByFj(root, fj) {
    var hit = null;
    walk(root, function (node) { if (!hit && node.fj === fj) hit = node; });
    return hit;
  }

  function tplNode(spec, color) {
    var n = createNode(spec[0], { relation: 'Derivative of', color: color || undefined });
    n.children = (spec[1] || []).map(function (c) { return tplNode(c); });
    return n;
  }
  function templateGermLayers() {
    var root = createNode('Derivatives of the three germ layers');
    var ecto = tplNode(['Ectoderm', [
      ['Surface ectoderm', [
        ['Skin', [['Epidermis'], ['Hair'], ['Nails']]],
        ['Enamel of teeth'], ['Sebaceous'], ['Sweat gland'],
        ['Mammary gland'], ['Internal ear'], ['Lens']
      ]],
      ['Neuroectoderm', [
        ['Neural tube', [['CNS'], ['Retina and iris muscles'], ['Pineal body']]],
        ['Neural crest', [['Cranial ganglia'], ['Pia and arachnoid'], ['Schwann cells'],
          ['Melanocytes'], ['Suprarenal medulla'], ['Ganglionic cells']]]
      ]]
    ]], COLORS[0]);
    var meso = tplNode(['Mesoderm', [
      ['Axial', [['Primitive streak'], ['Primitive node'], ['Notochord']]],
      ['Paraxial', [
        ['Somites', [
          ['Sclerotome', [['Axial skeleton', [['Bone'], ['Cartilage']]]]],
          ['Dermomyotome', [
            ['Myotome', [['Muscles']]],
            ['Dermatome', [['Dermis of the skin']]]
          ]]
        ]]
      ]],
      ['Intermediate', [['Urinary system'], ['Genital system']]],
      ['Lateral', [
        ['Somatic', [['Voluntary muscles of chest and abdomen'],
          ['Parietal layer of pleura and peritoneum']]],
        ['Splanchnic', [['Smooth muscle'], ['Involuntary muscles']]]
      ]],
      ['Cardiogenic plate', [['Heart']]],
      ['Septum transversum', [['Diaphragm central part'], ['Capsule of liver'],
        ['Ligaments of the liver'], ['Ventral mesogastrium'], ['Fibrous pericardium']]],
      ['Intraembryonic coelom', [
        ['Three cavities', [['Pericardial'], ['Pleural'], ['Peritoneal']]]
      ]]
    ]], COLORS[1]);
    var endo = tplNode(['Endoderm', [
      ['Epithelial lining', [['Tympanic cavity'], ['Urethra'], ['Urinary bladder'],
        ['Respiratory tract'], ['Gastrointestinal tract']]]
    ]], COLORS[2]);
    root.children = [ecto, meso, endo];
    return createMap('Derivatives of the three germ layers', root, {
      source: 'Fariss mind-map image 2026-12-22 (student notes)',
      objective: L('حفظ مشتقات الطبقات الجرثومية الثلاث وربطها بالأعضاء', 'Learn the derivatives of the three germ layers'),
      note: L('قالب مبسّط من ملاحظات طالب — ليس مرجعًا موثّقًا؛ راجع كتابك عند الشك.',
        'Simplified template from student notes — not a verified reference; check your textbook when in doubt.')
    });
  }

  function exportJSON(map) {
    return JSON.stringify({
      app: 'APEX27', kind: 'apex-mindmap', schemaVersion: SCHEMA,
      exportedAt: nowISO(), map: map
    }, null, 1);
  }
  function validateNode(n, depth, counter, seenIds) {
    if (!n || typeof n !== 'object' || Array.isArray(n)) throw new Error(L('عقدة غير صالحة في الملف', 'Invalid node in file'));
    if (depth > MAX_DEPTH) throw new Error(L('الخريطة أعمق من الحد المسموح (12)', 'Map deeper than the limit (12)'));
    counter.n++;
    if (counter.n > MAX_NODES) throw new Error(L('عدد العقد أكبر من الحد المسموح (2000)', 'More nodes than the limit (2000)'));
    var out = createNode(typeof n.text === 'string' ? n.text : '');
    if (typeof n.id === 'string' && n.id && !seenIds[n.id]) { out.id = n.id.slice(0, 80); seenIds[out.id] = 1; }
    if (RELATIONS.indexOf(n.relation) >= 0) out.relation = n.relation;
    else if (typeof n.relation === 'string' && n.relation) { out.relation = 'Custom'; out.relationCustom = n.relation.slice(0, 80); }
    if (typeof n.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(n.color)) out.color = n.color;
    if (n.collapsed) out.collapsed = true;
    if (typeof n.fj === 'string' && /^[A-Za-z0-9_-]{1,24}$/.test(n.fj)) {
      out.fj = n.fj;
      out.en = typeof n.en === 'string' ? n.en.slice(0, MAX_TEXT) : out.text;
      if (typeof n.side === 'string') out.side = n.side.slice(0, 20);
      if (typeof n.sys === 'string') out.sys = n.sys.slice(0, 40);
      out.linkSource = typeof n.linkSource === 'string' ? n.linkSource.slice(0, 120) : LINK_SOURCE;
      out.modelVersion = typeof n.modelVersion === 'string' ? n.modelVersion.slice(0, 60) : MODEL_VERSION;
      out.linkStatus = n.linkStatus === 'unavailable' ? 'unavailable' : 'linked';
    }
    var kids = Array.isArray(n.children) ? n.children : [];
    out.children = kids.map(function (c) { return validateNode(c, depth + 1, counter, seenIds); });
    return out;
  }
  function importJSON(text) {
    if (typeof text !== 'string') throw new Error(L('ملف غير صالح', 'Invalid file'));
    if (text.length > MAX_IMPORT_BYTES) throw new Error(L('الملف أكبر من 2MB — رُفض الاستيراد', 'File larger than 2MB — import rejected'));
    var doc;
    try { doc = JSON.parse(text); } catch (e) { throw new Error(L('الملف ليس JSON صالحًا — رُفض الاستيراد وخرائطك لم تُمس', 'Not valid JSON — import rejected, your maps untouched')); }
    var m = doc && doc.kind === 'apex-mindmap' ? doc.map : doc;
    if (!m || typeof m !== 'object' || !m.root) throw new Error(L('هذا ليس ملف خريطة APEX — رُفض الاستيراد', 'Not an APEX mind-map file — import rejected'));
    if (doc.schemaVersion != null && +doc.schemaVersion > SCHEMA)
      throw new Error(L('إصدار مخطط أحدث من المدعوم — حدّث التطبيق أولًا', 'Schema newer than supported — update the app first'));
    var counter = { n: 0 };
    var root = validateNode(m.root, 0, counter, {});
    var map = createMap(typeof m.title === 'string' ? m.title : '', root, {
      id: typeof m.id === 'string' && m.id ? m.id.slice(0, 80) : undefined,
      source: typeof m.source === 'string' ? m.source.slice(0, 300) : '',
      objective: typeof m.objective === 'string' ? m.objective.slice(0, 300) : '',
      note: typeof m.note === 'string' ? m.note.slice(0, 500) : ''
    });
    return map;
  }

  var COL_W = 246, ROW_H = 56;
  function nodeW(text, isRoot) {
    var w = 54 + String(text || '').length * 7.4;
    return Math.max(isRoot ? 150 : 96, Math.min(isRoot ? 280 : 224, w));
  }
  function leafCount(n) {
    if (n.collapsed || !n.children.length) return 1;
    return n.children.reduce(function (s, c) { return s + leafCount(c); }, 0);
  }
  function layout(root) {
    var pos = new Map(), edges = [];
    var rootW = nodeW(root.text, true), rootH = 54;
    pos.set(root.id, { x: 0, y: 0, w: rootW, h: rootH, depth: 0, side: 0, color: '#172554', node: root });
    var sides = { '1': [], '-1': [] }, load = { '1': 0, '-1': 0 };
    root.children.forEach(function (c) {
      var s = load['1'] <= load['-1'] ? 1 : -1;
      sides[String(s)].push(c); load[String(s)] += leafCount(c);
    });
    [1, -1].forEach(function (side) {
      var kids = sides[String(side)];
      if (!kids.length) return;
      var total = kids.reduce(function (s, c) { return s + leafCount(c); }, 0);
      var cursor = -(total * ROW_H) / 2;
      kids.forEach(function (c, i) {
        var color = c.color || COLORS[(root.children.indexOf(c)) % COLORS.length];
        cursor = place(c, 1, side, cursor, color, root);
      });
    });
    function place(node, depth, side, top, color, parent) {
      var w = nodeW(node.text, false), h = 42;
      var x = side * (rootW / 2 + 34 + (depth - 1) * COL_W + w / 2);
      var kids = node.collapsed ? [] : node.children;
      var y;
      if (!kids.length) { y = top + ROW_H / 2; top += ROW_H; }
      else {
        var childTop = top, firstY = null, lastY = null;
        kids.forEach(function (c) {
          var before = childTop;
          childTop = place(c, depth + 1, side, childTop, c.color || color, node);
          var cy = pos.get(c.id).y;
          if (firstY == null) firstY = cy; lastY = cy;
          void before;
        });
        y = (firstY + lastY) / 2; top = childTop;
      }
      pos.set(node.id, { x: x, y: y, w: w, h: h, depth: depth, side: side, color: node.color || color, node: node });
      edges.push({ from: parent.id, to: node.id, color: node.color || color, relation: node.relation || '', relationCustom: node.relationCustom || '' });
      return top;
    }
    var minX = -rootW / 2, maxX = rootW / 2, minY = -rootH / 2, maxY = rootH / 2;
    pos.forEach(function (p) {
      minX = Math.min(minX, p.x - p.w / 2); maxX = Math.max(maxX, p.x + p.w / 2);
      minY = Math.min(minY, p.y - p.h / 2); maxY = Math.max(maxY, p.y + p.h / 2);
    });
    return { pos: pos, edges: edges, bbox: { minX: minX, maxX: maxX, minY: minY, maxY: maxY, w: maxX - minX, h: maxY - minY } };
  }
  function edgePath(a, b) {
    var x1 = a.x + (b.x >= a.x ? a.w / 2 : -a.w / 2), y1 = a.y;
    var x2 = b.x + (b.x >= a.x ? -b.w / 2 : b.w / 2), y2 = b.y;
    var mx = (x1 + x2) / 2;
    return 'M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ',' + mx + ' ' + y2 + ',' + x2 + ' ' + y2;
  }
  function exportSVG(map) {
    var lay = layout(map.root), pad = 30;
    var W = Math.ceil(lay.bbox.w + pad * 2), H = Math.ceil(lay.bbox.h + pad * 2);
    var ox = -lay.bbox.minX + pad, oy = -lay.bbox.minY + pad;
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H +
      '" viewBox="0 0 ' + W + ' ' + H + '" font-family="system-ui,sans-serif">',
      '<rect width="100%" height="100%" fill="#ffffff"/>',
      '<title>' + esc(map.title) + '</title>'];
    lay.edges.forEach(function (e) {
      var a = lay.pos.get(e.from), b = lay.pos.get(e.to);
      s.push('<path d="' + edgePath({ x: a.x + ox, y: a.y + oy, w: a.w }, { x: b.x + ox, y: b.y + oy, w: b.w }) +
        '" fill="none" stroke="' + e.color + '" stroke-width="2.5"/>');
    });
    lay.pos.forEach(function (p) {
      var isRoot = p.depth === 0;
      s.push('<rect x="' + (p.x + ox - p.w / 2) + '" y="' + (p.y + oy - p.h / 2) + '" width="' + p.w +
        '" height="' + p.h + '" rx="' + (p.h / 2) + '" fill="' + (isRoot ? '#172554' : '#ffffff') +
        '" stroke="' + p.color + '" stroke-width="2"/>');
      s.push('<text x="' + (p.x + ox) + '" y="' + (p.y + oy + 5) + '" text-anchor="middle" font-size="' +
        (isRoot ? 16 : 13) + '" font-weight="' + (isRoot ? '700' : '600') + '" fill="' +
        (isRoot ? '#ffffff' : '#111827') + '">' + esc(p.node.text) + '</text>');
    });
    s.push('</svg>');
    return s.join('\n');
  }

  var dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open('apex-mindmaps', 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('maps')) db.createObjectStore('maps', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { dbPromise = null; reject(req.error); };
    });
    return dbPromise;
  }
  function tx(store, mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(store, mode);
        var req = fn(t.objectStore(store));
        t.oncomplete = function () { resolve(req && req.result); };
        t.onerror = function () { reject(t.error); };
        t.onabort = function () { reject(t.error || new Error('tx aborted')); };
      });
    });
  }
  var idbGet = function (store, key) { return tx(store, 'readonly', function (s) { return s.get(key); }); };
  var idbAll = function (store) { return tx(store, 'readonly', function (s) { return s.getAll(); }); };
  var idbPut = function (store, val) { return tx(store, 'readwrite', function (s) { return s.put(val); }); };
  var idbDel = function (store, key) { return tx(store, 'readwrite', function (s) { return s.delete(key); }); };

  var recovered = false;
  function recoverJournal() {
    if (recovered) return Promise.resolve(0);
    recovered = true;
    return idbAll('meta').then(function (rows) {
      var pending = (rows || []).filter(function (r) { return r.k && r.k.indexOf('journal:') === 0 && r.pending; });
      var chain = Promise.resolve();
      pending.forEach(function (r) {
        chain = chain.then(function () {
          return idbGet('maps', r.pending.id).then(function (cur) {
            if (!cur || String(r.pending.updatedAt) >= String(cur.updatedAt)) return idbPut('maps', r.pending);
          }).then(function () { return idbDel('meta', r.k); });
        });
      });
      return chain.then(function () {
        return idbPut('meta', { k: 'schemaVersion', v: SCHEMA }).then(function () { return pending.length; });
      });
    }).catch(function () { return 0; });
  }
  function saveMap(map) {
    map.updatedAt = nowISO();
    var snapshot = JSON.parse(JSON.stringify(map));
    return idbPut('meta', { k: 'journal:' + map.id, pending: snapshot, at: nowISO() })
      .then(function () { return idbPut('maps', snapshot); })
      .then(function () { return idbDel('meta', 'journal:' + map.id); })
      .then(function () {
        try { localStorage.setItem('apex.mindmap.last', map.id); } catch (e) { /* ignore */ }
        return map;
      });
  }
  function listMaps() {
    return recoverJournal().then(function () { return idbAll('maps'); }).then(function (rows) {
      return (rows || []).sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
    });
  }
  function getMap(id) { return recoverJournal().then(function () { return idbGet('maps', id); }); }
  function deleteMap(id) {
    return idbDel('maps', id).then(function () { return idbDel('meta', 'journal:' + id); });
  }

  var INDEX = null, indexPromise = null, byFj = new Map();
  function loadIndex() {
    if (INDEX) return Promise.resolve(INDEX);
    if (indexPromise) return indexPromise;
    indexPromise = (async function () {
      var txt = null;
      try { var r = await fetch(INDEX_URL); if (r.ok) txt = await r.text(); } catch (e) { /* cache below */ }
      if (!txt) {
        try { var c = await caches.open(ANATOMY_CACHE); var hit = await c.match(INDEX_URL); if (hit) txt = await hit.text(); } catch (e) { /* ignore */ }
      }
      if (!txt) throw new Error(L('تعذّر تحميل فهرس البنى — تحقق من الاتصال مرة واحدة', 'Could not load the structure index'));
      var doc = JSON.parse(txt);
      INDEX = doc.items.map(function (it) {
        return { fj: it[0], en: it[1], ar: it[2], side: it[3], sys: it[4], pack: doc.packs[it[5]] };
      });
      byFj = new Map(INDEX.map(function (x) { return [x.fj, x]; }));
      try { var c2 = await caches.open(ANATOMY_CACHE); await c2.put(INDEX_URL, new Response(txt)); } catch (e) { /* optional */ }
      return INDEX;
    })();
    indexPromise.catch(function () { indexPromise = null; });
    return indexPromise;
  }
  var norm = function (s) {
    return String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
  };
  function searchIndex(q, limit) {
    if (!INDEX) return [];
    q = norm(q);
    if (!q) return INDEX.slice(0, limit || 40);
    var toks = q.split(/\s+/), out = [];
    for (var i = 0; i < INDEX.length; i++) {
      var x = INDEX[i], hay = norm(x.en) + ' ' + norm(x.ar) + ' ' + x.fj.toLowerCase();
      var ok = true, score = 0;
      for (var t = 0; t < toks.length; t++) {
        var p = hay.indexOf(toks[t]);
        if (p < 0) { ok = false; break; }
        score += 100 - Math.min(40, p);
      }
      if (ok) out.push({ x: x, s: score + (norm(x.en).indexOf(q) === 0 ? 60 : 0) + (norm(x.en) === q ? 200 : 0) });
    }
    out.sort(function (a, b) { return b.s - a.s || a.x.en.localeCompare(b.x.en); });
    return out.slice(0, limit || 40).map(function (o) { return o.x; });
  }
  function searchStructures(q, limit) {
    return loadIndex().then(function () { return searchIndex(q, limit); });
  }
  function refreshLinkStatus(map) {
    if (!INDEX) return 0;
    var changed = 0;
    walk(map.root, function (n) {
      if (!n.fj) return;
      var st = byFj.has(n.fj) ? 'linked' : 'unavailable';
      if (n.linkStatus !== st) { n.linkStatus = st; changed++; }
    });
    return changed;
  }
  function summon3D(node) {
    if (!node || !node.fj) return false;
    if (window.ApexAnatomyOverlay && window.ApexAnatomyOverlay.summon) {
      window.ApexAnatomyOverlay.summon(node.fj);
      return true;
    }
    window.dispatchEvent(new CustomEvent('apex:summon-anatomy', { detail: { fj: node.fj } }));
    return true;
  }

  function injectCSS() {
    if (document.getElementById('amm-css')) return;
    var s = el('style'); s.id = 'amm-css';
    s.textContent = [
      '.amm{--amm-surface:var(--ds-surface,var(--surface,#fff));--amm-raised:var(--ds-surface-raised,var(--surface,#fff));--amm-text:var(--text,#111827);--amm-muted:var(--muted,#6b7280);--amm-border:var(--ds-border,var(--border,#e5e7eb));--amm-accent:var(--ds-primary,var(--accent,#6d28d9));color:var(--amm-text)}',
      '.amm [hidden]{display:none!important}',
      '.amm-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}',
      '.amm-head h1{font-size:1.35rem;margin:0}',
      '.amm-sub{color:var(--amm-muted);font-size:.85rem;width:100%}',
      '.amm-btn{min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font:inherit;font-weight:700;cursor:pointer}',
      '.amm-btn.primary{background:var(--amm-accent);color:#fff;border-color:transparent}',
      '.amm-btn.danger{color:#dc2626}',
      '.amm-btn:disabled{opacity:.5}',
      '.amm-cards{display:grid;gap:10px}',
      '.amm-card{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid var(--amm-border);border-radius:16px;background:var(--amm-surface)}',
      '.amm-card-main{flex:1;min-width:0;text-align:start;background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:6px;min-height:44px}',
      '.amm-card-main b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.amm-card-main small{color:var(--amm-muted)}',
      '.amm-icon-btn{min-width:44px;min-height:44px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font-size:1rem;cursor:pointer}',
      '.amm-sec{font-weight:800;margin:18px 0 8px}',
      '.amm-empty{color:var(--amm-muted);padding:14px;border:1px dashed var(--amm-border);border-radius:16px;text-align:center}',
      '.amm-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
      '.amm-bar .amm-title{font-weight:800;font-size:1.05rem;flex:1;min-width:110px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.amm-save{font-size:.72rem;color:var(--amm-muted);min-width:64px;text-align:center}',
      '.amm-canvas{position:relative;height:calc(100dvh - 320px);min-height:300px;overflow:hidden;border:1px solid var(--amm-border);border-radius:16px;background:var(--amm-surface);touch-action:none}',
      '@media(max-width:900px){.amm-canvas{height:calc(100dvh - 340px)}}',
      '.amm-world{position:absolute;inset:0;transform-origin:0 0}',
      '.amm-world svg{position:absolute;inset:0;overflow:visible;pointer-events:none}',
      '.amm-node{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;gap:4px;padding:6px 12px;border-radius:999px;border:2px solid;background:var(--amm-raised);color:var(--amm-text);font:inherit;font-size:.86rem;font-weight:600;cursor:pointer;min-height:42px;text-align:center;line-height:1.25;box-shadow:0 1px 4px rgba(0,0,0,.12)}',
      '.amm-node.root{background:#172554;color:#fff;font-weight:800;font-size:1rem}',
      '.amm-node.sel{outline:3px solid var(--amm-accent);outline-offset:2px}',
      '.amm-node.hit{outline:3px solid #e8a100;outline-offset:2px}',
      '.amm-node .amm-badge{font-size:.62rem;font-weight:800;border-radius:99px;padding:1px 6px;background:var(--amm-accent);color:#fff;flex:none}',
      '.amm-node .amm-badge.unavail{background:#dc2626}',
      '.amm-node .amm-plus{font-size:.7rem;color:var(--amm-muted);flex:none}',
      '.amm-panel{margin-top:10px;border:1px solid var(--amm-border);border-radius:16px;background:var(--amm-surface);padding:12px}',
      '.amm-panel h3{margin:0 0 4px;font-size:1rem;word-break:break-word}',
      '.amm-meta{color:var(--amm-muted);font-size:.8rem;margin-bottom:10px;line-height:1.7}',
      '.amm-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '.amm-actions .amm-btn{min-height:44px;padding:6px 12px}',
      '.amm-swatches{display:flex;gap:6px;flex-wrap:wrap}',
      '.amm-swatch{width:40px;height:40px;border-radius:50%;border:2px solid var(--amm-border);cursor:pointer}',
      '.amm-swatch.on{outline:3px solid var(--amm-accent);outline-offset:2px}',
      '.amm-input,.amm-select{min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font:inherit;width:100%}',
      '.amm-field{margin-bottom:10px}.amm-field label{display:block;font-weight:700;font-size:.85rem;margin-bottom:4px}',
      '.amm-results{display:grid;gap:6px;max-height:240px;overflow:auto;margin-top:6px}',
      '.amm-result{text-align:start;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font:inherit;cursor:pointer}',
      '.amm-result small{color:var(--amm-muted);display:block}',
      '.amm-result.on{border-color:var(--amm-accent);outline:2px solid var(--amm-accent)}',
      '.amm-dialog-back{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:90;display:flex;align-items:flex-end;justify-content:center}',
      '@media(min-width:700px){.amm-dialog-back{align-items:center}}',
      '.amm-dialog{background:var(--amm-surface);color:var(--amm-text);width:min(560px,100%);max-height:88dvh;overflow:auto;border-radius:20px 20px 0 0;padding:16px}',
      '@media(min-width:700px){.amm-dialog{border-radius:20px}}',
      '.amm-dialog h3{margin:0 0 12px}',
      '.amm-dialog-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}',
      '.amm-err{color:#dc2626;font-weight:700;margin-top:8px}',
      '.amm-note{color:var(--amm-muted);font-size:.8rem;line-height:1.7;margin-top:8px}',
      '.amm-searchrow{display:flex;gap:6px;margin-bottom:8px}.amm-searchrow .amm-input{flex:1}',
      '.amm-path{font-size:.8rem;color:var(--amm-muted);line-height:1.8;word-break:break-word}',
      '.amm-axo-btn{font-weight:800}'
    ].join('\n');
    document.head.append(s);
  }

  function openDialog(title, build) {
    var back = el('div', 'amm amm-dialog-back');
    var box = el('div', 'amm-dialog');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.append(el('h3', null, title));
    var body = el('div'); box.append(body); back.append(box);
    var close = function () { back.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('pointerdown', function (e) { if (e.target === back) close(); });
    document.body.append(back);
    build(body, close);
    var first = box.querySelector('input,select,button');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) { /* ignore */ } }, 30);
    return close;
  }
  function dialogActions(body, items) {
    var row = el('div', 'amm-dialog-actions');
    items.forEach(function (it) { row.append(btn('amm-btn' + (it.kind ? ' ' + it.kind : ''), it.label, it.onclick)); });
    body.append(row);
    return row;
  }
  function field(body, labelText, control) {
    var f = el('div', 'amm-field');
    f.append(el('label', null, labelText), control);
    body.append(f);
    return control;
  }
  function relationSelect(value) {
    var sel = el('select', 'amm-select');
    RELATIONS.forEach(function (r) {
      var o = el('option', null, r); o.value = r;
      if (r === value) o.selected = true;
      sel.append(o);
    });
    return sel;
  }
  function anatomyPicker(body, onPick) {
    var wrap = el('div', 'amm-field');
    wrap.append(el('label', null, L('ابحث في بنى التشريح (اختياري — يربط العقدة بالمجسم 3D)', 'Search anatomy structures (optional — links node to 3D)')));
    var input = el('input', 'amm-input');
    input.type = 'search';
    input.placeholder = L('femur / عظم الفخذ / FJ…', 'femur / FJ…');
    input.setAttribute('aria-label', L('بحث بنية تشريحية', 'Search anatomical structure'));
    var results = el('div', 'amm-results');
    var picked = null, timer = null;
    wrap.append(input, results); body.append(wrap);
    function renderResults(list, msg) {
      results.textContent = '';
      if (msg) { results.append(el('div', 'amm-note', msg)); return; }
      if (!list.length) { results.append(el('div', 'amm-note', L('لا نتائج', 'No results'))); return; }
      list.forEach(function (x) {
        var b = btn('amm-result' + (picked && picked.fj === x.fj ? ' on' : ''), '', function () {
          picked = (picked && picked.fj === x.fj) ? null : x;
          onPick(picked);
          renderResults(list);
        });
        b.append(document.createTextNode(x.en + (x.side ? ' — ' + x.side : '')));
        b.append(el('small', null, x.fj + ' · ' + x.sys + (x.ar ? ' · ' + x.ar : '')));
        results.append(b);
      });
    }
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var q = input.value.trim();
        if (!q) { results.textContent = ''; return; }
        renderResults([], L('جارٍ البحث…', 'Searching…'));
        searchStructures(q, 30).then(function (list) { renderResults(list); })
          .catch(function (e) { renderResults([], String(e.message || e)); });
      }, 160);
    });
    return { clear: function () { picked = null; input.value = ''; results.textContent = ''; } };
  }
  function download(name, blob) {
    var a = el('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function safeName(s) { return String(s || 'mindmap').replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 60) || 'mindmap'; }

  var current = null; // active editor state (for _test + reverse integration)
  function render(view, ctx) {
    injectCSS();
    view.textContent = '';
    var root = el('div', 'amm');
    view.append(root);
    showList(root);
    return function cleanup() {
      if (current && current.flushSave) current.flushSave();
      current = null;
    };
  }
  function showList(root) {
    current = null;
    root.textContent = '';
    var head = el('div', 'amm-head');
    head.append(el('h1', null, L('خرائط التشريح', 'Anatomy Maps')));
    head.append(btn('amm-btn primary', L('＋ خريطة جديدة', '＋ New map'), function () { newMapDialog(root); }));
    var file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true;
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; file.value = '';
      if (f) importFile(root, f);
    });
    head.append(btn('amm-btn', L('استيراد JSON', 'Import JSON'), function () { file.click(); }), file);
    head.append(el('div', 'amm-sub', L('ضع عظمة أو أي بنية تشريحية في المركز وتفرّع منها. تُحفظ خرائطك على جهازك وتعمل دون إنترنت.',
      'Put a bone or any anatomical structure at the center and branch out. Maps are saved on your device and work offline.')));
    root.append(head);

    var tpl = templateGermLayers();
    root.append(el('div', 'amm-sec', L('قوالب جاهزة', 'Templates')));
    var tplCard = el('div', 'amm-card');
    var tplMain = btn('amm-card-main', '', function () { openTemplate(root, false); });
    tplMain.append(el('b', null, tpl.title));
    tplMain.append(el('small', null, countNodes(tpl.root) + ' ' + L('عقدة', 'nodes') + ' · ' + tpl.source));
    tplCard.append(tplMain);
    tplCard.append(btn('amm-icon-btn', '⧉', function () { openTemplate(root, true); },
      L('نسخة جديدة من القالب', 'Fresh copy of template')));
    root.append(tplCard);
    root.append(el('div', 'amm-note', tpl.note));

    root.append(el('div', 'amm-sec', L('خرائطي', 'My maps')));
    var listBox = el('div', 'amm-cards');
    listBox.append(el('div', 'amm-empty', L('جارٍ التحميل…', 'Loading…')));
    root.append(listBox);
    listMaps().then(function (maps) {
      listBox.textContent = '';
      if (!maps.length) {
        listBox.append(el('div', 'amm-empty', L('لا خرائط بعد — أنشئ أول خريطة أو افتح القالب.', 'No maps yet — create your first map or open the template.')));
        return;
      }
      maps.forEach(function (m) {
        var card = el('div', 'amm-card');
        var main = btn('amm-card-main', '', function () { openEditor(root, m.id); });
        main.append(el('b', null, m.title));
        var when = m.updatedAt ? new Date(m.updatedAt).toLocaleString(ar() ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '';
        main.append(el('small', null, countNodes(m.root) + ' ' + L('عقدة', 'nodes') + (when ? ' · ' + when : '')));
        card.append(main);
        card.append(btn('amm-icon-btn', '✎', function () { renameDialog(root, m); }, L('إعادة تسمية', 'Rename')));
        card.append(btn('amm-icon-btn', '⬇', function () {
          download(safeName(m.title) + '.json', new Blob([exportJSON(m)], { type: 'application/json' }));
        }, L('تصدير JSON', 'Export JSON')));
        card.append(btn('amm-icon-btn', '🗑', function () {
          openDialog(L('حذف الخريطة؟', 'Delete map?'), function (body, close) {
            body.append(el('p', null, L('سيُحذف «', '“') + m.title + L('» نهائيًا من هذا الجهاز.', '” will be permanently deleted from this device.')));
            dialogActions(body, [
              { label: L('إلغاء', 'Cancel'), onclick: close },
              { label: L('حذف', 'Delete'), kind: 'danger', onclick: function () {
                deleteMap(m.id).then(function () { close(); showList(root); });
              } }
            ]);
          });
        }, L('حذف', 'Delete')));
        listBox.append(card);
      });
    }).catch(function (e) {
      listBox.textContent = '';
      listBox.append(el('div', 'amm-err', L('تعذّر فتح قاعدة الخرائط: ', 'Could not open maps database: ') + (e.message || e)));
    });
  }
  function renameDialog(root, m) {
    openDialog(L('إعادة تسمية', 'Rename'), function (body, close) {
      var input = field(body, L('اسم الخريطة', 'Map name'), el('input', 'amm-input'));
      input.value = m.title;
      dialogActions(body, [
        { label: L('إلغاء', 'Cancel'), onclick: close },
        { label: L('حفظ', 'Save'), kind: 'primary', onclick: function () {
          var v = input.value.trim(); if (!v) return;
          m.title = v.slice(0, 200);
          saveMap(m).then(function () { close(); showList(root); });
        } }
      ]);
    });
  }
  function openTemplate(root, fresh) {
    listMaps().then(function (maps) {
      var existing = !fresh && maps.find(function (m) { return m.source === templateGermLayers().source; });
      if (existing) { openEditor(root, existing.id); return; }
      var tpl = templateGermLayers();
      saveMap(tpl).then(function () { openEditor(root, tpl.id); });
    });
  }
  function newMapDialog(root) {
    openDialog(L('خريطة جديدة', 'New map'), function (body, close) {
      var picked = null;
      var title = field(body, L('اسم الخريطة', 'Map name'), el('input', 'amm-input'));
      title.placeholder = L('مثال: عظام الطرف السفلي', 'e.g. Lower limb bones');
      var center = field(body, L('نص المركز (أو اختر بنية تشريحية أسفل)', 'Center text (or pick a structure below)'), el('input', 'amm-input'));
      center.placeholder = L('مثال: Femur', 'e.g. Femur');
      anatomyPicker(body, function (x) {
        picked = x;
        if (x) { center.value = x.en; if (!title.value.trim()) title.value = x.en; }
      });
      var err = el('div', 'amm-err'); body.append(err);
      dialogActions(body, [
        { label: L('إلغاء', 'Cancel'), onclick: close },
        { label: L('إنشاء', 'Create'), kind: 'primary', onclick: function () {
          var text = center.value.trim();
          if (!text) { err.textContent = L('اكتب نص المركز أو اختر بنية.', 'Enter center text or pick a structure.'); return; }
          var node = picked && norm(picked.en) === norm(text)
            ? createNode(picked.en, { fj: picked.fj, en: picked.en, side: picked.side, sys: picked.sys })
            : createNode(text);
          var map = createMap(title.value.trim() || text, node);
          saveMap(map).then(function () { close(); openEditor(root, map.id); });
        } }
      ]);
    });
  }
  function importFile(root, f) {
    if (f.size > MAX_IMPORT_BYTES) {
      openDialog(L('رُفض الاستيراد', 'Import rejected'), function (body, close) {
        body.append(el('p', 'amm-err', L('الملف أكبر من 2MB — خرائطك الحالية لم تُمس.', 'File larger than 2MB — your maps are untouched.')));
        dialogActions(body, [{ label: L('حسنًا', 'OK'), kind: 'primary', onclick: close }]);
      });
      return;
    }
    f.text().then(function (text) {
      var map;
      try { map = importJSON(text); } catch (e) {
        openDialog(L('رُفض الاستيراد', 'Import rejected'), function (body, close) {
          body.append(el('p', 'amm-err', String(e.message || e)));
          dialogActions(body, [{ label: L('حسنًا', 'OK'), kind: 'primary', onclick: close }]);
        });
        return;
      }
      getMap(map.id).then(function (existing) {
        if (!existing) {
          saveMap(map).then(function () { openEditor(root, map.id); });
          return;
        }
        openDialog(L('خريطة بنفس المعرّف موجودة', 'A map with the same ID exists'), function (body, close) {
          body.append(el('p', null, L('«', '“') + existing.title + L('» موجودة على جهازك. الاستبدال لا يحدث إلا بتأكيدك الصريح.',
            '” already exists on your device. Replacement only happens with your explicit confirmation.')));
          dialogActions(body, [
            { label: L('إلغاء', 'Cancel'), onclick: close },
            { label: L('استيراد كنسخة جديدة', 'Import as a new copy'), kind: 'primary', onclick: function () {
              map.id = 'map-' + uid();
              map.title = (map.title + L(' (نسخة)', ' (copy)')).slice(0, 200);
              saveMap(map).then(function () { close(); openEditor(root, map.id); });
            } },
            { label: L('استبدال الموجودة', 'Replace existing'), kind: 'danger', onclick: function () {
              saveMap(map).then(function () { close(); openEditor(root, map.id); });
            } }
          ]);
        });
      });
    }).catch(function (e) {
      openDialog(L('رُفض الاستيراد', 'Import rejected'), function (body, close) {
        body.append(el('p', 'amm-err', L('تعذّرت قراءة الملف: ', 'Could not read file: ') + (e.message || e)));
        dialogActions(body, [{ label: L('حسنًا', 'OK'), kind: 'primary', onclick: close }]);
      });
    });
  }

  function openEditor(root, mapId) {
    return getMap(mapId).then(function (map) {
      if (!map) { showList(root); return null; }
      buildEditor(root, map);
      loadIndex().then(function () {
        if (current && current.map.id === map.id && refreshLinkStatus(map) > 0) {
          current.draw(); current.scheduleSave();
        }
      }).catch(function () { /* offline without index: keep stored linkStatus */ });
      return map;
    });
  }
  function buildEditor(root, map) {
    root.textContent = '';
    var st = {
      map: map, selectedId: map.root.id, scale: 1, tx: 0, ty: 0,
      studyDepth: null, revealed: new Set(), hits: new Set(),
      saveTimer: null, lay: null
    };
    current = st;

    var bar = el('div', 'amm-bar');
    bar.append(btn('amm-icon-btn', '→', function () { st.flushSave(); showList(root); }, L('عودة للخرائط', 'Back to maps')));
    var titleEl = el('div', 'amm-title', map.title);
    bar.append(titleEl);
    var saveEl = el('div', 'amm-save', '');
    saveEl.setAttribute('role', 'status');
    bar.append(saveEl);
    var searchBtn = btn('amm-icon-btn', '🔍', function () {
      searchRow.hidden = !searchRow.hidden;
      if (!searchRow.hidden) searchInput.focus();
    }, L('بحث داخل الخريطة', 'Search in map'));
    var studyBtn = btn('amm-icon-btn', '🎓', function () {
      st.studyDepth = st.studyDepth == null ? 1 : null;
      st.revealed.clear();
      studyBtn.setAttribute('aria-pressed', String(st.studyDepth != null));
      studyRow.hidden = st.studyDepth == null;
      draw();
    }, L('وضع الدراسة: إخفاء النصوص للاسترجاع', 'Study mode: hide labels for recall'));
    studyBtn.setAttribute('aria-pressed', 'false');
    bar.append(searchBtn, studyBtn);
    bar.append(btn('amm-icon-btn', '−', function () { zoomBy(0.8); }, L('تصغير', 'Zoom out')));
    bar.append(btn('amm-icon-btn', '＋', function () { zoomBy(1.25); }, L('تكبير', 'Zoom in')));
    bar.append(btn('amm-icon-btn', '⛶', function () { fit(); }, L('ملاءمة للشاشة', 'Fit to screen')));
    bar.append(btn('amm-btn', L('تصدير', 'Export'), exportDialog));
    root.append(bar);

    var searchRow = el('div', 'amm-searchrow'); searchRow.hidden = true;
    var searchInput = el('input', 'amm-input');
    searchInput.type = 'search';
    searchInput.placeholder = L('ابحث باسم العقدة أو معرّفها…', 'Search node name or id…');
    var searchResults = el('div', 'amm-results');
    searchRow.append(searchInput);
    root.append(searchRow, searchResults);
    searchInput.addEventListener('input', function () {
      var q = norm(searchInput.value);
      searchResults.textContent = ''; st.hits.clear();
      if (!q) { draw(); return; }
      var found = [];
      walk(map.root, function (n, depth, parent, path) {
        if (norm(n.text).indexOf(q) >= 0 || n.id.toLowerCase().indexOf(q) >= 0 ||
            (n.fj && n.fj.toLowerCase().indexOf(q) >= 0)) {
          found.push({ n: n, depth: depth, path: path });
          st.hits.add(n.id);
        }
      });
      found.slice(0, 30).forEach(function (f) {
        var desc = countNodes(f.n) - 1;
        var b = btn('amm-result', '', function () {
          f.path.forEach(function (p) { p.collapsed = false; });
          select(f.n.id, true);
        });
        b.append(document.createTextNode(f.n.text));
        b.append(el('small', null,
          f.path.map(function (p) { return p.text; }).concat(f.n.text).join(' ← ') +
          ' · ' + L('أسلاف', 'ancestors') + ' ' + f.path.length +
          ' · ' + L('أحفاد', 'descendants') + ' ' + desc));
        searchResults.append(b);
      });
      if (!found.length) searchResults.append(el('div', 'amm-note', L('لا نتائج', 'No results')));
      draw();
    });

    var studyRow = el('div', 'amm-searchrow'); studyRow.hidden = true;
    studyRow.append(el('span', null, L('إخفاء النص بعد عمق:', 'Hide labels beyond depth:')));
    var depthSel = el('select', 'amm-select'); depthSel.style.width = 'auto';
    [1, 2, 3, 4].forEach(function (d) {
      var o = el('option', null, String(d)); o.value = d; depthSel.append(o);
    });
    depthSel.addEventListener('change', function () {
      st.studyDepth = +depthSel.value; st.revealed.clear(); draw();
    });
    studyRow.append(depthSel);
    studyRow.append(el('span', 'amm-note', L('اضغط عقدة مخفية لإظهارها', 'Tap a hidden node to reveal it')));
    root.append(studyRow);

    var canvas = el('div', 'amm-canvas');
    canvas.setAttribute('aria-label', L('لوحة الخريطة — اسحب للتحريك وقرّب بإصبعين', 'Map canvas — drag to pan, pinch to zoom'));
    var world = el('div', 'amm-world');
    canvas.append(world);
    root.append(canvas);
    var panel = el('div', 'amm-panel');
    root.append(panel);
    if (map.source || map.note) {
      root.append(el('div', 'amm-note',
        (map.source ? L('المصدر: ', 'Source: ') + map.source + ' ' : '') +
        (map.objective ? '· ' + L('الهدف: ', 'Objective: ') + map.objective + ' ' : '') +
        (map.note ? '· ' + map.note : '')));
    }

    function applyTransform() {
      world.style.transform = 'translate(' + st.tx + 'px,' + st.ty + 'px) scale(' + st.scale + ')';
    }
    function fit(initial) {
      if (!st.lay) return;
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      var s = Math.min(cw / Math.max(1, st.lay.bbox.w), ch / Math.max(1, st.lay.bbox.h)) * 0.94;
      st.scale = Math.max(0.08, Math.min(1.6, s));
      var cx = (st.lay.bbox.minX + st.lay.bbox.maxX) / 2;
      var cy = (st.lay.bbox.minY + st.lay.bbox.maxY) / 2;
      if (initial && st.scale < 0.45) {
        // Big map: open readable on the center; fit-all stays on the button.
        st.scale = 0.55; cx = 0; cy = 0;
      }
      st.tx = cw / 2 - cx * st.scale;
      st.ty = ch / 2 - cy * st.scale;
      applyTransform();
    }
    function zoomBy(f, px, py) {
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      px = px == null ? cw / 2 : px; py = py == null ? ch / 2 : py;
      var ns = Math.max(0.08, Math.min(3, st.scale * f));
      st.tx = px - (px - st.tx) * (ns / st.scale);
      st.ty = py - (py - st.ty) * (ns / st.scale);
      st.scale = ns;
      applyTransform();
    }
    function panTo(id) {
      var p = st.lay && st.lay.pos.get(id);
      if (!p) return;
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      if (st.scale < 0.55) st.scale = 0.85;
      st.tx = cw / 2 - p.x * st.scale;
      st.ty = ch / 2 - p.y * st.scale;
      applyTransform();
    }

    function draw() {
      st.lay = layout(map.root);
      world.textContent = '';
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '10'); svg.setAttribute('height', '10');
      st.lay.edges.forEach(function (e) {
        var a = st.lay.pos.get(e.from), b = st.lay.pos.get(e.to);
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', edgePath(a, b));
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', e.color);
        path.setAttribute('stroke-width', '2.5');
        path.setAttribute('stroke-linecap', 'round');
        svg.append(path);
      });
      world.append(svg);
      st.lay.pos.forEach(function (p) {
        var n = p.node;
        var hidden = st.studyDepth != null && p.depth > st.studyDepth && !st.revealed.has(n.id);
        var b = btn('amm-node' + (p.depth === 0 ? ' root' : '') +
          (n.id === st.selectedId ? ' sel' : '') + (st.hits.has(n.id) ? ' hit' : ''), '', function () {
          if (hidden) st.revealed.add(n.id);
          select(n.id, false);
        });
        b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
        b.style.width = p.w + 'px'; b.style.minHeight = p.h + 'px';
        b.style.borderColor = p.color;
        b.dataset.nodeId = n.id;
        b.append(document.createTextNode(hidden ? '•••' : n.text));
        if (n.fj && !hidden) {
          var badge = el('span', 'amm-badge' + (n.linkStatus === 'unavailable' ? ' unavail' : ''),
            n.linkStatus === 'unavailable' ? '3D ✕' : '3D');
          badge.title = n.fj + ' · ' + (n.sys || '') + (n.side ? ' · ' + n.side : '');
          b.append(badge);
        }
        if (n.collapsed && n.children.length && !hidden)
          b.append(el('span', 'amm-plus', '+' + (countNodes(n) - 1)));
        world.append(b);
      });
      applyTransform();
      renderPanel();
    }
    function select(id, pan) {
      st.selectedId = id;
      draw();
      if (pan) panTo(id);
    }
    st.draw = draw; st.select = select; st.fit = fit;

    st.scheduleSave = function () {
      saveEl.textContent = L('جارٍ الحفظ…', 'Saving…');
      clearTimeout(st.saveTimer);
      st.saveTimer = setTimeout(function () { st.flushSave(); }, 600);
    };
    st.flushSave = function () {
      clearTimeout(st.saveTimer);
      return saveMap(map).then(function () {
        var t = new Date().toLocaleTimeString(ar() ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
        saveEl.textContent = L('حُفظ ', 'Saved ') + t;
        if (window.__apexAutosave) { try { window.__apexAutosave('mindmap'); } catch (e) { /* ignore */ } }
      }).catch(function (e) {
        saveEl.textContent = L('فشل الحفظ: ', 'Save failed: ') + (e.message || e);
      });
    };
    function changed(selectId) {
      titleEl.textContent = map.title;
      if (selectId) st.selectedId = selectId;
      draw();
      st.scheduleSave();
    }
    st.changed = changed;

    function nodeForm(title, initial, onSubmit) {
      openDialog(title, function (body, close) {
        var picked = null;
        var text = field(body, L('نص العقدة', 'Node text'), el('input', 'amm-input'));
        text.value = initial.text || '';
        var rel = null, custom = null;
        if (initial.relation !== null) {
          rel = field(body, L('العلاقة بالعقدة الأم', 'Relation to parent'), relationSelect(initial.relation || 'Part of'));
          custom = field(body, L('علاقة مخصصة (عند اختيار Custom)', 'Custom relation (when Custom chosen)'), el('input', 'amm-input'));
          custom.value = initial.relationCustom || '';
          custom.parentElement.hidden = rel.value !== 'Custom';
          rel.addEventListener('change', function () { custom.parentElement.hidden = rel.value !== 'Custom'; });
        }
        if (initial.pick !== false) {
          anatomyPicker(body, function (x) {
            picked = x;
            if (x) text.value = x.en;
          });
        }
        var err = el('div', 'amm-err'); body.append(err);
        dialogActions(body, [
          { label: L('إلغاء', 'Cancel'), onclick: close },
          { label: L('حفظ', 'Save'), kind: 'primary', onclick: function () {
            var v = text.value.trim();
            if (!v) { err.textContent = L('اكتب نص العقدة أو اختر بنية.', 'Enter node text or pick a structure.'); return; }
            onSubmit({
              text: v,
              relation: rel ? rel.value : undefined,
              relationCustom: custom ? custom.value.trim() : '',
              struct: picked && norm(picked.en) === norm(v) ? picked : null
            });
            close();
          } }
        ]);
      });
    }
    function applyStruct(node, struct) {
      if (struct) {
        node.fj = struct.fj; node.en = struct.en;
        node.side = struct.side || undefined; node.sys = struct.sys || undefined;
        node.linkSource = LINK_SOURCE; node.modelVersion = MODEL_VERSION; node.linkStatus = 'linked';
      }
    }

    function renderPanel() {
      var hit = findNode(map.root, st.selectedId) || { node: map.root, parent: null, depth: 0, path: [] };
      var n = hit.node;
      panel.textContent = '';
      panel.append(el('h3', null, n.text));
      var meta = [];
      if (hit.path.length) meta.push(L('المسار: ', 'Path: ') + hit.path.map(function (p) { return p.text; }).join(' ← '));
      if (n.relation) meta.push(L('العلاقة: ', 'Relation: ') + (n.relation === 'Custom' && n.relationCustom ? n.relationCustom : n.relation));
      meta.push(L('أبناء مباشرون', 'Children') + ' ' + n.children.length +
        ' · ' + L('أحفاد', 'Descendants') + ' ' + (countNodes(n) - 1));
      if (n.fj) {
        meta.push(n.linkStatus === 'unavailable'
          ? '3D structure unavailable — ' + n.fj + ' ' + L('(البنية غير موجودة في الفهرس الحالي؛ العقدة محفوظة كما هي)', '(structure not in current index; node kept as-is)')
          : '3D: ' + (n.en || n.text) + ' · ' + n.fj + (n.side ? ' · ' + n.side : '') +
            (n.sys ? ' · ' + n.sys : '') + ' · ' + (n.linkSource || LINK_SOURCE));
      }
      panel.append(el('div', 'amm-meta', meta.join(' · ')));

      var actions = el('div', 'amm-actions');
      actions.append(btn('amm-btn primary', L('＋ ابن', '＋ Child'), function () {
        nodeForm(L('عقدة ابن جديدة', 'New child node'), { relation: 'Part of' }, function (v) {
          var child = addNode(map, n.id, v.text, { relation: v.relation });
          if (v.relationCustom) child.relationCustom = v.relationCustom;
          applyStruct(child, v.struct);
          changed(child.id);
        });
      }));
      if (hit.parent) actions.append(btn('amm-btn', L('＋ أخ', '＋ Sibling'), function () {
        nodeForm(L('عقدة أخ جديدة', 'New sibling node'), { relation: n.relation || 'Part of' }, function (v) {
          var sib = addNode(map, hit.parent.id, v.text, { relation: v.relation });
          if (v.relationCustom) sib.relationCustom = v.relationCustom;
          applyStruct(sib, v.struct);
          changed(sib.id);
        });
      }));
      actions.append(btn('amm-btn', L('✎ تحرير', '✎ Edit'), function () {
        nodeForm(L('تحرير العقدة', 'Edit node'),
          { text: n.text, relation: hit.parent ? (n.relation || 'Part of') : null, relationCustom: n.relationCustom },
          function (v) {
            n.text = v.text.slice(0, MAX_TEXT);
            if (v.relation) { n.relation = v.relation; n.relationCustom = v.relationCustom || undefined; }
            applyStruct(n, v.struct);
            if (hit.depth === 0 && !map.title) map.title = n.text;
            changed(n.id);
          });
      }));
      if (n.children.length) actions.append(btn('amm-btn',
        n.collapsed ? L('فرد الفرع', 'Expand') : L('طي الفرع', 'Collapse'), function () {
          n.collapsed = !n.collapsed;
          changed(n.id);
        }));
      if (n.fj && n.linkStatus !== 'unavailable')
        actions.append(btn('amm-btn primary', L('عرض 3D', 'View 3D'), function () { summon3D(n); }));
      actions.append(btn('amm-btn', n.fj ? L('إعادة ربط 3D', 'Re-link 3D') : L('ربط ببنية 3D', 'Link 3D structure'), function () {
        openDialog(L('ربط العقدة ببنية تشريحية', 'Link node to a structure'), function (body, close) {
          var picked = null;
          anatomyPicker(body, function (x) { picked = x; });
          var err = el('div', 'amm-err'); body.append(err);
          dialogActions(body, [
            { label: L('إلغاء', 'Cancel'), onclick: close },
            ...(n.fj ? [{ label: L('إلغاء الربط', 'Unlink'), kind: 'danger', onclick: function () {
              delete n.fj; delete n.en; delete n.side; delete n.sys;
              delete n.linkSource; delete n.modelVersion; delete n.linkStatus;
              close(); changed(n.id);
            } }] : []),
            { label: L('ربط', 'Link'), kind: 'primary', onclick: function () {
              if (!picked) { err.textContent = L('اختر بنية من النتائج أولًا.', 'Pick a structure from the results first.'); return; }
              applyStruct(n, picked);
              close(); changed(n.id);
            } }
          ]);
        });
      }));
      if (hit.parent) actions.append(btn('amm-btn danger', L('🗑 حذف', '🗑 Delete'), function () {
        var doDelete = function () {
          hit.parent.children = hit.parent.children.filter(function (c) { return c.id !== n.id; });
          changed(hit.parent.id);
        };
        if (!n.children.length) { doDelete(); return; }
        openDialog(L('حذف العقدة وأبنائها؟', 'Delete node and its children?'), function (body, close) {
          body.append(el('p', null, L('«', '“') + n.text + L('» لها ', '” has ') + (countNodes(n) - 1) +
            L(' عقدة تحتها. سيُحذف الفرع كله.', ' nodes under it. The whole branch will be deleted.')));
          dialogActions(body, [
            { label: L('إلغاء', 'Cancel'), onclick: close },
            { label: L('حذف الفرع', 'Delete branch'), kind: 'danger', onclick: function () { close(); doDelete(); } }
          ]);
        });
      }));
      panel.append(actions);

      var styleRow = el('div', 'amm-actions');
      styleRow.style.marginTop = '10px';
      if (hit.parent) {
        var relSel = relationSelect(n.relation || 'Part of');
        relSel.style.width = 'auto'; relSel.style.flex = '1'; relSel.style.minWidth = '150px';
        relSel.setAttribute('aria-label', L('علاقة العقدة بالأم', 'Relation to parent'));
        relSel.addEventListener('change', function () {
          n.relation = relSel.value;
          changed(n.id);
        });
        styleRow.append(relSel);
      }
      var sw = el('div', 'amm-swatches');
      COLORS.forEach(function (c) {
        var b = btn('amm-swatch' + (n.color === c ? ' on' : ''), '', function () {
          n.color = c; changed(n.id);
        }, L('لون الفرع', 'Branch color') + ' ' + c);
        b.style.background = c;
        sw.append(b);
      });
      styleRow.append(sw);
      panel.append(styleRow);
    }

    function exportDialog() {
      openDialog(L('تصدير الخريطة', 'Export map'), function (body, close) {
        body.append(el('p', 'amm-note', L('JSON يحفظ كل شيء (العقد والعلاقات وروابط 3D) للنسخ الاحتياطي والاستيراد. SVG/PNG صورة للعرض والمشاركة.',
          'JSON keeps everything (nodes, relations, 3D links) for backup/import. SVG/PNG is an image for viewing/sharing.')));
        dialogActions(body, [
          { label: L('إلغاء', 'Cancel'), onclick: close },
          { label: 'JSON', kind: 'primary', onclick: function () {
            download(safeName(map.title) + '.json', new Blob([exportJSON(map)], { type: 'application/json' }));
            close();
          } },
          { label: 'SVG', onclick: function () {
            download(safeName(map.title) + '.svg', new Blob([exportSVG(map)], { type: 'image/svg+xml' }));
            close();
          } },
          { label: 'PNG', onclick: function () {
            var svg = exportSVG(map);
            var img = new Image();
            img.onload = function () {
              var c = el('canvas');
              var scale = Math.min(2, 2400 / Math.max(1, img.width));
              c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
              var g = c.getContext('2d');
              g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
              g.drawImage(img, 0, 0, c.width, c.height);
              c.toBlob(function (b) { if (b) download(safeName(map.title) + '.png', b); }, 'image/png');
              URL.revokeObjectURL(img.src);
            };
            img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
            close();
          } }
        ]);
      });
    }

    var pointers = new Map(), lastPinch = 0, moved = 0;
    canvas.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.amm-node')) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId);
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        st.tx += dx; st.ty += dy; moved += Math.abs(dx) + Math.abs(dy);
        applyTransform();
      } else if (pointers.size === 2) {
        var pts = [...pointers.values()];
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var rect = canvas.getBoundingClientRect();
        var mx = (pts[0].x + pts[1].x) / 2 - rect.left;
        var my = (pts[0].y + pts[1].y) / 2 - rect.top;
        if (lastPinch > 0 && d > 0) zoomBy(d / lastPinch, mx, my);
        lastPinch = d;
      }
    });
    var endPointer = function (e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinch = 0;
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = canvas.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    draw();
    requestAnimationFrame(function () { fit(true); });
    saveEl.textContent = L('محفوظة على جهازك', 'Saved on your device');
    return st;
  }

  var observerInstalled = false;
  function installOverlayButton() {
    if (observerInstalled || !document.body) return;
    observerInstalled = true;
    var inject = function () {
      var head = document.querySelector('.axo-head');
      if (!head || head.querySelector('.amm-axo-btn')) return;
      var b = btn('axo-btn amm-axo-btn', L('＋ خريطة', '＋ Map'), function () { addCurrentToMap(); },
        L('إضافة هذه البنية إلى خريطة ذهنية', 'Add this structure to a mind map'));
      head.append(b);
    };
    new MutationObserver(inject).observe(document.body, { childList: true, subtree: true });
    inject();
  }
  function addCurrentToMap() {
    var ov = window.ApexAnatomyOverlay;
    var state = ov && ov.state ? ov.state() : null;
    var fj = state && state.fjs && state.fjs[0];
    if (!fj) return;
    loadIndex().then(function () {
      var struct = byFj.get(fj) || { fj: fj, en: (state.ens && state.ens[0]) || fj, side: '', sys: '' };
      return listMaps().then(function (maps) {
        openDialog(L('إضافة إلى خريطة', 'Add to mind map'), function (body, close) {
          body.append(el('p', null, struct.en + ' · ' + struct.fj));
          if (!maps.length) {
            body.append(el('p', 'amm-note', L('لا خرائط بعد — ستُنشأ خريطة جديدة مركزها هذه البنية.',
              'No maps yet — a new map centered on this structure will be created.')));
            dialogActions(body, [
              { label: L('إلغاء', 'Cancel'), onclick: close },
              { label: L('إنشاء خريطة', 'Create map'), kind: 'primary', onclick: function () {
                var map = createMap(struct.en, createNode(struct.en,
                  { fj: struct.fj, en: struct.en, side: struct.side, sys: struct.sys }));
                saveMap(map).then(function () {
                  close();
                  if (location.hash.indexOf('mindmap') < 0) location.hash = '#/mindmap';
                });
              } }
            ]);
            return;
          }
          var lastId = null;
          try { lastId = localStorage.getItem('apex.mindmap.last'); } catch (e) { /* ignore */ }
          var mapSel = el('select', 'amm-select');
          maps.forEach(function (m) {
            var o = el('option', null, m.title); o.value = m.id;
            if (m.id === lastId) o.selected = true;
            mapSel.append(o);
          });
          field(body, L('الخريطة', 'Map'), mapSel);
          var whereSel = el('select', 'amm-select');
          [['child', L('ابن للمركز', 'Child of center')], ['branch', L('فرع رئيسي جديد', 'New main branch')]]
            .forEach(function (pair) {
              var o = el('option', null, pair[1]); o.value = pair[0]; whereSel.append(o);
            });
          field(body, L('الموضع', 'Position'), whereSel);
          var warn = el('div', 'amm-err'); body.append(warn);
          var confirmedDup = false;
          dialogActions(body, [
            { label: L('إلغاء', 'Cancel'), onclick: close },
            { label: L('إضافة', 'Add'), kind: 'primary', onclick: function () {
              getMap(mapSel.value).then(function (map) {
                if (!map) { close(); return; }
                var dup = findByFj(map.root, struct.fj);
                if (dup && !confirmedDup) {
                  confirmedDup = true;
                  warn.textContent = L('هذه البنية موجودة أصلًا في الخريطة («', 'Already in this map (“') +
                    dup.text + L('»). اضغط «إضافة» مرة أخرى للإضافة رغم ذلك.', '”). Tap Add again to add anyway.');
                  return;
                }
                var opts = { fj: struct.fj, en: struct.en, side: struct.side, sys: struct.sys, relation: 'Part of' };
                var node;
                if (whereSel.value === 'branch' && map.root.children.length) {
                  opts.color = COLORS[map.root.children.length % COLORS.length];
                  node = addNode(map, map.root.id, struct.en, opts);
                } else {
                  node = addNode(map, map.root.id, struct.en, opts);
                }
                saveMap(map).then(function () {
                  close();
                  if (current && current.map.id === map.id) {
                    current.map.root = map.root;
                    current.changed(node.id);
                  } else if (location.hash.indexOf('mindmap') < 0) {
                    location.hash = '#/mindmap';
                  }
                });
              });
            } }
          ]);
        });
      });
    }).catch(function () { /* index unavailable: do nothing rather than guess */ });
  }

  window.ApexMindMap = {
    version: '5.296',
    render: function (view, ctx) {
      installOverlayButton();
      return render(view, ctx);
    },
    _test: {
      createMap: createMap, createNode: createNode, addNode: addNode,
      countNodes: countNodes, findNode: findNode, findByFj: findByFj,
      exportJSON: exportJSON, importJSON: importJSON, exportSVG: exportSVG,
      templateGermLayers: templateGermLayers, searchStructures: searchStructures,
      layout: layout, saveMap: saveMap, listMaps: listMaps, getMap: getMap,
      deleteMap: deleteMap, summon3D: summon3D, refreshLinkStatus: refreshLinkStatus,
      RELATIONS: RELATIONS, SCHEMA: SCHEMA,
      openEditor: function (mapId) {
        var view = document.getElementById('view');
        var root = view && view.querySelector('.amm');
        if (!root) return Promise.reject(new Error('mindmap view not rendered'));
        return openEditor(root, mapId);
      },
      state: function () {
        if (!current) return null;
        return {
          mapId: current.map.id, title: current.map.title,
          nodes: countNodes(current.map.root), selectedId: current.selectedId,
          scale: current.scale
        };
      },
      select: function (id) { if (current) current.select(id, true); },
      currentMap: function () { return current ? current.map : null; }
    }
  };
  installOverlayButton();
})();
