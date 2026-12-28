/* APEX 27 — أدوات الجزء المفرد في التشريح (إخفاء/عزل/تعتيم/تقشير عضلات)
 * v10 · 2026-12-28 · منطق نقي قابل للدمج: لا DOM، لا شبكة، لا مؤقّتات،
 * لا تحميل — يعمل على مصفوفة الأجزاء التي يمرّرها المستعرِض فقط، خفيف
 * على هاتف ضعيف (فرز العضلات مرة واحدة ويُخزَّن، وباقي العمليات O(n)).
 *
 * مصدر الهندسة الوحيد: BodyParts3D (الحزم الحالية في APEX). لا يُخترع
 * أي تركيب: كل عملية على اسم غير موجود في الأجزاء الممرَّرة هي لا-عملية
 * صادقة تُبلِّغ السبب، والتراكيب الغائبة من BodyParts3D لا تظهر أبدًا.
 *
 * حدّ المصدر بصدق — ترتيب عمق التقشير «مشتق تقريبي معلَن» وليس تصنيفًا
 * كتابيًا سطحي/عميق: يُحسب من هندسة BodyParts3D نفسها (أبعد نقطة من
 * صندوق إحاطة العضلة عن محور موضعي لكل شريط ارتفاع — محور العظام إن
 * وُجدت في الأجزاء وإلا وسيط العضلات — مع تلميح اسم superficialis/
 * profundus الموجود في اسم المصدر نفسه). عضلة طويلة مائلة قد تُرتَّب
 * أبكر/أأخر من موضعها الكتابي؛ لذلك يُعرَض الترتيب والعدّاد والمعاينة
 * قبل التقشير، وكل تقشير قابل للاستعادة طبقةً طبقة أو كليًا.
 *
 * الدمج (لا يلمس هذا الملف أي ملف آخر):
 *   <script defer src="apex-anatomy-part-tools.js"></script>  (+ precache)
 *   const tools = ApexAnatomyPartTools.create(window.__anatomy.parts,
 *     { system: window.__anatomy.curSys, onChange: repaint });
 *   tools.hide(partOrIndexOrName) / isolate(x) / dimOthers(x) / peel()
 *   // عند تبديل النظام/الحزمة: tools.refresh(parts, curSys)
 *   // التعتيم المفرد يحتاج سطرًا واحدًا في stateOf بالمستعرِض:
 *   //   if (p.dim) return 2;   // حالة الشبح الحالية نفسها
 *   // الإخفاء/العزل/التقشير تعمل فورًا عبر part.visible الحالي.
 * كل عملية تُرجع {ok, changed:[names], messageAr, counts} ولا ترمي أبدًا.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexAnatomyPartTools = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var DEPTH_NOTE_AR = 'ترتيب التقشير مشتق تقريبي من هندسة BodyParts3D ' +
    '(أبعد سطح للعضلة عن محور الجسم الموضعي) — ليس تصنيفًا كتابيًا ' +
    'سطحي/عميق، ولا تركيب غائب من المصدر يظهر.';
  var LABELS = {
    hide: 'إخفاء', show: 'إظهار', isolate: 'عزل', exitIsolate: 'إنهاء العزل',
    dim: 'تعتيم', dimOthers: 'تعتيم الباقي', undimAll: 'إلغاء التعتيم',
    hiddenList: 'المخفيات', restore: 'استعادة', restoreAll: 'استعادة الكل',
    peel: 'قشّر طبقة عضلات سطحية', peelOne: 'قشّر عضلة واحدة',
    unpeel: 'استعد آخر تقشير', unpeelAll: 'استعد كل التقشير',
    undo: 'تراجع', reset: 'إعادة الكل'
  };
  var REASON_AR = { user: 'أخفيته', isolate: 'عزل', peel: 'تقشير' };
  var HISTORY_CAP = 50, NAME_CAP = 160, LIST_CAP = 800;

  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  /* نفس قاعدة الاستوديو: أوتار/لفافات طبقة العضلات لا تُحسب «عضلة». */
  function isTrueMuscleName(name) {
    return !/tendon|\btendinous\b|aponeurosis|fascia|retinaculum|membrane|septum|tract|ligament|capsule|bursa|cartilage/i
      .test(String(name || ''));
  }
  function isMuscle(p) {
    return !!p && p.layer === 'muscles' && isTrueMuscleName(p.en || p.name);
  }
  function centerOf(p) {
    if (p && Array.isArray(p.center) && p.center.length >= 3 && p.center.every(fin)) return p.center;
    var b = p && p.bbox;
    if (b && Array.isArray(b.a) && Array.isArray(b.b) && b.a.every(fin) && b.b.every(fin))
      return [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2];
    return null;
  }
  function median(v) {
    if (!v.length) return 0;
    var s = v.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  /* ترتيب عمق مشتق معلَن (نقي، قابل للاختبار وحده):
   * - محور موضعي لكل شريط ارتفاع Y (وسيط XZ لعظام الشريط إن وُجدت ≥2،
   *   وإلا وسيط عضلات الشريط) — لا محور واحد للجسم كله، فالطرف المائل
   *   لا يفسد ترتيب الجذع، ولا ينحرف المحور كلما قشّرت (يُحسب من كل
   *   العضلات لا الظاهرة فقط، فيثبت الترتيب طوال جلسة التقشير).
   * - درجة السطحية = أبعد ركن من صندوق الإحاطة في XZ عن المحور (سطح
   *   العضلة الفعلي لا مركزها: عضلة بطنها سطحي ومركزها عميق تتقدّم).
   * - تلميح الاسم من المصدر نفسه: superficialis يتقدّم، profundus يتأخر
   *   (يحسم المتقارب هندسيًا، ولا يقلب فرق سطح واضحًا).
   * - بلا مركز/صندوق صالح: تُستبعد وتُبلَّغ في skipped، لا تُخمَّن.
   * يُرجع [{name,en,ar,score,band}] من الأسطح إلى الأعمق. */
  function depthOrder(parts) {
    var muscles = [], bones = [], skipped = [];
    (parts || []).forEach(function (p) {
      if (!p || !p.name) return;
      if (isMuscle(p)) { if (centerOf(p)) muscles.push(p); else skipped.push(p.name); }
      else if (p.layer === 'skeleton' && centerOf(p)) bones.push(p);
    });
    if (!muscles.length) return { order: [], skipped: skipped, bands: 0, axisFrom: 'none' };
    var ys = muscles.map(function (p) { return centerOf(p)[1]; });
    var yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys);
    var bands = clamp(Math.round(Math.sqrt(muscles.length) / 2), 1, 10);
    var span = (yMax - yMin) || 1;
    var bandOf = function (y) { return clamp(Math.floor((y - yMin) / span * bands), 0, bands - 1); };
    var axis = [], axisFrom = bones.length >= 2 ? 'bones' : 'muscles';
    for (var b = 0; b < bands; b++) {
      var src = bones.filter(function (p) { return bandOf(centerOf(p)[1]) === b; });
      if (src.length < 2) src = muscles.filter(function (p) { return bandOf(centerOf(p)[1]) === b; });
      if (!src.length) src = muscles; /* شريط فارغ: محور عام، لا تخمين موضعي */
      axis.push([median(src.map(function (p) { return centerOf(p)[0]; })),
                 median(src.map(function (p) { return centerOf(p)[2]; }))]);
    }
    var seen = {}, rows = [];
    muscles.forEach(function (p) {
      if (seen[p.name]) return; seen[p.name] = 1; /* شبكات مكررة الاسم = تركيب واحد */
      var c = centerOf(p), bd = bandOf(c[1]), ax = axis[bd], reach;
      var bb = p.bbox;
      if (bb && Array.isArray(bb.a) && Array.isArray(bb.b) && bb.a.every(fin) && bb.b.every(fin)) {
        reach = 0;
        [bb.a[0], bb.b[0]].forEach(function (x) { [bb.a[2], bb.b[2]].forEach(function (z) {
          reach = Math.max(reach, Math.hypot(x - ax[0], z - ax[1]));
        }); });
      } else reach = Math.hypot(c[0] - ax[0], c[2] - ax[1]) + (fin(p.radius) ? p.radius : 0);
      rows.push({ name: p.name, en: p.en || p.name, ar: p.ar || '', score: reach, band: bd });
    });
    var scores = rows.map(function (r) { return r.score; });
    var maxScore = Math.max.apply(null, scores);
    var range = Math.max(maxScore - Math.min.apply(null, scores), maxScore * 0.5) || 1;
    rows.forEach(function (r) {
      if (/superficial/i.test(r.en)) r.score += range * 0.15;
      else if (/profund/i.test(r.en)) r.score -= range * 0.15;
    });
    rows.sort(function (a, b2) { return b2.score - a.score || (a.en < b2.en ? -1 : 1); });
    return { order: rows, skipped: skipped, bands: bands, axisFrom: axisFrom, noteAr: DEPTH_NOTE_AR };
  }

  function create(parts, opts) {
    opts = opts || {};
    var system = typeof opts.system === 'string' ? opts.system : null;
    var onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
    var byName = new Map();       /* name -> [parts] في العرض الحالي */
    var hidden = new Map();       /* name -> {name,en,ar,layer,reason,system,seq} */
    var dimmed = new Set();       /* names معتّمة مفردًا */
    var dimLevel = clamp(fin(opts.dimLevel) ? opts.dimLevel : 0.25, 0.05, 0.9);
    var isolated = null;          /* {name, before:Map name->visible} */
    var peelStack = [];           /* [{system, names:[...]}] */
    var history = [];             /* لقطات حالة خفيفة للتراجع */
    var seq = 0, depthCache = null;

    function index(list) {
      byName = new Map();
      (list || []).forEach(function (p) {
        if (!p || !p.name) return;
        if (!byName.has(p.name)) byName.set(p.name, []);
        byName.get(p.name).push(p);
      });
    }
    index(parts);

    function resolve(x) { /* جزء | فهرس | اسم -> name موجود فعلًا أو null */
      if (x == null) return null;
      if (typeof x === 'number') {
        var p = (parts || [])[x]; return p && byName.has(p.name) ? p.name : null;
      }
      var name = typeof x === 'string' ? x : x.name;
      return typeof name === 'string' && byName.has(name) ? name : null;
    }
    function label(name) {
      var p = (byName.get(name) || [])[0] || hidden.get(name) || {};
      return p.ar || p.en || name;
    }
    function setVisible(name, v) {
      (byName.get(name) || []).forEach(function (p) { p.visible = v; });
    }
    function setDim(name, on) {
      (byName.get(name) || []).forEach(function (p) {
        p.dim = !!on; p.dimOpacity = on ? dimLevel : 1;
      });
      if (on) dimmed.add(name); else dimmed.delete(name);
    }
    function snapshotState() {
      return {
        hidden: Array.from(hidden.values()).map(function (h) { return Object.assign({}, h); }),
        dimmed: Array.from(dimmed),
        isolated: isolated ? { name: isolated.name, before: Array.from(isolated.before) } : null,
        peelStack: peelStack.map(function (l) { return { system: l.system, names: l.names.slice() }; })
      };
    }
    function applyState(s) { /* يلمس المتتبَّع فقط — إخفاء خارجي لا يُدهس */
      var touched = new Set([].concat(Array.from(hidden.keys()), Array.from(dimmed),
        s.hidden.map(function (h) { return h.name; }), s.dimmed));
      hidden = new Map(s.hidden.map(function (h) { return [h.name, h]; }));
      dimmed = new Set(s.dimmed);
      isolated = s.isolated ? { name: s.isolated.name, before: new Map(s.isolated.before) } : null;
      peelStack = s.peelStack;
      touched.forEach(function (name) {
        if (!byName.has(name)) return;
        setVisible(name, !hidden.has(name));
        setDim(name, dimmed.has(name));
      });
    }
    function pushHistory() {
      history.push(snapshotState());
      if (history.length > HISTORY_CAP) history.shift();
    }
    function counts() {
      var vis = 0, total = 0;
      byName.forEach(function (ps) { total++; if (ps[0].visible) vis++; });
      var peeled = 0;
      peelStack.forEach(function (l) { if (!l.system || l.system === system) peeled += l.names.length; });
      return {
        total: total, visible: vis, hidden: hidden.size, dimmed: dimmed.size,
        peeled: peeled, peelLayers: peelStack.filter(function (l) {
          return !l.system || l.system === system;
        }).length,
        isolated: isolated ? isolated.name : null
      };
    }
    function result(ok, changed, messageAr) {
      var r = { ok: ok, changed: changed, messageAr: messageAr, counts: counts() };
      if (ok && changed.length && onChange) { try { onChange(r); } catch (e) { /* واجهة */ } }
      return r;
    }
    function unknown() {
      return result(false, [], 'هذا التركيب غير موجود في العرض الحالي — لم يتغيّر شيء.');
    }
    function markHidden(name, reason) {
      var p = (byName.get(name) || [])[0] || {};
      hidden.set(name, { name: name, en: p.en || name, ar: p.ar || '',
        layer: p.layer || '', reason: reason, system: system, seq: ++seq });
      setVisible(name, false);
    }
    function unmarkHidden(name) { /* يزامن التقشير: استعادة مفردة تنقص الطبقة */
      hidden.delete(name); setVisible(name, true);
      peelStack.forEach(function (l) {
        var i = l.names.indexOf(name); if (i >= 0) l.names.splice(i, 1);
      });
      peelStack = peelStack.filter(function (l) { return l.names.length; });
    }

    /* ---------- إخفاء / إظهار جزء مفرد ---------- */
    function hide(x) {
      var name = resolve(x); if (!name) return unknown();
      if (hidden.has(name)) return result(false, [], '«' + label(name) + '» مخفي أصلًا.');
      pushHistory(); markHidden(name, 'user');
      return result(true, [name], 'أُخفي «' + label(name) + '» — في قائمة المخفيات للاستعادة.');
    }
    function show(x) {
      var name = resolve(x); if (!name) return unknown();
      if (!hidden.has(name)) return result(false, [], '«' + label(name) + '» ظاهر أصلًا.');
      pushHistory(); unmarkHidden(name);
      if (isolated && isolated.name !== name) isolated.before.set(name, true);
      return result(true, [name], 'أُظهر «' + label(name) + '».');
    }
    function toggleHide(x) {
      var name = resolve(x); if (!name) return unknown();
      return hidden.has(name) ? show(name) : hide(name);
    }

    /* ---------- عزل جزء مفرد (مع استعادة دقيقة لما قبله) ---------- */
    function isolate(x) {
      var name = resolve(x); if (!name) return unknown();
      if (isolated && isolated.name === name)
        return result(false, [], '«' + label(name) + '» معزول أصلًا.');
      pushHistory();
      if (!isolated) { /* لقطة ما قبل العزل: مخفيات/تقشير سابق لا يضيع */
        var before = new Map();
        byName.forEach(function (ps, n) { before.set(n, !!ps[0].visible); });
        isolated = { name: name, before: before };
      } else isolated.name = name; /* تبديل المعزول دون فقد اللقطة الأصلية */
      var changed = [];
      byName.forEach(function (ps, n) {
        if (n === name) { if (hidden.has(n)) { unmarkHidden(n); changed.push(n); } }
        else if (!hidden.has(n)) { markHidden(n, 'isolate'); changed.push(n); }
      });
      return result(true, changed, 'عُزل «' + label(name) + '» وحده — «إنهاء العزل» يعيد العرض كما كان تمامًا.');
    }
    function exitIsolate() {
      if (!isolated) return result(false, [], 'لا عزل حاليًا.');
      pushHistory();
      var before = isolated.before, changed = [];
      isolated = null;
      byName.forEach(function (ps, n) {
        var want = before.has(n) ? before.get(n) : true;
        if (want && hidden.has(n)) { unmarkHidden(n); changed.push(n); }
        else if (!want && !hidden.has(n)) { markHidden(n, 'user'); changed.push(n); }
      });
      return result(true, changed, 'انتهى العزل وعاد العرض كما كان قبل العزل.');
    }

    /* ---------- تعتيم جزء مفرد / تعتيم الباقي ---------- */
    function dim(x, on) {
      var name = resolve(x); if (!name) return unknown();
      var want = on == null ? !dimmed.has(name) : !!on;
      if (want === dimmed.has(name))
        return result(false, [], '«' + label(name) + '» ' + (want ? 'معتّم أصلًا.' : 'غير معتّم.'));
      pushHistory(); setDim(name, want);
      return result(true, [name], (want ? 'عُتّم «' : 'أُلغي تعتيم «') + label(name) + '».');
    }
    function dimOthers(x) {
      var name = resolve(x); if (!name) return unknown();
      pushHistory();
      var changed = [];
      byName.forEach(function (ps, n) {
        var want = n !== name && !hidden.has(n);
        if (want !== dimmed.has(n)) { setDim(n, want); changed.push(n); }
      });
      return result(true, changed, 'عُتّم الباقي وبقي «' + label(name) + '» واضحًا.');
    }
    function undimAll() {
      if (!dimmed.size) return result(false, [], 'لا تعتيم حاليًا.');
      pushHistory();
      var changed = Array.from(dimmed);
      changed.forEach(function (n) { setDim(n, false); });
      return result(true, changed, 'أُلغي كل التعتيم (' + changed.length + ').');
    }
    function setDimLevel(v) {
      if (!fin(v)) return dimLevel;
      dimLevel = clamp(v, 0.05, 0.9);
      dimmed.forEach(function (n) { setDim(n, true); });
      return dimLevel;
    }

    /* ---------- قائمة المخفيات والاستعادة ---------- */
    function hiddenList() {
      return Array.from(hidden.values())
        .sort(function (a, b) { return a.seq - b.seq; })
        .map(function (h) {
          return { name: h.name, en: h.en, ar: h.ar, layer: h.layer,
            reason: h.reason, reasonAr: REASON_AR[h.reason] || h.reason,
            system: h.system, present: byName.has(h.name) };
        });
    }
    function restoreHidden(x) { /* من القائمة حتى لو غاب عن العرض الحالي */
      var name = typeof x === 'string' ? x : (x && x.name);
      if (!name || !hidden.has(name)) return unknown();
      pushHistory(); unmarkHidden(name);
      return result(true, [name], 'استُعيد «' + label(name) + '» من المخفيات.');
    }
    function restoreAllHidden(o) {
      o = o || {};
      var names = Array.from(hidden.values())
        .filter(function (h) { return o.includePeel || h.reason !== 'peel'; })
        .filter(function (h) { return o.includeIsolate || h.reason !== 'isolate'; })
        .map(function (h) { return h.name; });
      if (!names.length) return result(false, [], 'لا مخفيات لاستعادتها بهذا النطاق.');
      pushHistory();
      names.forEach(unmarkHidden);
      if (isolated && o.includeIsolate) isolated = null;
      return result(true, names, 'استُعيد ' + names.length + ' تركيبًا من المخفيات.');
    }

    /* ---------- تقشير عضلات أدق ---------- */
    function depth() {
      if (!depthCache) depthCache = depthOrder(parts);
      return depthCache;
    }
    function peelCandidates(keep) {
      var keepSet = new Set([].concat(keep || []).map(resolve).filter(Boolean));
      if (isolated) keepSet.add(isolated.name);
      return depth().order.filter(function (r) {
        return !hidden.has(r.name) && !keepSet.has(r.name);
      });
    }
    function peelPreview(o) { /* معاينة قبل التنفيذ: ماذا سيختفي تاليًا */
      o = o || {};
      var cand = peelCandidates(o.keep);
      var n = peelStepSize(cand.length, o);
      return { next: cand.slice(0, n), remaining: cand.length,
        skipped: depth().skipped.slice(), noteAr: DEPTH_NOTE_AR };
    }
    function peelStepSize(remaining, o) {
      if (!remaining) return 0;
      if (fin(o.count)) return clamp(Math.round(o.count), 1, remaining);
      var frac = fin(o.fraction) ? clamp(o.fraction, 0.01, 1) : 0.08; /* أدق من 12% القديمة */
      return clamp(Math.ceil(remaining * frac), 1, remaining);
    }
    function peel(o) {
      o = o || {};
      var cand = peelCandidates(o.keep);
      if (!cand.length)
        return result(false, [], 'لا عضلات ظاهرة للتقشير — أظهر طبقة العضلات أولًا.' +
          (depth().skipped.length ? ' (' + depth().skipped.length + ' بلا هندسة صالحة، لم تُخمَّن.)' : ''));
      var cut = cand.slice(0, peelStepSize(cand.length, o));
      pushHistory();
      cut.forEach(function (r) { markHidden(r.name, 'peel'); });
      peelStack.push({ system: system, names: cut.map(function (r) { return r.name; }) });
      var left = peelCandidates(o.keep).length;
      var r = result(true, cut.map(function (c) { return c.name; }),
        'قُشّرت ' + cut.length + ' عضلة سطحية (مشتق تقريبي) — بقيت ' + left +
        ' عضلة ظاهرة. الطبقة ' + counts().peelLayers + '.');
      r.peeledNames = cut; r.remainingMuscles = left;
      return r;
    }
    function peelOne(o) { o = Object.assign({}, o, { count: 1 }); return peel(o); }
    function peelTo(fraction, o) { /* منزلق عمق: اخفِ الأسطح X% من كل العضلات */
      o = o || {};
      if (!fin(fraction)) return result(false, [], 'نسبة عمق غير صالحة.');
      var all = depth().order.filter(function (r) {
        return !(o.keep || []).map(resolve).includes(r.name);
      });
      var want = Math.round(clamp(fraction, 0, 1) * all.length);
      var wantSet = new Set(all.slice(0, want).map(function (r) { return r.name; }));
      var nowPeeled = new Set();
      peelStack.forEach(function (l) { l.names.forEach(function (n) { nowPeeled.add(n); }); });
      var toHide = Array.from(wantSet).filter(function (n) { return !nowPeeled.has(n) && !hidden.has(n); });
      var toShow = Array.from(nowPeeled).filter(function (n) { return !wantSet.has(n); });
      if (!toHide.length && !toShow.length)
        return result(false, [], 'عمق التقشير الحالي هو المطلوب أصلًا.');
      pushHistory();
      toShow.forEach(unmarkHidden);
      if (toHide.length) {
        toHide.forEach(function (n) { markHidden(n, 'peel'); });
        peelStack.push({ system: system, names: toHide });
      }
      return result(true, toHide.concat(toShow),
        'عمق التقشير الآن ' + Math.round(clamp(fraction, 0, 1) * 100) + '% (' +
        counts().peeled + ' عضلة مقشّرة، مشتق تقريبي).');
    }
    function unpeel(all) {
      var mine = peelStack.filter(function (l) { return !l.system || l.system === system; });
      if (!mine.length)
        return result(false, [], peelStack.length
          ? 'التقشير المحفوظ كان في نظام آخر — ارجع إليه لاستعادته.'
          : 'لا تقشير لاستعادته.');
      var layers = all ? mine : [mine[mine.length - 1]];
      var names = [];
      layers.forEach(function (l) { names = names.concat(l.names); });
      var present = names.filter(function (n) { return byName.has(n); });
      if (!present.length)
        return result(false, [], 'العضلات المقشّرة غير موجودة في العرض الحالي — أبقيت التقشير كما هو.');
      pushHistory();
      names.forEach(unmarkHidden);
      return result(true, present, all
        ? 'استُعيد كل التقشير (' + present.length + ' عضلة).'
        : 'استُعيدت آخر طبقة مقشّرة (' + present.length + ' عضلة).');
    }
    function peelStatus() {
      var c = counts(), cand = peelCandidates();
      return { layers: c.peelLayers, peeled: c.peeled, remainingMuscles: cand.length,
        totalMuscles: depth().order.length, skipped: depth().skipped.length,
        axisFrom: depth().axisFrom, bands: depth().bands, noteAr: DEPTH_NOTE_AR,
        textAr: c.peelLayers
          ? 'التقشير الحالي: ' + c.peelLayers + ' طبقة · ' + c.peeled +
            ' عضلة مخفية · بقيت ' + cand.length + ' ظاهرة (مشتق تقريبي).'
          : 'لا تقشير حاليًا — القشرة تخفي العضلات السطحية طبقة بعد طبقة (مشتق تقريبي).' };
    }

    /* ---------- تراجع / إعادة / لقطة للعروض المحفوظة ---------- */
    function undo() {
      if (!history.length) return result(false, [], 'لا شيء للتراجع عنه.');
      applyState(history.pop());
      return result(true, ['*'], 'تُراجع عن آخر إجراء.');
    }
    function reset() { /* يعيد ما لمسته الأدوات فقط، لا يفرض إظهار الكل */
      if (!hidden.size && !dimmed.size && !isolated && !peelStack.length)
        return result(false, [], 'لا حالة أدوات لإعادتها.');
      pushHistory();
      var changed = Array.from(hidden.keys());
      changed.forEach(function (n) { setVisible(n, true); });
      Array.from(dimmed).forEach(function (n) { setDim(n, false); });
      hidden.clear(); peelStack = []; isolated = null;
      return result(true, changed, 'أُعيد كل ما أخفته/عتّمته الأدوات (' + changed.length + ').');
    }
    function snapshot() { /* خفيفة، أسماء فقط — للعروض المحفوظة/المشاركة */
      return { v: 1, system: system,
        hidden: Array.from(hidden.values()).map(function (h) {
          return { name: h.name, reason: h.reason };
        }),
        dimmed: Array.from(dimmed), dimLevel: dimLevel,
        isolated: isolated ? isolated.name : null,
        peel: peelStack.map(function (l) { return l.names.slice(); }) };
    }
    function restoreSnapshot(s) { /* تنقية صارمة: مجهول يُسقَط ويُبلَّغ، لا يُخترع */
      if (!s || typeof s !== 'object' || Array.isArray(s))
        return result(false, [], 'لقطة أدوات غير صالحة.');
      pushHistory();
      var dropped = [], clean = function (n) {
        var ok = typeof n === 'string' && n.length <= NAME_CAP && byName.has(n);
        if (!ok && typeof n === 'string') dropped.push(n);
        return ok;
      };
      Array.from(hidden.keys()).forEach(function (n) { setVisible(n, true); });
      hidden.clear(); peelStack = []; isolated = null;
      Array.from(dimmed).forEach(function (n) { setDim(n, false); });
      (Array.isArray(s.peel) ? s.peel.slice(0, 40) : []).forEach(function (layer) {
        if (!Array.isArray(layer)) return;
        var names = layer.slice(0, LIST_CAP).filter(clean)
          .filter(function (n) { return !hidden.has(n); });
        names.forEach(function (n) { markHidden(n, 'peel'); });
        if (names.length) peelStack.push({ system: system, names: names });
      });
      (Array.isArray(s.hidden) ? s.hidden.slice(0, LIST_CAP) : []).forEach(function (h) {
        var n = h && h.name;
        if (clean(n) && !hidden.has(n))
          markHidden(n, REASON_AR[h.reason] ? h.reason : 'user');
      });
      (Array.isArray(s.dimmed) ? s.dimmed.slice(0, LIST_CAP) : [])
        .filter(clean).forEach(function (n) { setDim(n, true); });
      if (fin(s.dimLevel)) setDimLevel(s.dimLevel);
      if (typeof s.isolated === 'string' && byName.has(s.isolated)) {
        var before = new Map();
        byName.forEach(function (ps, n) { before.set(n, !!ps[0].visible); });
        isolated = { name: s.isolated, before: before };
      }
      var r = result(true, ['*'], 'استُعيدت حالة الأدوات' +
        (dropped.length ? ' — أُسقط ' + dropped.length + ' اسمًا غير موجود في هذا العرض.' : '.'));
      r.dropped = dropped;
      return r;
    }
    function refresh(newParts, newSystem) { /* تبديل نظام/حزمة دون فقد حالة نظام آخر */
      parts = newParts || [];
      if (typeof newSystem === 'string') system = newSystem;
      index(parts); depthCache = null; history = [];
      var dropped = [];
      Array.from(hidden.values()).forEach(function (h) {
        if (!byName.has(h.name) && (!h.system || h.system === system)) {
          hidden.delete(h.name); dropped.push(h.name);
        } else if (byName.has(h.name)) setVisible(h.name, false);
      });
      Array.from(dimmed).forEach(function (n) {
        if (byName.has(n)) setDim(n, true); else dimmed.delete(n);
      });
      if (isolated && !byName.has(isolated.name)) isolated = null;
      return { ok: true, dropped: dropped, counts: counts(),
        messageAr: dropped.length
          ? 'حُدّث العرض — ' + dropped.length + ' مخفيًا لم يعد موجودًا فأُسقط من القائمة.'
          : 'حُدّث العرض وحالة الأدوات محفوظة.' };
    }
    function summary() {
      var c = counts();
      return Object.assign({}, c, { dimLevel: dimLevel, system: system,
        textAr: 'ظاهر ' + c.visible + '/' + c.total + ' · مخفي ' + c.hidden +
          ' · معتّم ' + c.dimmed + ' · مقشّر ' + c.peeled +
          (c.isolated ? ' · معزول: ' + label(c.isolated) : '') });
    }

    return {
      hide: hide, show: show, toggleHide: toggleHide,
      isolate: isolate, exitIsolate: exitIsolate,
      dim: dim, dimOthers: dimOthers, undimAll: undimAll, setDimLevel: setDimLevel,
      hiddenList: hiddenList, restoreHidden: restoreHidden,
      restoreAllHidden: restoreAllHidden,
      peel: peel, peelOne: peelOne, peelTo: peelTo, unpeel: unpeel,
      unpeelAll: function () { return unpeel(true); },
      peelPreview: peelPreview, peelStatus: peelStatus,
      depthOrder: depth, undo: undo, reset: reset,
      snapshot: snapshot, restoreSnapshot: restoreSnapshot,
      refresh: refresh, summary: summary, counts: counts,
      isHidden: function (x) { var n = resolve(x); return !!n && hidden.has(n); },
      isDimmed: function (x) { var n = resolve(x); return !!n && dimmed.has(n); }
    };
  }

  return { create: create, depthOrder: depthOrder, isTrueMuscleName: isTrueMuscleName,
    LABELS: LABELS, DEPTH_NOTE_AR: DEPTH_NOTE_AR, version: 'v10' };
});
