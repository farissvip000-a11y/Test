/* APEX 27 — تقشير عضلات بطبقات عمق تشريحية حقيقية (v10 · 2026-12-28)
 * الهدف: التفوق على Medtastic في التقشير. بدل الترتيب الهندسي الخام
 * (أبعد عن محور الجسم)، تُصنَّف كل عضلة حقيقية في طبقة عمق تشريحية
 * معروفة: 1 سطحية · 2 متوسطة · 3 عميقة · 4 الأعمق — تصنيف كتابي
 * قياسي (حقائق تشريحية عامة بصياغتنا، مرجع Snell بأمر فارس) مطبَّق
 * على أسماء Z-Anatomy نفسها. ما لا يطابق قاعدة معروفة يُرتَّب داخل
 * طبقته بالهندسة ويُعلَن «مشتق». لا تركيب يُخترع: الأجزاء غير
 * العضلية (لفافة/أجربة/أغماد/أوتار) لا تُقشَّر أبدًا.
 * منطق نقي: لا DOM، لا شبكة. يعمل على أجزاء المستعرِض (visible).
 *   const peel = ApexAnatomyPeel.create(parts, {onChange});
 *   peel.preview() / peel.peelLayer() / peel.peelOne() /
 *   peel.peelToTier(n) / peel.unpeel() / peel.unpeelAll() / peel.status()
 * كل عملية {ok, changed, messageAr, counts} ولا ترمي أبدًا. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexAnatomyPeel = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var TIER_AR = { 1: 'سطحية', 2: 'متوسطة', 3: 'عميقة', 4: 'الأعمق' };
  var NOTE_AR = 'طبقات العمق تصنيف تشريحي قياسي (سطحي/متوسط/عميق/الأعمق) ' +
    'مطبَّق على أسماء Z-Anatomy؛ الترتيب داخل الطبقة الواحدة مشتق من ' +
    'الهندسة. الأجزاء غير العضلية لا تُقشَّر.';

  function isTrueMuscleName(name) {
    var n = String(name || '');
    /* عضلة حقيقية رغم كلمة fascia في اسمها */
    if (/tensor fasciae latae/i.test(n)) return true;
    return !/tendon|tendinous|aponeurosis|fascia|retinaculum|membrane|septum|tract|ligament|capsule|bursa|cartilage|sheath|linea alba|arch of|iliopectineal arch|tarsus|trochlea/i
      .test(n);
  }

  /* قواعد الطبقات — مرتبة: الأخص أولًا. كل قاعدة حقيقة تشريحية قياسية. */
  var RULES = [
    /* استثناءات طبقات موثقة بترتيب الأخص: أخمص القدم 4 طبقات قياسية
       (1 مبعدات/مثنية قصيرة، 2 مربعة أخمصية/دوديات، 3 مثنية إبهام قدم
       قصيرة/مقربة، 4 بين عظمية)، ويد داخلية سطحية/عميقة، وساعد أمامي
       سطحي/متوسط/عميق، وخلفي سطحي/عميق */
    [3, /deep head of flexor pollicis brevis/i],
    [2, /deep head of pronator teres|quadratus plantae|bucinator|buccinator/i],
    [3, /adductor (pollicis|hallucis)|opponens|flexor hallucis brevis|flexor digiti minimi of foot|geniohyoid|sternothyroid|thyrohyoid/i],
    [1, /extensor carpi ulnaris|anconeus|pronator teres|flexor pollicis brevis|flexor digiti minimi of hand/i],
    /* 4 — الأعمق: عضلات العمود الفقري العميقة والمفاصل الداخلية */
    [4, /multifidus|rotatores|interspinales|intertransversarii|innermost intercostal|rectus (posterior (major|minor)|anterior|lateralis) capitis|obliquus (superior|inferior) capitis|interossei/i],
    /* 3 — عميقة */
    [3, /transversus abdominis|internal intercostal|transversus thoracis|diaphragm|quadratus lumborum|psoas|iliacus|semispinalis|serratus posterior|levatores (breves|longi) costarum|gluteus minimus|piriformis|obturator (internus|externus)|gemellus|quadratus femoris|adductor (magnus|minimus)|vastus intermedius|short head of biceps femoris|tibialis posterior|flexor digitorum longus|flexor hallucis longus|popliteus|flexor digitorum profundus|flexor pollicis longus|pronator quadratus|supinator|extensor indicis|abductor pollicis longus|extensor pollicis (brevis|longus)|brachialis|coracobrachialis|subscapularis|subclavius|longus (colli|capitis)|scalenus posterior|pterygoid|deep part of masseter|coccygeus|iliococcygeus|pubococcygeus|pubo-analis|sphincter|constrictor|arytenoid|crico|thyro-arytenoid|palatopharyngeus|stylopharyngeus|genioglossus|hyoglossus|rectus (superior|inferior)|(superior|inferior) oblique muscle|(superior|inferior|medial|lateral) rectus muscle|levator palpebrae|deep head of/i],
    /* 2 — متوسطة */
    [2, /pectoralis minor|serratus anterior|rhomboid|levator scapulae|splenius|iliocostalis|longissimus|spinalis|internal abdominal oblique|external intercostal|sternohyoid|omohyoid|mylohyoid|digastric|stylohyoid|scalenus (anterior|medius)|gluteus medius|adductor (longus|brevis)|pectineus|flexor digitorum superficialis|soleus|plantaris|fibularis brevis|supraspinatus|infraspinatus|teres (major|minor)|lumbrical|semimembranosus|vastus (lateralis|medialis)|temporalis|masseter/i],
    /* 1 — سطحية */
    [1, /platysma|frontalis|occipitalis|temporoparietalis|orbicularis|zygomaticus|risorius|mentalis|nasalis|procerus|corrugator|depressor|levator (anguli|labii|nasolabialis)|trapezius|latissimus dorsi|deltoid|pectoralis major|rectus abdominis|external abdominal oblique|pyramidalis|sternocleidomastoid|gluteus maximus|tensor fasciae latae|sartorius|gracilis|rectus femoris|biceps brachii|triceps brachii|brachioradialis|flexor carpi (radialis|ulnaris)|palmaris longus|extensor carpi radialis|extensor digitorum(?! brevis)|extensor digiti minimi|gastrocnemius|fibularis (longus|tertius)|tibialis anterior|extensor hallucis longus|long head of biceps femoris|semitendinosus|abductor pollicis brevis|abductor digiti minimi|abductor hallucis|flexor digitorum brevis|extensor digitorum brevis|extensor hallucis brevis|superficial/i]
  ];

  function tierOf(name) {
    var n = String(name || '');
    if (!isTrueMuscleName(n)) return 0; /* غير عضلي: لا يُقشَّر */
    for (var i = 0; i < RULES.length; i++)
      if (RULES[i][1].test(n)) return RULES[i][0];
    if (/profund/i.test(n)) return 3;
    return 2; /* عضلة حقيقية بلا قاعدة: متوسطة، ترتيبها هندسي مشتق */
  }
  function classifiedByRule(name) {
    var n = String(name || '');
    return RULES.some(function (r) { return r[1].test(n); });
  }
  /* سبب التصنيف: الطبقة والكلمة المطابقة من القاعدة (شفافية) */
  function tierReason(name) {
    var n = String(name || '');
    if (!isTrueMuscleName(n))
      return { tier: 0, ruled: false, matched: null,
        noteAr: 'جزء غير عضلي — لا يُقشَّر.' };
    for (var i = 0; i < RULES.length; i++) {
      var m = n.match(RULES[i][1]);
      if (m) return { tier: RULES[i][0], ruled: true, matched: m[0],
        noteAr: 'طبقة ' + TIER_AR[RULES[i][0]] + ' بقاعدة تشريحية قياسية (' + m[0] + ').' };
    }
    if (/profund/i.test(n))
      return { tier: 3, ruled: true, matched: 'profund',
        noteAr: 'طبقة عميقة من اسمها (profundus).' };
    return { tier: 2, ruled: false, matched: null,
      noteAr: 'طبقة متوسطة افتراضية — لا قاعدة خاصة، ترتيبها هندسي مشتق.' };
  }

  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function centerOf(p) {
    if (p && Array.isArray(p.center) && p.center.length >= 3 && p.center.every(fin)) return p.center;
    var b = p && p.bbox;
    if (b && Array.isArray(b.a) && Array.isArray(b.b))
      return [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2];
    return null;
  }
  var REGION_AR = { all: 'الجسم كله', head: 'الرأس والرقبة', trunk: 'الجذع',
    upper: 'الطرف العلوي', lower: 'الطرف السفلي' };
  /* منطقة من الاسم (أدق من الهندسة: اليد تتدلى بجانب الفخذ) —
     قواعد تشريحية قياسية على أسماء المصدر نفسها */
  function regionOfName(name) {
    var n = String(name || '');
    if (/of hand|pollicis|carpi|indicis|palmar interossei/i.test(n)) return 'upper';
    if (/of foot|hallucis|plantae|plantar interossei/i.test(n)) return 'lower';
    if (/frontalis|occipitalis|temporoparietalis|orbicularis|zygomaticus|risorius|mentalis|nasalis|procerus|corrugator|depressor (anguli|labii|septi)|levator (anguli|labii|nasolabialis|palpebrae)|bucinator|buccinator|masseter|temporalis|pterygoid|digastric|mylohyoid|geniohyoid|stylohyoid|sternohyoid|omohyoid|sternothyroid|thyrohyoid|sternocleidomastoid|scalenus|longus (colli|capitis)|splenius|platysma|arytenoid|crico|thyro-arytenoid|thyro-epiglottic|pharyngeal constrictor|palatopharyngeus|stylopharyngeus|genioglossus|hyoglossus|(superior|inferior|medial|lateral) rectus muscle|(superior|inferior) oblique muscle|capitis|colli/i.test(n)) return 'head';
    if (/deltoid|supraspinatus|infraspinatus|teres (major|minor)|subscapularis|biceps brachii|triceps brachii|brachialis|coracobrachialis|brachioradialis|anconeus|flexor (carpi|digitorum (superficialis|profundus)|pollicis)|extensor (carpi|digitorum(?! (longus|brevis))|digiti minimi|indicis|pollicis)|pronator|supinator|palmaris|abductor pollicis|adductor pollicis|opponens pollicis|lumbrical.*hand|interossei.*hand/i.test(n)) return 'upper';
    if (/gluteus|piriformis|obturator|gemellus|quadratus femoris|tensor fasciae|sartorius|gracilis|rectus femoris|vastus|adductor (longus|brevis|magnus|minimus|hallucis)|pectineus|biceps femoris|semitendinosus|semimembranosus|gastrocnemius|soleus|plantaris|popliteus|tibialis|fibularis|flexor (digitorum (longus|brevis)|hallucis)|extensor (digitorum (longus|brevis)|hallucis)|abductor (hallucis|digiti minimi of foot)|flexor digiti minimi of foot|quadratus plantae|lumbrical.*foot|interossei.*foot/i.test(n)) return 'lower';
    if (/trapezius|latissimus|rhomboid|levator scapulae|serratus|pectoralis|subclavius|intercostal|transversus thoracis|diaphragm|rectus abdominis|oblique muscle|transversus abdominis|pyramidalis|iliocostalis (thoracis|lumborum)|longissimus thoracis|spinalis thoracis|semispinalis|multifidus (thoracis|lumborum)|rotatores|interspinales (thoracis|lumborum)|intertransversarii|levatores .*costarum|quadratus lumborum|psoas|iliacus|coccygeus|iliococcygeus|pubococcygeus|pubo-analis|sphincter/i.test(n)) return 'trunk';
    return null; /* غير محسوم بالاسم: الهندسة النسبية */
  }
  /* منطقة هندسية نسبية: كسور من مدى الجسم نفسه لا وحدات مطلقة */
  function regionOf(p, b) {
    var c = centerOf(p); if (!c || !b) return 'all';
    var fy = (c[1] - b.yMin) / Math.max(1e-6, b.yMax - b.yMin);
    var fx = Math.abs(c[0]) / Math.max(1e-6, b.xMax);
    if (fy > 0.86) return 'head';
    if (fy > 0.52) return fx > 0.35 ? 'upper' : 'trunk';
    if (fy > 0.42) return fx > 0.55 ? 'upper' : 'trunk';
    return 'lower';
  }
  function regionOfPart(m, b) {
    return regionOfName(m.en || m.name) || regionOf(m.part, b);
  }

  function create(parts, opts) {
    opts = opts || {};
    var onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
    var stack = []; /* [{tier, tiers:[], region, names:[...]}] */
    var region = 'all';

    /* عضلات حقيقية مجمعة بالاسم: شبكات متعددة بنفس الاسم تُقشَّر معًا */
    function muscles() {
      var byName = {}, out = [];
      (parts || []).forEach(function (p) {
        if (!p || !p.name || p.layer !== 'muscles') return;
        var en = p.en || p.name;
        if (!isTrueMuscleName(en)) return;
        if (byName[p.name]) { byName[p.name].parts.push(p); return; }
        var reason = tierReason(en);
        var m = { part: p, parts: [p], name: p.name, en: en, ar: p.ar || '',
          tier: reason.tier, ruled: reason.ruled, matched: reason.matched };
        byName[p.name] = m; out.push(m);
      });
      out.forEach(function (m) {
        m.visible = m.parts.some(function (p) { return p.visible; });
      });
      return out;
    }
    function bounds(all) {
      var ys = [], xs = [];
      (all || muscles()).forEach(function (m) {
        var c = centerOf(m.part); if (c) { ys.push(c[1]); xs.push(Math.abs(c[0])); }
      });
      return ys.length
        ? { yMin: Math.min.apply(null, ys), yMax: Math.max.apply(null, ys),
            xMax: Math.max.apply(null, xs) || 1 }
        : { yMin: 0, yMax: 1, xMax: 1 };
    }
    function surfaceScore(m) {
      var c = centerOf(m.part); if (!c) return 0;
      return Math.hypot(c[0], c[2]) + (fin(m.part.radius) ? m.part.radius : 0);
    }
    function candidates() {
      var all = muscles(), b = bounds(all);
      return all.filter(function (m) {
          return m.visible &&
            (region === 'all' || regionOfPart(m, b) === region);
        })
        .sort(function (a, c) {
          return a.tier - c.tier || surfaceScore(c) - surfaceScore(a) ||
            (a.en < c.en ? -1 : a.en > c.en ? 1 :
              (a.name < c.name ? -1 : 1));
        });
    }
    function regionCounts() {
      var all = muscles(), b = bounds(all);
      var out = { all: 0, head: 0, trunk: 0, upper: 0, lower: 0 };
      var vis = { all: 0, head: 0, trunk: 0, upper: 0, lower: 0 };
      all.forEach(function (m) {
        var r = regionOfPart(m, b);
        out.all++; if (out[r] != null) out[r]++;
        if (m.visible) { vis.all++; if (vis[r] != null) vis[r]++; }
      });
      return { total: out, visible: vis };
    }
    function counts() {
      var all = muscles();
      var byTier = { 1: 0, 2: 0, 3: 0, 4: 0 },
          visTier = { 1: 0, 2: 0, 3: 0, 4: 0 };
      all.forEach(function (m) {
        byTier[m.tier]++; if (m.visible) visTier[m.tier]++;
      });
      var stackNames = {};
      stack.forEach(function (l) {
        l.names.forEach(function (n) { stackNames[n] = 1; });
      });
      var peeledHidden = all.filter(function (m) {
        return stackNames[m.name] && !m.visible;
      }).length;
      return { totalMuscles: all.length, peeled: peeledHidden,
        stackNames: Object.keys(stackNames).length, layers: stack.length,
        remaining: all.filter(function (m) { return m.visible; }).length,
        byTier: byTier, visibleByTier: visTier, region: region,
        ruled: all.filter(function (m) { return m.ruled; }).length };
    }
    function result(ok, changed, messageAr) {
      var r = { ok: ok, changed: changed, messageAr: messageAr, counts: counts() };
      if (ok && changed.length && onChange) { try { onChange(r); } catch (e) {} }
      return r;
    }
    function preview() { /* معاينة دقيقة: ماذا ستقشّر الخطوة التالية بالضبط */
      var cand = candidates(), rc = regionCounts();
      if (!cand.length)
        return { tier: 0, next: [], region: region, regionCounts: rc,
          remainingByTier: counts().visibleByTier,
          messageAr: 'لا عضلات ظاهرة للتقشير في ' + REGION_AR[region] + '.' };
      var t = cand[0].tier;
      var next = cand.filter(function (m) { return m.tier === t; });
      var after = cand.filter(function (m) { return m.tier > t; });
      return { tier: t, tierAr: TIER_AR[t], region: region,
        next: next.map(function (m) {
          return { name: m.name, en: m.en, ar: m.ar, tier: t,
            ruled: m.ruled, matched: m.matched }; }),
        ruledInNext: next.filter(function (m) { return m.ruled; }).length,
        remainingAfter: after.length,
        nextTierAfter: after.length ? after[0].tier : 0,
        remainingByTier: counts().visibleByTier, regionCounts: rc,
        messageAr: 'التالي: طبقة ' + TIER_AR[t] + ' في ' + REGION_AR[region] +
          ' — ' + next.length + ' عضلة: ' +
          next.slice(0, 6).map(function (m) { return m.ar || m.en; }).join('، ') +
          (next.length > 6 ? '…' : '') +
          ' (يبقى بعدها ' + after.length + ' عضلة ظاهرة في المنطقة).' };
    }
    function applyCut(cut, tiers) {
      cut.forEach(function (m) {
        m.parts.forEach(function (p) { p.visible = false; });
      });
      stack.push({ tier: tiers[tiers.length - 1], tiers: tiers.slice(),
        region: region, names: cut.map(function (m) { return m.name; }) });
      var c = counts();
      var label = tiers.length === 1 ? 'طبقة ' + TIER_AR[tiers[0]]
        : 'طبقات ' + tiers.map(function (t) { return TIER_AR[t]; }).join(' و');
      return result(true, cut.map(function (m) { return m.name; }),
        'قُشّرت ' + label + ' في ' + REGION_AR[region] + ' (' +
        cut.length + ' عضلة) — بقيت ' + c.remaining + ' عضلة ظاهرة. ' +
        'خطوات التقشير: ' + c.layers + '.');
    }
    function peelLayer() { /* طبقة عمق كاملة واحدة — قلب التفوق */
      var cand = candidates();
      if (!cand.length) return result(false, [], 'لا عضلات ظاهرة للتقشير — أظهر طبقة العضلات أولًا.');
      var t = cand[0].tier;
      return applyCut(cand.filter(function (m) { return m.tier === t; }), [t]);
    }
    function peelOne() {
      var cand = candidates();
      if (!cand.length) return result(false, [], 'لا عضلات ظاهرة للتقشير.');
      return applyCut([cand[0]], [cand[0].tier]);
    }
    function peelToTier(tier) { /* منزلق: قشّر حتى تبقى الطبقة المطلوبة وما دونها */
      tier = Math.max(1, Math.min(4, Math.round(tier) || 1));
      var cut = candidates().filter(function (m) { return m.tier < tier; });
      if (!cut.length) return result(false, [], 'العمق الحالي عند الطبقة ' + TIER_AR[tier] + ' أو أعمق أصلًا.');
      var tiers = [];
      cut.forEach(function (m) { if (tiers.indexOf(m.tier) < 0) tiers.push(m.tier); });
      tiers.sort();
      return applyCut(cut, tiers);
    }
    function unpeel(all) {
      if (!stack.length) return result(false, [], 'لا تقشير لاستعادته.');
      var layers = all ? stack.slice() : [stack[stack.length - 1]];
      var names = {};
      layers.forEach(function (l) {
        l.names.forEach(function (n) { names[n] = 1; });
      });
      var restored = 0, already = 0, missing = 0;
      var present = {};
      (parts || []).forEach(function (p) {
        if (!names[p.name]) return;
        present[p.name] = 1;
        if (!p.visible) { p.visible = true; restored++; }
      });
      Object.keys(names).forEach(function (n) {
        if (!present[n]) missing++;
        else if (!restored) already++;
      });
      /* تُزال الخطوة دائمًا حتى لو أُظهرت العضلات يدويًا — لا تعلق */
      stack = all ? [] : stack.slice(0, -1);
      var label = layers.length === 1
        ? 'آخر خطوة (' + TIER_AR[layers[0].tier] + ')' : 'كل التقشير';
      return result(true, Object.keys(names),
        'استُعيدت ' + label + ': ' + restored + ' عضلة أُظهرت' +
        (missing ? '، و' + missing + ' غير موجودة في العرض الحالي' : '') + '.');
    }
    function setRegion(r) {
      if (!REGION_AR[r]) return region;
      region = r; return region;
    }
    function status() {
      var c = counts(), p = preview();
      return Object.assign({}, c, { nextTier: p.tier, noteAr: NOTE_AR,
        regionCounts: p.regionCounts,
        textAr: c.layers
          ? 'التقشير: ' + c.layers + ' خطوة · ' + c.peeled + ' عضلة مخفية · بقيت ' +
            c.remaining + ' ظاهرة. ' + p.messageAr
          : 'لا تقشير حاليًا. ' + p.messageAr });
    }
    return { peelLayer: peelLayer, peelOne: peelOne, peelToTier: peelToTier,
      unpeel: unpeel, unpeelAll: function () { return unpeel(true); },
      preview: preview, status: status, counts: counts, setRegion: setRegion,
      regionCounts: regionCounts,
      getRegion: function () { return region; },
      stack: function () { return stack.map(function (l) {
        return { tier: l.tier, tiers: (l.tiers || [l.tier]).slice(),
          region: l.region, names: l.names.slice() }; }); },
      restoreStack: function (s) { /* عروض محفوظة: أسماء عضلات موجودة فقط */
        var valid = {};
        muscles().forEach(function (m) { valid[m.name] = 1; });
        stack = [];
        (Array.isArray(s) ? s.slice(0, 40) : []).forEach(function (l) {
          var seen = {}, names = (l && Array.isArray(l.names) ? l.names : [])
            .filter(function (n) {
              if (typeof n !== 'string' || !valid[n] || seen[n]) return false;
              seen[n] = 1; return true;
            });
          if (!names.length) return;
          var tier = Math.max(1, Math.min(4, Math.round(l.tier) || 1));
          var tiers = (Array.isArray(l.tiers) ? l.tiers : [tier])
            .map(function (t) { return Math.max(1, Math.min(4, Math.round(t) || 1)); })
            .filter(function (t, i, a) { return a.indexOf(t) === i; }).sort();
          stack.push({ tier: tier, tiers: tiers,
            region: REGION_AR[l.region] ? l.region : 'all', names: names });
        });
        return stack.length;
      } };
  }

  return { create: create, tierOf: tierOf, classifiedByRule: classifiedByRule,
    tierReason: tierReason, regionOfName: regionOfName,
    isTrueMuscleName: isTrueMuscleName, TIER_AR: TIER_AR, REGION_AR: REGION_AR,
    NOTE_AR: NOTE_AR, version: 'v10' };
});
