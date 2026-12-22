/* apex-features100.js — تنفيذ قرار فارس 2026-12-22: الكل عدا 67 و69 و70.
   نواة منطق نقية قابلة للاختبار في Node + مركز واجهة داخل APEX.
   الصدق: ما يحتاج جهاز فارس/قراره/خادمًا موسوم partial/waiting، لا يُدّعى اكتماله.
   DEVICE UNVERIFIED. لا نشر من هنا — الوالد ينشر عبر البوابة. */
(function (root) {
  'use strict';
  var EXCLUDED = [67, 69, 70]; // قرار فارس: «ديل ما تنفذهن» — لا كود لها هنا نهائيًا
  function isExcluded(n) { return EXCLUDED.indexOf(+n) !== -1; }
  function assertAllowed(n) { if (isExcluded(n)) throw new Error('feature ' + n + ' excluded by Fariss decision'); return true; }
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var now = function () { return Date.now(); };
  var uid = function (p) { return (p || 'id') + '-' + now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); };
  function normAr(s) { return String(s || '').toLowerCase().replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال/, '').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ===== تخزين محلي (localStorage أو ذاكرة للاختبار) ===== */
  var mem = {};
  var store = {
    get: function (k, d) { try { var v = root.localStorage && root.localStorage.getItem('apex-f100-' + k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } },
    set: function (k, v) { mem[k] = v; try { if (root.localStorage) root.localStorage.setItem('apex-f100-' + k, JSON.stringify(v)); } catch (e) {} return v; }
  };

  /* ===== 8: دبابيس منشأ/إدخال ===== */
  var PIN_COLORS = { origin: '#2563eb', insertion: '#dc2626' }; // أزرق منشأ / أحمر إدخال
  function makePin(muscle, kind, point, label) {
    assertAllowed(8);
    if (!PIN_COLORS[kind]) throw new Error('pin kind must be origin|insertion');
    if (!Array.isArray(point) || point.length !== 3 || point.some(function (x) { return !isFinite(x); })) throw new Error('pin point must be [x,y,z]');
    return { id: uid('pin'), feature: 8, muscle: String(muscle || ''), kind: kind, color: PIN_COLORS[kind], point: point.slice(), label: String(label || (kind === 'origin' ? 'منشأ' : 'إدخال')) };
  }
  function pinsForMuscle(pins, muscle) { return (pins || []).filter(function (p) { return normAr(p.muscle) === normAr(muscle); }); }
  function pinCompleteness(pins, muscle) { var p = pinsForMuscle(pins, muscle); return { origin: p.some(function (x) { return x.kind === 'origin'; }), insertion: p.some(function (x) { return x.kind === 'insertion'; }), complete: p.some(function (x) { return x.kind === 'origin'; }) && p.some(function (x) { return x.kind === 'insertion'; }) }; }

  /* ===== 9: قياس مسافة/زاوية ===== */
  function dist3(a, b) { return Math.sqrt(a.reduce(function (s, v, i) { return s + Math.pow(v - b[i], 2); }, 0)); }
  function angle3(a, vertex, b) {
    var u = a.map(function (v, i) { return v - vertex[i]; }), w = b.map(function (v, i) { return v - vertex[i]; });
    var du = Math.sqrt(u.reduce(function (s, v) { return s + v * v; }, 0)), dw = Math.sqrt(w.reduce(function (s, v) { return s + v * v; }, 0));
    if (!du || !dw) throw new Error('degenerate angle points');
    var cos = clamp(u.reduce(function (s, v, i) { return s + v * w[i]; }, 0) / (du * dw), -1, 1);
    return Math.acos(cos) * 180 / Math.PI;
  }
  function measure(points, unitScale) { // نقطتان=مسافة، ثلاث=زاوية عند الوسطى + مسافتان
    assertAllowed(9); var s = unitScale || 1;
    if (!points || points.length < 2) throw new Error('need >=2 points');
    var out = { feature: 9, segments: [] };
    for (var i = 1; i < points.length; i++) out.segments.push(dist3(points[i - 1], points[i]) * s);
    out.total = out.segments.reduce(function (a, b) { return a + b; }, 0);
    if (points.length >= 3) out.angleDeg = angle3(points[0], points[1], points[2]);
    return out;
  }

  /* ===== 10: غوص مجهري — وحدات مشتقة موسومة، لا تُنسب لـ BodyParts3D ===== */
  var MICRO_UNITS = [
    { id: 'nephron', en: 'Nephron', ar: 'نفرون', organ: 'kidney', derived: true, parts: ['glomerulus', 'Bowman capsule', 'proximal tubule', 'loop of Henle', 'distal tubule', 'collecting duct'] },
    { id: 'alveolus', en: 'Alveolus', ar: 'حويصلة هوائية', organ: 'lung', derived: true, parts: ['alveolar wall', 'capillary network', 'surfactant layer'] },
    { id: 'sarcomere', en: 'Sarcomere', ar: 'ساركومير', organ: 'skeletal muscle', derived: true, parts: ['Z disc', 'actin filaments', 'myosin filaments', 'A band', 'I band'] },
    { id: 'osteon', en: 'Osteon', ar: 'عظمون (هافرس)', organ: 'bone', derived: true, parts: ['central canal', 'lamellae', 'lacunae', 'canaliculi'] },
    { id: 'villus', en: 'Intestinal villus', ar: 'زغابة معوية', organ: 'small intestine', derived: true, parts: ['enterocytes', 'microvilli', 'lacteal', 'capillaries'] },
    { id: 'lobule-liver', en: 'Hepatic lobule', ar: 'فصيص كبدي', organ: 'liver', derived: true, parts: ['central vein', 'hepatocyte cords', 'sinusoids', 'portal triad'] }
  ];
  function microUnit(id) { assertAllowed(10); var u = MICRO_UNITS.filter(function (x) { return x.id === id; })[0]; if (!u) throw new Error('unknown micro unit'); return Object.assign({}, u, { label: 'وحدة مشتقة تعليمية — ليست من BodyParts3D', source: 'derived' }); }

  /* ===== 11: استدعاء عضو 360 داخل القارئ (يُسلَّم لـ apex-anatomy-overlay الموجود) ===== */
  function overlaySummon(structure, from) {
    assertAllowed(11);
    if (!structure) throw new Error('structure required');
    return { feature: 11, structure: String(structure), from: from || 'reader', mode: 'free-360-overlay', rotate: true, zoom: true, closeReturnsTo: from || 'reader', delegate: 'ApexAnatomyOverlay' };
  }
  /* ===== 12: صورة سامح دوز -> بنية (من sameh-overlay-map.json؛ لا تخمين جهة) ===== */
  function samehResolve(map, imageId) {
    assertAllowed(12);
    var e = map && map.entries && (map.entries[imageId] || (Array.isArray(map.entries) ? map.entries.filter(function (x) { return x.image_id === imageId || x.id === imageId; })[0] : null));
    if (!e) return { feature: 12, found: false, imageId: imageId, note: 'غير مربوطة بعد — لا تخمين' };
    return { feature: 12, found: true, imageId: imageId, structures: e.structures || [], side: e.side || null, sideGuessed: false, proxy: !!(e.proxy || e.model_status === 'proxy'), absent: e.model_status === 'absent' };
  }

  /* ===== خرائط 18-22,24 ===== */
  function boundary(nodes, ids, label) { // 18 حدود تجميع: صندوق محيط + عنوان
    assertAllowed(18); var sel = (nodes || []).filter(function (n) { return ids.indexOf(n.id) !== -1; });
    if (!sel.length) throw new Error('boundary needs nodes');
    var xs = sel.map(function (n) { return n.x || 0; }), ys = sel.map(function (n) { return n.y || 0; });
    return { feature: 18, id: uid('bound'), label: String(label || 'مجموعة'), nodeIds: sel.map(function (n) { return n.id; }), box: { x: Math.min.apply(null, xs) - 24, y: Math.min.apply(null, ys) - 24, w: Math.max.apply(null, xs) - Math.min.apply(null, xs) + 48, h: Math.max.apply(null, ys) - Math.min.apply(null, ys) + 48 } };
  }
  function descendants(nodes, id) { var kids = {}; (nodes || []).forEach(function (n) { if (n.parent) (kids[n.parent] = kids[n.parent] || []).push(n.id); }); var out = [], stack = [id]; while (stack.length) { var c = stack.pop(); out.push(c); (kids[c] || []).forEach(function (k) { stack.push(k); }); } return out; }
  function focusBranch(nodes, id) { assertAllowed(19); var keep = descendants(nodes, id); return { feature: 19, focus: id, visible: keep, dimmed: (nodes || []).map(function (n) { return n.id; }).filter(function (x) { return keep.indexOf(x) === -1; }) }; }
  function nodeTasks(nodes) { // 20 مهام/تقدم/ترقيم
    assertAllowed(20); var list = (nodes || []).map(function (n, i) { return { id: n.id, num: i + 1, task: !!n.task, done: !!n.done }; });
    var tasks = list.filter(function (x) { return x.task; });
    return { feature: 20, numbered: list, tasks: tasks.length, done: tasks.filter(function (x) { return x.done; }).length, progress: tasks.length ? tasks.filter(function (x) { return x.done; }).length / tasks.length : 0 };
  }
  function attachToNode(node, att) { // 21 صور/مرفقات/روابط
    assertAllowed(21); if (!att || ['image', 'file', 'link'].indexOf(att.kind) === -1) throw new Error('attachment kind image|file|link');
    if (att.kind === 'link' && !/^https?:\/\//.test(att.url || '')) throw new Error('link must be http(s)');
    var n = Object.assign({}, node); n.attachments = (n.attachments || []).concat([{ id: uid('att'), kind: att.kind, url: att.url || '', name: att.name || att.url || '' }]); return n;
  }
  function bulkEdit(nodes, ids, patch) { // 22 تحديد متعدد وتحرير جماعي
    assertAllowed(22); var allowed = ['color', 'shape', 'done', 'task', 'collapsed']; var clean = {};
    Object.keys(patch || {}).forEach(function (k) { if (allowed.indexOf(k) !== -1) clean[k] = patch[k]; });
    return (nodes || []).map(function (n) { return ids.indexOf(n.id) !== -1 ? Object.assign({}, n, clean) : n; });
  }
  function mindBackup(maps) { assertAllowed(24); return { feature: 24, kind: 'apex-mind-backup', v: 1, at: new Date().toISOString(), maps: maps || [] }; }
  function mindRestore(bundle) { assertAllowed(24); if (!bundle || bundle.kind !== 'apex-mind-backup' || !Array.isArray(bundle.maps)) throw new Error('invalid mind backup'); return bundle.maps; }
  function readOnlyGuard(readOnly, action) { assertAllowed(24); if (readOnly && action !== 'view') throw new Error('read-only mode: ' + action + ' blocked'); return true; }

  /* ===== ملاحظات 28-29,31-34 ===== */
  function linkGraph(notes) { // 28 روابط عكسية + رسم روابط
    assertAllowed(28); var byTitle = {}; (notes || []).forEach(function (n) { byTitle[normAr(n.title)] = n.id; });
    var edges = [], backlinks = {};
    (notes || []).forEach(function (n) { var m, re = /\[\[([^\]|]+)/g; while ((m = re.exec(n.body || ''))) { var t = byTitle[normAr(m[1])]; if (t && t !== n.id) { edges.push({ from: n.id, to: t }); (backlinks[t] = backlinks[t] || []).push(n.id); } } });
    return { feature: 28, edges: edges, backlinks: backlinks, orphans: (notes || []).filter(function (n) { return !edges.some(function (e) { return e.from === n.id || e.to === n.id; }); }).map(function (n) { return n.id; }) };
  }
  function sourceAnchor(note, anchor) { // 29 مراسي مصدر
    assertAllowed(29); if (!anchor || ['page', 'structure', 'card', 'node', 'file'].indexOf(anchor.kind) === -1) throw new Error('anchor kind page|structure|card|node|file');
    return Object.assign({}, note, { anchor: { kind: anchor.kind, ref: String(anchor.ref || ''), label: String(anchor.label || anchor.ref || '') } });
  }
  var NOTE_TEMPLATES = { // 31 قوالب طبية
    'محاضرة': '# {{title}}\n## أهداف\n- \n## ملخص\n\n## نقاط امتحان\n- ',
    'عضلة': '# {{title}}\n- المنشأ: \n- الإدخال: \n- العصب: \n- الفعل: ',
    'حالة': '# {{title}}\n## الشكوى\n\n## الفحص\n\n## التشخيص التفريقي\n- ',
    'مصطلحات': '# {{title}}\n| English | عربي |\n|---|---|\n|  |  |'
  };
  function noteFromTemplate(name, title) { assertAllowed(31); var t = NOTE_TEMPLATES[name]; if (!t) throw new Error('unknown template'); return { id: uid('note'), title: title || name, body: t.replace('{{title}}', title || name), folder: 'عام', archived: false, trashed: false, at: now() }; }
  function noteOrganize(notes, id, op, folder) { // 31 مجلدات/سلة/أرشفة
    assertAllowed(31);
    return (notes || []).map(function (n) { if (n.id !== id) return n; var c = Object.assign({}, n);
      if (op === 'folder') c.folder = folder || 'عام'; else if (op === 'archive') c.archived = true; else if (op === 'unarchive') c.archived = false;
      else if (op === 'trash') c.trashed = true; else if (op === 'restore') c.trashed = false; else throw new Error('bad op'); return c; });
  }
  function richBlock(kind, data) { // 32 محرر أغنى: مهام/جدول/صورة (Markdown)
    assertAllowed(32); data = data || {};
    if (kind === 'task') return '- [' + (data.done ? 'x' : ' ') + '] ' + (data.text || '');
    if (kind === 'image') return '![' + (data.alt || '') + '](' + (data.src || '') + ')';
    if (kind === 'table') { var rows = data.rows || []; if (!rows.length) throw new Error('table needs rows'); return rows.map(function (r, i) { return '| ' + r.join(' | ') + ' |' + (i === 0 ? '\n|' + r.map(function () { return '---'; }).join('|') + '|' : ''); }).join('\n'); }
    throw new Error('block kind task|table|image');
  }
  var PAPER_TEMPLATES = ['blank', 'lined', 'grid', 'dots', 'anatomy-sketch'];
  function penNotebook(name, paper) { assertAllowed(33); if (PAPER_TEMPLATES.indexOf(paper) === -1) throw new Error('unknown paper'); return { feature: 33, id: uid('pen'), name: name || 'دفتر قلم', paper: paper, strokes: [], shapes: [] }; }
  function pointInPolygon(pt, poly) { var inside = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) inside = !inside; } return inside; }
  function lassoSelect(strokes, poly) { assertAllowed(33); return (strokes || []).filter(function (s) { return (s.points || []).some(function (p) { return pointInPolygon(p, poly); }); }).map(function (s) { return s.id; }); }
  function snapShape(points) { // 33 أشكال: تصنيف تقريبي خط/مستطيل/دائرة من النقاط
    assertAllowed(33); if (!points || points.length < 2) throw new Error('need points');
    var xs = points.map(function (p) { return p[0]; }), ys = points.map(function (p) { return p[1]; });
    var w = Math.max.apply(null, xs) - Math.min.apply(null, xs), h = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    var closed = dist3(points[0].concat(0), points[points.length - 1].concat(0)) < 0.25 * Math.max(w, h, 1);
    return { feature: 33, shape: !closed ? 'line' : (Math.abs(w - h) < 0.2 * Math.max(w, h) ? 'circle' : 'rect'), box: { x: Math.min.apply(null, xs), y: Math.min.apply(null, ys), w: w, h: h } };
  }
  function obsidianBundle(notes) { // 34 حزمة Markdown متوافقة Obsidian بمصادر
    assertAllowed(34);
    return (notes || []).filter(function (n) { return !n.trashed; }).map(function (n) {
      var fm = '---\ntitle: "' + String(n.title || '').replace(/"/g, "'") + '"\nfolder: ' + (n.folder || 'عام') + (n.anchor ? '\nsource: ' + n.anchor.kind + ':' + n.anchor.ref : '') + '\n---\n';
      return { path: (n.folder || 'عام') + '/' + String(n.title || n.id).replace(/[\\/:*?"<>|]/g, '-') + '.md', content: fm + (n.body || '') };
    });
  }

  /* ===== بطاقات 40-46 ===== */
  function fsrsCalibrate(reviews, weights) { // 40 معايرة على الجهاز بعد 400 — بحث شبكي على مضاعف احتفاظ، صادق: ليست محسّن FSRS الكامل
    assertAllowed(40); reviews = reviews || [];
    if (reviews.length < 400) return { feature: 40, ready: false, have: reviews.length, need: 400, note: 'لا معايرة قبل 400 مراجعة — الأوزان الحالية تبقى' };
    var best = null;
    [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15].forEach(function (m) {
      var loss = 0; reviews.forEach(function (r) { var p = clamp((r.predicted || 0.9) * m, 0.01, 0.99); var y = r.recalled ? 1 : 0; loss += -(y * Math.log(p) + (1 - y) * Math.log(1 - p)); });
      if (!best || loss < best.loss) best = { multiplier: m, loss: loss / reviews.length };
    });
    return { feature: 40, ready: true, have: reviews.length, retentionMultiplier: best.multiplier, logLoss: best.loss, weights: weights || null, note: 'معايرة احتفاظ على الجهاز؛ أوزان FSRS الأساسية لا تُستبدل تلقائيًا' };
  }
  function deckSettings(deck, patch) { // 41 إعدادات وحدود لكل مجموعة
    assertAllowed(41); var s = Object.assign({ newPerDay: 20, reviewsPerDay: 200, retention: 0.9 }, (deck && deck.settings) || {}, patch || {});
    s.newPerDay = clamp(Math.round(s.newPerDay), 0, 500); s.reviewsPerDay = clamp(Math.round(s.reviewsPerDay), 0, 2000); s.retention = clamp(s.retention, 0.7, 0.99);
    return Object.assign({}, deck, { settings: s });
  }
  function applyDeckLimits(cards, settings, doneToday) {
    assertAllowed(41); doneToday = doneToday || { new: 0, reviews: 0 };
    var news = cards.filter(function (c) { return c.state === 'new'; }).slice(0, Math.max(0, settings.newPerDay - doneToday.new));
    var revs = cards.filter(function (c) { return c.state !== 'new' && c.due <= now(); }).slice(0, Math.max(0, settings.reviewsPerDay - doneToday.reviews));
    return news.concat(revs);
  }
  function customStudy(cards, filter) { // 42 دراسة مخصصة قبل الامتحان
    assertAllowed(42); filter = filter || {};
    return (cards || []).filter(function (c) {
      if (filter.tag && (c.tags || []).indexOf(filter.tag) === -1) return false;
      if (filter.deck && c.deck !== filter.deck) return false;
      if (filter.onlyDue && !(c.due <= now())) return false;
      if (filter.onlyLapses && !(c.lapses > 0)) return false;
      if (filter.aheadDays != null && !(c.due <= now() + filter.aheadDays * 864e5)) return false;
      return true;
    }).slice(0, filter.limit || 100);
  }
  function audioCard(front, audioRef) { assertAllowed(43); if (!audioRef) throw new Error('audio required'); return { feature: 43, id: uid('card'), type: 'audio', front: String(front || 'استمع وأجب'), audio: audioRef, back: '' }; }
  function apkgKind(entryNames) { // 44 قراءة apkg الحديث: كشف collection.anki21b والصوت من أسماء مداخل ZIP
    assertAllowed(44); var names = entryNames || [];
    var modern = names.indexOf('collection.anki21b') !== -1, legacy = names.indexOf('collection.anki2') !== -1 || names.indexOf('collection.anki21') !== -1;
    var media = names.filter(function (n) { return /\.(mp3|ogg|wav|m4a|png|jpg|jpeg|gif|webp)$/i.test(n) || /^\d+$/.test(n); });
    return { feature: 44, modern: modern, legacy: legacy, supported: modern || legacy, mediaEntries: media.length, note: modern ? 'anki21b: يُفك zstd/protobuf في مسار الاستيراد' : (legacy ? 'صيغة قديمة مدعومة' : 'ليس apkg معروفًا') };
  }
  function zipEntryNames(bytes) { // قراءة أسماء ZIP من الترويسات المحلية بلا مكتبة
    var names = [], i = 0, dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    while (i + 30 <= bytes.length && dv.getUint32(i, true) === 0x04034b50) {
      var nlen = dv.getUint16(i + 26, true), elen = dv.getUint16(i + 28, true), csize = dv.getUint32(i + 18, true);
      var name = ''; for (var j = 0; j < nlen; j++) name += String.fromCharCode(bytes[i + 30 + j]);
      names.push(name); if (csize === 0xffffffff) break; i += 30 + nlen + elen + csize;
    } return names;
  }
  function autoBackupDue(lastAt, intervalH, at) { assertAllowed(45); return !lastAt || ((at || now()) - lastAt) >= (intervalH || 24) * 36e5; }
  function cardsBackup(cards) { assertAllowed(45); return { feature: 45, kind: 'apex-cards-backup', v: 1, at: new Date().toISOString(), count: (cards || []).length, cards: cards || [] }; }
  function cardsFromHighlight(text, source) { // 46 توليد من التظليل
    assertAllowed(46); var t = String(text || '').trim(); if (t.length < 8) throw new Error('highlight too short');
    var cloze = t.replace(/([A-Za-z][A-Za-z-]{3,})/, '{{c1::$1}}');
    return [{ id: uid('card'), type: 'cloze', front: cloze, back: t, source: source || null }];
  }
  function cardsFromMind(nodes) { // 46 توليد من الخرائط: عقدة -> سؤال عن أبنائها
    assertAllowed(46); var byParent = {}; (nodes || []).forEach(function (n) { if (n.parent) (byParent[n.parent] = byParent[n.parent] || []).push(n); });
    return (nodes || []).filter(function (n) { return byParent[n.id]; }).map(function (n) { return { id: uid('card'), type: 'basic', front: 'ما فروع «' + n.text + '»؟', back: byParent[n.id].map(function (k) { return k.text; }).join('، '), source: { kind: 'node', ref: n.id } }; });
  }

  /* ===== مشغلات 50-58 ===== */
  function audioPlayerState(track) { assertAllowed(50); return { feature: 50, kind: 'audio', title: (track && track.title) || '', src: (track && track.src) || '', rate: 1, loop: false, pos: 0, bookmarks: [] }; }
  function audioControl(st, op, val) { assertAllowed(50); var s = Object.assign({}, st);
    if (op === 'rate') s.rate = clamp(val, 0.5, 2); else if (op === 'seek') s.pos = Math.max(0, val); else if (op === 'loop') s.loop = !!val;
    else if (op === 'bookmark') s.bookmarks = s.bookmarks.concat([{ at: s.pos, label: val || '' }]); else throw new Error('bad audio op'); return s; }
  function imageView(op, st, val) { assertAllowed(51); var s = Object.assign({ zoom: 1, rotate: 0, panX: 0, panY: 0, fullscreen: false }, st || {});
    if (op === 'zoom') s.zoom = clamp(s.zoom * val, 0.25, 8); else if (op === 'rotate') s.rotate = (s.rotate + 90) % 360;
    else if (op === 'pan') { s.panX += val[0]; s.panY += val[1]; } else if (op === 'fullscreen') s.fullscreen = !!val; else if (op === 'reset') s = { zoom: 1, rotate: 0, panX: 0, panY: 0, fullscreen: s.fullscreen };
    else throw new Error('bad image op'); s.transform = 'translate(' + s.panX + 'px,' + s.panY + 'px) scale(' + s.zoom + ') rotate(' + s.rotate + 'deg)'; return s; }
  function textSearch(text, query) { // 52 TXT/DOCX بحث وتظليل
    assertAllowed(52); var out = [], q = normAr(query); if (!q) return out;
    String(text || '').split('\n').forEach(function (line, i) { if (normAr(line).indexOf(q) !== -1) out.push({ line: i + 1, text: line, highlight: line.replace(new RegExp('(' + String(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>') }); });
    return out;
  }
  function offlineMediaList(items) { assertAllowed(53); return (items || []).map(function (m) { return { id: m.id, title: m.title || '', kind: m.kind || 'file', cached: !!m.cached, bytes: m.bytes || 0, action: m.cached ? 'تشغيل أوفلاين' : 'تحميل عند الطلب' }; }); }
  function ocrGate(opts) { // 54 OCR عربي عند الطلب بلا CDN دائم
    assertAllowed(54); opts = opts || {};
    if (opts.dataSaver) return { feature: 54, allowed: false, reason: 'وضع توفير البيانات يمنع تحميل محرك OCR' };
    if (!opts.userRequested) return { feature: 54, allowed: false, reason: 'OCR عند الطلب فقط — لا تحميل خلفي' };
    return { feature: 54, allowed: true, load: 'on-demand', cacheAfterFirst: true, lang: 'ara+eng', note: 'يُحمَّل مرة عند أول طلب ثم يعمل من الكاش' };
  }
  function parseSubtitles(text) { // 55 نظام ترجمة واحد SRT/VTT
    assertAllowed(55); var cues = [], blocks = String(text || '').replace(/\r/g, '').split(/\n\n+/);
    blocks.forEach(function (b) { var m = b.match(/(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3})/); if (!m) return;
      var toSec = function (t) { var p = t.replace(',', '.').split(':'); return (+p[0]) * 3600 + (+p[1]) * 60 + (+p[2]); };
      cues.push({ start: toSec(m[1]), end: toSec(m[2]), text: b.split('\n').filter(function (l) { return l.indexOf('-->') === -1 && !/^\d+$/.test(l.trim()) && l.trim() !== 'WEBVTT'; }).join(' ').trim() }); });
    return cues.sort(function (a, b) { return a.start - b.start; });
  }
  function cueAt(cues, t) { assertAllowed(55); return (cues || []).filter(function (c) { return t >= c.start && t <= c.end; })[0] || null; }
  function pdfNav(outline, links) { // 56 روابط داخلية + فهرس
    assertAllowed(56);
    var flat = []; (function walk(items, depth) { (items || []).forEach(function (it) { flat.push({ title: it.title, page: it.page, depth: depth }); walk(it.children, depth + 1); }); })(outline, 0);
    return { feature: 56, toc: flat, links: (links || []).filter(function (l) { return l.page != null; }).map(function (l) { return { fromPage: l.fromPage, toPage: l.page, label: l.label || '' }; }) };
  }
  function resumeSave(fileId, pos) { assertAllowed(57); var all = store.get('resume', {}); all[fileId] = { pos: pos, at: now() }; store.set('resume', all); return all[fileId]; }
  function resumeGet(fileId) { assertAllowed(57); return store.get('resume', {})[fileId] || null; }
  function highlightToCard(hl) { // 58 تظليل PDF -> بطاقة/سؤال برابط راجع
    assertAllowed(58); if (!hl || !hl.text) throw new Error('highlight text required');
    return { id: uid('card'), type: 'basic', front: 'اشرح: «' + hl.text.slice(0, 120) + '»', back: hl.text, source: { kind: 'page', ref: (hl.fileId || '') + '#p' + (hl.page || 1), label: 'صفحة ' + (hl.page || 1) }, backlink: 'apex://file/' + (hl.fileId || '') + '?page=' + (hl.page || 1) };
  }

  /* ===== PPT 61,64-66 ===== */
  function luminance(hex) { var c = hex.replace('#', ''); var rgb = [0, 2, 4].map(function (i) { var v = parseInt(c.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]; }
  function contrast(a, b) { var l1 = luminance(a), l2 = luminance(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  function slideTextColor(imageAvgHex) { // 61 لون نص متميز ثابت بلا بهتان: أبيض/أسود + ظل، تباين ≥4.5
    assertAllowed(61); var cands = ['#ffffff', '#111111', '#ffe45e', '#7df9ff'].map(function (c) { return { color: c, ratio: contrast(c, imageAvgHex) }; }).sort(function (a, b) { return b.ratio - a.ratio; });
    var pick = cands[0]; return { feature: 61, color: pick.color, ratio: Math.round(pick.ratio * 100) / 100, passes: pick.ratio >= 4.5, shadow: pick.color === '#111111' ? '0 1px 2px rgba(255,255,255,.85)' : '0 2px 6px rgba(0,0,0,.9)', scrim: pick.ratio < 4.5 ? 'rgba(0,0,0,.55)' : 'transparent' };
  }
  function medicalImageLibrary(items) { // 64 مكتبة محلية — تسجيل ما يملكه فارس فقط، لا صور مخترعة
    assertAllowed(64); return (items || []).filter(function (i) { return i && i.src; }).map(function (i) { return { id: i.id || uid('img'), title: i.title || '', topic: i.topic || 'عام', src: i.src, license: i.license || 'غير مذكورة — تحقق قبل النشر' }; }); }
  function mergeDecks(a, b) { // 65 دمج ملفي محاضرة بترتيب المصدر
    assertAllowed(65); var slides = [].concat((a && a.slides) || [], (b && b.slides) || []).map(function (s, i) { return Object.assign({}, s, { order: i + 1, from: i < ((a && a.slides) || []).length ? (a.title || 'الأول') : (b.title || 'الثاني') }); });
    return { feature: 65, title: ((a && a.title) || '') + ' + ' + ((b && b.title) || ''), slides: slides };
  }
  function printDeckHtml(deck) { // 66 تصدير PDF بجودة طباعة عبر طباعة المتصفح
    assertAllowed(66);
    return '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>@page{size:A4 landscape;margin:10mm}section{page-break-after:always;font-family:sans-serif}img{max-width:100%}</style></head><body>' +
      ((deck && deck.slides) || []).map(function (s) { return '<section><h2>' + esc(s.title || '') + '</h2>' + (s.image ? '<img src="' + esc(s.image) + '">' : '') + '<p>' + esc(s.text || '') + '</p></section>'; }).join('') + '</body></html>';
  }

  /* ===== دراسة 68,71-76 (67/69/70 مستبعدة) ===== */
  function osceStation(st) { assertAllowed(68); if (!st || !st.title) throw new Error('station title required');
    return { feature: 68, id: st.id || uid('osce'), title: st.title, minutes: st.minutes || 5, image: st.image || null, tasks: st.tasks || [], checklist: (st.checklist || []).map(function (c) { return { item: c, done: false }; }) }; }
  function osceScore(station) { assertAllowed(68); var c = station.checklist || []; return { done: c.filter(function (x) { return x.done; }).length, total: c.length, pct: c.length ? Math.round(100 * c.filter(function (x) { return x.done; }).length / c.length) : 0 }; }
  function pomodoro(lesson, focusMin, breakMin) { assertAllowed(71); return { feature: 71, lesson: lesson || '', focusMin: focusMin || 25, breakMin: breakMin || 5, phase: 'focus', cycles: 0, startedAt: now() }; }
  function pomodoroNext(p) { assertAllowed(71); var n = Object.assign({}, p); if (p.phase === 'focus') { n.phase = 'break'; n.cycles = p.cycles + 1; } else n.phase = 'focus'; n.startedAt = now(); return n; }
  function examPlan(examDate, topics, today) { // 72 عد تنازلي + خطة مراجعة عكسية
    assertAllowed(72); var t0 = today ? new Date(today) : new Date(); var ex = new Date(examDate);
    var days = Math.ceil((ex - t0) / 864e5); if (days < 0) throw new Error('exam date passed');
    var list = (topics || []).slice(); var plan = [];
    for (var d = days; d >= 1; d--) { var date = new Date(ex.getTime() - d * 864e5); plan.push({ date: date.toISOString().slice(0, 10), daysBefore: d, topic: list.length ? list[(days - d) % list.length] : 'مراجعة عامة', kind: d === 1 ? 'مراجعة أخيرة خفيفة' : 'مذاكرة + أسئلة' }); }
    return { feature: 72, daysLeft: days, plan: plan };
  }
  function errorAnalysis(attempts) { // 73 تحليل أخطاء حسب الموضوع
    assertAllowed(73); var by = {};
    (attempts || []).forEach(function (a) { var k = a.topic || 'عام'; by[k] = by[k] || { topic: k, total: 0, wrong: 0 }; by[k].total++; if (!a.correct) by[k].wrong++; });
    return Object.values(by).map(function (x) { return Object.assign(x, { errorRate: x.total ? x.wrong / x.total : 0 }); }).sort(function (a, b) { return b.errorRate - a.errorRate; });
  }
  function dailyQuickTest(cards, n) { assertAllowed(74); return (cards || []).filter(function (c) { return c.due <= now(); }).sort(function (a, b) { return a.due - b.due; }).slice(0, n || 10); }
  var TERMS = [ // 75 مصطلحات أساسية مسكلو (معروفة عامة) + نطق عبر speechSynthesis عند الطلب
    { en: 'femur', ar: 'عظم الفخذ' }, { en: 'tibia', ar: 'الظنبوب' }, { en: 'fibula', ar: 'الشظية' }, { en: 'patella', ar: 'الرضفة' },
    { en: 'humerus', ar: 'عظم العضد' }, { en: 'radius', ar: 'الكعبرة' }, { en: 'ulna', ar: 'الزند' }, { en: 'scapula', ar: 'لوح الكتف' },
    { en: 'clavicle', ar: 'الترقوة' }, { en: 'pelvis', ar: 'الحوض' }, { en: 'cartilage', ar: 'غضروف' }, { en: 'ligament', ar: 'رباط' },
    { en: 'tendon', ar: 'وتر' }, { en: 'joint', ar: 'مفصل' }, { en: 'muscle', ar: 'عضلة' }, { en: 'nerve', ar: 'عصب' }
  ];
  function termSearch(q) { assertAllowed(75); var n = normAr(q); return TERMS.filter(function (t) { return !n || normAr(t.en).indexOf(n) !== -1 || normAr(t.ar).indexOf(n) !== -1; }); }
  function speakTerm(term) { assertAllowed(75); return { feature: 75, text: term.en, lang: 'en-US', via: 'speechSynthesis', note: 'النطق صوت الجهاز، يعمل أوفلاين إن توفر' }; }
  function runChallenge(questions, answers) { // 76 تحدي RUN بأسئلة مسكلو — الأسئلة من بطاقات فارس لا مخترعة
    assertAllowed(76); var qs = questions || []; var correct = qs.filter(function (q, i) { return answers && answers[i] === q.answer; }).length;
    return { feature: 76, total: qs.length, correct: correct, score: qs.length ? Math.round(100 * correct / qs.length) : 0, boost: correct * 10 };
  }

  /* ===== زولاي 77-84 ===== */
  var MAILBOX_LIMIT = 20 * 1024 * 1024;
  function mailboxCheck(bytes, limit) { assertAllowed(77); var lim = limit || MAILBOX_LIMIT; return { feature: 77, bytes: bytes, limit: lim, ok: bytes <= lim, label: 'الحد ' + Math.round(lim / 1048576) + 'MB — ملفك ' + (bytes / 1048576).toFixed(1) + 'MB', pct: Math.round(100 * bytes / lim) }; }
  function mediaCard(m) { assertAllowed(78); return { feature: 78, id: m.id || uid('media'), title: m.title || 'ملف', kind: m.kind || 'file', bytes: m.bytes || 0, state: m.cached ? 'محفوظ أوفلاين' : 'للتحميل', action: m.cached ? 'فتح' : 'تحميل' }; }
  function voiceSession(state, event) { // 79 محادثة صوتية: آلة حالات — الميكروفون/الخادم على الجهاز (partial)
    assertAllowed(79); var trans = { idle: { start: 'listening' }, listening: { stop: 'thinking', error: 'idle' }, thinking: { reply: 'speaking', error: 'idle' }, speaking: { done: 'listening', stop: 'idle' } };
    var next = trans[state] && trans[state][event]; if (!next) throw new Error('bad voice transition ' + state + '/' + event);
    return { feature: 79, state: next, needs: 'إذن ميكروفون + مسار زولاي على الجهاز' };
  }
  function mediaRequest(kind, prompt) { assertAllowed(80); if (['video', 'image', 'audio'].indexOf(kind) === -1) throw new Error('kind video|image|audio');
    return { feature: 80, kind: kind, prompt: String(prompt || ''), deliverInside: 'APEX', status: 'يُرسل لزولاي ويظهر داخل التطبيق عند وصوله' }; }
  function geminiKeyCheck(key) { // 81 فحص شكل فقط — الاختبار الحقيقي على جهاز فارس بمفتاحه المحلي
    assertAllowed(81); var k = String(key || '').trim();
    return { feature: 81, shapeOk: k.length >= 20 && !/\s/.test(k), stored: 'local-only', note: 'لا يُرسل المفتاح لأي خادم؛ زر «اختبر المفتاح» على الجهاز هو الحكم' }; }
  function dailyReport(activity) { // 82 تقرير يومي من نشاط الدراسة
    assertAllowed(82); activity = activity || {};
    var lines = ['تقرير اليوم — APEX 27', 'بطاقات راجعتها: ' + (activity.reviews || 0), 'دروس فتحتها: ' + (activity.lessons || 0), 'دقائق تركيز: ' + (activity.focusMin || 0), 'أسئلة حللتها: ' + (activity.questions || 0) + ' (صح ' + (activity.correct || 0) + ')'];
    if (activity.weakTopic) lines.push('أضعف موضوع: ' + activity.weakTopic);
    return { feature: 82, text: lines.join('\n') };
  }
  function examFromLecture(text, n) { // 83 توليد امتحان استخراجي من نص المحاضرة — لا حقائق مخترعة
    assertAllowed(83); var sents = String(text || '').split(/(?<=[.!؟])\s+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 30; });
    return sents.slice(0, n || 10).map(function (s, i) { var term = (s.match(/[A-Za-z][A-Za-z-]{3,}/) || ['المصطلح'])[0];
      return { id: uid('q'), n: i + 1, question: 'أكمل/اشرح من المحاضرة: ' + s.replace(term, '____'), answer: term, sourceSentence: s }; });
  }
  function lectureSummary(transcript) { // 84 تلخيص محاضرة صوتية (من تفريغها) لنقاط وبطاقات
    assertAllowed(84); var sents = String(transcript || '').split(/(?<=[.!؟])\s+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 25; });
    var scored = sents.map(function (s) { return { s: s, score: (s.match(/[A-Za-z]{4,}/g) || []).length + (/\d/.test(s) ? 2 : 0) }; }).sort(function (a, b) { return b.score - a.score; });
    var points = scored.slice(0, 8).map(function (x) { return x.s; });
    return { feature: 84, points: points, cards: points.map(function (p) { return { id: uid('card'), type: 'basic', front: 'ما أهمية: ' + p.slice(0, 80) + '…؟', back: p }; }), note: 'استخراجي من التفريغ — راجعه قبل الاعتماد' };
  }

  /* ===== أداء 85-92 ===== */
  function updateSize(changedFiles) { assertAllowed(85); var gz = (changedFiles || []).reduce(function (s, f) { return s + (f.gz || Math.round((f.bytes || 0) * 0.3)); }, 0);
    return { feature: 85, gzBytes: gz, gzMB: Math.round(gz / 10485.76) / 100, light: gz <= 0.2 * 1048576, note: gz <= 0.2 * 1048576 ? 'تحديث خفيف' : 'أثقل من هدف 0.2MB — راجع الملفات' }; }
  function meshoptCheck(glbHeaderText) { assertAllowed(86); var has = /EXT_meshopt_compression/.test(String(glbHeaderText || ''));
    return { feature: 86, meshopt: has, note: has ? 'مضغوط meshopt' : 'غير مضغوط — الضغط الأعمق خطوة بناء على الحزم، لا على الهاتف' }; }
  function buildSearchIndex(docs) { // 87 بحث عربي خفيف بفهرس محلي (بديل FlexSearch بلا تحميل)
    assertAllowed(87); var idx = {};
    (docs || []).forEach(function (d) { normAr(d.title + ' ' + (d.body || '')).split(/\s+/).forEach(function (w) { w = w.replace(/^ال/, ''); if (w.length > 1) (idx[w] = idx[w] || {})[d.id] = 1; }); });
    return { feature: 87, index: idx, docs: docs || [] };
  }
  function searchIndex(built, query) { assertAllowed(87); var words = normAr(query).split(/\s+/).filter(Boolean); if (!words.length) return [];
    var scores = {}; words.forEach(function (w) { Object.keys(built.index).forEach(function (k) { if (k.indexOf(w) === 0) Object.keys(built.index[k]).forEach(function (id) { scores[id] = (scores[id] || 0) + 1; }); }); });
    return built.docs.filter(function (d) { return scores[d.id]; }).sort(function (a, b) { return scores[b.id] - scores[a.id]; }); }
  function fpsMeter(frames) { // 88 FPS من طوابع إطارات
    assertAllowed(88); if (!frames || frames.length < 2) return { feature: 88, fps: 0, jank: 0 };
    var span = (frames[frames.length - 1] - frames[0]) / 1000; var fps = span ? (frames.length - 1) / span : 0;
    var jank = 0; for (var i = 1; i < frames.length; i++) if (frames[i] - frames[i - 1] > 50) jank++;
    return { feature: 88, fps: Math.round(fps * 10) / 10, jankFrames: jank, verdict: fps >= 50 ? 'سلس' : fps >= 30 ? 'مقبول' : 'لاغ — يحتاج تخفيف' };
  }
  function dataSaverGuard(enabled, action) { assertAllowed(89); var bg = ['background-download', 'prefetch', 'auto-update-media', 'ocr-load'];
    if (enabled && bg.indexOf(action) !== -1) return { feature: 89, allowed: false, reason: 'توفير البيانات الصارم: لا تحميل خلفي' };
    return { feature: 89, allowed: true }; }
  function fullBackup(parts) { assertAllowed(90); parts = parts || {};
    return { feature: 90, kind: 'apex-full-backup', v: 1, at: new Date().toISOString(), sections: Object.keys(parts), data: parts }; }
  function fullRestore(bundle) { assertAllowed(90); if (!bundle || bundle.kind !== 'apex-full-backup' || !bundle.data) throw new Error('invalid full backup — لم يُمس شيء');
    return { sections: Object.keys(bundle.data), data: bundle.data, safe: true, note: 'تحقق قبل الكتابة؛ الاستعادة لا تمسح ما لم يشمله النسخ' }; }
  function syncDecision(choice) { assertAllowed(91); // 91 بقرار فارس — تسجيل فقط
    if (['manual-file', 'cloud', 'none'].indexOf(choice) === -1) return { feature: 91, status: 'waiting-fariss', options: ['manual-file', 'cloud', 'none'], note: 'المزامنة لا تُفعَّل بلا قرار فارس' };
    return { feature: 91, status: 'decided', choice: choice }; }
  function twoTapResolver(items, query) { // 92 فتح ≤2 ضغطة: بحث فوري يعيد هدفًا مباشرًا
    assertAllowed(92); var q = normAr(query);
    return (items || []).filter(function (i) { return normAr(i.title).indexOf(q) !== -1; }).slice(0, 8).map(function (i) { return { title: i.title, href: i.href, taps: 1 }; }); }

  /* ===== تصميم 93-100 — دفعة واحدة في نشرة واحدة (شرط فارس) ===== */
  var DESIGN_BATCH = { features: [93, 94, 95, 96, 97, 98, 99, 100], rule: 'برومبت التصميم دفعة واحدة في نشرة واحدة — لا تقسيم' };
  function buttonPrefs(player, patch) { // 93 إخفاء/ترتيب/تثبيت/إعادة
    assertAllowed(93); var all = store.get('buttons', {}); var cur = all[player] || { hidden: [], order: [], pinned: [] };
    if (patch === 'reset') cur = { hidden: [], order: [], pinned: [] }; else if (patch) cur = Object.assign({}, cur, patch);
    all[player] = cur; store.set('buttons', all); return cur; }
  function applyButtonPrefs(buttons, prefs) { assertAllowed(93); prefs = prefs || { hidden: [], order: [], pinned: [] };
    var vis = (buttons || []).filter(function (b) { return prefs.hidden.indexOf(b.id) === -1; });
    vis.sort(function (a, b) { var pa = prefs.pinned.indexOf(a.id) !== -1 ? 0 : 1, pb = prefs.pinned.indexOf(b.id) !== -1 ? 0 : 1; if (pa !== pb) return pa - pb;
      var oa = prefs.order.indexOf(a.id), ob = prefs.order.indexOf(b.id); return (oa === -1 ? 99 : oa) - (ob === -1 ? 99 : ob); }); return vis; }
  function focusMode(on) { assertAllowed(94); store.set('focus', !!on);
    if (typeof document !== 'undefined' && document.body) document.body.classList.toggle('apex-focus-mode', !!on);
    return { feature: 94, on: !!on, note: 'يخفي كل شيء إلا المحتوى؛ زر الخروج يبقى' }; }
  var ICONS = { // 95 أيقونات مرسومة SVG بلا إيموجي
    bone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 10a2.5 2.5 0 1 1 2-4l6 6a2.5 2.5 0 1 1 4 2 2.5 2.5 0 1 1-2 4l-6-6a2.5 2.5 0 1 1-4-2z"/></svg>',
    muscle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 20c-2-6 1-13 7-15 4-1 7 2 6 6-1 5-6 9-13 9z"/><path d="M6 20c3-5 7-9 12-11"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/></svg>',
    brain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 3 5c1 0 2-1 2-2V6c0-1 0-2 0-2zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-3 5c-1 0-2-1-2-2V6c0-1 0-2 0-2z"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="6" cy="19" r="2"/><path d="M7 6l3 4M17 7l-3 3M8 17l2-3"/></svg>'
  };
  function icon(name) { assertAllowed(95); return ICONS[name] || ''; }
  var IDENTITY = { // 96 هوية بلا قوالب AI بنفسجية: حبر/ورق/قمة
    name: 'APEX 27 — القمة', ink: '#14201c', paper: '#f7f3ea', accent: '#0e7c66', accent2: '#c8552e', dark: '#0d1512',
    rule: 'لا تدرجات بنفسجية؛ ألوان حبر وورق وقمة، تباين ≥4.5' };
  var FONTS = { heading: '"Noto Kufi Arabic","Cairo",sans-serif', body: '"Noto Naskh Arabic","Amiri",serif', note: 'خطوط نظام أولًا — لا تحميل خط يأكل البيانات إلا بطلب' }; // 97
  function devicePrefs(kind, patch) { assertAllowed(98); if (['phone', 'tablet'].indexOf(kind) === -1) throw new Error('phone|tablet');
    var all = store.get('devicePrefs', {}); all[kind] = Object.assign({ fontScale: 1, density: 'normal' }, all[kind] || {}, patch || {}); store.set('devicePrefs', all); return all[kind]; }
  function a11yAudit(elements) { // 99 تباين وأهداف لمس 44px
    assertAllowed(99); var issues = [];
    (elements || []).forEach(function (e) { if ((e.w || 44) < 44 || (e.h || 44) < 44) issues.push({ id: e.id, issue: 'هدف لمس أصغر من 44px' });
      if (e.fg && e.bg && contrast(e.fg, e.bg) < 4.5) issues.push({ id: e.id, issue: 'تباين ' + contrast(e.fg, e.bg).toFixed(2) + ' < 4.5' }); });
    return { feature: 99, checked: (elements || []).length, issues: issues, pass: issues.length === 0 }; }
  function decisionLog(entry) { // 100 سجل قرارات ونسخ داخل التطبيق
    assertAllowed(100); var log = store.get('decisions', []);
    if (entry) { log.push(Object.assign({ at: new Date().toISOString() }, entry)); store.set('decisions', log); }
    return log; }

  /* ===== سجل الميزات المنفذة في هذه النسخة ===== */
  var REGISTRY = {};
  [[8,'دبابيس منشأ/إدخال','core'],[9,'قياس مسافات وزوايا','core'],[10,'غوص مجهري مشتق موسوم','core'],[11,'استدعاء عضو 360 في القارئ','core'],
   [12,'ربط صورة سامح ببنيتها','core'],[18,'حدود تجميع خرائط','core'],[19,'تركيز فرع','core'],[20,'مهام وتقدم وترقيم عقد','core'],
   [21,'مرفقات وروابط عقدة','core'],[22,'تحديد متعدد وتحرير جماعي','core'],[24,'نسخ خرائط + قراءة فقط','core'],
   [28,'روابط عكسية ورسم روابط','core'],[29,'مراسي مصدر ملاحظة','core'],[31,'مجلدات وقوالب وسلة وأرشفة','core'],
   [32,'محرر مهام/جدول/صورة','core'],[33,'دفتر قلم ولاسو وأشكال','core'],[34,'حزمة Obsidian','core'],
   [40,'معايرة FSRS بعد 400','core'],[41,'إعدادات وحدود مجموعة','core'],[42,'دراسة مخصصة','core'],[43,'بطاقة صوت','core'],
   [44,'كشف apkg الحديث والصوت','partial'],[45,'نسخ بطاقات تلقائي','core'],[46,'بطاقات من تظليل وخرائط','core'],
   [50,'مشغل صوت حقيقي (حالة/تحكم)','core'],[51,'مشغل صور زوم/تدوير','core'],[52,'بحث TXT/DOCX وتظليل','core'],
   [53,'وسائط زولاي أوفلاين','core'],[54,'OCR عند الطلب','partial'],[55,'ترجمة موحدة SRT/VTT','core'],
   [56,'روابط PDF وفهرس','core'],[57,'استئناف من حيث وقفت','core'],[58,'تظليل PDF لبطاقة','core'],
   [61,'ألوان نص شرائح ثابتة','core'],[64,'مكتبة صور طبية محلية','core'],[65,'دمج ملفي محاضرة','core'],[66,'تصدير عرض للطباعة PDF','core'],
   [68,'OSCE محطات وقوائم','core'],[71,'بومودورو مربوط بدرس','ui'],[72,'عد امتحان وخطة عكسية','ui'],[73,'تحليل أخطاء بالموضوع','core'],
   [74,'اختبار يومي من المستحق','core'],[75,'مصطلحات EN/AR بنطق','ui'],[76,'تحدي RUN مسكلو','core'],
   [77,'حد حجم بريد قبل الإرسال','core'],[78,'بطاقات وسائطي','core'],[79,'محادثة صوتية (آلة حالات)','partial'],
   [80,'طلب وسائط داخل APEX','core'],[81,'فحص مفتاح Gemini محلي','partial'],[82,'تقرير يومي ذكي','ui'],
   [83,'امتحان من محاضرة','core'],[84,'تلخيص محاضرة صوتية','core'],[85,'حجم تحديث خفيف','core'],[86,'فحص meshopt','partial'],
   [87,'بحث عربي بفهرس محلي','core'],[88,'قياس FPS ولاغ','ui'],[89,'توفير بيانات صارم','ui'],[90,'نسخ شامل واستعادة آمنة','ui'],
   [91,'مزامنة بقرار فارس','waiting'],[92,'فتح ≤2 ضغطة','core'],[93,'تخصيص أزرار مشغل','core'],[94,'وضع تركيز','ui'],
   [95,'أيقونات SVG طبية','ui'],[96,'هوية بصرية بلا بنفسجي AI','ui'],[97,'خط عربي عناوين/نص','ui'],[98,'تفضيلات هاتف/تابلت','core'],
   [99,'تدقيق وصولية 44px/تباين','ui'],[100,'سجل قرارات ونسخ','ui']
  ].forEach(function (r) { REGISTRY[r[0]] = { n: r[0], ar: r[1], status: r[2] }; });
  function featureStatus(n) { if (isExcluded(n)) return { n: +n, status: 'excluded', ar: 'مستبعدة بقرار فارس — لا تنفيذ' }; return REGISTRY[n] || { n: +n, status: 'elsewhere', ar: 'عند فريق آخر/جارية سابقًا' }; }

  var api = { EXCLUDED: EXCLUDED, isExcluded: isExcluded, REGISTRY: REGISTRY, featureStatus: featureStatus, DESIGN_BATCH: DESIGN_BATCH,
    store: store, normAr: normAr, makePin: makePin, pinsForMuscle: pinsForMuscle, pinCompleteness: pinCompleteness, PIN_COLORS: PIN_COLORS,
    measure: measure, dist3: dist3, angle3: angle3, MICRO_UNITS: MICRO_UNITS, microUnit: microUnit, overlaySummon: overlaySummon, samehResolve: samehResolve,
    boundary: boundary, descendants: descendants, focusBranch: focusBranch, nodeTasks: nodeTasks, attachToNode: attachToNode, bulkEdit: bulkEdit,
    mindBackup: mindBackup, mindRestore: mindRestore, readOnlyGuard: readOnlyGuard, linkGraph: linkGraph, sourceAnchor: sourceAnchor,
    NOTE_TEMPLATES: NOTE_TEMPLATES, noteFromTemplate: noteFromTemplate, noteOrganize: noteOrganize, richBlock: richBlock,
    PAPER_TEMPLATES: PAPER_TEMPLATES, penNotebook: penNotebook, lassoSelect: lassoSelect, snapShape: snapShape, obsidianBundle: obsidianBundle,
    fsrsCalibrate: fsrsCalibrate, deckSettings: deckSettings, applyDeckLimits: applyDeckLimits, customStudy: customStudy, audioCard: audioCard,
    apkgKind: apkgKind, zipEntryNames: zipEntryNames, autoBackupDue: autoBackupDue, cardsBackup: cardsBackup,
    cardsFromHighlight: cardsFromHighlight, cardsFromMind: cardsFromMind, audioPlayerState: audioPlayerState, audioControl: audioControl,
    imageView: imageView, textSearch: textSearch, offlineMediaList: offlineMediaList, ocrGate: ocrGate, parseSubtitles: parseSubtitles,
    cueAt: cueAt, pdfNav: pdfNav, resumeSave: resumeSave, resumeGet: resumeGet, highlightToCard: highlightToCard,
    contrast: contrast, slideTextColor: slideTextColor, medicalImageLibrary: medicalImageLibrary, mergeDecks: mergeDecks, printDeckHtml: printDeckHtml,
    osceStation: osceStation, osceScore: osceScore, pomodoro: pomodoro, pomodoroNext: pomodoroNext, examPlan: examPlan,
    errorAnalysis: errorAnalysis, dailyQuickTest: dailyQuickTest, TERMS: TERMS, termSearch: termSearch, speakTerm: speakTerm, runChallenge: runChallenge,
    mailboxCheck: mailboxCheck, mediaCard: mediaCard, voiceSession: voiceSession, mediaRequest: mediaRequest, geminiKeyCheck: geminiKeyCheck,
    dailyReport: dailyReport, examFromLecture: examFromLecture, lectureSummary: lectureSummary, updateSize: updateSize, meshoptCheck: meshoptCheck,
    buildSearchIndex: buildSearchIndex, searchIndex: searchIndex, fpsMeter: fpsMeter, dataSaverGuard: dataSaverGuard,
    fullBackup: fullBackup, fullRestore: fullRestore, syncDecision: syncDecision, twoTapResolver: twoTapResolver,
    buttonPrefs: buttonPrefs, applyButtonPrefs: applyButtonPrefs, focusMode: focusMode, ICONS: ICONS, icon: icon,
    IDENTITY: IDENTITY, FONTS: FONTS, devicePrefs: devicePrefs, a11yAudit: a11yAudit, decisionLog: decisionLog };
  root.ApexFeatures100 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ===== مركز الواجهة (متصفح فقط) — زر صغير قابل للإخفاء، لا يزاحم المحتوى ===== */
  if (typeof document === 'undefined') return;
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function init() {
    if (document.getElementById('apex-f100-btn')) return;
    decisionLog({ decision: 'تنفيذ 97 ميزة عدا 67,69,70', version: 'features100-local' });
    var style = el('<style id="apex-f100-style">' +
      '#apex-f100-btn{position:fixed;inset-inline-end:10px;bottom:76px;z-index:9990;min-width:44px;min-height:44px;border-radius:999px;border:1px solid ' + IDENTITY.accent + ';background:' + IDENTITY.paper + ';color:' + IDENTITY.ink + ';font-family:' + FONTS.heading + ';padding:8px 14px;box-shadow:0 4px 16px rgba(0,0,0,.25)}' +
      '#apex-f100-panel{position:fixed;inset:0;z-index:9991;background:' + IDENTITY.paper + ';color:' + IDENTITY.ink + ';overflow:auto;padding:16px;font-family:' + FONTS.body + '}' +
      '#apex-f100-panel h2{font-family:' + FONTS.heading + '}#apex-f100-panel button{min-height:44px;min-width:44px;margin:4px;padding:8px 14px;border-radius:10px;border:1px solid ' + IDENTITY.accent + ';background:#fff;color:' + IDENTITY.ink + '}' +
      '#apex-f100-panel input,#apex-f100-panel select{min-height:44px;padding:8px;border-radius:8px;border:1px solid #999;width:100%;box-sizing:border-box}' +
      '.f100-card{background:#fff;border:1px solid #ddd;border-radius:12px;padding:12px;margin:10px 0}.f100-ic{width:22px;height:22px;display:inline-block;vertical-align:middle;color:' + IDENTITY.accent + '}' +
      'body.apex-focus-mode header,body.apex-focus-mode nav,body.apex-focus-mode .apex-floating{display:none!important}</style>');
    document.head.appendChild(style);
    var btn = el('<button id="apex-f100-btn" aria-label="مركز الميزات">الميزات</button>');
    if (store.get('hideBtn', false)) btn.style.display = 'none';
    btn.onclick = openPanel; document.body.appendChild(btn);
    function openPanel() {
      var old = document.getElementById('apex-f100-panel'); if (old) old.remove();
      var feats = Object.values(REGISTRY).map(function (f) { return '<div>' + f.n + '. ' + esc(f.ar) + ' — <b>' + esc(f.status) + '</b></div>'; }).join('');
      var p = el('<div id="apex-f100-panel" dir="rtl" role="dialog" aria-label="مركز ميزات APEX">' +
        '<button id="f100-close">إغلاق ✕</button><h2><span class="f100-ic">' + icon('bone') + '</span> مركز الميزات — 97 معتمدة (67,69,70 مستبعدة بقرارك)</h2>' +
        '<p>DEVICE UNVERIFIED — جرّب وقيّم. التصميم 93-100 دفعة واحدة في نشرة واحدة.</p>' +
        '<div class="f100-card"><h3>71 بومودورو</h3><input id="f100-lesson" placeholder="اسم الدرس"><button id="f100-pomo">ابدأ 25 دقيقة</button><span id="f100-pomo-out"></span></div>' +
        '<div class="f100-card"><h3>72 عدّ الامتحان</h3><input id="f100-exam" type="date"><input id="f100-topics" placeholder="مواضيع مفصولة بفاصلة"><button id="f100-plan">خطة عكسية</button><pre id="f100-plan-out"></pre></div>' +
        '<div class="f100-card"><h3>75 مصطلحات</h3><input id="f100-term" placeholder="ابحث femur / فخذ"><div id="f100-term-out"></div></div>' +
        '<div class="f100-card"><h3>82 تقرير يومي</h3><button id="f100-report">اعرض تقريري</button><pre id="f100-report-out"></pre></div>' +
        '<div class="f100-card"><h3>88/89/90/94/99 أدوات</h3><button id="f100-fps">قياس FPS</button><button id="f100-saver">توفير بيانات: تبديل</button>' +
        '<button id="f100-backup">نسخ شامل (تنزيل JSON)</button><button id="f100-focus">وضع تركيز</button><button id="f100-a11y">تدقيق وصولية الصفحة</button><pre id="f100-tools-out"></pre></div>' +
        '<div class="f100-card"><h3>100 سجل القرارات</h3><pre>' + esc(decisionLog().map(function (d) { return d.at.slice(0, 10) + ' — ' + (d.decision || ''); }).join('\n')) + '</pre>' +
        '<button id="f100-hide">إخفاء زر الميزات</button></div>' +
        '<div class="f100-card"><h3>كل الميزات المنفذة هنا</h3>' + feats + '<div><b>67, 69, 70 — مستبعدة نهائيًا بقرار فارس</b></div></div></div>');
      document.body.appendChild(p);
      var q = function (s) { return p.querySelector(s); };
      q('#f100-close').onclick = function () { p.remove(); };
      q('#f100-hide').onclick = function () { store.set('hideBtn', true); btn.style.display = 'none'; p.remove(); };
      q('#f100-pomo').onclick = function () { var s = pomodoro(q('#f100-lesson').value || 'درس'); store.set('pomodoro', s); q('#f100-pomo-out').textContent = 'بدأ تركيز ' + s.focusMin + 'د — ' + s.lesson; };
      q('#f100-plan').onclick = function () { try { var r = examPlan(q('#f100-exam').value, q('#f100-topics').value.split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean));
        q('#f100-plan-out').textContent = 'باقي ' + r.daysLeft + ' يوم\n' + r.plan.slice(0, 14).map(function (d) { return d.date + ' — ' + d.topic + ' (' + d.kind + ')'; }).join('\n'); } catch (e) { q('#f100-plan-out').textContent = e.message; } };
      q('#f100-term').oninput = function () { q('#f100-term-out').innerHTML = termSearch(q('#f100-term').value).map(function (t) { return '<div><b>' + esc(t.en) + '</b> — ' + esc(t.ar) + ' <button data-say="' + esc(t.en) + '">نطق</button></div>'; }).join('');
        p.querySelectorAll('[data-say]').forEach(function (b) { b.onclick = function () { try { var u = new SpeechSynthesisUtterance(b.dataset.say); u.lang = 'en-US'; speechSynthesis.speak(u); } catch (e) {} }; }); };
      q('#f100-report').onclick = function () { q('#f100-report-out').textContent = dailyReport(store.get('activity', {})).text; };
      q('#f100-saver').onclick = function () { var on = !store.get('dataSaver', false); store.set('dataSaver', on); q('#f100-tools-out').textContent = 'توفير البيانات: ' + (on ? 'مفعّل — لا تحميل خلفي' : 'مطفأ'); };
      q('#f100-focus').onclick = function () { var on = !store.get('focus', false); focusMode(on); if (on) p.remove(); };
      q('#f100-backup').onclick = function () { var b = fullBackup({ features100: store.get('decisions', []), resume: store.get('resume', {}), buttons: store.get('buttons', {}) });
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' })); a.download = 'apex-full-backup.json'; a.click(); };
      q('#f100-a11y').onclick = function () { var els = Array.prototype.slice.call(document.querySelectorAll('button')).slice(0, 200).map(function (b, i) { var r = b.getBoundingClientRect(); return { id: b.id || 'btn' + i, w: r.width, h: r.height }; });
        var r2 = a11yAudit(els); q('#f100-tools-out').textContent = 'فحصت ' + r2.checked + ' زرًا — مشاكل: ' + r2.issues.length + (r2.issues.length ? '\n' + r2.issues.slice(0, 10).map(function (i) { return i.id + ': ' + i.issue; }).join('\n') : ' ✓'); };
      q('#f100-fps').onclick = function () { var frames = [], t0 = performance.now();
        (function loop(t) { frames.push(t); if (t - t0 < 2000) requestAnimationFrame(loop); else { var r = fpsMeter(frames); q('#f100-tools-out').textContent = 'FPS ' + r.fps + ' — ' + r.verdict + ' (إطارات لاغ ' + r.jankFrames + ')'; } })(t0); };
    }
    root.ApexFeatures100.openPanel = openPanel;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);
