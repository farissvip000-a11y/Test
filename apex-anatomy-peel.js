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
    return !/tendon|tendinous|aponeurosis|fascia|retinaculum|membrane|septum|tract|ligament|capsule|bursa|cartilage|sheath|linea alba|arch of|iliopectineal arch|tarsus|trochlea/i
      .test(String(name || ''));
  }

  /* قواعد الطبقات — مرتبة: الأخص أولًا. كل قاعدة حقيقة تشريحية قياسية. */
  var RULES = [
    /* 4 — الأعمق: عضلات العمود الفقري العميقة والمفاصل الداخلية */
    [4, /multifidus|rotatores|interspinales|intertransversarii|innermost intercostal|rectus (posterior (major|minor)|anterior|lateralis) capitis|obliquus (superior|inferior) capitis|interossei|adductor (pollicis|hallucis)|quadratus plantae|opponens (pollicis|digiti minimi)/i],
    /* 3 — عميقة */
    [3, /transversus abdominis|internal intercostal|transversus thoracis|diaphragm|quadratus lumborum|psoas|iliacus|semispinalis|serratus posterior|levatores (breves|longi) costarum|gluteus minimus|piriformis|obturator (internus|externus)|gemellus|quadratus femoris|adductor (magnus|minimus)|vastus intermedius|short head of biceps femoris|tibialis posterior|flexor digitorum longus|flexor hallucis longus|popliteus|flexor digitorum profundus|flexor pollicis longus|pronator quadratus|supinator|extensor indicis|abductor pollicis longus|extensor pollicis (brevis|longus)|brachialis|coracobrachialis|subscapularis|subclavius|longus (colli|capitis)|scalenus posterior|pterygoid|deep part of masseter|coccygeus|iliococcygeus|pubococcygeus|pubo-analis|sphincter|constrictor|arytenoid|crico|thyro-arytenoid|palatopharyngeus|stylopharyngeus|genioglossus|hyoglossus|rectus (superior|inferior)|(superior|inferior) oblique muscle|(superior|inferior|medial|lateral) rectus muscle|levator palpebrae|deep head of/i],
    /* 2 — متوسطة */
    [2, /pectoralis minor|serratus anterior|rhomboid|levator scapulae|splenius|iliocostalis|longissimus|spinalis|internal abdominal oblique|external intercostal|sternohyoid|omohyoid|thyrohyoid|mylohyoid|digastric|stylohyoid|geniohyoid|scalenus (anterior|medius)|gluteus medius|adductor (longus|brevis)|pectineus|flexor digitorum superficialis|soleus|plantaris|fibularis brevis|supraspinatus|infraspinatus|teres (major|minor)|lumbrical|semimembranosus|vastus (lateralis|medialis)|anconeus|temporalis|masseter|flexor (pollicis|digiti minimi)( brevis)?|sternothyroid|flexor hallucis brevis|pronator teres|extensor carpi ulnaris/i],
    /* 1 — سطحية */
    [1, /platysma|frontalis|occipitalis|temporoparietalis|orbicularis|zygomaticus|risorius|mentalis|nasalis|procerus|corrugator|depressor|levator (anguli|labii|nasolabialis)|bucinator|trapezius|latissimus dorsi|deltoid|pectoralis major|rectus abdominis|external abdominal oblique|pyramidalis|sternocleidomastoid|gluteus maximus|tensor fasciae latae|sartorius|gracilis|rectus femoris|biceps brachii|triceps brachii|brachioradialis|flexor carpi (radialis|ulnaris)|palmaris longus|extensor carpi radialis|extensor digitorum(?! brevis)|extensor digiti minimi|gastrocnemius|fibularis (longus|tertius)|tibialis anterior|extensor hallucis longus|long head of biceps femoris|semitendinosus|abductor pollicis brevis|abductor digiti minimi|abductor hallucis|flexor digitorum brevis|extensor digitorum brevis|extensor hallucis brevis|superficial/i]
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

  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function centerOf(p) {
    if (p && Array.isArray(p.center) && p.center.length >= 3 && p.center.every(fin)) return p.center;
    var b = p && p.bbox;
    if (b && Array.isArray(b.a) && Array.isArray(b.b))
      return [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2];
    return null;
  }
  /* منطقة من موضع المركز نسبة لارتفاع الجسم — للتقشير المناطقي */
  function regionOf(p, yMin, yMax) {
    var c = centerOf(p); if (!c) return 'all';
    var f = (c[1] - yMin) / Math.max(1e-6, yMax - yMin);
    if (f > 0.86) return 'head';
    if (f > 0.55) return Math.abs(c[0]) > 0.18 ? 'upper' : 'trunk';
    if (f > 0.42) return 'trunk';
    return 'lower';
  }
  var REGION_AR = { all: 'الجسم كله', head: 'الرأس والرقبة', trunk: 'الجذع',
    upper: 'الطرف العلوي', lower: 'الطرف السفلي' };

  function create(parts, opts) {
    opts = opts || {};
    var onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
    var stack = []; /* [{tier, region, names:[...]}] */
    var region = 'all';

    function muscles() {
      var seen = {}, out = [];
      (parts || []).forEach(function (p) {
        if (!p || !p.name || p.layer !== 'muscles') return;
        var en = p.en || p.name;
        if (!isTrueMuscleName(en) || seen[p.name]) return;
        seen[p.name] = 1;
        out.push({ part: p, name: p.name, en: en, ar: p.ar || '',
          tier: tierOf(en), ruled: classifiedByRule(en) });
      });
      return out;
    }
    function bounds() {
      var ys = muscles().map(function (m) { var c = centerOf(m.part); return c ? c[1] : null; })
        .filter(fin);
      return ys.length ? [Math.min.apply(null, ys), Math.max.apply(null, ys)] : [0, 1];
    }
    function inRegion(m) {
      if (region === 'all') return true;
      var b = bounds();
      return regionOf(m.part, b[0], b[1]) === region;
    }
    /* ترتيب داخل الطبقة: الأبعد سطحًا أولًا (هندسي مشتق معلَن) */
    function surfaceScore(m) {
      var c = centerOf(m.part); if (!c) return 0;
      return Math.hypot(c[0], c[2]) + (fin(m.part.radius) ? m.part.radius : 0);
    }
    function candidates() {
      return muscles().filter(function (m) { return m.part.visible && inRegion(m); })
        .sort(function (a, b) {
          return a.tier - b.tier || surfaceScore(b) - surfaceScore(a) ||
            (a.en < b.en ? -1 : 1);
        });
    }
    function counts() {
      var all = muscles(), peeled = stack.reduce(function (s, l) { return s + l.names.length; }, 0);
      var byTier = { 1: 0, 2: 0, 3: 0, 4: 0 }, visTier = { 1: 0, 2: 0, 3: 0, 4: 0 };
      all.forEach(function (m) { byTier[m.tier]++; if (m.part.visible) visTier[m.tier]++; });
      return { totalMuscles: all.length, peeled: peeled, layers: stack.length,
        remaining: all.filter(function (m) { return m.part.visible; }).length,
        byTier: byTier, visibleByTier: visTier, region: region };
    }
    function result(ok, changed, messageAr) {
      var r = { ok: ok, changed: changed, messageAr: messageAr, counts: counts() };
      if (ok && changed.length && onChange) { try { onChange(r); } catch (e) {} }
      return r;
    }
    function nextTier() {
      var cand = candidates();
      return cand.length ? cand[0].tier : 0;
    }
    function preview() { /* معاينة: ماذا ستقشّر الخطوة التالية بالضبط */
      var t = nextTier();
      if (!t) return { tier: 0, next: [], messageAr: 'لا عضلات ظاهرة للتقشير في ' + REGION_AR[region] + '.' };
      var next = candidates().filter(function (m) { return m.tier === t; });
      return { tier: t, tierAr: TIER_AR[t], region: region,
        next: next.map(function (m) { return { name: m.name, en: m.en, ar: m.ar, tier: t }; }),
        messageAr: 'التالي: طبقة ' + TIER_AR[t] + ' في ' + REGION_AR[region] +
          ' — ' + next.length + ' عضلة: ' +
          next.slice(0, 6).map(function (m) { return m.ar || m.en; }).join('، ') +
          (next.length > 6 ? '…' : '') };
    }
    function applyCut(cut, tier) {
      cut.forEach(function (m) { m.part.visible = false; });
      stack.push({ tier: tier, region: region,
        names: cut.map(function (m) { return m.name; }) });
      var c = counts();
      return result(true, cut.map(function (m) { return m.name; }),
        'قُشّرت طبقة ' + TIER_AR[tier] + ' في ' + REGION_AR[region] + ' (' +
        cut.length + ' عضلة) — بقيت ' + c.remaining + ' عضلة ظاهرة. ' +
        'الطبقات المقشّرة: ' + c.layers + '.');
    }
    function peelLayer() { /* طبقة عمق كاملة واحدة — قلب التفوق */
      var t = nextTier();
      if (!t) return result(false, [], 'لا عضلات ظاهرة للتقشير — أظهر طبقة العضلات أولًا.');
      return applyCut(candidates().filter(function (m) { return m.tier === t; }), t);
    }
    function peelOne() {
      var cand = candidates();
      if (!cand.length) return result(false, [], 'لا عضلات ظاهرة للتقشير.');
      return applyCut([cand[0]], cand[0].tier);
    }
    function peelToTier(tier) { /* منزلق: قشّر حتى تبقى الطبقة المطلوبة وما دونها */
      tier = Math.max(1, Math.min(4, Math.round(tier) || 1));
      var cut = candidates().filter(function (m) { return m.tier < tier; });
      if (!cut.length) return result(false, [], 'العمق الحالي عند الطبقة ' + TIER_AR[tier] + ' أو أعمق أصلًا.');
      return applyCut(cut, cut[cut.length - 1].tier);
    }
    function unpeel(all) {
      if (!stack.length) return result(false, [], 'لا تقشير لاستعادته.');
      var layers = all ? stack.slice() : [stack[stack.length - 1]];
      var names = {};
      layers.forEach(function (l) { l.names.forEach(function (n) { names[n] = 1; }); });
      var restored = 0;
      (parts || []).forEach(function (p) {
        if (names[p.name] && !p.visible) { p.visible = true; restored++; }
      });
      if (!restored) return result(false, [], 'العضلات المقشّرة غير موجودة في العرض الحالي.');
      stack = all ? [] : stack.slice(0, -1);
      return result(true, Object.keys(names), all
        ? 'استُعيد كل التقشير (' + restored + ' عضلة).'
        : 'استُعيدت آخر طبقة (' + TIER_AR[layers[0].tier] + '، ' + restored + ' عضلة).');
    }
    function setRegion(r) {
      if (!REGION_AR[r]) return region;
      region = r; return region;
    }
    function status() {
      var c = counts(), p = preview();
      return Object.assign({}, c, { nextTier: p.tier, noteAr: NOTE_AR,
        textAr: c.layers
          ? 'التقشير: ' + c.layers + ' طبقة · ' + c.peeled + ' عضلة مخفية · بقيت ' +
            c.remaining + ' ظاهرة. ' + p.messageAr
          : 'لا تقشير حاليًا. ' + p.messageAr });
    }
    return { peelLayer: peelLayer, peelOne: peelOne, peelToTier: peelToTier,
      unpeel: unpeel, unpeelAll: function () { return unpeel(true); },
      preview: preview, status: status, counts: counts, setRegion: setRegion,
      getRegion: function () { return region; },
      stack: function () { return stack.map(function (l) {
        return { tier: l.tier, region: l.region, names: l.names.slice() }; }); },
      restoreStack: function (s) { /* عروض محفوظة: أسماء موجودة فقط */
        stack = [];
        (Array.isArray(s) ? s.slice(0, 40) : []).forEach(function (l) {
          var names = (l && Array.isArray(l.names) ? l.names : [])
            .filter(function (n) { return typeof n === 'string'; });
          if (names.length) stack.push({ tier: l.tier || 1, region: l.region || 'all', names: names });
        });
        return stack.length;
      } };
  }

  return { create: create, tierOf: tierOf, classifiedByRule: classifiedByRule,
    isTrueMuscleName: isTrueMuscleName, TIER_AR: TIER_AR, REGION_AR: REGION_AR,
    NOTE_AR: NOTE_AR, version: 'v10' };
});
