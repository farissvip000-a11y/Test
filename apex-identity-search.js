/* APEX 27 v10 P0 cycle 6 — identity search + movement contract.
   Root fix for two live-proven failures (ChatGPT cycle 5: search 0.5,
   execution 0.5): (1) typing "pectoralis major"/"Pec" showed no
   suggestions at all; (2) picking «تقريب الذراع عبر الجسم» ran
   "Lift the head forward" instead, then a could-not-autoplay notice.

   One shared, pure module owns:
   - unified normalization (case, spaces, hamza/ة/ى forms, ال prefix,
     token order, documented abbreviations such as Pec),
   - a search index over the 491 muscle identities
     (anatomy/hbd/muscle-movements.json) joined to the 3,398 atlas
     structures (anatomy/names.json): head/part names, Arabic and
     English names, side and type on every entry,
   - the explicit movement contract {entityId, side, movementId}:
     a movement plays only when it is the exact movement the student
     picked for that exact entity; anything else is refused in Arabic
     and nothing plays instead,
   - driving the HBD core by its own precise controls
     (button.pick-move = current movement, nav.moves button.move =
     the list, aria-current = active, button.play aria-label
     Pause/"…again and again"), never by clicking whatever text leaf
     matches first, and pausing any core default movement first.

   No DOM is touched at load; every function is testable in Node. */
(function (root) {
  'use strict';

  /* Documented abbreviations students actually type. Expansion is a
     search alias only — it never renames a structure. */
  var ABBREV = {
    /* pec/pecs are handled in buildEntries: "pec" means pectoralis
       major to students, so only major entries carry the token. */
    pecs: 'pec',
    lats: 'latissimus', lat: 'latissimus',
    quads: 'quadriceps', quad: 'quadriceps',
    traps: 'trapezius', trap: 'trapezius',
    delts: 'deltoid', delt: 'deltoid',
    glutes: 'gluteus', glute: 'gluteus',
    abs: 'abdominis', calves: 'gastrocnemius'
  };
  /* Generic words that must not block a match («عضلة صدرية»,
     "pectoralis major muscle"). Removed from query AND index. */
  var STOP = { the: 1, of: 1, muscle: 1, muscles: 1, 'عضله': 1, 'العضله': 1 };
  /* Identity keys made only of generic words ("muscles of head")
     must never claim every atlas part containing "head". */
  var GENERIC = { head: 1, part: 1, region: 1, set: 1, group: 1, body: 1 };
  var SIDE_TOKENS = {
    right: 'right', left: 'left',
    'يمين': 'right', 'يسار': 'left',
    'ايمن': 'right', 'ايسر': 'left',
    'الايمن': 'right', 'الايسر': 'left'
  };

  var REGIONS = [
    { id: 'upper', ar: 'الطرف العلوي', en: 'Upper limb',
      aliases: ['الذراع', 'الكتف', 'shoulder', 'arm', 'upper extremity'] },
    { id: 'lower', ar: 'الطرف السفلي', en: 'Lower limb',
      aliases: ['الساق', 'الرجل', 'leg', 'lower extremity'] },
    { id: 'head', ar: 'الرأس والرقبة', en: 'Head and neck',
      aliases: ['الرأس', 'الرقبة', 'head', 'neck'] },
    { id: 'thorax', ar: 'الصدر', en: 'Thorax', aliases: ['القفص الصدري', 'chest'] },
    { id: 'abdomen', ar: 'البطن والحوض', en: 'Abdomen and pelvis',
      aliases: ['البطن', 'الحوض', 'abdomen', 'pelvis'] },
    { id: 'back', ar: 'الظهر والعمود الفقري', en: 'Back and spine',
      aliases: ['الظهر', 'العمود الفقري', 'back', 'spine'] }
  ];
  /* Connective wrappings a student naming a muscle/organ does not mean
     first; demoted unless the query itself asks for them. */
  var CONNECTIVE = /\b(fascia|fasciae|bursa|bursae|sheath|sheaths|retinaculum|aponeurosis|septum|membrane)\b/;
  var CONNECTIVE_Q = { fascia: 1, fasciae: 1, bursa: 1, sheath: 1, retinaculum: 1,
    'لفافه': 1, 'جراب': 1, 'قيد': 1, 'غمد': 1, 'حاجز': 1 };

  function normalize(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[ً-ٰٟ]/g, '')          /* harakat / superscript alef */
      .replace(/ـ/g, '')                    /* tatweel */
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function tokensOf(s) {
    var out = [];
    normalize(s).split(' ').forEach(function (t) {
      if (!t) return;
      if (ABBREV[t]) t = ABBREV[t];
      /* Arabic definite article: الصدرية == صدرية, الرأسين == رأسين */
      if (t.length > 3 && t.indexOf('ال') === 0) t = t.slice(2);
      if (STOP[t]) return;
      out.push(t);
    });
    return out;
  }
  function sideOfTokens(toks) {
    for (var i = 0; i < toks.length; i++)
      if (SIDE_TOKENS[toks[i]]) return SIDE_TOKENS[toks[i]];
    return null;
  }
  /* Arabic main name from a part name, one deterministic rule:
     «رأس العضلة الصدرية الكبيرة الترقوي — يسار» -> «العضلة الصدرية
     الكبيرة». Only strips the part word, side suffix and a trailing
     part descriptor after a size word; otherwise returns the name. */
  function arMainName(ar) {
    var t = String(ar || '').replace(/\s*—.*$/, '').trim();
    if (!/[\u0600-\u06FF]/.test(t)) return '';
    t = t.replace(/^(رأس|جزء|فص)\s+/, '');
    var m = t.match(/^(.+?\s(?:الكبيرة|الكبرى|الصغيرة|الصغرى|العظمى|العضدية|الفخذية))\s+\S+(?:\s+\S+)?$/);
    if (m) t = m[1];
    return t;
  }
  function titleCase(s) {
    return String(s || '').replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }

  /* ---------- index over 491 identities + 3,398 atlas structures ---------- */
  function buildEntries(names, data) {
    names = names || {};
    var identity = (data && data.identity) || {};
    var idKeys = Object.keys(identity);
    /* Longest identity key contained in an atlas name wins, so
       "Long head of biceps brachii" belongs to muscle:biceps-brachii
       and "Clavicular head of pectoralis major" to the split
       muscle:pectoralis-major (its part is chosen in the studio). */
    var keyToks = idKeys.map(function (k) { return { k: k, t: tokensOf(k) }; })
      .filter(function (x) {
        return x.t.length && x.t.some(function (t) { return !GENERIC[t]; });
      })
      .sort(function (a, b) { return b.t.length - a.t.length; });
    var byToken = {};
    keyToks.forEach(function (x, xi) {
      x.t.forEach(function (t) { (byToken[t] = byToken[t] || []).push(xi); });
    });
    function identityForAtlas(en) {
      var toks = tokensOf(en);
      var set = {}, cand = {};
      toks.forEach(function (t) {
        set[t] = 1;
        (byToken[t] || []).forEach(function (xi) { cand[xi] = 1; });
      });
      var order = Object.keys(cand).map(Number).sort(function (a, b) { return a - b; });
      for (var i = 0; i < order.length; i++) {
        var kt = keyToks[order[i]].t, all = true;
        for (var j = 0; j < kt.length; j++) if (!set[kt[j]]) { all = false; break; }
        if (all) return identity[keyToks[order[i]].k];
      }
      return null;
    }

    var entries = [];
    var byAtlasKey = {};
    var arByEntity = {};
    Object.keys(names).forEach(function (key) {
      var m = names[key] || {};
      if (!m.en) return;
      var ident = identityForAtlas(m.en);
      var e = {
        kind: 'atlas',
        entityId: ident ? ident.id : 'atlas:' + key,
        atlasKey: key,
        nameEn: m.en,
        nameAr: m.ar || '',
        side: m.side || null,
        type: m.type || '',
        system: m.system || '',
        pack: m.pack || '',
        aliases: [m.concept || '', m.concept_ar || '']
          .concat(m.aliases_en || [])
          .concat(m.parent ? [m.parent.en || '', m.parent.ar || ''] : [])
      };
      entries.push(e);
      byAtlasKey[key] = e;
      /* Borrow Arabic from every part of the identity (some parts
         carry an English fallback ar; the Arabic-script ones count). */
      if (ident && m.ar && /[؀-ۿ]/.test(m.ar)) {
        var list = arByEntity[ident.id] = arByEntity[ident.id] || [];
        if (list.indexOf(m.ar) < 0 && list.length < 4) list.push(m.ar);
      }
    });

    /* One entry per identity (491): the whole muscle a student names,
       even when the atlas only carries its heads/parts. Arabic aliases
       are borrowed from its own atlas parts so «عضلة صدرية» finds it;
       a borrowed head name is never displayed as the whole's name. */
    var identityEntries = idKeys.map(function (k) {
      var ident = identity[k];
      var borrowedAr = arByEntity[ident.id] || [];
      var exactAr = arMainName(borrowedAr.filter(function (a) {
        return (a.match(/[\u0600-\u06FF]/g) || []).length > (a.match(/[a-z]/gi) || []).length;
      })[0] || '');
      var e = {
        kind: 'identity',
        entityId: ident.id,
        atlasKey: null,
        nameEn: titleCase(k),
        nameAr: exactAr,
        side: null,
        type: 'عضلة',
        system: 'muscles',
        pack: '',
        rel: ident.rel || '',
        core: ident.core || [],
        aliases: [k].concat(ident.core || []).concat(borrowedAr)
      };
      entries.push(e);
      return e;
    });

    /* P2 cycle 5: body regions are searchable in Arabic and English
       («الطرف العلوي», "shoulder") — the same six regions the atlas
       region panel owns (apex-vt REGIONS), aliases are search-only
       anatomical synonyms, never a renamed structure. */
    REGIONS.forEach(function (r) {
      entries.push({ kind: 'region', entityId: 'region:' + r.id, atlasKey: null,
        regionId: r.id, nameEn: r.en, nameAr: r.ar, side: null,
        type: 'منطقة', system: '', pack: '', aliases: r.aliases });
    });

    /* Field-weighted tokens (P2 root fix): a token in the structure's
       own Arabic/English name outranks the same token borrowed from a
       part, a parent chain or a concept — so «كلية» tops at Kidney,
       not at an identity that merely borrowed the word, and
       «الصدرية» tops at Pectoralis Major, not Pectoral Fascia. */
    entries.forEach(function (e) {
      var seen = {}, toks = [];
      function add(str, w) {
        tokensOf(str).forEach(function (t) {
          if (seen[t] == null) { seen[t] = toks.length; toks.push([t, w]); }
          else if (toks[seen[t]][1] < w) toks[seen[t]][1] = w;
        });
      }
      add(e.nameEn, 3); add(e.nameAr, e.kind === 'identity' ? 2.5 : 3); /* derived Arabic main name */
      (e.aliases || []).forEach(function (a) { add(a, e.kind === 'identity' ? 2.5 : 2); });
      if (seen.pectoralis != null && seen.major != null && seen.pec == null)
        toks.push(['pec', 3]);
      if (e.side) { toks.push([e.side, 2]); toks.push([e.side === 'right' ? 'يمين' : 'يسار', 2]); }
      e._toks = toks;
      e._norm = normalize(e.nameEn);
      e._normAr = normalize(String(e.nameAr || '').replace(/—.*$/, ''));
    });
    return { entries: entries, byAtlasKey: byAtlasKey,
      identityCount: identityEntries.length, regionCount: REGIONS.length,
      atlasCount: entries.length - identityEntries.length - REGIONS.length };
  }

  function editDist(a, b, cap) {
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], mn = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < mn) mn = cur[j];
      }
      if (mn > cap) return cap + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function tokenScore(q, t) {
    if (q === t) return 100;
    if (t.indexOf(q) === 0 && q.length >= 2) return 82;      /* typing prefix */
    if (q.length >= 4 && editDist(q, t, q.length >= 8 ? 2 : 1) <= (q.length >= 8 ? 2 : 1)) return 64;
    return 0;
  }
  /* Every query token must match (order-free); a side token, when
     typed, must agree with the entry side or the entry is side-free.
     Candidates come from an inverted token index (exact + prefix via
     binary search over the sorted token list); edit-distance runs
     only as a fallback when exact/prefix found too little, so a
     keystroke never scans all 3,889 entries token by token on the
     phone. Ranking is field-weighted (own name > alias > borrowed)
     with documented priors: whole before part, muscle before its
     fascia, major before minor when unspecified, region exact. */
  var indexCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function tokenIndex(entries) {
    if (indexCache && indexCache.has(entries)) return indexCache.get(entries);
    var byTok = {};
    entries.forEach(function (e, i) {
      e._toks.forEach(function (tw) { (byTok[tw[0]] = byTok[tw[0]] || []).push(i); });
    });
    var idx = { byTok: byTok, sorted: Object.keys(byTok).sort() };
    if (indexCache) indexCache.set(entries, idx);
    return idx;
  }
  function prefixTokens(sorted, q) {
    var lo = 0, hi = sorted.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (sorted[mid] < q) lo = mid + 1; else hi = mid; }
    var out = [];
    for (var i = lo; i < sorted.length && sorted[i].indexOf(q) === 0; i++) out.push(sorted[i]);
    return out;
  }
  function scoreEntry(e, qt, qNorm, wantSide) {
    if (wantSide && e.side && e.side !== wantSide) return -1;
    var total = 0;
    for (var a = 0; a < qt.length; a++) {
      var best = 0;
      for (var b = 0; b < e._toks.length; b++) {
        var sc = tokenScore(qt[a], e._toks[b][0]);
        if (sc) sc *= (e._toks[b][1] >= 3 ? 1 : e._toks[b][1] >= 2.5 ? 0.88 : e._toks[b][1] >= 2 ? 0.74 : 0.52);
        if (sc > best) best = sc;
        if (best >= 100) break;
      }
      if (!best) return -1;
      total += best;
    }
    var score = total / qt.length;
    var qAr = qt.join(' ');
    if (e._norm === qNorm || (e._normAr && tokensOf(e._normAr).join(' ') === qAr)) score += 60;
    else if (e._norm.indexOf(qNorm) === 0) score += 25;
    if (wantSide && e.side === wantSide) score += 12;
    if (wantSide && !e.side) score -= 14; /* named side beats side-free whole */
    if (e.kind === 'identity' && qt.some(function (t) {
      return t === 'head' || t === 'part' || t === 'راس' || t === 'جزء'; })) score -= 22;
    if (e.kind === 'identity' && !CONNECTIVE.test(e._norm)) score += 8; /* whole muscle first */
    if (e.kind === 'region') score += 10;
    var en = e._norm;
    var asksConnective = qt.some(function (t) { return CONNECTIVE_Q[t]; });
    if (!asksConnective && (CONNECTIVE.test(en) || CONNECTIVE_Q[normalize(e.type)]))
      score -= 38;
    if (/^(muscles|fasciae|bursae|tendons) of /.test(en) &&
        !qt.some(function (t) { return t === 'muscles' || t === 'عضلات'; })) score -= 20;
    if (/\b(head|part) of\b/.test(en) || /^(upper|lower|long|short) /.test(en)) score -= 9;
    if (/\bmajor\b/.test(en) && !qt.some(function (t) { return t === 'minor' || t === 'صغيره'; }))
      score += 6;
    score -= Math.min(10, e.nameEn.length / 12);
    score -= Math.min(16, Math.max(0, e._norm.split(' ').length - 2) * 3);
    return score;
  }
  function searchEntries(entries, query, limit) {
    var qt = tokensOf(query);
    if (!qt.length) return [];
    limit = limit || 12;
    var wantSide = sideOfTokens(qt);
    var qNorm = normalize(query);
    var idx = tokenIndex(entries);
    var cand = null;
    qt.forEach(function (q) {
      var set = {};
      (idx.byTok[q] || []).forEach(function (i) { set[i] = 1; });
      if (q.length >= 2) prefixTokens(idx.sorted, q).forEach(function (t) {
        idx.byTok[t].forEach(function (i) { set[i] = 1; });
      });
      if (cand === null) cand = set;
      else Object.keys(cand).forEach(function (i) { if (!set[i]) delete cand[i]; });
    });
    var candIdx = Object.keys(cand || {}).map(Number);
    /* Typo fallback (kidny -> kidney): only when exact/prefix is thin. */
    if (candIdx.length < limit) {
      var extra = {};
      qt.forEach(function (q) {
        if (q.length < 4) return;
        var cap = q.length >= 8 ? 2 : 1;
        idx.sorted.forEach(function (t) {
          if (Math.abs(t.length - q.length) <= cap && editDist(q, t, cap) <= cap)
            idx.byTok[t].forEach(function (i) { extra[i] = 1; });
        });
      });
      Object.keys(extra).forEach(function (i) { if (!cand[i]) candIdx.push(+i); });
    }
    var scored = [];
    candIdx.forEach(function (i) {
      var sc = scoreEntry(entries[i], qt, qNorm, wantSide);
      if (sc >= 0) scored.push({ entry: entries[i], score: sc });
    });
    scored.sort(function (x, y) {
      return y.score - x.score || x.entry.nameEn.length - y.entry.nameEn.length;
    });
    /* No ambiguous duplicates: same entity+side+name once, best kept. */
    var seen = {}, out = [];
    for (var i = 0; i < scored.length && out.length < limit; i++) {
      var e = scored[i].entry;
      var k = e.entityId + '|' + (e.side || '') + '|' + e.nameEn.toLowerCase();
      if (seen[k]) continue;
      seen[k] = 1; out.push(e);
    }
    return out;
  }
  /* Shared scorer for other lists (HBD muscles, region members):
     weighted tokens [[tok,weight]], typo-tolerant, -1 = no match. */
  function scoreTokens(query, weightedToks) {
    var qt = tokensOf(query);
    if (!qt.length) return 0;
    var total = 0;
    for (var a = 0; a < qt.length; a++) {
      var best = 0;
      for (var b = 0; b < weightedToks.length; b++) {
        var sc = tokenScore(qt[a], weightedToks[b][0]);
        if (sc) sc *= (weightedToks[b][1] >= 3 ? 1 : weightedToks[b][1] >= 2.5 ? 0.88 : weightedToks[b][1] >= 2 ? 0.74 : 0.52);
        if (sc > best) best = sc;
      }
      if (!best) return -1;
      total += best;
    }
    return total / qt.length;
  }
  function weightedTokens(name, aliases) {
    var seen = {}, toks = [];
    function add(str, w) {
      tokensOf(str).forEach(function (t) {
        if (seen[t] == null) { seen[t] = toks.length; toks.push([t, w]); }
        else if (toks[seen[t]][1] < w) toks[seen[t]][1] = w;
      });
    }
    add(name, 3);
    (aliases || []).forEach(function (a) { add(a, 2); });
    return toks;
  }
  /* Clear Arabic error text: what failed, why, what to do next —
     never a raw English exception or a bare HTTP code alone. */
  function errorAr(kind, detail) {
    var d = detail ? ' (' + detail + ')' : '';
    var map = {
      network: 'ما في اتصال بالنت حاليًا' + d + ' — اتأكد من الاتصال وجرّب تاني، والمحفوظ عندك أوفلاين يشتغل كما هو.',
      http: 'الخادم رد بخطأ' + d + ' — جرّب تاني بعد لحظة، ولو تكرر حدّث الصفحة.',
      notfound: 'ما لقينا المطلوب' + d + ' — راجع الاسم أو اختر من الاقتراحات، وما حنبدّله بحاجة تانية.',
      load: 'تعذّر تحميل البيانات' + d + ' — أول مرة تحتاج نت، وبعدها بتشتغل من الكاش أوفلاين.',
      storage: 'مساحة التخزين على الجهاز ما كفت' + d + ' — حرّر مساحة وجرّب تاني، وبياناتك القديمة كما هي.',
      unknown: 'حصل خطأ غير متوقع' + d + ' — جرّب تاني، ولو تكرر حدّث الصفحة.'
    };
    return map[kind] || map.unknown;
  }


  /* ---------- unified deterministic naming (Fariss: «التسمية ما
     تكون عشوائية» + «الاسم دا كبير شديد») ----------
     One rule for every muscle/part, no per-muscle exceptions:
     - pill on the model: the SHORT main name only, one horizontal
       line (Pectoralis major — never "Sternocostal head of
       pectoralis major muscle");
     - card detail, fixed formula: «Main — Part · Side» with the
       side in one form (يمين Right / يسار Left);
     - trailing "muscle", parentheses and side words never enter
       the pill. The full original name stays in the card/search. */
  function cleanName(en) {
    return String(en || '').replace(/[()]/g, ' ')
      .replace(/\b(right|left)\b/gi, ' ')
      .replace(/\s+/g, ' ').trim()
      .replace(/\s+muscle$/i, '').trim();
  }
  function splitPart(en) {
    var name = cleanName(en);
    var m = name.match(/^(.+?)\s+(head|part|belly|lobe|division)\s+of\s+(.+)$/i);
    if (m && !/^(ligament|artery|vein|nerve|branch)$/i.test(m[1].trim().split(' ').pop()))
      return { main: cleanName(m[3]), part: (m[1] + ' ' + m[2]).trim() };
    m = name.match(/^(.+?),\s*(.+?)\s+(head|part|belly|lobe)$/i);
    if (m) return { main: cleanName(m[1]), part: (m[2] + ' ' + m[3]).trim() };
    return { main: name, part: '' };
  }
  function titleMain(s) { /* one form everywhere: Pectoralis major */
    var t = String(s || '').trim().toLowerCase();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }
  function shortLabel(en) { return titleMain(splitPart(en).main); }
  /* THE one naming function (parallel audit merge): every surface —
     model pill, card title, search row, overlay chip — derives its
     name here, deterministically, no per-surface variants.
     pill = short main name only, one line; card = Main — Part · Side;
     Arabic main name when a real Arabic name exists; when the Arabic
     field is only the English fallback (569 atlas entries) or absent,
     arMissing announces the absence instead of faking a translation. */
  function nameFor(en, ar, side) {
    var d = detailLabel(en, side);
    var arBase = String(ar || '').replace(/\s*—.*$/, '').trim();
    var enBase = String(en || '').replace(/[()]/g, '').trim().toLowerCase();
    var arMain = (/[\u0600-\u06FF]/.test(arBase) && arBase.toLowerCase() !== enBase)
      ? arMainName(arBase) : '';
    return { pill: d.main, card: d.card, main: d.main, part: d.part,
      side: d.side, arMain: arMain, arMissing: !arMain,
      arNote: arMain ? arMain
        : 'لا يوجد اسم عربي موثّق بعد — يظهر الاسم الإنجليزي كما هو' };
  }
  /* THE one systems table: vt packs, studio drawer and overlay chips
     all read these keys/names; no second list may drift. */
  var SYSTEMS = [
    { k: 'skeleton', ar: 'الهيكل العظمي', en: 'Skeleton' },
    { k: 'muscles', ar: 'العضلات', en: 'Muscles' },
    { k: 'joints', ar: 'المفاصل والأربطة', en: 'Joints & ligaments' },
    { k: 'cardiovascular', ar: 'القلب والأوعية', en: 'Heart & vessels' },
    { k: 'nervous', ar: 'الجهاز العصبي', en: 'Nervous system' },
    { k: 'digestive', ar: 'الجهاز الهضمي', en: 'Digestive system' },
    { k: 'respiratory', ar: 'الجهاز التنفسي', en: 'Respiratory system' },
    { k: 'urinary', ar: 'البولي والتناسلي', en: 'Urinary & genital' },
    { k: 'lymphatic', ar: 'الجهاز اللمفي', en: 'Lymphatic system' },
    { k: 'sensory', ar: 'الأعضاء الحسية', en: 'Sensory organs' },
    { k: 'endocrine', ar: 'الغدد الصماء', en: 'Endocrine' },
    { k: 'skin', ar: 'الجلد والأنسجة الخارجية', en: 'Skin & external tissues' },
    { k: 'lower-exact', ar: 'الطرف السفلي الدقيق', en: 'Lower limb exact' }
  ];
  function systemName(k) {
    for (var i = 0; i < SYSTEMS.length; i++) if (SYSTEMS[i].k === k) return SYSTEMS[i];
    return null;
  }
  /* THE one summon gate decision (pure): highlight/word-tap/term-lens/
     saved-restore/query all pass here. Ambiguity -> options, never a
     guessed side/part; no explicit intent -> confirm first; only an
     explicit, unambiguous pick summons. */
  function summonGateDecision(hit, opts) {
    opts = opts || {};
    if (!hit || !hit.item) return { action: 'absent' };
    if (hit.ambiguous && hit.options && hit.options.length)
      return { action: 'options', options: hit.options };
    if (!opts.explicit) return { action: 'confirm' };
    return { action: 'summon' };
  }
  function detailLabel(en, side) {
    var sp = splitPart(en);
    var sideTxt = side === 'right' ? 'يمين Right' : side === 'left' ? 'يسار Left' : '';
    return { main: titleMain(sp.main), part: sp.part ? titleMain(sp.part) : '',
      side: sideTxt,
      card: titleMain(sp.main) + (sp.part ? ' — ' + titleMain(sp.part) : '') +
        (sideTxt ? ' · ' + sideTxt : '') };
  }

  /* ---------- explicit movement contract ---------- */
  function entityById(data, entityId) {
    var identity = (data && data.identity) || {};
    var keys = Object.keys(identity);
    for (var i = 0; i < keys.length; i++)
      if (identity[keys[i]].id === entityId)
        return { key: keys[i], id: entityId, core: identity[keys[i]].core || [],
          rel: identity[keys[i]].rel || '' };
    return null;
  }
  function movementById(data, movementId) {
    var list = (data && data.movements) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === movementId) return list[i];
    return null;
  }
  /* The only gate a movement may pass: the exact movementId the
     student picked, for the exact entityId they picked it from.
     No default, no substitute, no strongest-first. */
  function validateMovementSelection(data, contract) {
    contract = contract || {};
    if (!contract.movementId)
      return { ok: false, errorAr: 'ما اخترت حركة بعد — اختر الحركة بنفسك أولاً، وما حتشتغل أي حركة افتراضية.' };
    var mv = movementById(data, contract.movementId);
    if (!mv)
      return { ok: false, errorAr: 'الحركة المختارة «' + contract.movementId + '» غير موجودة في قائمة حركات النواة، فما حنبدّلها بحركة تانية.' };
    if (contract.entityId) {
      var ent = entityById(data, contract.entityId);
      if (!ent) {
        /* A core muscle picked from the chooser list needs no identity
           record to play its own driven movement (Fariss device:
           Abductor pollicis longus blocked by the 491 registry).
           Resolve by normalized name AND by the entityId slug
           ('atlas:abductor-pollicis-longus-muscle', stale cached
           callers that send no name, atlas names keeping the
           'muscle' suffix) — exact normalized equality only, and
           the movement must be one that muscle actually drives. */
        var cand = {};
        if (contract.name) cand[tokensOf(contract.name).join(' ')] = 1;
        var slug = String(contract.entityId).replace(/^(atlas|muscle|region):/, '').replace(/-/g, ' ');
        cand[tokensOf(slug).join(' ')] = 1;
        var coreRefs = null;
        var mkeys = Object.keys(data.muscles || {});
        for (var mi = 0; mi < mkeys.length; mi++)
          if (cand[tokensOf(mkeys[mi]).join(' ')]) { coreRefs = data.muscles[mkeys[mi]]; break; }
        if (coreRefs && coreRefs.some(function (r) { return r.id === contract.movementId; }))
          return { ok: true, movement: mv, entity: null,
            contract: { entityId: null, side: contract.side || null, movementId: contract.movementId } };
        return { ok: false, errorAr: 'العضلة المختارة غير موجودة في سجل الهويات (491)، فما حنربطها بحركة من عندنا.' };
      }
      var driven = [];
      (ent.core || []).forEach(function (coreName) {
        ((data.muscles || {})[coreName] || []).forEach(function (r) { driven.push(r.id); });
      });
      if (driven.indexOf(contract.movementId) < 0)
        return { ok: false, errorAr: 'حركة «' + (mv.arSci || mv.ar) + '» ما من حركات «' + titleCase(ent.key) +
          '» المشغّلة في النواة، فما حنشغّلها ولا نبدّلها بغيرها.' };
      return { ok: true, movement: mv, entity: ent,
        contract: { entityId: contract.entityId, side: contract.side || null, movementId: contract.movementId } };
    }
    return { ok: true, movement: mv, entity: null,
      contract: { entityId: null, side: contract.side || null, movementId: contract.movementId } };
  }

  /* ---------- driving the HBD core precisely ---------- */
  function textOf(el) { return el ? String(el.textContent || '').trim() : ''; }
  function currentMovementName(doc) {
    var h = doc.querySelector('.pick-move h1');
    if (h) return textOf(h);
    /* .42 root fix (Fariss landscape/tablet: every movement stopped,
       even online): the core's wide layout has NO .pick-move at all —
       nav.moves is permanently open and the current movement is only
       marked aria-current. Waiting for .pick-move waited forever. */
    var cur = doc.querySelector('nav.moves button.move[aria-current]');
    return cur ? textOf(cur) : null;
  }
  function isPlaying(doc) {
    var b = doc.querySelector('button.play');
    return !!(b && (b.getAttribute('aria-label') || '') === 'Pause');
  }
  /* Plays exactly mv (already contract-validated) in the core frame.
     Pauses any different/default movement first, opens the list via
     .pick-move (never by clicking a movement name), clicks the exact
     nav.moves button, then verifies aria-current / current heading.
     On any failure nothing else is started and the stage is named. */
  function driveCoreMovement(doc, mv, opts) {
    opts = opts || {};
    var waitFor = opts.waitFor || function (fn) { return Promise.resolve(fn()); };
    var result = { ok: false, stage: 'start', movementId: mv.id,
      currentBefore: null, pausedDefault: false, verified: false, sideApplied: false };
    function fail(stage) { result.stage = stage; return result; }
    /* .35 root fix (Fariss/browser: Shoulder medial rotation auto-play
       failed explicitly, manual worked): the old chain clicked Move
       once, .pick-move once and the movement once, each landing in a
       core that was still mounting (dialog animation / WASM load), so
       a single lost click failed the whole play. Now every step is a
       bounded state machine: enter Move until .pick-move exists, open
       the list until nav.moves exists (never toggling an open list
       shut), click ONLY the exact movement, verify heading/aria, and
       retry that same movement once if the first click was lost.
       No default, no substitute, ever. */
    function navButtons() {
      var b = doc.querySelectorAll('nav.moves button.move');
      return b && b.length ? b : null;
    }
    function verifiedNow() {
      if (currentMovementName(doc) === mv.name) return true;
      var cur = doc.querySelector('nav.moves button.move[aria-current]');
      return !!(cur && textOf(cur) === mv.name);
    }
    function ensurePlaying() {
      if (!isPlaying(doc)) {
        var play = doc.querySelector('button.play');
        if (play) play.click();
      }
    }
    var lastModeClick = 0;
    return waitFor(function () {
      var pick = doc.querySelector('.pick-move');
      if (pick) return pick;
      if (navButtons()) return true; /* .42 wide layout: list already open, no .pick-move exists */
      /* Core shell shows mode buttons before the engine is ready; a
         single early Move click is lost. Re-click the exact Move mode
         button (throttled) until Move mode actually mounts. */
      var now = Date.now();
      if (now - lastModeClick > 250) { /* .38 ≤1s budget */
        var modes = doc.querySelectorAll('button.mode');
        for (var i = 0; i < modes.length; i++)
          if (textOf(modes[i]) === 'Move') { lastModeClick = now; modes[i].click(); break; }
      }
      return null;
    }, 60000).then(function (pick) {
      if (!pick) return fail('core-not-ready');
      result.currentBefore = currentMovementName(doc);
      if (result.currentBefore && result.currentBefore !== mv.name && isPlaying(doc)) {
        doc.querySelector('button.play').click();
        result.pausedDefault = true;
      }
      if (result.currentBefore === mv.name) {
        result.verified = true; ensurePlaying();
        result.ok = true; result.stage = 'already-current';
        return result;
      }
      function openList(attempt) {
        if (navButtons()) return Promise.resolve(navButtons());
        if (attempt >= 4) return Promise.resolve(null);
        var p = doc.querySelector('.pick-move');
        if (p) p.click();   /* opens nav.moves; starts nothing */
        return waitFor(navButtons, 2000) /* .37: 5s x4 retries added up to ~20s of dead wait */.then(function (btns) {
          return btns || openList(attempt + 1);
        });
      }
      function attemptPlay(attempt) {
        return openList(0).then(function (btns) {
          if (!btns) return fail('movement-list-not-open');
          var target = null;
          for (var i = 0; i < btns.length; i++)
            if (textOf(btns[i]) === mv.name) { target = btns[i]; break; }
          if (!target) return fail('movement-not-in-list');
          if (target.scrollIntoView) {
            try { target.scrollIntoView({ block: 'center' }); } catch (e) {}
          }
          target.click();   /* the one movement ever clicked */
          return waitFor(function () { return verifiedNow() ? true : null; }, 4000) /* .42: core re-render can lag the click on a busy phone; re-clicking early restarts that render. Success still returns the instant it verifies. */
            .then(function (verified) {
              if (!verified) {
                if (attempt < 2 && !verifiedNow()) return attemptPlay(attempt + 1);
                return fail('movement-not-verified');
              }
              result.verified = true;
              if (opts.side && mv.sides === 'one') {
                var want = opts.side === 'right' ? 'Right' : 'Left';
                var choices = doc.querySelectorAll('button.choice-item');
                for (var j = 0; j < choices.length; j++)
                  if (textOf(choices[j]) === want) { choices[j].click(); result.sideApplied = true; break; }
              }
              ensurePlaying();
              result.ok = true; result.stage = 'played';
              result.attempts = attempt + 1;
              return result;
            });
        });
      }
      return attemptPlay(0);
    });
  }

  /* Suggestion box geometry: under the search field, inside the
     phone viewport, never clipped off-screen. Pure for testing. */
  function suggestBoxPosition(rect, vw, vh) {
    var margin = 8;
    var width = Math.min(vw - margin * 2, Math.max(rect.width, Math.min(340, vw - margin * 2)));
    var left = Math.max(margin, Math.min(rect.left, vw - width - margin));
    var top = rect.bottom + 6;
    var maxHeight = Math.max(160, Math.min(Math.round(vh * 0.55), vh - top - margin));
    return { left: left, top: top, width: width, maxHeight: maxHeight };
  }

  var api = { normalize: normalize, tokensOf: tokensOf, buildEntries: buildEntries,
    searchEntries: searchEntries, entityById: entityById, movementById: movementById,
    validateMovementSelection: validateMovementSelection,
    driveCoreMovement: driveCoreMovement, currentMovementName: currentMovementName,
    suggestBoxPosition: suggestBoxPosition, scoreTokens: scoreTokens,
    weightedTokens: weightedTokens, errorAr: errorAr, shortLabel: shortLabel,
    detailLabel: detailLabel, splitPart: splitPart, nameFor: nameFor,
    SYSTEMS: SYSTEMS, systemName: systemName, summonGateDecision: summonGateDecision,
    REGIONS: REGIONS, ABBREV: ABBREV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexIdentitySearch = api;
})(typeof window !== 'undefined' ? window : null);
