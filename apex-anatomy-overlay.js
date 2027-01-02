/* APEX 27 — Anatomy Overlay (reader summon) v1.4 — Sameh Doss coloured bones + pack preflight honesty (v5.275) · 2026-12-21
 * v1.3 (Fariss 2026-12-21 20:41 CAT): bones are COLOURED, never grey — each
 * bone/part gets its own saturated textbook colour (Sameh Doss style: blue
 * ilium, red-orange ischium, teal sacrum…) with dark-rim shading, instead of
 * the grey material baked into the GLB packs. Background stays 100%
 * transparent and the organ opaque; offline summon unchanged.
 * Fariss decision 2026-12-21 18:46 CAT: from inside the PDF/PPT reader, one
 * tap summons an anatomical structure from the anatomy packs and shows it
 * floating above the document — free 360° orbit, zoom, no reader freeze.
 *
 * Design contract (deputy acceptance criteria, applied literally):
 *  - Summon button in BOTH the PDF and the PPT reader (bar + tools strip +
 *    the floating rd-float handle phones see when tools are hidden).
 *  - The correct chosen structure is summoned (FJ id -> exactly one LOD1 pack).
 *  - Independent layer above the document: the reader is never unmounted;
 *    reading position (page + scroll + tools state) is snapshotted on open
 *    and restored+verified on close.
 *  - 360° orbit + zoom in/out; English name only after tapping the model.
 *  - Async single-pack load with progress; WebGL fully disposed on close.
 *
 * Integration: ONE <script defer src="apex-anatomy-overlay.js"> tag. The
 * module self-injects its buttons via MutationObserver — no reader code is
 * modified. Public API: window.ApexAnatomyOverlay {open, summon, close,
 * minimize, restore, state, rotateBy, zoomBy, search, ready}.
 * Other teams can summon via: dispatchEvent(new CustomEvent(
 *   'apex:summon-anatomy', {detail:{fj:'FJ3259'}}))  // or {fjs:[...]} / {query:'femur'}
 *
 * Geometry source: BodyParts3D 4.0 packs (CC BY 4.0, DBCLS). Default pack
 * dir is ./anatomy/ (the same packs the APEX anatomy viewer uses, already
 * in the device anatomy cache, full musculoskeletal coverage); falls back
 * to ./living-trial/models/. Three.js is lazy-imported from
 * ./living-trial/vendor/ — nothing 3D loads until the first summon.
 */
(function () {
  'use strict';
  if (window.ApexAnatomyOverlay) return;

  var CFG = Object.assign({
    base: './',
    vendor: 'living-trial/vendor/',
    index: 'apex-anatomy-overlay-index.json',
    packDirs: ['anatomy/', 'living-trial/models/'],
    cacheName: 'apex-anatomy-za-v1',
    samehMap: 'sameh-overlay-map.json'
  }, window.APEX_ANATOMY_OVERLAY_CONFIG || {});
  try {
    var cs = document.currentScript;
    if (cs && cs.src && !window.APEX_ANATOMY_OVERLAY_CONFIG) CFG.base = cs.src.replace(/[^/]*$/, '');
  } catch (e) { /* keep default */ }
  var url = function (p) { return new URL(p, new URL(CFG.base, location.href)).href; };
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };

  // ---------------------------------------------------------- index/search
  var INDEX = null, indexPromise = null, byFj = new Map();
  function loadIndex() {
    if (INDEX) return Promise.resolve(INDEX);
    if (indexPromise) return indexPromise;
    indexPromise = (async function () {
      var txt = null;
      try { var r = await fetch(url(CFG.index)); if (r.ok) txt = await r.text(); } catch (e) { /* cache below */ }
      if (!txt) { try { var c = await caches.open(CFG.cacheName); var hit = await c.match(CFG.index); if (hit) txt = await hit.text(); } catch (e) { /* ignore */ } }
      if (!txt) throw new Error(L('تعذّر تحميل فهرس البنى', 'Could not load the structure index'));
      var doc = JSON.parse(txt);
      INDEX = doc.items.map(function (it) {
        return { fj: it[0], en: it[1], ar: it[2], side: it[3], sys: it[4], pack: doc.packs[it[5]] };
      });
      byFj = new Map(INDEX.map(function (x) { return [x.fj, x]; }));
      Object.keys(doc.legacy || {}).forEach(function (oldId) { var hit = byFj.get(doc.legacy[oldId]); if (hit && !byFj.has(oldId)) byFj.set(oldId, hit); });
      try { var c2 = await caches.open(CFG.cacheName); await c2.put(CFG.index, new Response(txt)); } catch (e) { /* optional */ }
      return INDEX;
    })();
    indexPromise.catch(function () { indexPromise = null; });
    return indexPromise;
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim(); }
  function search(q, limit) {
    if (!INDEX) return [];
    q = norm(q); if (!q) return INDEX.slice(0, limit || 60);
    var toks = q.split(/\s+/), out = [];
    for (var i = 0; i < INDEX.length; i++) {
      var x = INDEX[i], hay = norm(x.en) + ' ' + norm(x.ar) + ' ' + x.fj.toLowerCase();
      var ok = true, score = 0;
      for (var t = 0; t < toks.length; t++) { var p = hay.indexOf(toks[t]); if (p < 0) { ok = false; break; } score += 100 - Math.min(40, p); }
      if (ok) out.push({ x: x, s: score + (norm(x.en).indexOf(q) === 0 ? 50 : 0) });
    }
    out.sort(function (a, b) { return b.s - a.s || a.x.en.localeCompare(b.x.en); });
    return out.slice(0, limit || 60).map(function (o) { return o.x; });
  }
  function resolve(q) { // fj id, exact EN, or best search hit
    if (!q) return null;
    if (byFj.has(q)) return byFj.get(q);
    var nq = norm(q);
    var exact = INDEX && INDEX.find(function (x) { return norm(x.en) === nq; });
    return exact || (search(q, 1)[0] || null);
  }


  /* v5.374 Fariss: «اربط الاستدعاء بكلمة محددة داخل PDF/PPT» — tapping a
     specific anatomical word in the document summons that structure above
     the same page/slide, with its explanation/text open. Matching is exact
     phrase matching against the BodyParts3D index (EN + AR + aliases +
     named bone parts), longest phrase around the tapped word wins; generic
     words alone never summon. No DOM rewriting of the reader text layer,
     so PDF positions/selection/highlights stay untouched. */
  var WORD_ALIASES = {
    'shoulder blade': 'scapula', 'collarbone': 'clavicle', 'collar bone': 'clavicle',
    'thigh bone': 'femur', 'thighbone': 'femur', 'kneecap': 'patella', 'knee cap': 'patella',
    'shin bone': 'tibia', 'shinbone': 'tibia', 'calf bone': 'fibula', 'breastbone': 'sternum',
    'breast bone': 'sternum', 'jawbone': 'mandible', 'jaw bone': 'mandible',
    'cheekbone': 'zygomatic bone', 'cheek bone': 'zygomatic bone', 'tailbone': 'coccyx',
    'heel bone': 'calcaneus', 'upper arm bone': 'humerus', 'hip bone': 'hip bone',
    'لوح الكتف': 'scapula', 'عظم الكتف': 'scapula', 'الترقوة': 'clavicle', 'ترقوة': 'clavicle',
    'عظم الفخذ': 'femur', 'عظمة الفخذ': 'femur', 'عظم العضد': 'humerus', 'العضد': 'humerus',
    'الكعبرة': 'radius', 'الزند': 'ulna', 'الرضفة': 'patella', 'صابونة الركبة': 'patella',
    'عظم الساق': 'tibia', 'القصبة': 'tibia', 'الشظية': 'fibula', 'عظم الورك': 'hip bone',
    'القص': 'sternum', 'عظم القص': 'sternum', 'الفك السفلي': 'mandible', 'العجز': 'sacrum',
    'العصعص': 'coccyx', 'العقب': 'calcaneus', 'عظم العقب': 'calcaneus', 'الجمجمة': 'skull'
  };
  var WORD_GENERIC = { head:1, body:1, neck:1, surface:1, process:1, part:1, region:1, area:1, system:1, muscle:1, bone:1, artery:1, vein:1, nerve:1, joint:1, ligament:1, cartilage:1, skin:1, blood:1, left:1, right:1, upper:1, lower:1, anterior:1, posterior:1, medial:1, lateral:1, superior:1, inferior:1, internal:1, external:1, major:1, minor:1, longus:1, brevis:1, 'رأس':1, 'جسم':1, 'عنق':1, 'سطح':1, 'جزء':1, 'عضلة':1, 'عظم':1, 'عظمة':1, 'شريان':1, 'وريد':1, 'عصب':1, 'مفصل':1 };
  var wordIndex = null;
  function wordTokens(text) { return String(text || '').match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) || []; }
  function wordNormToken(tok) {
    var t = norm(tok).replace(/['’]s$/, '').replace(/-/g, ' ');
    t = t.split(/\s+/).map(function (w) {
      if (/^ال[\u0600-\u06ff]{3,}$/.test(w)) w = w.slice(2);
      if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + 'y';
      else if (/(ses|xes|zes|ches|shes)$/.test(w)) w = w.slice(0, -2);
      else if (/s$/.test(w) && !/ss$/.test(w) && w.length > 3) w = w.slice(0, -1);
      return w;
    }).join(' ');
    return t;
  }
  function phraseKey(text) { return wordTokens(text).map(wordNormToken).join(' ').replace(/\s+/g, ' ').trim(); }
  function buildWordIndex() {
    if (wordIndex || !INDEX) return wordIndex;
    wordIndex = new Map();
    var add = function (key, val) { if (!key) return; if (!wordIndex.has(key)) wordIndex.set(key, []); wordIndex.get(key).push(val); };
    INDEX.forEach(function (x) {
      add(phraseKey(x.en), { item: x });
      add(phraseKey(String(x.ar || '').replace(/\s*[—-]\s*(يمين|يسار)\s*$/, '')), { item: x });
    });
    Object.keys(WORD_ALIASES).forEach(function (alias) {
      var target = phraseKey(WORD_ALIASES[alias]);
      (wordIndex.get(target) || []).forEach(function (v) { add(phraseKey(alias), v); });
    });
    // named bone parts: «greater trochanter» / «head of femur» -> femur + part
    var seenBone = {};
    INDEX.forEach(function (x) {
      if (!isBone(x)) return;
      var en = String(x.en || '').toLowerCase(), parts = bonePartsFor(x);
      var boneKey = en + '|' + (x.side || ''); /* P1: both sides need part entries, else 'head of right femur' summoned the left */
      if (!parts || seenBone[boneKey]) return; seenBone[boneKey] = 1;
      parts.forEach(function (p) {
        var val = { item: x, part: p[0], boneEn: x.en };
        add(phraseKey(p[0] + ' of ' + x.en), val);
        add(phraseKey(x.en + ' ' + p[0]), val);
        if (wordTokens(p[0]).length >= 2) add(phraseKey(p[0]), val);
      });
    });
    return wordIndex;
  }
  function sideFromTokens(tokens) {
    var joined = ' ' + tokens.map(wordNormToken).join(' ') + ' ';
    if (/ (right|يمين|يمني|ايمن) /.test(joined)) return 'right';
    if (/ (left|يسار|يسري|ايسر) /.test(joined)) return 'left';
    return null;
  }
  function pickWordHit(vals, tokens) {
    if (!vals || !vals.length) return null;
    var side = sideFromTokens(tokens);
    var sorted = vals.slice().sort(function (a, b) {
      var sa = (side && a.item.side === side ? 4 : 0) + (a.part ? 1 : 0) + (a.item.sys === 'skeleton' ? 1 : 0);
      var sb = (side && b.item.side === side ? 4 : 0) + (b.part ? 1 : 0) + (b.item.sys === 'skeleton' ? 1 : 0);
      return sb - sa;
    });
    return sorted[0];
  }
  function resolveWordContext(tokens, tapIdx) {
    if (!INDEX || !tokens || !tokens.length) return null;
    buildWordIndex();
    var best = null;
    if (isHeartQuery(tokens[tapIdx] || '')) { var hw2 = INDEX.find(function (x) { return /^wall of ventricle$/i.test(x.en); }); if (hw2) return { item: hw2, part: null, boneEn: null, phrase: 'heart', score: 999 }; }
    for (var len = Math.min(6, tokens.length); len >= 1; len--) {
      for (var start = Math.max(0, tapIdx - len + 1); start <= Math.min(tapIdx, tokens.length - len); start++) {
        var phraseTokens = tokens.slice(start, start + len);
        if (len === 1 && WORD_GENERIC[wordNormToken(phraseTokens[0])]) continue;
        var vals = wordIndex.get(phraseKey(phraseTokens.join(' ')));
        if (!vals) { /* 'head of right femur': side is matched separately, not part of the phrase key */
          var noSide = phraseTokens.filter(function (t) { return !/^(right|left|يمين|يسار|ايمن|ايسر)$/i.test(wordNormToken(t)); });
          if (noSide.length && noSide.length < phraseTokens.length)
            vals = wordIndex.get(phraseKey(noSide.join(' ')));
        }
        if (!vals) continue;
        var hit = pickWordHit(vals, tokens);
        var score = len * 100 + (hit.part ? 5 : 0) + (hit.item.sys === 'skeleton' ? 2 : 0);
        if (!best || score > best.score) best = { item: hit.item, part: hit.part || null, boneEn: hit.boneEn || null, phrase: phraseTokens.join(' '), score: score };
      }
      if (best) return best; // longest exact phrase around the tapped word wins
    }
    /* P1 accuracy: a whole muscle the atlas only carries as heads/parts
       ('pectoralis major', 'biceps brachii', 'deltoid') summoned nothing.
       Contiguous-token containment over part names, side-filtered when a
       side was written, summons every matching part of that side —
       never one arbitrary head passed off as the whole. */
    var sideWanted = sideFromTokens(tokens);
    for (var len2 = Math.min(4, tokens.length); len2 >= 1; len2--) {
      for (var start2 = Math.max(0, tapIdx - len2 + 1); start2 <= Math.min(tapIdx, tokens.length - len2); start2++) {
        var pt = tokens.slice(start2, start2 + len2).map(wordNormToken)
          .filter(function (t) { return t && !/^(right|left|يمين|يسار|ايمن|ايسر)$/.test(t); });
        if (!pt.length || (pt.length === 1 && (WORD_GENERIC[pt[0]] || pt[0].length < 5))) continue;
        var needle = ' ' + pt.join(' ') + ' ';
        var matches = INDEX.filter(function (x) {
          if (sideWanted && x.side && x.side !== sideWanted) return false;
          /* fascia/bursa/region are not the muscle itself */
          if (!/fascia|bursa|region/.test(pt.join(' ')) && /\b(fascia|bursa|region)\b/i.test(x.en)) return false;
          var hay = ' ' + wordTokens(x.en).map(wordNormToken).join(' ') + ' ';
          return hay.indexOf(needle) >= 0;
        });
        if (matches.length && matches.length <= 12) {
          var first = matches.slice().sort(function (a, b) { return a.en.length - b.en.length; })[0];
          return { item: first, part: null, boneEn: null, phrase: pt.join(' '),
            fjs: matches.map(function (x) { return x.fj; }), wholeParts: matches.length,
            score: len2 * 50 };
        }
      }
    }
    return null;
  }
  function resolveWordText(text, context) {
    if (isHeartQuery(text)) { var hw = INDEX && INDEX.find(function (x) { return /^wall of ventricle$/i.test(x.en); }); if (hw) return { item: hw, part: null, boneEn: null, phrase: 'heart', score: 999 }; }
    var tokens = wordTokens(text);
    if (!tokens.length) return null;
    var best = null;
    for (var i = 0; i < tokens.length; i++) {
      var hit = resolveWordContext(tokens, i);
      if (hit && (!best || hit.score > best.score)) best = hit;
    }
    if (!best) return null;
    /* Fariss P1: part + side + surrounding context. Side may come from the
       highlighted text itself or the surrounding page text; if neither
       names a side and both sides exist, NEVER guess — explicit options. */
    /* Parallel merge: side written in the TEXT itself is trusted;
       side found only in surrounding context is NOT reliable (it may
       belong to another structure) — it becomes a labelled hint in
       the options, never a silent guess. */
    var side = sideFromTokens(tokens);
    var contextSide = side ? null : sideFromTokens(wordTokens(context || ''));
    if (side) {
      if (best.fjs && best.fjs.length) {
        var sided = best.fjs.map(function (fj) { return byFj.get(fj); }).filter(function (x) { return x && x.side === side; });
        if (sided.length) { best.fjs = sided.map(function (x) { return x.fj; }); best.item = sided[0]; }
      } else if (best.item && best.item.side && best.item.side !== side) {
        var alt = INDEX.find(function (x) { return x.en === best.item.en && x.side === side; });
        if (alt) best.item = alt;
      }
      best.sideResolved = side;
      return best;
    }
    var baseEn = String(best.item.en || '').replace(/\s+muscle$/i, '');
    if (best.fjs && best.fjs.length > 1) {
      var items = best.fjs.map(function (fj) { return byFj.get(fj); }).filter(Boolean);
      var L = items.filter(function (x) { return x.side === 'left'; });
      var R = items.filter(function (x) { return x.side === 'right'; });
      if (L.length && R.length) {
        best.ambiguous = true;
        var hint = contextSide ? ' (حسب السياق — أكّد بنفسك)' : '';
        best.options = [
          { label: baseEn + ' — يسار Left (كل الأجزاء)' + (contextSide === 'left' ? hint : ''), fjs: L.map(function (x) { return x.fj; }) },
          { label: baseEn + ' — يمين Right (كل الأجزاء)' + (contextSide === 'right' ? hint : ''), fjs: R.map(function (x) { return x.fj; }) },
          { label: baseEn + ' — الجهتان معاً Both sides', fjs: best.fjs.slice() }
        ];
        if (contextSide === 'right') best.options = [best.options[1], best.options[0], best.options[2]];
      }
      return best;
    }
    if (best.item && best.item.side) {
      var other = INDEX.find(function (x) { return x.en === best.item.en && x.side && x.side !== best.item.side; });
      if (other) {
        var left = best.item.side === 'left' ? best.item : other;
        var right = best.item.side === 'right' ? best.item : other;
        best.ambiguous = true;
        var hint2 = contextSide ? ' (حسب السياق — أكّد بنفسك)' : '';
        best.options = [
          { label: left.en + ' — يسار Left' + (contextSide === 'left' ? hint2 : ''), fjs: [left.fj] },
          { label: right.en + ' — يمين Right' + (contextSide === 'right' ? hint2 : ''), fjs: [right.fj] }
        ];
        if (contextSide === 'right') best.options.reverse();
      }
    }
    return best;
  }
  /* Ambiguous summon: explicit options, never a guessed side/part. */
  function showAmbiguous(hit, word) {
    S.ambiguousOptions = (hit.options || []).map(function (o) { return o.label; });
    showPicker().then(function () {
      setTitle(L('ياتو واحد بالضبط؟', 'Which one exactly?'),
        L('النص ما حدّد الجهة/الجزء بدقة — اختر بنفسك، ما بنخمّن: «' + (word || hit.phrase || '') + '»',
          'The text did not specify side/part exactly — choose, we never guess: "' + (word || hit.phrase || '') + '"'));
      els.count.textContent = L('خيارات مطابقة: ', 'Matching options: ') + hit.options.length;
      els.list.textContent = '';
      hit.options.forEach(function (o) {
        els.list.append(h('button', { class: 'axo-row', type: 'button', role: 'option', 'data-axo-option': o.label,
          onclick: function () { S.ambiguousOptions = null; summon(o.fjs); } },
          h('span', {}, h('span', { class: 'en', text: o.label }),
            h('span', { class: 'meta', text: L('استدعاء صريح باختيارك', 'Explicit summon by your choice') })),
          h('span', { class: 'fj', text: '🦴' })));
      });
    });
  }
  /* THE one summon gate: every path (word tap, highlight button,
     term lens, saved restore, query, quick chip) ends here.
     Ambiguous -> options; no explicit intent -> explicit confirm
     button; only then summon. Highlight alone never reaches here. */
  function showSummonGate(hit, word, opts) {
    opts = opts || {};
    var S3 = window.ApexIdentitySearch;
    var decision = S3 && S3.summonGateDecision
      ? S3.summonGateDecision(hit, opts)
      : (hit && hit.ambiguous ? { action: 'options' } : opts.explicit ? { action: 'summon' } : { action: 'confirm' });
    if (decision.action === 'absent') { showPicker(); return; }
    if (decision.action === 'options') { showAmbiguous(hit, word); return; }
    if (decision.action === 'summon') {
      open(Object.assign({}, opts, { query: null, wordHit: hit, word: word, explicit: true }));
      return;
    }
    var nm = S3 && S3.nameFor ? S3.nameFor(hit.item.en, hit.item.ar, hit.item.side) : null;
    S.ambiguousOptions = null;
    showPicker().then(function () {
      setTitle(L('استدعاء صريح؟', 'Explicit summon?'),
        L('ضغطت كلمة تشريحية — ما بنستدعي إلا بطلبك الصريح: «' + (word || hit.phrase || '') + '»',
          'You tapped an anatomical word — nothing summons without your explicit request: "' + (word || hit.phrase || '') + '"'));
      els.count.textContent = '';
      els.list.textContent = '';
      els.list.append(h('button', { class: 'axo-row', type: 'button', role: 'option', 'data-axo-confirm': '1',
        onclick: function () { open(Object.assign({}, opts, { query: null, wordHit: hit, word: word, explicit: true })); } },
        h('span', {}, h('span', { class: 'en', text: '🦴 ' + L('استدعاء ', 'Summon ') + (nm ? nm.card : hit.item.en) }),
          h('span', { class: 'meta', text: nm ? nm.arNote : '' })),
        h('span', { class: 'fj', text: '🦴' })));
      els.list.append(h('button', { class: 'axo-row', type: 'button', role: 'option',
        onclick: function () { showPicker(); } },
        h('span', {}, h('span', { class: 'en', text: L('اختيار بنية أخرى', 'Pick another structure') }),
          h('span', { class: 'meta', text: L('بحث يدوي', 'Manual search') })),
        h('span', { class: 'fj', text: '🔎' })));
    });
  }
  function wordContextAt(x, y) {
    var node = null, off = 0;
    if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } }
    else if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset; } }
    if (!node || node.nodeType !== 3 || !node.parentElement) return null;
    var container = node.parentElement.closest('.textLayer, .ppt-slide, .ocr-layer');
    if (!container) return null;
    var nodes = [], walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT), n;
    while ((n = walker.nextNode())) { if (n.textContent && n.textContent.trim()) nodes.push(n); }
    var idx = nodes.indexOf(node); if (idx < 0) return null;
    var tokens = [], tapIdx = -1;
    for (var i = Math.max(0, idx - 8); i <= Math.min(nodes.length - 1, idx + 8); i++) {
      var toks = wordTokens(nodes[i].textContent);
      if (nodes[i] === node) {
        var before = nodes[i].textContent.slice(0, off);
        tapIdx = tokens.length + Math.max(0, wordTokens(before).length - (/\S$/.test(before) ? 1 : 0));
        if (tapIdx >= tokens.length + toks.length) tapIdx = tokens.length + toks.length - 1;
      }
      tokens.push.apply(tokens, toks);
    }
    if (tapIdx < 0 || !tokens.length) return null;
    return { tokens: tokens, tapIdx: tapIdx, word: tokens[tapIdx] };
  }
  function wireWordLink(root) {
    if (!root || root.dataset.axoWord) return;
    root.dataset.axoWord = '1';
    var down = null, suppressClickUntil = 0;
    root.addEventListener('pointerdown', function (e) {
      if (e.isPrimary === false) return;
      down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
    }, true);
    root.addEventListener('pointerup', function (e) {
      if (!down || e.pointerId !== down.id) return;
      var d = down; down = null;
      if (Date.now() - d.t > 450 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return; // scroll/drag/long-press selection untouched
      var selNow = window.getSelection && window.getSelection();
      if (selNow && !selNow.isCollapsed) return; /* P1 Fariss: highlighting alone never summons; selection bar's explicit 🦴 button does */
      if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea, .pdf-hlbar, .axo-root, .pdf-hl, .ppt-hl, [class*="highlight"]')) return; /* highlight tap never summons */
      var ctx = wordContextAt(e.clientX, e.clientY);
      if (!ctx) return;
      var fire = function () {
        var hit = resolveWordContext(ctx.tokens, ctx.tapIdx);
        if (!hit) return false;
        var checked = resolveWordText(hit.phrase, ctx.tokens.join(' '));
        if (checked) hit = checked;
        suppressClickUntil = Date.now() + 600;
        /* Fariss: highlighting/tapping a word NEVER summons or opens the
           picker. Only an explicit tap on this chip does. */
        var oldChip = root.querySelector(':scope > .axo-word-chip'); if (oldChip) oldChip.remove();
        var chip = document.createElement('button');
        chip.type = 'button'; chip.className = 'axo-word-chip';
        chip.textContent = '🦴 استدعاء ' + hit.phrase;
        chip.style.cssText = 'position:absolute;inset-inline-end:10px;bottom:76px;z-index:30;min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid var(--border,#ccc);background:var(--surface,#fff);color:var(--text,#111);font-weight:800;box-shadow:0 4px 16px rgba(0,0,0,.25)';
        chip.onclick = function () { chip.remove(); open({ root: root }); showSummonGate(hit, hit.phrase, { root: root, page: (window.APEX_CURSOR || {}).page || null, explicit: true }); };
        if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
        root.appendChild(chip);
        setTimeout(function () { if (chip.isConnected) chip.remove(); }, 6000);
        return true;
      };
      if (INDEX) { if (fire()) { e.preventDefault(); e.stopPropagation(); } }
      else loadIndex().then(fire).catch(function () { /* picker still works */ });
    }, true);
    root.addEventListener('click', function (e) {
      if (Date.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  // ---------------------------------------------------------- Sameh Doss colours
  // Textbook palette: every bone/part its own saturated colour, fixed per
  // bone on every screen; right/left share the colour (side shown by name).
  var BONE_COLORS = [
    [/ilium|iliac/i, '#2e7cd6'], [/ischium|ischial/i, '#e4572e'],
    [/pubis|pubic/i, '#e8a100'], [/sacrum|sacral/i, '#17a398'],
    [/coccyx|coccygeal/i, '#7c4dbd'], [/femur|femoral/i, '#3fa7d6'],
    [/patella/i, '#e63946'], [/tibia|tibial/i, '#2a9d8f'],
    [/fibula|fibular|perone/i, '#f4842c'], [/talus|talar/i, '#4361ee'],
    [/calcane/i, '#d90429'], [/navicular/i, '#00a6a6'],
    [/cuboid/i, '#e8a100'], [/medial cuneiform/i, '#8ac926'],
    [/intermediate cuneiform/i, '#2e7d32'], [/lateral cuneiform/i, '#5e9b3a'],
    [/cuneiform/i, '#5e9b3a'], [/sesamoid/i, '#ff70a6'],
    [/metatars/i, '#ef476f'], [/phalan/i, '#118ab2'],
    [/acetabul/i, '#00a6a6'], [/hip bone|innominate|pelvic bone/i, '#2e7cd6'],
    [/humerus|humeral/i, '#2e7cd6'], [/radius|radial/i, '#e4572e'],
    [/ulna|ulnar/i, '#17a398'], [/scapula|scapular/i, '#f4842c'],
    [/clavicle|clavicular/i, '#7c4dbd'], [/sternum|sternal/i, '#e63946'],
    [/rib|costal/i, '#3fa7d6'], [/vertebr/i, '#2a9d8f'],
    [/skull|cranium|cranial/i, '#e8a100'], [/mandible|mandibular/i, '#ef476f'],
    [/maxilla|maxillary/i, '#118ab2'], [/carpal|metacarp/i, '#5e9b3a'],
    [/zygomatic/i, '#06d6a0'], [/temporal/i, '#8338ec'],
    [/parietal/i, '#fb5607'], [/frontal/i, '#e8a100'],
    [/occipital/i, '#3a86ff'], [/sphenoid/i, '#ff006e'],
    [/ethmoid/i, '#00b4a2'], [/hyoid/i, '#ff70a6'],
    [/tarsal/i, '#4361ee']
  ];
  var BONE_CYCLE = ['#2e7cd6', '#e4572e', '#17a398', '#e8a100', '#7c4dbd', '#3fa7d6', '#e63946', '#2a9d8f', '#f4842c', '#4361ee', '#ef476f', '#118ab2'];
  function isBone(x) {
    return !!x && (x.sys === 'skeleton' || x.sys === 'lower-exact' || /skeleton|lower-exact/.test(String(x.pack || '')));
  }
  /* v5.371 Fariss: «ألوان العظم حقيقية أهم شيء» — real bone: warm ivory /
     cream / pale tan, only a whisper of shade difference between bones so
     neighbours still read apart. No saturated textbook rainbow on bone. */
  var REAL_BONE = ['#ead9b8', '#e3d0a9', '#efe0c2', '#dcc49c', '#e7d3ae', '#d8bd92', '#ecdcba', '#e0cba2'];
  function boneColor(x) {
    var name = String((x && x.en) || '');
    var hsh = 0, str = name + '|' + ((x && x.fj) || '');
    for (var j = 0; j < str.length; j++) hsh = (hsh * 31 + str.charCodeAt(j)) >>> 0;
    return REAL_BONE[hsh % REAL_BONE.length];
  }

  /* v10-max Fariss heart 0/10 root cause: non-bone structures kept the
     GLB default material (packs carry NO materials) = grey fragments, and
     solid chamber cavities hid the valves. Real tissue colours now, and
     cavities are translucent so leaflets/cusps stay visible. Colours are
     presentation only; geometry is untouched BodyParts3D. */
  function organStyle(x) {
    var en = String((x && x.en) || '').toLowerCase(), sys = (x && x.sys) || '';
    if (/cavity of (ventricle|atrium)/.test(en)) return { c: /atrium/.test(en) ? '#7a2e4d' : '#8c2434', o: 0.16 };
    if (/leaflet|cusp of|valve/.test(en)) return { c: '#e8dcc4', o: 1 };
    if (/wall of (ventricle|atrium)|papillary|myocardium|heart/.test(en)) return { c: '#9e2b25', o: 1 };
    if (/coronary|aorta|artery|arterial|trunk/.test(en)) return { c: '#c0272d', o: 1 };
    if (/vein|vena cava|sinus/.test(en) && sys === 'cardiovascular') return { c: '#2b4c9b', o: 1 };
    if (/nerve|ganglion|plexus|brain|cerebr|cerebell|spinal cord/.test(en) || sys === 'nervous') return { c: '#e6d28a', o: 1 };
    if (/cartilage|meniscus|disc/.test(en) || sys === 'joints') return { c: '#bcd6e8', o: 1 };
    if (/ligament|tendon|fascia|aponeurosis/.test(en)) return { c: '#e3d3ae', o: 1 };
    if (sys === 'muscles' || /muscle/.test(en)) return { c: '#a83232', o: 1 };
    if (/lung|bronch|trachea|larynx|pleura/.test(en) || sys === 'respiratory') return { c: '#d98c8c', o: 1 };
    if (/liver/.test(en)) return { c: '#7c3a2d', o: 1 };
    if (/kidney|ureter|bladder/.test(en) || sys === 'urinary') return { c: '#8e3b46', o: 1 };
    if (/spleen|thymus|lymph/.test(en) || sys === 'lymphatic') return { c: '#6d4a7a', o: 1 };
    if (/skin|epidermis|dermis/.test(en) || sys === 'skin') return { c: '#d9a37e', o: 0.55 };
    if (sys === 'digestive') return { c: '#c47b58', o: 1 };
    if (sys === 'endocrine') return { c: '#b56576', o: 1 };
    if (sys === 'sensory') return { c: '#d9c9a3', o: 1 };
    if (sys === 'cardiovascular') return { c: '#a83232', o: 1 };
    return { c: '#c98a6b', o: 1 }; /* warm tissue, never grey */
  }
  function paintOrgan(THREE, mesh, x) {
    ensureNormals(mesh);
    var st = organStyle(x);
    mesh.material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(st.c), roughness: 0.55, metalness: 0,
      flatShading: !(mesh.geometry && mesh.geometry.attributes.normal),
      side: THREE.DoubleSide, transparent: st.o < 1, opacity: st.o,
      depthWrite: st.o >= 1, emissive: new THREE.Color(st.c).multiplyScalar(0.08)
    });
    mesh.userData.axoBaseOpacity = st.o;
    mesh.renderOrder = st.o < 1 ? 2 : 0;
  }
  /* Whole heart: BodyParts3D has NO single heart mesh and no pericardium /
     conduction system in these packs (absent = never invented). The heart
     is therefore an honest composite: every cardio-heart part (walls,
     cavities, 4 valves, papillary muscles) + the great vessels that exist
     in cardio-vessels. Beat motion is derived/educational, labelled. */
  var GREAT_VESSELS = ['ascending aorta', 'arch of aorta', 'superior vena cava', 'inferior vena cava', 'pulmonary artery'];
  function heartItems() {
    if (!INDEX) return [];
    var out = INDEX.filter(function (x) { return /^cardio-heart/.test(x.pack); });
    var seen = {};
    GREAT_VESSELS.forEach(function (name) {
      INDEX.filter(function (x) { return norm(x.en) === name; }).forEach(function (x) {
        var k = name + '|' + (x.side || ''); if (seen[k]) return; seen[k] = 1; out.push(x);
      });
    });
    return out;
  }
  function isHeartQuery(q) { return /^(heart|القلب|قلب)$/.test(norm(q).replace(/^ال/, '')) || norm(q) === 'heart'; }

  /* v5.368 Fariss: «لوّن أجزاء العظمة، واسم الجزء عند ضغطه» — same derived
     part anchors as the main viewer (bbox fractions, labelled derived).
     Each part painted its own colour on the bone; pressing a part shows
     ONLY that part's name. */
  /* v5.371 real-bone part shades: distinguishable ivory/tan/rose-grey steps,
     still unmistakably bone — the pressed part is named, not rainbowed. */
  var PART_COLORS = ['#efdfba','#dcc096','#c9a876','#e6cdb0','#d3ae83','#b98f5f','#e9d5a8','#cbb083','#a98a64','#e2c69c','#c4a87e','#d8ba8d','#b3946e'];
  var BONE_PARTS = [
      [/^scapula$/, [['Acromion',.82,.94,.5],['Coracoid process',.78,.86,.72],['Glenoid cavity',.9,.78,.5],['Suprascapular notch',.62,.95,.5],['Spine of scapula',.45,.82,.18],['Supraspinous fossa',.4,.9,.3],['Infraspinous fossa',.42,.55,.2],['Subscapular fossa',.42,.55,.8],['Superior border',.45,.97,.5],['Medial border',.08,.55,.5],['Lateral border',.8,.45,.5],['Superior angle',.1,.95,.5],['Inferior angle',.25,.05,.5]]],
      [/^clavicle$/, [['Sternal end',.06,.5,.5],['Shaft (medial 2/3)',.35,.55,.5],['Conoid tubercle',.78,.35,.5],['Acromial end',.95,.5,.5]]],
      [/^humerus$/, [['Head',.35,.96,.5],['Greater tubercle',.75,.94,.5],['Lesser tubercle',.3,.92,.8],['Anatomical neck',.45,.9,.5],['Surgical neck',.5,.84,.5],['Deltoid tuberosity',.72,.68,.5],['Shaft',.5,.5,.5],['Medial epicondyle',.12,.06,.5],['Lateral epicondyle',.88,.07,.5],['Trochlea',.35,.03,.5],['Capitulum',.68,.03,.6],['Olecranon fossa',.5,.08,.15]]],
      [/^radius$/, [['Head',.5,.97,.5],['Neck',.5,.93,.5],['Radial tuberosity',.35,.88,.5],['Shaft',.5,.5,.5],['Styloid process',.85,.04,.5],['Ulnar notch',.15,.05,.5]]],
      [/^ulna$/, [['Olecranon',.5,.97,.25],['Trochlear notch',.5,.93,.55],['Coronoid process',.5,.9,.75],['Radial notch',.8,.89,.5],['Shaft',.5,.5,.5],['Head',.5,.04,.5],['Styloid process',.25,.03,.5]]],
      [/^femur$/, [['Head',.22,.97,.5],['Neck',.38,.94,.5],['Greater trochanter',.82,.95,.5],['Lesser trochanter',.35,.88,.3],['Shaft',.5,.55,.5],['Linea aspera',.5,.5,.15],['Medial condyle',.25,.04,.4],['Lateral condyle',.75,.04,.4],['Patellar surface',.5,.06,.85],['Intercondylar fossa',.5,.05,.2]]],
      [/^tibia$/, [['Medial condyle',.25,.96,.5],['Lateral condyle',.75,.96,.5],['Intercondylar eminence',.5,.98,.5],['Tibial tuberosity',.5,.88,.85],['Shaft',.5,.5,.5],['Medial malleolus',.2,.03,.5],['Fibular notch',.82,.04,.5]]],
      [/^fibula$/, [['Head',.5,.96,.5],['Neck',.5,.92,.5],['Shaft',.5,.5,.5],['Lateral malleolus',.5,.03,.5]]],
      [/^patella$/, [['Base',.5,.92,.5],['Apex',.5,.08,.5],['Articular surface',.5,.5,.15]]],
      [/^hip bone$/, [['Iliac crest',.5,.97,.5],['ASIS',.88,.82,.8],['Iliac fossa',.45,.82,.6],['Acetabulum',.72,.45,.5],['Obturator foramen',.45,.22,.5],['Ischial tuberosity',.3,.05,.3],['Pubic symphysis surface',.9,.3,.7],['Greater sciatic notch',.15,.55,.3]]],
      [/sternum/, [['Manubrium',.5,.9,.5],['Sternal angle',.5,.74,.6],['Body',.5,.45,.5],['Xiphoid process',.5,.06,.5]]],
      [/vertebra$/, [['Body',.5,.5,.82],['Pedicle',.3,.55,.55],['Transverse process',.06,.55,.35],['Lamina',.5,.55,.25],['Spinous process',.5,.45,.05]]],
      [/^atlas$/, [['Anterior arch',.5,.5,.9],['Lateral mass',.1,.5,.5],['Posterior arch',.5,.5,.1]]],
      [/^axis$/, [['Dens (odontoid)',.5,.85,.7],['Body',.5,.4,.8],['Spinous process',.5,.45,.05]]],
      [/rib$/, [['Head',.06,.6,.5],['Neck',.16,.65,.5],['Tubercle',.26,.62,.4],['Angle',.4,.55,.3],['Shaft',.7,.4,.5]]],
      [/metacarpal|metatarsal|phalanx/, [['Base',.5,.92,.5],['Shaft',.5,.5,.5],['Head',.5,.08,.5]]],
      [/^calcaneus$/, [['Calcaneal tuberosity',.15,.35,.5],['Sustentaculum tali',.55,.75,.7],['Anterior process',.9,.55,.5]]],
      [/^talus$/, [['Head',.85,.5,.5],['Neck',.65,.6,.5],['Trochlea',.4,.8,.5],['Posterior process',.08,.45,.5]]],
      [/^sacrum$/, [['Base',.5,.95,.5],['Ala',.1,.88,.5],['Sacral promontory',.5,.97,.8],['Median sacral crest',.5,.55,.15],['Apex',.5,.05,.5]]],
      [/^mandible$/, [['Condylar process',.92,.92,.3],['Coronoid process',.82,.95,.6],['Ramus',.88,.55,.5],['Angle',.85,.12,.5],['Body',.45,.18,.6],['Mental foramen',.35,.25,.85],['Alveolar part',.45,.45,.6]]]
  ];
  function bonePartsFor(x) {
    var en = String((x && x.en) || '').toLowerCase();
    for (var i = 0; i < BONE_PARTS.length; i++) if (BONE_PARTS[i][0].test(en)) {
      if (x && x.side === 'left') return BONE_PARTS[i][1].map(function (a) { return [a[0], 1 - a[1], a[2], a[3]]; });
      return BONE_PARTS[i][1];
    }
    return null;
  }
  function nearestPart(parts, nx, ny, nz) {
    var bi = 0, bd = 1e9;
    for (var i = 0; i < parts.length; i++) {
      var d = Math.pow(nx-parts[i][1],2) + Math.pow(ny-parts[i][2],2) + Math.pow(nz-parts[i][3],2);
      if (d < bd) { bd = d; bi = i; }
    }
    return bi;
  }
  function bonePartNameAt(hit) {
    var mesh = hit && hit.object;
    if (!mesh || !mesh.userData.axoParts || !mesh.geometry || !mesh.geometry.boundingBox) return null;
    var local = mesh.worldToLocal(hit.point.clone());
    var bb = mesh.geometry.boundingBox, size = bb.getSize(new (local.constructor)());
    var nx = (local.x - bb.min.x) / Math.max(1e-6, size.x);
    var ny = (local.y - bb.min.y) / Math.max(1e-6, size.y);
    var nz = (local.z - bb.min.z) / Math.max(1e-6, size.z);
    var i = nearestPart(mesh.userData.axoParts, nx, ny, nz);
    return { label: mesh.userData.axoParts[i][0], color: PART_COLORS[i % PART_COLORS.length],
             bone: mesh.userData.axoBoneEn || '' };
  }
  /* Fariss 2026-12-30 summon accuracy: the summoned part itself is
     emphasised ON the bone — its derived region repainted saturated,
     the rest of the bone muted, and a marker pinned to the nearest
     real surface vertex to the part anchor (never floating). Side is
     shown in the chip. Derived region stays labelled derived. */
  function emphasizePart(label) {
    if (!S.group || !S.three || !label) return null;
    var THREE = S.three.THREE, found = null;
    S.group.traverse(function (mesh) {
      if (found || !mesh.isMesh || mesh.userData.axoOutline || !mesh.userData.axoParts) return;
      var parts = mesh.userData.axoParts;
      var idx = -1;
      for (var i = 0; i < parts.length; i++) if (parts[i][0] === label) idx = i;
      if (idx < 0 || !mesh.geometry || !mesh.geometry.attributes.position) return;
      mesh.geometry.computeBoundingBox();
      var bb = mesh.geometry.boundingBox, sz = bb.getSize(new THREE.Vector3());
      var pos = mesh.geometry.attributes.position;
      var carr = mesh.geometry.attributes.color;
      if (!carr) { carr = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3); mesh.geometry.setAttribute('color', carr); }
      var accent = new THREE.Color('#c2410c');
      var muted = new THREE.Color('#d8cbb2');
      var anchorN = parts[idx], bestV = -1, bestD = 1e9;
      for (var vi = 0; vi < pos.count; vi++) {
        var nx = (pos.getX(vi) - bb.min.x) / Math.max(1e-6, sz.x);
        var ny = (pos.getY(vi) - bb.min.y) / Math.max(1e-6, sz.y);
        var nz = (pos.getZ(vi) - bb.min.z) / Math.max(1e-6, sz.z);
        var bi = nearestPart(parts, nx, ny, nz);
        var cc = bi === idx ? accent : muted;
        carr.setXYZ(vi, cc.r, cc.g, cc.b);
        var d = Math.pow(nx-anchorN[1],2) + Math.pow(ny-anchorN[2],2) + Math.pow(nz-anchorN[3],2);
        if (d < bestD) { bestD = d; bestV = vi; }
      }
      carr.needsUpdate = true;
      if (mesh.material) { mesh.material.vertexColors = true; mesh.material.color = new THREE.Color(0xffffff); mesh.material.needsUpdate = true; }
      // marker pinned to the nearest real surface vertex
      var old = mesh.getObjectByName('axo-part-marker');
      if (old) mesh.remove(old);
      var diag = Math.max(sz.x, sz.y, sz.z) || 1;
      var marker = new THREE.Mesh(
        new THREE.SphereGeometry(diag * 0.02, 20, 14),
        new THREE.MeshBasicMaterial({ color: 0xc2410c, depthTest: false, transparent: true, opacity: 0.95 }));
      marker.name = 'axo-part-marker'; marker.renderOrder = 5; marker.raycast = function () {};
      marker.position.set(pos.getX(bestV), pos.getY(bestV), pos.getZ(bestV));
      mesh.add(marker);
      found = { label: label, partIndex: idx, anchorNorm: [anchorN[1], anchorN[2], anchorN[3]],
        markerLocal: [pos.getX(bestV), pos.getY(bestV), pos.getZ(bestV)] };
    });
    S.partEmphasis = found;
    return found;
  }
  function showPartName(pn) {
    els.nameChip.textContent = '';
    var dot = h('span', { style: 'display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #1b2430;background:' + pn.color + ';vertical-align:-2px;margin-inline-end:6px' });
    var title = h('b', {}); title.append(dot); title.append(document.createTextNode(pn.label));
    els.nameChip.append(title, h('span', { text: (pn.bone ? pn.bone + (pn.side ? ' — ' + (pn.side === 'left' ? 'يسار Left' : 'يمين Right') : '') + ' · ' : '') + L('جزء مشتق من حدود العظمة', 'derived region of the bone') }));
    els.nameChip.hidden = false; S.nameShown = true;
    els.nameBtn.setAttribute('aria-pressed', 'true');
    S.explainPart = pn; S.explainFj = null; renderExplain();
  }

  function ensureNormals(mesh) {
    try {
      var g = mesh && mesh.geometry;
      if (g && g.attributes && g.attributes.position && !g.attributes.normal) g.computeVertexNormals();
    } catch (e) { /* flat fallback below still colours it */ }
  }
  function paintBone(THREE, mesh, x, partIdx) {
    ensureNormals(mesh);
    var base = new THREE.Color(boneColor(x));
    // parts of one bone: textbook shade steps so borders/parts read apart
    var shade = [0, 0.09, -0.09, 0.16, -0.16, 0.05, -0.05][partIdx % 7];
    var col = base.clone().offsetHSL(0, 0, shade);
    var parts = bonePartsFor(x);
    if (parts && mesh.geometry && mesh.geometry.attributes.position) {
      try {
        mesh.geometry.computeBoundingBox();
        var bb0 = mesh.geometry.boundingBox, sz = bb0.getSize(new THREE.Vector3());
        var pos = mesh.geometry.attributes.position, carr = new Float32Array(pos.count * 3);
        var cols = parts.map(function (_, i) { return new THREE.Color(PART_COLORS[i % PART_COLORS.length]); });
        for (var vi = 0; vi < pos.count; vi++) {
          var bi = nearestPart(parts,
            (pos.getX(vi) - bb0.min.x) / Math.max(1e-6, sz.x),
            (pos.getY(vi) - bb0.min.y) / Math.max(1e-6, sz.y),
            (pos.getZ(vi) - bb0.min.z) / Math.max(1e-6, sz.z));
          var cc = cols[bi];
          carr[vi*3] = cc.r * 0.88 + col.r * 0.12;
          carr[vi*3+1] = cc.g * 0.88 + col.g * 0.12;
          carr[vi*3+2] = cc.b * 0.88 + col.b * 0.12;
        }
        mesh.geometry.setAttribute('color', new THREE.BufferAttribute(carr, 3));
        mesh.userData.axoPartColors = true;
        mesh.userData.axoParts = parts;
        mesh.userData.axoBoneEn = x.en || '';
        col = new THREE.Color(0xffffff);
      } catch (e) { /* single bone colour still applies */ }
    }
    mesh.material = new THREE.MeshStandardMaterial({
      color: col, roughness: 0.62, metalness: 0, flatShading: !(mesh.geometry && mesh.geometry.attributes.normal), vertexColors: !!mesh.userData.axoPartColors,
      side: THREE.DoubleSide, emissive: new THREE.Color(0x2a1f10)
    });
    mesh.userData.boneColor = '#' + col.getHexString();
    // dark textbook outline (inverted hull about the part's own centre)
    try {
      if (!mesh.userData.axoHasOutline && mesh.geometry) {
        mesh.geometry.computeBoundingBox();
        var bb = mesh.geometry.boundingBox;
        if (bb && isFinite(bb.min.x)) {
          var ctr = bb.getCenter(new THREE.Vector3()), sc = 1.012;
          var hull = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x6b5a43, side: THREE.BackSide, transparent: true, opacity: 0.5 }));
          hull.scale.setScalar(sc);
          hull.position.copy(ctr).multiplyScalar(1 - sc);
          hull.renderOrder = -1; hull.raycast = function () {}; hull.userData.axoOutline = true; // v5.275: mark hull so traverse never paints it (recursion fix)
          mesh.add(hull); mesh.userData.axoHasOutline = true; /* mesh itself is NOT the outline hull */
        }
      }
    } catch (e) { /* colour still applies without outline */ }
  }

  // ---------------------------------------------------------- three loader
  var threePromise = null;
  function engineUrls() {
    return [url(CFG.vendor + 'three.module.js'), url(CFG.vendor + 'addons/loaders/GLTFLoader.js'),
      url(CFG.vendor + 'addons/controls/OrbitControls.js'), url(CFG.vendor + 'addons/libs/meshopt_decoder.module.js'),
      url(CFG.vendor + 'addons/utils/BufferGeometryUtils.js')];
  }
  async function engineMissing() {
    if (!window.caches) return [];
    var missing = [];
    for (var i = 0, urls = engineUrls(); i < urls.length; i++) {
      try { if (!(await caches.match(urls[i], { ignoreSearch: true }))) missing.push(urls[i]); }
      catch (e) { missing.push(urls[i]); }
    }
    return missing;
  }
  // v5.271 pack preflight: before an offline summon, the required
  // structure pack must already be on-device. A missing pack is named
  // honestly («حزمة <الاسم> غير منزلة بعد…») instead of failing silently
  // or hanging mid-load. Presence mirrors fetchPack's cache keys.
  async function packCached(pack) {
    // null = cannot know (no Cache Storage, e.g. insecure context): the
    // preflight must not block on unknown presence — fetchPack attempts
    // the load and its failure maps to the same honesty message.
    if (!window.caches) return null;
    var file = pack + '.glb';
    try {
      var c = await caches.open(CFG.cacheName);
      return !!((await c.match(file)) || (await c.match('./anatomy/' + file)) || (await c.match(url('anatomy/' + file))));
    } catch (e) { return null; }
  }
  async function packsMissing(packs) {
    var missing = [];
    for (var i = 0; i < packs.length; i++) { if ((await packCached(packs[i])) === false) missing.push(packs[i]); }
    return missing;
  }
  function packMissingError(pack) {
    return new Error(L('حزمة ' + pack + ' غير منزلة بعد — افتح بالنت مرة واحدة لتنزيلها',
      'Pack ' + pack + ' is not downloaded yet — open the app once online to download it'));
  }
  function loadThree() {
    if (threePromise) return threePromise;
    threePromise = (async function () {
      var missing = await engineMissing();
      if (missing.length && !navigator.onLine) {
        throw new Error(L('محرك التشريح غير محفوظ على الجهاز بعد (' + missing.length + '/5) — افتح التطبيق مرة واحدة بالنت ليُحفظ في المكتبة، وبعدها الاستدعاء يشتغل من المنزل بدون نت.',
          'Anatomy engine not saved on this device yet (' + missing.length + '/5) — open the app once online so it is saved, then summoning works offline.'));
      }
      if (!document.querySelector('script[type="importmap"][data-axo]') && !document.querySelector('script[type="importmap"]')) {
        var im = document.createElement('script'); im.type = 'importmap'; im.dataset.axo = '1';
        im.textContent = JSON.stringify({ imports: { three: url(CFG.vendor + 'three.module.js'), 'three/addons/': url(CFG.vendor + 'addons/') } });
        document.head.appendChild(im);
      }
      var mods = await Promise.race([
        (async function () {
          var THREE = await import('three');
          var GL = await import('three/addons/loaders/GLTFLoader.js');
          var OC = await import('three/addons/controls/OrbitControls.js');
          var MD = await import('three/addons/libs/meshopt_decoder.module.js');
          return { THREE: THREE, GLTFLoader: GL.GLTFLoader, OrbitControls: OC.OrbitControls, MeshoptDecoder: MD.MeshoptDecoder };
        })(),
        new Promise(function (_, rej) { setTimeout(function () { rej(new Error(L('انتهت مهلة تحميل محرك التشريح (15 ثانية) — أعد المحاولة.', 'Anatomy engine load timed out (15s) — retry.'))); }, 15000); })
      ]);
      return mods;
    })();
    threePromise.catch(function () { threePromise = null; });
    return threePromise;
  }
  async function fetchPack(pack, onProg) {
    var file = pack + '.glb';
    try {
      var c = await caches.open(CFG.cacheName);
      var hit = (await c.match(file)) || (await c.match('./anatomy/' + file)) || (await c.match(url('anatomy/' + file)));
      if (hit) { if (onProg) onProg(1); return { buf: await hit.arrayBuffer(), from: 'cache' }; }
    } catch (e) { /* no cache API */ }
    var lastErr = null;
    for (var d = 0; d < CFG.packDirs.length; d++) {
      try {
        var r = await fetch(url(CFG.packDirs[d] + file));
        if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) continue;
        var total = +r.headers.get('content-length') || 0, buf;
        if (r.body && r.body.getReader) {
          var rd = r.body.getReader(), chunks = [], got = 0;
          for (;;) { var step = await rd.read(); if (step.done) break; chunks.push(step.value); got += step.value.length; if (onProg) onProg(total ? got / total : -1); }
          var out = new Uint8Array(got), o = 0; chunks.forEach(function (ch) { out.set(ch, o); o += ch.length; }); buf = out.buffer;
        } else buf = await r.arrayBuffer();
        try { var c2 = await caches.open(CFG.cacheName); await c2.put(file, new Response(buf.slice(0))); } catch (e) { /* quota: still opens */ }
        return { buf: buf, from: CFG.packDirs[d] };
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error(L('تعذّر تحميل حزمة ', 'Could not load pack ') + pack);
  }

  // ---------------------------------------------------------- styles / DOM
  function css() {
    if (document.getElementById('axo-css')) return;
    var s = document.createElement('style'); s.id = 'axo-css';
    s.textContent = [
      '.axo-summon{font-weight:800!important}',
      '.axo-root{position:fixed;inset:0;z-index:99995;display:flex;align-items:flex-end;justify-content:flex-end;background:transparent;pointer-events:none}',
      '.axo-root[hidden]{display:none!important}',
      '.axo-sheet{background:transparent;color:var(--text,#111);width:min(56vw,380px);height:min(50dvh,460px);margin:0 8px calc(72px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;overflow:visible;pointer-events:none}'+
      '.axo-root.axo-picking{align-items:flex-end;justify-content:center;background:rgba(10,8,24,.55);pointer-events:auto}'+
      '.axo-root.axo-picking .axo-sheet{background:var(--surface,#fff);width:100%;height:94dvh;margin:0;border-radius:20px 20px 0 0;overflow:hidden;box-shadow:0 -12px 44px rgba(0,0,0,.35);pointer-events:auto}',
      '@media(min-width:760px){.axo-root.axo-picking{align-items:center;padding:18px}.axo-root.axo-picking .axo-sheet{max-width:1080px;height:min(92dvh,860px);border-radius:20px}}',
      '.axo-head{display:flex;align-items:center;gap:4px;padding:4px;flex:none;flex-wrap:nowrap;pointer-events:auto;background:color-mix(in srgb,var(--surface,#fff) 94%,transparent);border:1px solid var(--border,#e5e7eb);border-radius:99px;box-shadow:0 6px 20px rgba(0,0,0,.16);align-self:center;max-width:100%;overflow-x:auto;scrollbar-width:none}'+
      '.axo-head::-webkit-scrollbar{display:none}'+
      '.axo-head .axo-btn{min-height:40px;min-width:40px;padding:4px 10px;border-radius:99px;border:0;background:transparent;font-size:.85rem;white-space:nowrap}'+
      '.axo-head.axo-hidden{display:none}'+
      '.axo-sheet{position:relative}'+
      '.axo-root.axo-picking .axo-sheet{transform:none!important}'+
      '.axo-grip{touch-action:none;cursor:grab;font-weight:800}'+
      '.axo-root:not(.axo-picking) .axo-title{display:none}'+
      '.axo-root:not(.axo-picking) .axo-head .axo-btn{background:color-mix(in srgb,var(--surface,#fff) 88%,transparent)}',
      '.axo-title{flex:1;min-width:120px;font-weight:800;font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.axo-title small{display:block;font-weight:500;font-size:.72rem;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.axo-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:12px;border:1px solid var(--border,#e5e7eb);background:var(--surface2,#f3f4f6);color:var(--text,#111);font-size:.9rem;cursor:pointer}',
      '.axo-btn[aria-pressed="true"]{background:var(--accent,#6d28d9);color:#fff;border-color:var(--accent,#6d28d9)}',
      '.axo-btn:focus-visible,.axo-chip:focus-visible,.axo-row:focus-visible{outline:3px solid var(--accent,#6d28d9);outline-offset:2px}',
      '.axo-stage{position:relative;flex:1;min-height:0;background:transparent;pointer-events:none}'+
      '.axo-stage canvas{pointer-events:auto}',
      '.axo-stage canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}',
      '.axo-stage canvas:active{cursor:grabbing}',
      '.axo-name{position:absolute;top:54px;inset-inline-start:10px;max-width:78%;background:var(--surface,#fff);border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:8px 12px;box-shadow:0 6px 20px rgba(0,0,0,.18);z-index:3}',
      '.axo-name b{direction:ltr;display:block;font-size:1.05rem}.axo-name span{font-size:.75rem;opacity:.75}',
      '.axo-name[hidden]{display:none!important}',
      '.axo-explain{position:absolute;inset:auto 8px 34px 8px;max-height:min(62%,430px);overflow:auto;z-index:6;background:color-mix(in srgb,var(--surface,#fff) 97%,transparent);color:var(--text,#111);border:1px solid var(--border,#e5e7eb);border-radius:16px;padding:12px;box-shadow:0 12px 34px rgba(0,0,0,.24);pointer-events:auto;display:grid;gap:9px;line-height:1.75}',
      '.axo-explain[hidden]{display:none!important}',
      '.axo-explain-head{display:flex;align-items:center;gap:8px}.axo-explain-head b{flex:1;font-size:1rem}.axo-explain h4{margin:2px 0;font-size:1rem;direction:ltr;text-align:start}.axo-explain p{margin:0;font-size:.92rem}.axo-explain .en{direction:ltr;text-align:start;opacity:.86}.axo-explain .meta{font-size:.76rem;opacity:.72;direction:ltr;text-align:start}.axo-explain .parts{display:flex;flex-wrap:wrap;gap:5px;direction:ltr}.axo-explain .parts span{border:1px solid var(--border,#e5e7eb);border-radius:99px;padding:3px 8px;font-size:.78rem;background:var(--surface2,#f3f4f6)}',
      '.axo-explain label{font-weight:800;font-size:.88rem}.axo-note-colors{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.axo-note-colors button{width:34px;height:34px;min-height:34px;border-radius:50%;border:2px solid var(--border,#e5e7eb);cursor:pointer;padding:0}.axo-note-colors button[aria-pressed="true"]{outline:3px solid var(--accent,#6d28d9);outline-offset:2px}.axo-word-dot{display:inline-block;width:13px;height:13px;border-radius:50%;vertical-align:-1px;margin-inline-end:6px;border:1px solid rgba(0,0,0,.25)}.axo-explain textarea{width:100%;box-sizing:border-box;min-height:76px;resize:vertical;border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:10px;background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-size:16px;line-height:1.7}.axo-explain .note-status{font-size:.76rem;opacity:.72}.axo-explain .axo-btn{min-height:40px}',
      '.axo-hint{position:absolute;bottom:10px;inset-inline:0;text-align:center;font-size:.78rem;opacity:.75;pointer-events:none;z-index:2;padding:0 12px}',
      '.axo-load{position:absolute;inset:auto 8px 8px 8px;display:grid;place-items:center;z-index:4;background:color-mix(in srgb,var(--surface,#fff) 88%,transparent);border-radius:12px;padding:8px;pointer-events:auto}',
      '.axo-load[hidden]{display:none!important}',
      '.axo-loadbox{width:min(420px,86%);display:grid;gap:10px;text-align:center}',
      '.axo-bar{height:10px;border-radius:99px;background:var(--surface2,#e5e7eb);overflow:hidden}.axo-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--accent,#6d28d9),#16a68a);transition:width .2s}',
      '.axo-err{position:absolute;inset:auto 12px 12px 12px;z-index:5;background:#fdf0f0;border:1px solid #e5a3a3;color:#7a1010;border-radius:12px;padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
      '.axo-err[hidden]{display:none!important}',
      '.axo-pick{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:10px}',
      '.axo-pick[hidden]{display:none!important}',
      '.axo-search{width:100%;min-height:48px;padding:10px 14px;border:1px solid var(--border,#e5e7eb);border-radius:12px;background:var(--surface,#fff);color:var(--text,#111);font-size:16px;box-sizing:border-box}',
      '.axo-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}.axo-chips::-webkit-scrollbar{display:none}',
      '.axo-chip{flex:none;min-height:40px;padding:6px 12px;border-radius:99px;border:1px solid var(--border,#e5e7eb);background:var(--surface2,#f3f4f6);color:var(--text,#111);cursor:pointer;font-size:.85rem}',
      '.axo-chip[aria-pressed="true"]{background:var(--accent,#6d28d9);color:#fff;border-color:var(--accent,#6d28d9)}',
      '.axo-list{flex:1;min-height:0;overflow:auto;border:1px solid var(--border,#e5e7eb);border-radius:12px}',
      '.axo-row{display:flex;gap:8px;align-items:center;width:100%;text-align:start;padding:10px 12px;border:0;border-bottom:1px solid var(--border,#e5e7eb);background:none;color:var(--text,#111);cursor:pointer;min-height:48px;box-sizing:border-box}',
      '.axo-row:hover{background:var(--surface2,#f3f4f6)}',
      '.axo-row .en{direction:ltr;font-weight:700;display:block}.axo-row .meta{font-size:.72rem;opacity:.7;display:block}',
      '.axo-row .fj{margin-inline-start:auto;font-size:.7rem;opacity:.6;direction:ltr;flex:none}',
      '.axo-foot{flex:none;padding:2px 8px;font-size:.66rem;opacity:.8;display:flex;gap:8px;flex-wrap:wrap;align-items:center;pointer-events:none;text-shadow:0 1px 2px var(--surface,#fff)}',
      '.axo-mini{position:static;min-height:40px;padding:6px 12px;border-radius:10px;border:0;background:var(--accent,#6d28d9);color:#fff;font-weight:800;cursor:pointer}',
      '.axo-mini[hidden]{display:none!important}',
      '.axo-banner{position:absolute;top:10px;inset-inline:10px;z-index:4;display:grid;gap:6px}',
      '.axo-banner div{border-radius:12px;padding:8px 12px;font-size:.85rem;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.15)}',
      '.axo-banner .proxy{background:#fdf0e0;border:1px solid #e8b26a;color:#7a4a00}',
      '.axo-banner .partial{background:#eef2ff;border:1px solid #b9c4f5;color:#26348a}',
      '.axo-banner .scaffold{background:var(--surface,#fff);border:1px dashed var(--border,#ccc);color:var(--text,#111);font-weight:500;font-size:.75rem}',
      '.axo-banner[hidden]{display:none!important}',
      '.axo-structs{position:absolute;inset:auto 0 0 0;max-height:46%;overflow:auto;background:var(--surface,#fff);border-top:2px solid var(--accent,#6d28d9);border-radius:16px 16px 0 0;z-index:5;padding:8px 10px calc(10px + env(safe-area-inset-bottom,0px))}',
      '.axo-structs[hidden]{display:none!important}',
      '.axo-text{flex:1;min-height:0;overflow:auto;padding:18px;display:grid;gap:10px;align-content:start}',
      '.axo-text[hidden]{display:none!important}',
      '.axo-sameh{border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:10px;display:grid;gap:8px}',
      '.axo-sameh[hidden]{display:none!important}',
      '@media(prefers-reduced-motion:reduce){.axo-bar i{transition:none}}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'text') el.textContent = attrs[k]; else if (k === 'onclick') el.onclick = attrs[k]; else el.setAttribute(k, attrs[k]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c) el.append(c.nodeType ? c : document.createTextNode(c)); }
    return el;
  }

  // ---------------------------------------------------------- viewer state
  var S = {
    open: false, minimized: false, mode: 'pick', items: [], nameShown: false, explainShown: false, explainPart: null, explainFj: null, wordLink: null,
    snapshot: null, loadMs: null, tris: 0, packFrom: null, token: 0,
    three: null, renderer: null, scene: null, camera: null, controls: null,
    group: null, ghost: null, raf: 0, lastPack: null, lastScene: null, autoRotate: false, sameh: null, side: 'pair', exactFjs: [], heart: false, beatOn: false, beatParts: null, selectedFj: null
  };
  var els = {};
  var QUICK = ['femur', 'humerus', 'kidney', 'spleen', 'gastrocnemius', 'mitral valve', 'sternum', 'scapula', 'tibia', 'liver', 'heart', 'patella'];


  // ---- saved summon linked to document+page (Fariss: next time it appears with the page)
  var dismissedKey = null, autoKey = null;
  function docKey(root) {
    var cur = window.APEX_CURSOR || {};
    var name = cur.id || cur.name || cur.title || (root && (root.dataset.docId || root.dataset.title)) || location.hash || 'doc';
    return String(name).slice(0, 160);
  }
  function pageLinkKey(root) {
    var cur = window.APEX_CURSOR || {};
    var page = cur.page || (S.snapshot && S.snapshot.page) || null;
    if (!page) return null;
    var kind = root && root.classList.contains('ppt-viewer') ? 'pptx' : 'pdf';
    return kind + '|' + docKey(root) + '|' + page;
  }
  function pageLinks() { try { return JSON.parse(localStorage.getItem('apex.axo.pageLinks') || '{}'); } catch (e) { return {}; } }
  function savePageLink(fjs, samehId) {
    try {
      var root = S.snapshot && S.snapshot.root;
      var key = pageLinkKey(root); if (!key) return;
      var all = pageLinks();
      all[key] = { fjs: fjs, samehId: samehId || null, ts: Date.now() };
      var keys = Object.keys(all);
      if (keys.length > 300) keys.sort(function (a, b) { return all[a].ts - all[b].ts; }).slice(0, keys.length - 300).forEach(function (k) { delete all[k]; });
      localStorage.setItem('apex.axo.pageLinks', JSON.stringify(all));
    } catch (e) { /* storage full: summon still works */ }
  }
  function savedForPage(root) {
    var key = pageLinkKey(root); if (!key) return null;
    var hit = pageLinks()[key];
    return hit ? { key: key, fjs: hit.fjs || [], samehId: hit.samehId || null } : null;
  }
  function recents() { try { return JSON.parse(localStorage.getItem('apex.axo.recents') || '[]'); } catch (e) { return []; } }
  function pushRecent(fj) { try { var r = [fj].concat(recents().filter(function (x) { return x !== fj; })).slice(0, 8); localStorage.setItem('apex.axo.recents', JSON.stringify(r)); } catch (e) { /* ignore */ } }

  function snapshotReader(root) {
    var scroller = root ? root.querySelector('.pdf-scroll, .ppt-stage') : null;
    var cur = window.APEX_CURSOR || {};
    return {
      root: root, kind: root && root.classList.contains('ppt-viewer') ? 'pptx' : 'pdf',
      page: cur.page || null, total: cur.total || null,
      st: scroller ? scroller.scrollTop : 0, sl: scroller ? scroller.scrollLeft : 0,
      toolsHidden: root ? root.classList.contains('tools-hidden') : false,
      focus: document.activeElement
    };
  }
  function restoreReader() {
    var sn = S.snapshot; if (!sn || !sn.root || !sn.root.isConnected) return { restored: false };
    var scroller = sn.root.querySelector('.pdf-scroll, .ppt-stage');
    var cur = window.APEX_CURSOR || {};
    if (sn.page && cur.page && cur.page !== sn.page && typeof cur.goto === 'function') { try { cur.goto(sn.page); } catch (e) { /* ignore */ } }
    if (scroller) { scroller.scrollTop = sn.st; scroller.scrollLeft = sn.sl; }
    if (sn.focus && sn.focus.isConnected && sn.focus.focus) { try { sn.focus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    // verify after the reader settles (smooth goTo may still be animating) —
    // but never fight the reader: if they scrolled on purpose after close, leave it.
    if (scroller) {
      var userMoved = false;
      var onScroll = function () { if (Math.abs(scroller.scrollTop - sn.st) > 24) userMoved = true; };
      scroller.addEventListener('scroll', onScroll, { passive: true });
      setTimeout(function () {
        scroller.removeEventListener('scroll', onScroll);
        if (!userMoved && sn.root.isConnected && Math.abs(scroller.scrollTop - sn.st) > 4) scroller.scrollTop = sn.st;
      }, 450);
    }
    return { restored: true, page: sn.page, st: sn.st };
  }

  function setHeadHidden(hidden) { /* v5.371: one compact pill, always steady */ }
  // v5.290 auto-hide top options: in view mode the head fades itself after
  // 3.5s idle so nothing sits over the organ/page; any tap on the sheet or
  // the ⌄ toggle brings it back and re-arms the timer. Picker never hides
  // (its options ARE the task). Transparency/drag/page-link untouched.
  var headTimer = 0;
  function armHeadAutoHide() { /* v5.371: no auto-hide dance */ }
  function wakeHead() { /* v5.371: toolbar never hides itself */ }
  function applyPos(dx, dy) { if (els.sheet) els.sheet.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
  // v5.290 position tied to document+page (same key + 300 cap as pageLinks):
  // reopening the organ on that page restores where Fariss dragged it there;
  // other pages fall back to the last global position.
  function posByPage() { try { return JSON.parse(localStorage.getItem('apex.axo.posByPage') || '{}'); } catch (e) { return {}; } }
  function savePosForPage(dx, dy) {
    try {
      var key = pageLinkKey(S.snapshot && S.snapshot.root); if (!key) return;
      var all = posByPage(); all[key] = { dx: dx, dy: dy, ts: Date.now() };
      var keys = Object.keys(all);
      if (keys.length > 300) keys.sort(function (a, b) { return all[a].ts - all[b].ts; }).slice(0, keys.length - 300).forEach(function (k) { delete all[k]; });
      localStorage.setItem('apex.axo.posByPage', JSON.stringify(all));
    } catch (e) { /* storage full: global pos still saved */ }
  }
  function restorePos() {
    try {
      var key = pageLinkKey(S.snapshot && S.snapshot.root);
      var p = (key && posByPage()[key]) || JSON.parse(localStorage.getItem('apex.axo.pos') || 'null');
      if (p && isFinite(p.dx) && isFinite(p.dy)) applyPos(p.dx, p.dy);
      if (sessionStorage.getItem('apex.axo.headHidden') === '1') setHeadHidden(true);
    } catch (e) {}
  }
  /* v5.368 Fariss: «حرّك العظمة أي اتجاه داخل PPT/PDF» — the bone moves
     ANY direction over the document: ✥ grip (always visible), two-finger
     drag on the bone, or long-press then drag. One finger still rotates
     360°, pinch still zooms. Clamp only keeps 70px reachable on screen. */
  function curPos() { var m = /translate\((-?[\d.]+)px,(-?[\d.]+)px\)/.exec((els.sheet && els.sheet.style.transform) || ''); return { dx: m ? +m[1] : 0, dy: m ? +m[2] : 0 }; }
  function moveSheetTo(dx, dy) {
    if (!els.sheet) return { dx: dx, dy: dy };
    var cur = curPos(), r = els.sheet.getBoundingClientRect();
    var baseL = r.left - cur.dx, baseT = r.top - cur.dy;
    dx = Math.max(70 - (baseL + r.width), Math.min(window.innerWidth - 70 - baseL, dx));
    dy = Math.max(70 - (baseT + r.height), Math.min(window.innerHeight - 70 - baseT, dy));
    applyPos(dx, dy); return { dx: dx, dy: dy };
  }
  function saveSheetPos(p) { try { localStorage.setItem('apex.axo.pos', JSON.stringify(p)); } catch (e) {} savePosForPage(p.dx, p.dy); }
  function wireDrag() {
    var start = null;
    els.gripBtn.addEventListener('pointerdown', function (e) {
      var cur = curPos();
      start = { x: e.clientX, y: e.clientY, dx: cur.dx, dy: cur.dy };
      try { els.gripBtn.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    els.gripBtn.addEventListener('pointermove', function (e) {
      if (!start) return;
      start.cur = moveSheetTo(start.dx + e.clientX - start.x, start.dy + e.clientY - start.y);
    });
    var end = function () { if (start && start.cur) saveSheetPos(start.cur); start = null; };
    els.gripBtn.addEventListener('pointerup', end);
    els.gripBtn.addEventListener('pointercancel', end);
    els.gripBtn.addEventListener('lostpointercapture', end);
  }
  function wireBoneMove(canvas) {
    var ptrs = new Map(), mode = null, start = null, lpTimer = 0;
    canvas.addEventListener('pointerdown', function (e) {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) {
        var cur = curPos();
        start = { x: e.clientX, y: e.clientY, dx: cur.dx, dy: cur.dy, cur: null };
        clearTimeout(lpTimer);
        lpTimer = setTimeout(function () {
          if (ptrs.size === 1 && start && Math.hypot(start.x - e.clientX, start.y - e.clientY) < 12) {
            mode = 'move'; if (S.controls) S.controls.enabled = false;
            if (navigator.vibrate) try { navigator.vibrate(18); } catch (err) {}
          }
        }, 420);
      } else if (ptrs.size === 2) {
        clearTimeout(lpTimer);
        var pts = [...ptrs.values()], cur2 = curPos();
        start = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2,
                  d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), dx: cur2.dx, dy: cur2.dy, cur: null };
        mode = 'maybe-move';
      }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === 'move' && start && ptrs.size === 1) {
        start.cur = moveSheetTo(start.dx + e.clientX - start.x, start.dy + e.clientY - start.y);
      } else if (mode === 'maybe-move' && start && ptrs.size === 2) {
        var pts = [...ptrs.values()];
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
        if (Math.abs(d - start.d) > 26) { mode = 'pinch'; if (S.controls) S.controls.enabled = true; }
        else if (Math.hypot(mx - start.x, my - start.y) > 6) {
          mode = 'move2'; if (S.controls) S.controls.enabled = false;
        }
      } else if (mode === 'move2' && start && ptrs.size === 2) {
        var p2 = [...ptrs.values()];
        start.cur = moveSheetTo(start.dx + (p2[0].x + p2[1].x) / 2 - start.x,
                                start.dy + (p2[0].y + p2[1].y) / 2 - start.y);
      }
    });
    var end = function (e) {
      ptrs.delete(e.pointerId); clearTimeout(lpTimer);
      if (!ptrs.size) {
        if (start && start.cur) saveSheetPos(start.cur);
        mode = null; start = null; if (S.controls) S.controls.enabled = true;
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  function buildShell() {
    if (els.root) return;
    css();
    els.title = h('div', { class: 'axo-title' });
    els.sub = h('small'); els.title.append(els.sub);
    els.pickBtn = h('button', { class: 'axo-btn', type: 'button', text: L('بنية أخرى', 'Another'), onclick: function () { showPicker(); } });
    els.nameBtn = h('button', { class: 'axo-btn', type: 'button', 'aria-pressed': 'false', text: L('الاسم', 'Name'), onclick: function () { setNameShown(!S.nameShown); } });
    els.explainBtn = h('button', { class: 'axo-btn', type: 'button', 'aria-pressed': 'false', text: L('شرح', 'Explain'), onclick: function () { setExplainShown(!S.explainShown); } });
    els.ghostBtn = h('button', { class: 'axo-btn', type: 'button', 'aria-pressed': 'false', text: L('السياق', 'Context'), onclick: function () { toggleGhost(); } });
    els.sideBtn = h('button', { class: 'axo-btn', type: 'button', hidden: '', text: L('الجهة: زوج', 'Side: pair'), onclick: function () { cycleSide(); } });
    els.structsBtn = h('button', { class: 'axo-btn', type: 'button', hidden: '', text: L('البنى', 'Structures'), onclick: function () { els.structs.hidden = !els.structs.hidden; } });
    els.beatBtn = h('button', { class: 'axo-btn', type: 'button', hidden: '', 'aria-pressed': 'false', text: L('❤️ النبض', '❤️ Beat'), onclick: function () { S.beatOn = !S.beatOn; if (!S.beatOn) resetBeat(); els.beatBtn.setAttribute('aria-pressed', String(S.beatOn)); els.beatBtn.textContent = S.beatOn ? L('❤️ النبض: يعمل', '❤️ Beat: on') : L('❤️ النبض: متوقف', '❤️ Beat: off'); ensureLoop(); } });
    els.closeBtn = h('button', { class: 'axo-btn', type: 'button', 'aria-label': L('إغلاق والعودة للقراءة', 'Close and return to reading'), text: '✕', onclick: function () { close(); } });
    els.gripBtn = h('button', { class: 'axo-btn axo-grip', type: 'button', 'aria-label': L('اسحب لتحريك العضو', 'Drag to move the structure'), title: L('اسحب لتحريك العضو', 'Drag to move'), text: L('✥ تحريك', '✥ Move') });
    els.head = h('div', { class: 'axo-head' }, els.gripBtn, els.pickBtn, els.nameBtn, els.explainBtn, els.ghostBtn, els.sideBtn, els.structsBtn, els.beatBtn, els.closeBtn);
    var head = els.head;

    els.nameChip = h('div', { class: 'axo-name', hidden: '' });
    els.hint = h('div', { class: 'axo-hint', text: L('اسحب العظمة: تدوير · قرص: تكبير · ✥ تحريك: نقلها · اضغط جزءًا: اسمه', 'Drag bone: rotate · pinch: zoom · ✥ move grip: move it · tap a part: its name') });
    els.loadBar = h('i'); els.loadTxt = h('div', { text: L('جارٍ التحميل…', 'Loading…') });
    els.load = h('div', { class: 'axo-load', hidden: '' }, h('div', { class: 'axo-loadbox' }, els.loadTxt, h('div', { class: 'axo-bar' }, els.loadBar)));
    els.err = h('div', { class: 'axo-err', hidden: '', role: 'alert' });
    els.banner = h('div', { class: 'axo-banner', hidden: '' });
    els.structs = h('div', { class: 'axo-structs', hidden: '' });
    els.explain = h('section', { class: 'axo-explain', hidden: '', 'aria-label': L('شرح ونص المجسم', 'Model explanation and text') });
    els.stage = h('div', { class: 'axo-stage' }, els.banner, els.nameChip, els.explain, els.hint, els.load, els.err, els.structs);

    els.search = h('input', { class: 'axo-search', type: 'search', placeholder: L('ابحث بالإنجليزية أو العربية… femur / عظم الفخذ', 'Search in English or Arabic… femur'), 'aria-label': L('بحث عن بنية تشريحية', 'Search anatomical structures') });
    els.chips = h('div', { class: 'axo-chips' });
    els.list = h('div', { class: 'axo-list', role: 'listbox', 'aria-label': L('قائمة البنى', 'Structure list') });
    els.count = h('div', { style: 'font-size:.78rem;opacity:.75' });
    els.samehBox = h('div', { class: 'axo-sameh', hidden: '' });
    els.pick = h('div', { class: 'axo-pick', hidden: '' }, els.samehBox, els.search, els.chips, els.count, els.list);
    els.text = h('div', { class: 'axo-text', hidden: '' });

    els.foot = h('div', { class: 'axo-foot', text: 'BodyParts3D © DBCLS · CC BY 4.0' });
    var sheet = h('div', { class: 'axo-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('عارض التشريح', 'Anatomy viewer') }, head, els.pick, els.text, els.stage, els.foot);
    els.sheet = sheet; restorePos(); wireDrag();
    els.root = h('div', { class: 'axo-root', hidden: '' }, sheet);
    els.mini = h('button', { class: 'axo-mini', type: 'button', hidden: '', text: L('🦴 العودة للعضو', '🦴 Back to structure'), onclick: function () { restore(); } });
    els.sheet.addEventListener('pointerdown', function () { wakeHead(); }, { passive: true });
    document.body.append(els.root); /* mini docks into the reader bar when shown */
    els.search.addEventListener('input', function () { renderList(els.search.value); });
    els.root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (S.mode === 'view' && e.key === 'ArrowLeft') rotateBy(-15);
      else if (S.mode === 'view' && e.key === 'ArrowRight') rotateBy(15);
      else if (S.mode === 'view' && (e.key === '+' || e.key === '=')) zoomBy(1.2);
      else if (S.mode === 'view' && e.key === '-') zoomBy(0.85);
    });
  }

  function setTitle(main, sub) {
    els.title.childNodes[0] && els.title.childNodes[0].remove();
    els.title.prepend(document.createTextNode(main)); els.sub.textContent = sub || '';
  }

  /* v5.374 Fariss: «عايز اضيف شرح ونص للمجسم» — explanation + text live
     WITH the summoned model: Arabic explanation, English text, bone parts,
     and Fariss's own note saved on-device per structure/part. Positional
     facts come from the BodyParts3D index only; nothing is invented. */
  /* One systems table (ApexIdentitySearch.SYSTEMS) — no local copy. */
  function systemLabel(sys) {
    var t = window.ApexIdentitySearch && window.ApexIdentitySearch.systemName
      ? window.ApexIdentitySearch.systemName(sys) : null;
    return t ? L(t.ar, t.en) : (sys || '');
  }
  function explainItems() {
    if (S.explainFj) { var hit = S.items.filter(function (x) { return x.fj === S.explainFj; }); if (hit.length) return hit; }
    return S.items || [];
  }
  function explainNoteKey() {
    var ids = explainItems().map(function (x) { return x.fj; }).join('+') || 'model';
    return 'apex.axo.note.' + ids + (S.explainPart ? '.' + S.explainPart.label : '');
  }
  function savedExplainNote() { try { return localStorage.getItem(explainNoteKey()) || ''; } catch (e) { return ''; } }
  function explanationText() {
    var lines = [L('شرح ونص المجسم', 'Model explanation and text')];
    if (S.wordLink) lines.push(L('الكلمة المضغوطة داخل الملف: «', 'Tapped word in the document: “') + S.wordLink.word + '»' + (S.wordLink.phrase && S.wordLink.phrase !== S.wordLink.word ? ' · ' + S.wordLink.phrase : '') + (S.wordLink.page ? L(' · صفحة/شريحة ', ' · page/slide ') + S.wordLink.page : '') + (S.wordLink.color ? L(' · لون التظليل ', ' · highlight colour ') + S.wordLink.color : ''));
    if (S.explainPart) lines.push('', S.explainPart.label + (S.explainPart.bone ? ' — ' + S.explainPart.bone : ''),
      L('الجزء المضغوط من العظمة؛ اسمه وحده ظاهر على المجسم، وباقي الأجزاء ملونة بدرجات عظمية حقيقية. حدود الجزء مشتقة من حدود العظمة.', 'The pressed region of the bone; only its name is shown on the model, and the other regions use real-bone shades. Region boundaries are derived from the bone bounds.'));
    explainItems().forEach(function (x) {
      var sys = systemLabel(x.sys), parts = isBone(x) ? bonePartsFor(x) : null;
      lines.push('', x.en + (x.ar ? ' — ' + x.ar : '') + (x.side ? ' — ' + x.side : ''));
      lines.push(L('هذا هو ', 'This is the ') + (x.ar || x.en) + (x.ar && x.en ? ' (' + x.en + ')' : '') +
        (sys ? L('، ضمن ', ', in the ') + sys : '') + (x.side ? L('، الجهة: ', ', side: ') + x.side : '') + '.');
      lines.push(x.en + (x.side ? ' (' + x.side + ')' : '') + (sys ? ' — ' + sys + '.' : '.'));
      if (parts && parts.length) lines.push(L('أجزاء العظمة المسماة: ', 'Named bone parts: ') + parts.map(function (p) { return p[0]; }).join(' · ') + '.',
        L('اضغط أي جزء ملون على المجسم ليظهر اسم ذلك الجزء وحده. حدود الأجزاء مشتقة من حدود العظمة، لا هندسة مخترعة.', 'Tap any coloured region on the model to show only that part name. Part boundaries are derived from the bone bounds, not invented geometry.'));
      lines.push(x.fj + ' · ' + x.pack + (x.sys ? ' · ' + x.sys : ''));
    });
    lines.push('', L('المصدر: BodyParts3D © DBCLS · CC BY 4.0. الشرح موضعي من بيانات النموذج، وليس ادعاء وظيفة أو اعتمادًا طبيًا.', 'Source: BodyParts3D © DBCLS · CC BY 4.0. Positional explanation from model data, not a function claim or medical approval.'));
    var note = savedExplainNote(); if (note) lines.push('', L('نصي:', 'My text:'), note);
    return lines.join('\n');
  }
  function renderExplain() {
    if (!els.explain || !els.explainBtn) return;
    els.explainBtn.setAttribute('aria-pressed', String(!!S.explainShown));
    els.explain.hidden = !S.explainShown || !S.items.length;
    if (els.explain.hidden) return;
    els.explain.textContent = '';
    var closeBtn = h('button', { class: 'axo-btn', type: 'button', 'aria-label': L('إغلاق الشرح', 'Close explanation'), text: '✕', onclick: function () { setExplainShown(false); } });
    els.explain.append(h('div', { class: 'axo-explain-head' }, h('b', { text: L('شرح ونص المجسم', 'Model explanation and text') }), closeBtn));
    if (S.wordLink) { var wp = h('p', {}); if (S.wordLink.color) wp.append(h('span', { class: 'axo-word-dot', style: 'background:' + S.wordLink.color })); wp.append(document.createTextNode(L('الكلمة المظللة/المضغوطة داخل الملف: «', 'Highlighted/tapped word in the document: “') + S.wordLink.word + '»' + (S.wordLink.phrase && S.wordLink.phrase !== S.wordLink.word ? ' · ' + S.wordLink.phrase : '') + (S.wordLink.page ? L(' · صفحة/شريحة ', ' · page/slide ') + S.wordLink.page : ''))); els.explain.append(wp); if (S.wordLink.color) els.explain.style.borderTop = '5px solid ' + S.wordLink.color; }
    if (S.explainPart) {
      els.explain.append(h('h4', { text: S.explainPart.label + (S.explainPart.bone ? ' — ' + S.explainPart.bone : '') }),
        h('p', { text: L('الجزء المضغوط من العظمة؛ اسمه وحده ظاهر على المجسم، وباقي الأجزاء ملونة بدرجات عظمية حقيقية. حدود الجزء مشتقة من حدود العظمة.', 'The pressed region of the bone; only its name is shown on the model, and the other regions use real-bone shades. Region boundaries are derived from the bone bounds.') }));
    }
    explainItems().forEach(function (x) {
      var sys = systemLabel(x.sys), parts = isBone(x) ? bonePartsFor(x) : null;
      els.explain.append(h('h4', { text: x.en + (x.ar ? ' — ' + x.ar : '') + (x.side ? ' — ' + x.side : '') }));
      els.explain.append(h('p', { text: L('هذا هو ', 'This is the ') + (x.ar || x.en) + (x.ar && x.en ? ' (' + x.en + ')' : '') +
        (sys ? L('، ضمن ', ', in the ') + sys : '') + (x.side ? L('، الجهة: ', ', side: ') + x.side : '') + '.' }));
      els.explain.append(h('p', { class: 'en', text: x.en + (x.side ? ' (' + x.side + ')' : '') + (sys ? ' — ' + sys + '.' : '.') }));
      if (parts && parts.length) {
        var row = h('div', { class: 'parts', 'aria-label': L('أجزاء العظمة المسماة', 'Named bone parts') });
        parts.forEach(function (p) { row.append(h('span', { text: p[0] })); });
        els.explain.append(h('p', { text: L('أجزاء العظمة المسماة — اضغط أي جزء ملون على المجسم ليظهر اسم ذلك الجزء وحده:', 'Named bone parts — tap any coloured region on the model to show only that part name:') }), row,
          h('p', { text: L('حدود الأجزاء مشتقة من حدود العظمة، لا هندسة مخترعة.', 'Part boundaries are derived from the bone bounds, not invented geometry.') }));
      }
      els.explain.append(h('div', { class: 'meta', text: x.fj + ' · ' + x.pack + (x.sys ? ' · ' + x.sys : '') }));
    });
    els.explain.append(h('p', { text: L('المصدر: BodyParts3D © DBCLS · CC BY 4.0. الشرح موضعي من بيانات النموذج، وليس ادعاء وظيفة أو اعتمادًا طبيًا.', 'Source: BodyParts3D © DBCLS · CC BY 4.0. Positional explanation from model data, not a function claim or medical approval.') }));
    var noteId = 'axo-model-note';
    var note = h('textarea', { id: noteId, dir: 'auto', rows: '3', placeholder: L('اكتب نصك أو ملاحظتك عن هذا المجسم هنا…', 'Write your text or note about this model here…'), 'aria-label': L('نصي عن المجسم', 'My text about the model') });
    note.value = savedExplainNote();
    var status = h('div', { class: 'note-status', role: 'status', text: note.value ? L('نصك محفوظ على جهازك لهذا المجسم.', 'Your text is saved on this device for this model.') : L('يُحفظ تلقائيًا على جهازك أثناء الكتابة.', 'Saved automatically on this device as you write.') });
    note.addEventListener('input', function () {
      try { if (note.value) localStorage.setItem(explainNoteKey(), note.value); else localStorage.removeItem(explainNoteKey()); status.textContent = L('اتحفظ على جهازك ✓', 'Saved on this device ✓'); }
      catch (e) { status.textContent = L('تعذّر الحفظ على الجهاز.', 'Could not save on this device.'); }
    });
    var copyBtn = h('button', { class: 'axo-btn', type: 'button', text: L('نسخ الشرح والنص', 'Copy explanation and text'), onclick: function () {
      var txt = explanationText();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { status.textContent = L('اتنسخ الشرح والنص ✓', 'Explanation and text copied ✓'); }, function () { note.focus(); note.select(); });
      else { note.focus(); note.select(); }
    } });
    var NOTE_COLORS = ['#111827', '#6d28d9', '#0f766e', '#b45309', '#be123c', '#1d4ed8'];
    var colorKey = explainNoteKey() + '.color', savedColor = '';
    try { savedColor = localStorage.getItem(colorKey) || (S.wordLink && S.wordLink.color) || ''; } catch (e) {}
    var colorRow = h('div', { class: 'axo-note-colors', role: 'group', 'aria-label': L('لون الكتابة', 'Writing colour') });
    colorRow.append(h('span', { text: L('لون الكتابة:', 'Writing colour:') }));
    var paintNote = function (c) { note.style.color = c || ''; note.style.borderColor = c || ''; colorRow.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.color === c)); }); };
    NOTE_COLORS.forEach(function (c) {
      var b = h('button', { type: 'button', 'data-color': c, 'aria-label': L('لون كتابة ', 'Writing colour ') + c, 'aria-pressed': 'false', style: 'background:' + c, onclick: function () { try { localStorage.setItem(colorKey, c); } catch (e) {} paintNote(c); status.textContent = L('اتحفظ لون الكتابة على جهازك ✓', 'Writing colour saved on this device ✓'); } });
      colorRow.append(b);
    });
    els.explain.append(h('label', { for: noteId, text: L('نصي للمجسم', 'My text for the model') }), colorRow, note, status, copyBtn);
    paintNote(savedColor);
  }
  /* v5.377 Fariss: closing/folding the explanation cancels it entirely
     until the user re-enables it — shared persisted pref with the main
     anatomy panel (apex-v5238.js). Word/highlight summon must not
     auto-reopen it while off; only the «شرح» button turns it back on. */
  function explainOff() { try { return !!JSON.parse(localStorage.getItem('apex.v5238.layout') || '{}').explainOff; } catch (e) { return false; } }
  function setExplainOff(v) { try { var p = JSON.parse(localStorage.getItem('apex.v5238.layout') || '{}'); p.explainOff = !!v; localStorage.setItem('apex.v5238.layout', JSON.stringify(p)); } catch (e) {} }
  function setExplainShown(v) { setExplainOff(!v); S.explainShown = !!v; renderExplain(); }

  function setNameShown(v) {
    S.nameShown = !!v;
    if (!v) dimExcept(null);
    els.nameBtn.setAttribute('aria-pressed', String(S.nameShown));
    if (S.nameShown && S.items.length) {
      els.nameChip.textContent = '';
      S.items.forEach(function (x) {
        var dot = isBone(x) ? h('span', { style: 'display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #1b2430;background:' + boneColor(x) + ';vertical-align:-2px;margin-inline-end:6px' }) : null;
        var title = h('b', {}); if (dot) title.append(dot); title.append(document.createTextNode(x.en + (x.side ? ' — ' + x.side : '')));
        els.nameChip.append(title, h('span', { text: x.fj + ' · ' + x.pack }));
      });
      els.nameChip.hidden = false;
    } else els.nameChip.hidden = true;
    if (S.nameShown) { S.explainPart = null; S.explainFj = null; }
    renderExplain();
  }
  function showError(msg, retryFn) {
    if (/Failed to fetch|dynamically imported|NetworkError|Load failed/i.test(String(msg))) {
      msg = L('تعذّر استدعاء العضو من مكتبة الجهاز — افتح التطبيق مرة واحدة بالنت ليُحفظ المحرك، وبعدها يشتغل بدون نت.',
              'Could not summon from the on-device library — open the app once online to save the engine, then it works offline.');
    }
    els.err.textContent = '';
    els.err.append(h('span', { text: msg }));
    if (retryFn) els.err.append(h('button', { class: 'axo-btn', type: 'button', text: L('إعادة المحاولة', 'Retry'), onclick: function () { els.err.hidden = true; retryFn(); } }));
    els.err.append(h('button', { class: 'axo-btn', type: 'button', text: L('اختيار بنية أخرى', 'Pick another'), onclick: function () { els.err.hidden = true; showPicker(); } }));
    els.err.hidden = false;
  }

  // ---------------------------------------------------------- picker
  var activeSys = '';
  function renderChips() {
    els.chips.textContent = '';
    var systems = [''].concat((window.ApexIdentitySearch && window.ApexIdentitySearch.SYSTEMS || [])
      .map(function (x) { return x.k; }));
    systems.forEach(function (sys) {
      els.chips.append(h('button', { class: 'axo-chip', type: 'button', 'aria-pressed': String(activeSys === sys), text: sys ? systemLabel(sys) : L('الكل', 'All'), onclick: function () { activeSys = sys; renderChips(); renderList(els.search.value); } }));
    });
    QUICK.forEach(function (q) {
      els.chips.append(h('button', { class: 'axo-chip', type: 'button', text: q, onclick: function () { if (isHeartQuery(q)) summonHeart(); else { var hit = resolveWordText(q); if (hit) showSummonGate(hit, q, { explicit: true }); } } }));
    });
  }
  function summonHeart() { var items = heartItems(); if (items.length) summon(items.map(function (x) { return x.fj; }), { heart: true }); }
  function renderList(q) {
    var hits = search(q, 400);
    if (activeSys) hits = hits.filter(function (x) { return x.sys === activeSys; });
    var total = hits.length; hits = hits.slice(0, 80);
    els.count.textContent = L('نتائج: ', 'Results: ') + total + (total > hits.length ? L(' (يظهر أول ', ' (showing first ') + hits.length + ')' : '');
    els.list.textContent = '';
    var rec = recents().map(function (fj) { return byFj.get(fj); }).filter(Boolean);
    var rows = (!q && !activeSys && rec.length) ? rec.concat(hits.filter(function (x) { return rec.indexOf(x) < 0; })) : hits;
    if (!rows.length) { els.list.append(h('div', { style: 'padding:16px', text: L('لا نتائج — جرّب كلمة إنجليزية مثل femur', 'No results — try an English term like femur') })); return; }
    if (isHeartQuery(q || '') || (!q && !activeSys)) {
      els.list.append(h('button', { class: 'axo-row', type: 'button', role: 'option', 'data-heart': '1', onclick: function () { summonHeart(); } },
        h('span', {}, h('span', { class: 'en', text: 'heart — whole composite' }),
          h('span', { class: 'meta', text: L('قلب كامل مركّب: جدران وصمامات وأوعية كبرى + نبض مشتق', 'Whole composite heart: walls, valves, great vessels + derived beat') })),
        h('span', { class: 'fj', text: '❤️' })));
    }
    rows.forEach(function (x) {
      var nm = window.ApexIdentitySearch && window.ApexIdentitySearch.nameFor
        ? window.ApexIdentitySearch.nameFor(x.en, x.ar, x.side) : null;
      var row = h('button', { class: 'axo-row', type: 'button', role: 'option', 'data-fj': x.fj, onclick: function () { summon([x.fj]); } },
        h('span', {}, h('span', { class: 'en', text: nm ? nm.card : x.en }),
          h('span', { class: 'meta', text: (nm ? nm.arNote + ' · ' : '') + systemLabel(x.sys) + ' · ' + x.pack })),
        h('span', { class: 'fj', text: x.fj }));
      els.list.append(row);
    });
  }
  async function showPicker() {
    clearTimeout(headTimer); setHeadHidden(false);
    S.mode = 'pick'; if (els.root) els.root.classList.add('axo-picking'); S.sameh = null; els.banner.hidden = true; els.sideBtn.hidden = true; els.structsBtn.hidden = true;
    els.stage.hidden = true; els.text.hidden = true; els.pick.hidden = false; S.explainShown = false; S.explainPart = null; S.explainFj = null; renderExplain();
    setTitle(L('استدعاء بنية تشريحية', 'Summon a structure'), L('اختر عضوا، أو اضغط كلمة تشريحية داخل PDF/PPT ليظهر مجسمها فوق المستند', 'Pick a structure, or tap an anatomical word inside the PDF/PPT to summon its model above the document'));
    setNameShown(false);
    try { await loadIndex(); renderChips(); renderList(els.search.value); renderSamehBox(); setTimeout(function () { els.search.focus({ preventScroll: true }); }, 60); }
    catch (e) { showError(e.message, showPicker); }
  }

  // ---------------------------------------------------------- 3D viewer
  function disposeScene() {
    cancelAnimationFrame(S.raf); clearTimeout(S.raf); S.raf = 0;
    if (S.scene) S.scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
    });
    if (S.controls) S.controls.dispose();
    if (S.renderer) { S.renderer.dispose(); if (S.renderer.domElement.parentNode) S.renderer.domElement.remove(); }
    S.scene = S.camera = S.controls = S.renderer = S.group = S.ghost = null;
    S.lastScene = null; S.lastPack = null;
  }
  function frameCamera(THREE, obj) {
    // obj may be S.group (root) or a structure clone inside it: always shift
    // the GROUP so obj's world centre lands on the origin (ghost follows).
    var box = new THREE.Box3().setFromObject(obj);
    var size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    if (obj === S.group) obj.position.sub(center);
    else if (S.group) S.group.position.sub(center);
    if (S.ghost && S.group) S.ghost.position.copy(S.group.position);
    var radius = Math.max(size.x, size.y, size.z) / 2 || 1;
    /* fit the bounding sphere in BOTH axes (narrow sheet = narrow
       horizontal fov): model stays inside its bounds, never clipped
       over the reader text */
    var vHalf = (S.camera.fov * Math.PI / 180) / 2;
    var hHalf = Math.atan(Math.tan(vHalf) * Math.max(0.3, S.camera.aspect || 1));
    var dist = radius / Math.sin(Math.min(vHalf, hHalf)) * 1.12;
    S.camera.position.set(dist * 0.55, dist * 0.35, dist * 0.85);
    S.camera.near = Math.max(0.001, dist / 100); S.camera.far = dist * 30; S.camera.updateProjectionMatrix();
    S.controls.target.set(0, 0, 0);
    S.controls.minDistance = radius * 0.65; S.controls.maxDistance = radius * 14;
    S.controls.update();
    return radius;
  }
  function resetView() { if (S.three && S.group) frameCamera(S.three.THREE, S.group); }
  function rotateBy(deg) {
    if (!S.controls || !S.camera) return;
    var THREE = S.three.THREE, off = S.camera.position.clone().sub(S.controls.target);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), deg * Math.PI / 180);
    S.camera.position.copy(S.controls.target).add(off); S.controls.update();
  }
  function zoomBy(f) {
    if (!S.controls || !S.camera) return;
    var off = S.camera.position.clone().sub(S.controls.target);
    var len = Math.min(S.controls.maxDistance, Math.max(S.controls.minDistance, off.length() / f));
    off.setLength(len); S.camera.position.copy(S.controls.target).add(off); S.controls.update();
  }
  function toggleGhost() {
    if (!S.ghost) return;
    S.ghost.visible = !S.ghost.visible;
    els.ghostBtn.setAttribute('aria-pressed', String(S.ghost.visible));
  }
  function loop() {
    if (!S.open || S.minimized || document.hidden) { S.raf = 0; return; }
    if (S.controls) S.controls.update();
    applyBeat(performance.now());
    var sig = S.camera ? [S.camera.position.x,S.camera.position.y,S.camera.position.z,S.camera.quaternion.x,S.camera.quaternion.y,S.camera.quaternion.z,S.camera.quaternion.w,S.ghost&&S.ghost.visible?1:0].join(',') : '';
    var dirty = S.beatOn || sig !== S._lastSig;
    if (dirty && S.renderer && S.scene && S.camera) { S.renderer.render(S.scene, S.camera); S._lastSig = sig; }
    S.raf = dirty ? requestAnimationFrame(loop) : setTimeout(function(){ S.raf = requestAnimationFrame(loop); }, 100);
  }
  function ensureLoop() { if (!S.raf && S.open && !S.minimized) loop(); }
  document.addEventListener('visibilitychange', function () { ensureLoop(); });

  /* Derived beat: systole squeeze about the heart centroid, 72/min.
     Geometry untouched; motion labelled derived in the banner. */
  function applyBeat(now) {
    if (!S.beatOn || !S.beatParts) return;
    var ph = (now / 1000 * 72 / 60) % 1;
    var squeeze = ph < 0.32 ? Math.sin(ph / 0.32 * Math.PI) : 0;
    var sc = 1 - 0.045 * squeeze;
    S.beatParts.forEach(function (bp) {
      bp.node.scale.setScalar(sc);
      bp.node.position.copy(bp.centroid).multiplyScalar(1 - sc).add(bp.basePos);
    });
  }
  function resetBeat() {
    if (S.beatParts) S.beatParts.forEach(function (bp) { bp.node.scale.setScalar(1); bp.node.position.copy(bp.basePos); });
  }
  /* Fariss: tap = ONE name, the rest transparent. */
  function dimExcept(fj) {
    S.selectedFj = fj || null;
    if (!S.group) return;
    S.group.traverse(function (o) {
      if (!o.isMesh || o.userData.axoOutline || !o.material) return;
      var base = o.userData.axoBaseOpacity != null ? o.userData.axoBaseOpacity : 1;
      var on = !fj || o.userData.fj === fj;
      o.material.transparent = true;
      o.material.opacity = on ? base : Math.min(base, 0.14);
      o.material.depthWrite = on && base >= 1;
      o.renderOrder = on ? (base < 1 ? 2 : 0) : 1;
    });
  }
  function showOneName(fj) {
    var x = byFj.get(fj); if (!x) { setNameShown(true); return; }
    els.nameChip.textContent = '';
    var dot = h('span', { style: 'display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #1b2430;background:' + (isBone(x) ? boneColor(x) : organStyle(x).c) + ';vertical-align:-2px;margin-inline-end:6px' });
    var title = h('b', {}); title.append(dot);
    title.append(document.createTextNode(x.en + (x.side ? ' — ' + x.side : '')));
    els.nameChip.append(title, h('span', { text: x.fj + ' · ' + x.pack }));
    els.nameChip.hidden = false; S.nameShown = true;
    els.nameBtn.setAttribute('aria-pressed', 'true');
    S.explainPart = null; S.explainFj = fj; renderExplain();
    dimExcept(fj);
  }
  async function summon(fjs, opts) {
    opts = opts || {};
    var items = (fjs || []).map(function (fj) { return typeof fj === 'string' ? byFj.get(fj) : fj; }).filter(Boolean);
    if (!items.length) { showError(L('بنية غير معروفة', 'Unknown structure')); return; }
    var my = ++S.token, t0 = performance.now();
    S.mode = 'view'; if (els.root) els.root.classList.remove('axo-picking'); S.heart = !!opts.heart; S.beatParts = null; S.selectedFj = null; if (els.beatBtn) els.beatBtn.hidden = !S.heart; S.items = items; S.tris = 0; S.loadMs = null; S.exactFjs = items.map(function (x) { return x.fj; }); S.explainPart = null; S.explainFj = null; setNameShown(false); renderExplain();
    els.pick.hidden = true; els.text.hidden = true; els.stage.hidden = false; els.err.hidden = true; els.structs.hidden = true;
    els.load.hidden = false; els.loadBar.style.width = '4%';
    setTitle(L('جارٍ استدعاء العضو…', 'Summoning structure…'), items.map(function (x) { return x.pack; }).join(' · '));
    try {
      // v5.271 preflight (extends the engine x/5 check): the required
      // structure pack(s) must be in the on-device cache for an offline
      // summon; name the missing pack instead of failing mid-load.
      var packMap = {};
      for (var pmI = 0; pmI < items.length; pmI++) {
        var pk0 = items[pmI].pack;
        if (packMap[pk0]) continue;
        packMap[pk0] = pk0;
        if (/-lod1$/.test(pk0)) {
          var full = pk0.replace(/-lod1$/, '');
          if (navigator.onLine || (await packCached(full))) packMap[pk0] = full;
        }
      }
      if (my !== S.token) return;
      var needPacks = [...new Set(items.map(function (x) { return packMap[x.pack]; }))];
      S.packMissing = await packsMissing(needPacks);
      if (my !== S.token) return;
      if (S.packMissing.length && !navigator.onLine) throw packMissingError(S.packMissing[0]);
      var T = await loadThree(); if (my !== S.token) return;
      S.three = T;
      var THREE = T.THREE;
      if (!S.renderer) {
        S.renderer = new T.THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        S.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); /* v5.368 Fariss: bone quality highest */
        S.renderer.setClearColor(0x000000, 0); // background 100% transparent; organ itself opaque
        S.renderer.outputColorSpace = THREE.SRGBColorSpace;
        S.renderer.toneMapping = THREE.ACESFilmicToneMapping; S.renderer.toneMappingExposure = 1.0; // keep textbook colours saturated, not washed grey
        els.stage.prepend(S.renderer.domElement);
        S.camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100);
        S.controls = new T.OrbitControls(S.camera, S.renderer.domElement);
        S.controls.enableDamping = true; S.controls.dampingFactor = 0.14; /* v5.373 less lag/rubber-band while rotating the summoned bone */
        S.controls.enablePan = false; S.controls.autoRotateSpeed = 2.2;
        /* v5.371 Fariss: «ما بفرز دوران من سحب» — فرز واضح: إصبع على العظمة
           = تدوير فقط، قرص = تكبير فقط، التحريك من مقبض ✥ فقط. */
        S.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
        var lastStageW = 0, lastStageH = 0;
        new ResizeObserver(function () {
          var w = els.stage.clientWidth, hgt = els.stage.clientHeight; if (!w || !hgt) return;
          if (w === lastStageW && hgt === lastStageH) return; /* v5.373 setSize resets the canvas: same-size callbacks flickered the model */
          lastStageW = w; lastStageH = hgt;
          S.renderer.setSize(w, hgt); S.camera.aspect = w / hgt; S.camera.updateProjectionMatrix();
        }).observe(els.stage);
        var downAt = null;
        S.renderer.domElement.addEventListener('pointerdown', function (e) { downAt = [e.clientX, e.clientY, performance.now()]; });
        S.renderer.domElement.addEventListener('pointerup', function (e) {
          if (!downAt || !S.group) return;
          var moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
          downAt = null;
          if (moved > 7) return; // it was a drag, not a tap
          var r = S.renderer.domElement.getBoundingClientRect();
          var nd = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
          var ray = new THREE.Raycaster(); ray.setFromCamera(nd, S.camera);
          var hit = ray.intersectObject(S.group, true)[0];
          if (hit) { var pn = bonePartNameAt(hit); if (pn) { pn.side = (byFj.get(hit.object.userData.fj) || {}).side || null; pn.emphasis = emphasizePart(pn.label); pn.color = '#c2410c'; showPartName(pn); dimExcept(hit.object.userData.fj); } else if (hit.object.userData.fj) showOneName(hit.object.userData.fj); else setNameShown(true); flash(hit.object); }
          else { dimExcept(null); els.nameChip.hidden = true; S.nameShown = false; els.nameBtn.setAttribute('aria-pressed', 'false'); } /* tap empty: name off, all opaque again */
        });
      }
      // fresh scene per summon (previous pack geometries disposed)
      if (S.scene) { S.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.dispose(); }); }); }
      S.scene = new THREE.Scene();
      S.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a90a8, 1.15));
      var key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(2.5, 3.5, 3); S.scene.add(key);
      var fill = new THREE.DirectionalLight(0xdfe8ff, 0.8); fill.position.set(-3, 1, -2.5); S.scene.add(fill);
      S.group = new THREE.Group(); S.scene.add(S.group);
      S.ghost = new THREE.Group(); S.ghost.visible = false; S.scene.add(S.ghost);
      els.ghostBtn.setAttribute('aria-pressed', 'false');

      var packs = needPacks;
      var tris = 0;
      for (var pi = 0; pi < packs.length; pi++) {
        var pack = packs[pi];
        els.loadTxt.textContent = L('جارٍ تحميل ', 'Loading ') + pack + '…';
        var got;
        try { got = await fetchPack(pack, function (f) { if (f >= 0) els.loadBar.style.width = Math.round(8 + 70 * ((pi + f) / packs.length)) + '%'; }); }
        catch (pe) {
          var lod = Object.keys(packMap).find(function (k) { return packMap[k] === pack && k !== pack; });
          if (!lod) throw packMissingError(pack);
          try { got = await fetchPack(lod); packMap[lod] = lod; packs[pi] = lod; pack = lod; }
          catch (pe2) { throw packMissingError(pack); }
        }
        if (my !== S.token) return;
        S.packFrom = got.from;
        var loader = new T.GLTFLoader(); loader.setMeshoptDecoder(T.MeshoptDecoder);
        var gltf = await loader.parseAsync(got.buf, '');
        if (my !== S.token) return;
        // ghost context = whole pack, faint
        var ghostClone = gltf.scene.clone(true);
        ghostClone.traverse(function (o) { if (o.isMesh) { ensureNormals(o); o.material = new THREE.MeshStandardMaterial({ color: 0x9aa4c0, transparent: true, opacity: 0.13, depthWrite: false, roughness: 0.9, side: THREE.DoubleSide }); } });
        S.ghost.add(ghostClone);
        // isolate the requested structures only
        items.filter(function (x) { return packMap[x.pack] === pack; }).forEach(function (x) {
          var node = null;
          gltf.scene.traverse(function (o) { if (!node && (o.name === x.fj || (o.geometry && o.geometry.name === x.fj))) node = o; });
          if (!node) throw new Error(L('لم توجد البنية ', 'Structure not found in pack: ') + x.fj);
          var clone = node.clone(true); clone.userData.fj = x.fj; clone.traverse(function (o) { o.userData.fj = x.fj; });
          var partIdx = 0;
          clone.traverse(function (o) {
            if (o.isMesh && !o.userData.axoOutline) {
              ensureNormals(o);
              if (isBone(x)) paintBone(THREE, o, x, partIdx++);
              else paintOrgan(THREE, o, x); /* v10-max: real tissue colour, cavities translucent, never grey */
              var g = o.geometry; tris += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
            }
          });
          S.group.add(clone);
        });
      }
      els.loadBar.style.width = '100%';
      frameCamera(THREE, S.group);
      if (S.heart) {
        var hb = new THREE.Box3().setFromObject(S.group), hc = hb.getCenter(new THREE.Vector3());
        S.beatParts = [];
        S.group.children.forEach(function (node) { S.beatParts.push({ node: node, centroid: hc.clone().sub(S.group.position), basePos: node.position.clone() }); });
        var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        S.beatOn = !reduced;
        if (els.beatBtn) { els.beatBtn.setAttribute('aria-pressed', String(S.beatOn)); els.beatBtn.textContent = S.beatOn ? L('❤️ النبض: يعمل', '❤️ Beat: on') : L('❤️ النبض: متوقف', '❤️ Beat: off'); }
        els.banner.textContent = '';
        els.banner.append(h('div', { class: 'scaffold', text: L('قلب مركّب من أجزاء Z-Anatomy الحقيقية (جدران وتجاويف شفافة وصمامات وأوعية كبرى) — لا توجد عضلة قلب واحدة ولا تأمور ولا جهاز توصيل في المصدر، فلم يُخترع شيء. النبض حركة مشتقة تعليمية 72/دقيقة. اضغط أي جزء لاسمه وحده والبقية شفافة.',
          'Composite heart from real Z-Anatomy parts (walls, translucent cavities, valves, great vessels) — no single heart mesh, pericardium or conduction system exists in the source, so nothing was invented. Beat is derived educational motion at 72/min. Tap any part for its name only; the rest go transparent.') }));
        els.banner.hidden = false;
      } else if (!S.sameh) { els.banner.hidden = true; }
      if (opts.primaryFj) {
        var prim = null; S.group.traverse(function (o) { if (!prim && o.userData.fj === opts.primaryFj) prim = o; });
        if (prim) { frameCamera(THREE, prim); prim.traverse(function (o) { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.emissive && m.color) m.emissive.copy(m.color).multiplyScalar(0.22); }); }); }
      }
      if (opts.yaw) rotateBy(opts.yaw);
      S.tris = Math.round(tris);
      S.loadMs = Math.round(performance.now() - t0);
      els.load.hidden = true;
      setTitle(S.heart ? L('القلب — اضغط أي جزء لاسمه', 'Heart — tap any part for its name') : L('عضو مستدعى — اضغطه لإظهار الاسم', 'Structure summoned — tap it to reveal its name'),
        items.map(function (x) { return x.fj; }).join(', ') + ' · ' + packs.join(' · ') + ' · ' + S.loadMs + 'ms · ' + S.tris.toLocaleString() + ' tris');
      els.foot.textContent = 'Z-Anatomy CC BY-SA 4.0 (derived from BodyParts3D © DBCLS) · ' + L('المصدر: ', 'from: ') + (S.packFrom || '') + ' · ' + S.loadMs + 'ms';
      items.forEach(function (x) { pushRecent(x.fj); });
      if (!opts.noSave) savePageLink(items.map(function (x) { return x.fj; }), S.sameh ? S.sameh.id : null);
      ensureLoop(); armHeadAutoHide();
      window.dispatchEvent(new CustomEvent('apex:anatomy-summon', { detail: { fjs: items.map(function (x) { return x.fj; }), loadMs: S.loadMs } }));
    } catch (e) {
      if (my !== S.token) return;
      els.load.hidden = true;
      showError(String(e && e.message || e), function () { summon(fjs, opts); });
    }
  }
  function flash(obj) {
    if (!obj || !obj.material) return;
    var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach(function (m) { if (m.emissive) { var old = m.emissive.getHex(); m.emissive.copy(m.color).multiplyScalar(0.55); setTimeout(function () { m.emissive.setHex(old); }, 450); } });
  }


  // ---------------------------------------------------------- Sameh bridge (§5 click contract)
  var SAMEH = null, samehPromise = null, samehById = new Map(), samehByPage = new Map();
  function loadSameh() {
    if (SAMEH) return Promise.resolve(SAMEH);
    if (samehPromise) return samehPromise;
    samehPromise = (async function () {
      var txt = null;
      try { var r = await fetch(url(CFG.samehMap)); if (r.ok) txt = await r.text(); } catch (e) { /* cache below */ }
      if (!txt) { try { var c = await caches.open(CFG.cacheName); var hit = await c.match(CFG.samehMap); if (hit) txt = await hit.text(); } catch (e) { /* ignore */ } }
      if (!txt) throw new Error(L('تعذّر تحميل خريطة سامح', 'Could not load the Sameh map'));
      SAMEH = JSON.parse(txt);
      SAMEH.entries.forEach(function (e) {
        samehById.set(e.id, e);
        var pg = e.pdfPage != null ? e.pdfPage : e.page;
        if (!samehByPage.has(pg)) samehByPage.set(pg, []);
        samehByPage.get(pg).push(e);
      });
      try { var c2 = await caches.open(CFG.cacheName); await c2.put(CFG.samehMap, new Response(txt)); } catch (e) { /* optional */ }
      return SAMEH;
    })();
    samehPromise.catch(function () { samehPromise = null; });
    return samehPromise;
  }
  function resolveSameh(imageId) { return samehById.get(imageId) || null; }
  function samehForPage(page) { return samehByPage.get(page) || []; }
  function isSamehDoc(root) {
    var cur = window.APEX_CURSOR || {};
    if (/sameh|سامح|lower.?limb/i.test(String(cur.name || ''))) return true;
    if (root && root.closest && root.closest('.an-private')) return true;
    return false;
  }
  function fjsForSide(entry, side) {
    var out = [];
    entry.structures.forEach(function (st) {
      if (st.altOf) return; // alternate mesh (13.3 ZA147) never shown alongside its primary
      if (side === 'pair' || !st.sides.length) { out.push.apply(out, st.all); return; }
      var hit = st.sides.filter(function (x) { return x.side === side; });
      if (hit.length) out.push.apply(out, hit.map(function (x) { return x.fj; }));
      else out.push.apply(out, st.all); // midline/group structures stay as-is
    });
    return out;
  }
  function cycleSide() {
    if (!S.sameh) return;
    S.side = S.side === 'pair' ? 'left' : S.side === 'left' ? 'right' : 'pair';
    els.sideBtn.textContent = L('الجهة: ', 'Side: ') + (S.side === 'pair' ? L('زوج', 'pair') : S.side === 'left' ? L('يسار', 'left') : L('يمين', 'right'));
    summon(fjsForSide(S.sameh, S.side), { primaryFj: S.sameh.primary });
  }
  function structLabel(st, fj) {
    var mesh = byFj.get(fj) || {};
    var fma = st.fma || ((st.sides.find(function (x) { return x.fj === fj; }) || {}).fma);
    var fmaTxt = fma ? ' · ' + fma : (st.fmaCross ? ' · FMA cross-ref: ' + st.fmaCross : (/^ZA/.test(fj) ? ' · ZA (no FMA)' : ''));
    if (st.status === 'proxy') return 'بديل معلن (mesh): ' + (mesh.en || fj) + ' — ليست البنية المسماة نفسها · Declared proxy mesh — not the named structure itself · ' + fj + fmaTxt;
    return (mesh.en || st.en || fj) + (mesh.side ? ' — ' + mesh.side : '') + ' · ' + fj + fmaTxt;
  }
  function showStructName(fj) {
    if (!S.sameh) { setNameShown(true); return; }
    var st = S.sameh.structures.find(function (x) { return x.all.indexOf(fj) >= 0; });
    els.nameChip.textContent = '';
    els.nameChip.append(h('b', { text: st ? structLabel(st, fj) : fj }));
    /* English name only (Fariss ruling) */
    els.nameChip.hidden = false; S.nameShown = true;
    els.nameBtn.setAttribute('aria-pressed', 'true');
    S.explainPart = null; S.explainFj = fj; renderExplain();
  }
  function renderStructList(entry) {
    els.structs.textContent = '';
    els.structs.append(h('div', { style: 'font-weight:800;padding:4px 2px', text: entry.id + ' · ' + (entry.titleEn || '') }));
    entry.structures.forEach(function (st) {
      if (st.altOf) return;
      st.all.forEach(function (fj) {
        if (S.exactFjs.indexOf(fj) < 0) return;
        var row = h('button', { class: 'axo-row', type: 'button', 'data-fj': fj, onclick: function () { focusFj(fj); } },
          h('span', {}, h('span', { class: 'en', text: structLabel(st, fj) }), h('span', { class: 'meta', text: (fj === entry.primary ? '★ primary' : '') })),
          h('span', { class: 'fj', text: fj }));
        els.structs.append(row);
      });
    });
    if (entry.cards && entry.cards.length) {
      els.structs.append(h('button', { class: 'axo-btn', type: 'button', text: L('بطاقات الدرس ', 'Lesson cards ') + entry.cards.join(' · '), onclick: function () { window.dispatchEvent(new CustomEvent('apex:sameh-cards', { detail: { guids: entry.cards, imageId: entry.id } })); } }));
    }
  }
  function focusFj(fj) {
    if (!S.group || !S.three) return;
    var node = null; S.group.traverse(function (o) { if (!node && o.userData.fj === fj && o.children.length) node = o; });
    if (node) frameCamera(S.three.THREE, node);
    showStructName(fj);
  }
  function samehBanners(entry) {
    els.banner.textContent = '';
    var hasProxy = entry.structures.some(function (x) { return x.status === 'proxy'; }) || entry.model === 'proxy';
    if (hasProxy) els.banner.append(h('div', { class: 'proxy', text: '⚠ بديل معلن — النموذج المعروض بديل مصرح به وليس البنية المسماة نفسها؛ نص الدرس هو المرجع. · Declared proxy — the mesh shown is a declared substitute, not the named structure itself; the lesson text is primary. ' + (entry.titleEn || '') }));
    if (entry.partial) els.banner.append(h('div', { class: 'partial', text: L(entry.partial.ar, entry.partial.en) }));
    if (!entry.verified) els.banner.append(h('div', { class: 'scaffold', text: L('ربط موضوعي من خريطة سامح — الصورة الحقيقية لم تُتحقق بعد من الـPDF الأصلي على جهازك.', 'Topic-level link from the Sameh map — the real figure is not yet verified against the original PDF on your device.') }));
    els.banner.hidden = !els.banner.children.length;
  }
  async function openSameh(imageId, opts) {
    opts = opts || {};
    buildShell();
    if (!S.open) {
      S.snapshot = snapshotReader(opts.root || document.querySelector('.pdf-viewer, .ppt-viewer'));
      S.open = true; S.minimized = false; els.root.hidden = false; els.mini.hidden = true;
      /* reader stays scrollable: organ floats in transparent space */
    }
    try {
      await loadIndex(); await loadSameh();
      var entry = resolveSameh(imageId);
      if (!entry) { showPicker(); showError(L('خانة غير معروفة: ', 'Unknown slot: ') + imageId); return; }
      S.sameh = entry; S.side = 'pair';
      els.sideBtn.hidden = false; els.structsBtn.hidden = false;
      els.sideBtn.textContent = L('الجهة: زوج', 'Side: pair');
      if (entry.model === 'absent' || !entry.structures.length) {
        // §5 rule 4: absent -> text-only panel, NO model call
        S.mode = 'text'; if (els.root) els.root.classList.add('axo-picking'); S.items = []; S.exactFjs = []; S.tris = 0; S.loadMs = null; S.packFrom = null;
        els.pick.hidden = true; els.stage.hidden = true; els.text.hidden = false;
        setTitle(entry.id + ' · ' + (entry.lesson || ''), entry.titleEn || '');
        els.text.textContent = '';
        els.text.append(
          h('h3', { style: 'margin:0', text: (entry.titleAr || '') + (entry.titleEn ? ' — ' + entry.titleEn : '') }),
          h('p', { text: L('لا نموذج ثلاثي لهذا الدرس (absent) — لوحة نصية فقط، لم يُستدعَ أي نموذج.', 'No 3D model exists for this lesson (absent) — text-only panel; no model was summoned.') }),
          h('p', { style: 'opacity:.75', text: L('ربط موضوعي بانتظار التحقق من الصورة في الـPDF الأصلي على جهازك.', 'Topic-level link pending figure verification against the original PDF on your device.') }));
        if (entry.cards && entry.cards.length) els.text.append(h('button', { class: 'axo-btn', type: 'button', text: L('بطاقات الدرس ', 'Lesson cards ') + entry.cards.join(' · '), onclick: function () { window.dispatchEvent(new CustomEvent('apex:sameh-cards', { detail: { guids: entry.cards, imageId: entry.id } })); } }));
        return;
      }
      var prim = entry.structures.find(function (x) { return x.fj === entry.primary; });
      var yaw = prim && prim.view ? (prim.view.yaw || 0) : 0;
      samehBanners(entry);
      await summon(fjsForSide(entry, 'pair'), { primaryFj: entry.primary, yaw: yaw });
      setTitle(entry.id + ' · ' + (entry.lesson || '') + ' — ' + (entry.titleEn || ''), els.sub.textContent);
      renderStructList(entry);
      window.dispatchEvent(new CustomEvent('apex:sameh-summon', { detail: { imageId: entry.id, lesson: entry.lesson, fjs: S.exactFjs.slice(), model: entry.model } }));
    } catch (e) { showError(String(e && e.message || e), function () { openSameh(imageId, opts); }); }
  }
  function renderSamehBox() {
    var root = S.snapshot && S.snapshot.root;
    if (!isSamehDoc(root)) { els.samehBox.hidden = true; return; }
    loadSameh().then(function () {
      var page = (window.APEX_CURSOR || {}).page;
      var slots = page ? samehForPage(page) : [];
      els.samehBox.textContent = '';
      els.samehBox.append(h('div', { style: 'font-weight:800', text: L('سامح — الطرف السفلي · صفحة ', 'Sameh — Lower limb · page ') + (page || '?') }));
      if (!slots.length) els.samehBox.append(h('div', { style: 'opacity:.75;font-size:.85rem', text: L('لا خانات مرتبطة بهذه الصفحة (المدى المغطى 3–134).', 'No slots linked to this page (covered range 3–134).') }));
      slots.forEach(function (e) {
        els.samehBox.append(h('button', { class: 'axo-row', type: 'button', 'data-sameh': e.id, onclick: function () { openSameh(e.id); } },
          h('span', {}, h('span', { class: 'en', text: e.id + ' · ' + (e.lesson || '') + ' — ' + (e.titleEn || '') }),
            h('span', { class: 'meta', text: (e.titleAr || '') + (e.model === 'proxy' ? ' · ⚠ proxy' : e.model === 'absent' ? ' · ' + L('نصي فقط', 'text only') : '') })),
          h('span', { class: 'fj', text: e.primary || '—' })));
      });
      els.samehBox.hidden = false;
    }).catch(function () { els.samehBox.hidden = true; });
  }

  // ---------------------------------------------------------- open/close
  function open(opts) {
    opts = opts || {};
    buildShell();
    if (!S.open || S.minimized) { /* v5.359 Fariss: button sometimes did nothing — open() while minimized kept root hidden */
      S.snapshot = snapshotReader(opts.root || document.querySelector('.pdf-viewer, .ppt-viewer'));
      S.open = true; S.minimized = false;
      els.root.hidden = false; els.mini.hidden = true;
      restorePos(); // v5.290: organ returns to its place on this page
      /* reader stays scrollable: organ floats in transparent space */
    }
    if (opts.sameh || opts.imageId) { openSameh(opts.sameh || opts.imageId, opts); return; }
    if (opts.wordHit && opts.wordHit.item) {
      var hit0 = opts.wordHit;
      if (hit0.ambiguous || !opts.explicit) { showSummonGate(hit0, opts.word || hit0.phrase, opts); ensureLoop(); return; }
      if (isHeartQuery(hit0.phrase || opts.word || '')) { S.wordLink = { word: opts.word || hit0.phrase, phrase: hit0.phrase, page: opts.page || (window.APEX_CURSOR || {}).page || null, color: opts.highlightColor || null }; loadIndex().then(summonHeart); ensureLoop(); return; }
      S.wordLink = { word: opts.word || hit0.phrase, phrase: hit0.phrase, page: opts.page || (window.APEX_CURSOR || {}).page || null, color: opts.highlightColor || null };
      S.explainShown = !explainOff(); /* v5.377: never auto-reopen a folded explanation */
      summon(hit0.fjs && hit0.fjs.length ? hit0.fjs : [hit0.item.fj]).then(function () {
        if (hit0.part) { var emph = emphasizePart(hit0.part); S.explainPart = { label: hit0.part, bone: hit0.boneEn || hit0.item.en, side: hit0.item.side || null, color: '#c2410c', emphasis: emph }; showPartName(S.explainPart); }
        renderExplain();
      });
      ensureLoop(); return;
    }
    if (opts.fj || opts.fjs || opts.query) {
      loadIndex().then(function () {
        var list = opts.fjs || (opts.fj ? [opts.fj] : []);
        if (opts.query) {
          if (isHeartQuery(opts.query)) { summonHeart(); return; }
          var hit = resolveWordText(opts.query, opts.context);
          if (hit) { showSummonGate(hit, String(opts.query).trim(), opts); return; }
          if (opts.onlyIfHit) return; /* highlighting a non-anatomical word stays a plain highlight */
          showPicker().then(function () { els.search.value = String(opts.query).trim(); renderList(els.search.value); });
          return;
        }
        if (list.length) summon(list); else showPicker();
      }).catch(function (e) { showPicker(); showError(e.message); });
    } else {
      var saved = savedForPage(S.snapshot && S.snapshot.root);
      showPicker().then(function () {
        if (!saved || !(saved.samehId || saved.fjs.length)) return;
        /* Saved-for-page restore is an explicit choice, never automatic. */
        var row = h('button', { class: 'axo-row', type: 'button', role: 'option', 'data-axo-saved': '1',
          onclick: function () {
            if (saved.samehId) openSameh(saved.samehId, opts);
            else loadIndex().then(function () { summon(saved.fjs); }).catch(function () { showPicker(); });
          } },
          h('span', {}, h('span', { class: 'en', text: '🦴 ' + L('استرجاع المحفوظ لهذه الصفحة', 'Restore saved for this page') }),
            h('span', { class: 'meta', text: L('استدعاء صريح باختيارك — ما بيظهر براهو', 'Explicit summon by your choice — never automatic') })),
          h('span', { class: 'fj', text: '🦴' }));
        els.list.prepend(row);
      });
    }
    ensureLoop();
  }
  function minimize() {
    if (!S.open) return;
    clearTimeout(headTimer);
    S.minimized = true; cancelAnimationFrame(S.raf); clearTimeout(S.raf); S.raf = 0;
els.root.hidden = true;
    var dock = document.querySelector('.rd-float') || document.querySelector('.pdf-bar .apb-row, .ppt-row, .apb-row');
    if (dock) dock.appendChild(els.mini);
    else { var v = document.getElementById('view') || document.body; v.insertBefore(els.mini, v.firstChild); }
    els.mini.hidden = false;
    document.documentElement.style.overflow = '';
    restoreReader();
  }
  function restore() {
    if (!S.open) return;
    S.minimized = false;
    S.snapshot = snapshotReader(S.snapshot && S.snapshot.root);
    els.root.hidden = false; els.mini.hidden = true;
    restorePos();
    /* reader stays scrollable: organ floats in transparent space */
    ensureLoop(); armHeadAutoHide();
  }
  function close() {
    if (!S.open) return;
    clearTimeout(headTimer);
    try { dismissedKey = pageLinkKey(S.snapshot && S.snapshot.root); } catch (e) { dismissedKey = null; }
    S.token++;
    var res = restoreReader();
    S.open = false; S.minimized = false;
    els.root.hidden = true; els.mini.hidden = true;
    document.documentElement.style.overflow = '';
    disposeScene();
    S.items = []; S.exactFjs = []; S.sameh = null; S.nameShown = false; S.explainShown = false; S.explainPart = null; S.explainFj = null; S.wordLink = null; S.snapshot = null; els.banner.hidden = true; renderExplain();
    window.dispatchEvent(new CustomEvent('apex:anatomy-close', { detail: res }));
  }
  function state() {
    return {
      open: S.open, minimized: S.minimized, autoHidden: !!S.autoHidden, mode: S.mode, nameShown: S.nameShown, explainShown: !!S.explainShown, explainPart: S.explainPart ? S.explainPart.label : null, partEmphasis: S.partEmphasis || null, wordLink: S.wordLink,
      fjs: S.items.map(function (x) { return x.fj; }), ens: S.items.map(function (x) { return x.en; }),
      packs: [...new Set(S.items.map(function (x) { return x.pack; }))],
      loadMs: S.loadMs, tris: S.tris, packFrom: S.packFrom, packMissing: (S.packMissing || []).slice(),
      cam: S.camera ? S.camera.position.toArray().map(function (v) { return +v.toFixed(3); }) : null,
      dist: (S.camera && S.controls) ? +S.camera.position.distanceTo(S.controls.target).toFixed(3) : null,
      ghost: !!(S.ghost && S.ghost.visible), heart: !!S.heart, beatOn: !!S.beatOn, selectedFj: S.selectedFj,
      snapshot: S.snapshot ? { kind: S.snapshot.kind, page: S.snapshot.page, st: S.snapshot.st } : null,
      canvas: !!(S.renderer && S.renderer.domElement.isConnected),
      exactFjs: S.exactFjs.slice(), side: S.side, ambiguousOptions: S.ambiguousOptions || null,
      sameh: S.sameh ? { id: S.sameh.id, lesson: S.sameh.lesson, model: S.sameh.model, primary: S.sameh.primary, proxy: S.sameh.structures.some(function (x) { return x.status === 'proxy'; }), banner: !els.banner.hidden } : null
    };
  }

  // ---------------------------------------------------------- button injection
  function makeBtn(kind) {
    var b = h('button', { class: 'btn ghost sm axo-summon', type: 'button', 'aria-label': L('استدعاء عضو من التشريح', 'Summon anatomy structure'), title: L('استدعاء عضو من التشريح فوق المستند', 'Summon an anatomy structure above the document') });
    b.textContent = kind === 'float' ? '🦴' : L('🦴 تشريح', '🦴 Anatomy');
    b.onclick = function (e) {
      e.stopPropagation();
      open({ root: b.closest('.pdf-viewer, .ppt-viewer') });
    };
    return b;
  }
  function inject(root) {
    wireWordLink(root);
    // v5.298/v5.304: PPT and PDF readers own their toolbars (anatomy lives
    // once in each More menu); injecting bar/strip copies made duplicates.
    // The floating button still appears when tools are hidden (rd-float).
    if (root && root.classList.contains('ppt-viewer')) { root.dataset.axo = '1'; return; }
    if (root && root.classList.contains('pdf-viewer')) {
      root.dataset.axo = '1';
      var fl0 = root.querySelector('.rd-float');
      if (fl0 && !fl0.querySelector('.axo-summon')) fl0.append(makeBtn('float'));
      return;
    }
    if (!root || root.dataset.axo) { /* still may need rd-float later */ }
    else {
      root.dataset.axo = '1';
      var bar = root.querySelector('.pdf-bar');
      if (bar && !bar.querySelector('.axo-summon')) {
        var grow = bar.querySelector('.grow');
        bar.insertBefore(makeBtn('bar'), grow || null);
      }
      var strip = root.querySelector('.pdf-tools-strip');
      if (strip && !strip.querySelector('.axo-summon')) strip.append(makeBtn('strip'));
    }
    var fl = root.querySelector('.rd-float');
    if (fl && !fl.querySelector('.axo-summon')) fl.append(makeBtn('float'));
  }
  /* v5.371 Fariss: «بظهر في اي مكان» — the summoned bone belongs to the
     reader it was summoned in. Leave that reader (library/home/…) and it
     hides with it; come back and it returns. Reader gone for good = close. */
  function readerVisible(root) {
    if (!root || !root.isConnected) return false;
    var r = root.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false;
    var cs = getComputedStyle(root);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var cx = Math.min(window.innerWidth - 2, Math.max(2, r.left + r.width / 2));
    var cy = Math.min(window.innerHeight - 2, Math.max(2, r.top + r.height / 2));
    var el = document.elementFromPoint(cx, cy);
    return !!el && (el === root || root.contains(el) || (els.root && els.root.contains(el)));
  }
  function placeGuard() {
    if (!S.open || S.minimized) return;
    var root = S.snapshot && S.snapshot.root;
    if (root && !root.isConnected) { close(); return; }
    var vis = readerVisible(root);
    if (!vis && !S.autoHidden) {
      S.autoHidden = true; els.root.hidden = true; els.mini.hidden = true;
      cancelAnimationFrame(S.raf); clearTimeout(S.raf); S.raf = 0;
    } else if (vis && S.autoHidden) {
      /* Fariss: passing back must not reopen; explicit chip tap only. */
      S.autoHidden = false; close(); scan();
    }
  }
  function savedChip(root, show) {
    var chip = root && root.querySelector(':scope > .axo-saved-chip');
    if (!show) { if (chip) chip.remove(); return; }
    if (chip) return;
    chip = document.createElement('button');
    chip.type = 'button'; chip.className = 'axo-saved-chip';
    chip.textContent = 'استدعِ المحفوظ';
    chip.setAttribute('aria-label', 'استدعِ المجسم المحفوظ لهذه الصفحة');
    chip.style.cssText = 'position:absolute;inset-inline-end:10px;bottom:76px;z-index:30;min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid var(--border,#ccc);background:var(--surface,#fff);color:var(--text,#111);font-weight:800;box-shadow:0 4px 16px rgba(0,0,0,.25)';
    chip.onclick = function () { chip.remove(); open({ root: root }); };
    if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
    root.appendChild(chip);
  }
  function scan() {
    document.querySelectorAll('.pdf-viewer, .ppt-viewer').forEach(inject);
    if (S.open) { placeGuard(); return; }
    var root = document.querySelector('.pdf-viewer, .ppt-viewer');
    if (!root || !readerVisible(root)) { autoKey = null; return; }
    var saved = savedForPage(root);
    if (dismissedKey && (!saved || saved.key !== dismissedKey)) dismissedKey = null;
    /* Fariss video: saved summon must NEVER auto-open on pass/scroll/page.
       Only an explicit tap on the «استدعِ المحفوظ» chip opens it. */
    savedChip(root, !!saved && saved.key !== dismissedKey);
  }
  var scanQueued = false;
  var mo = new MutationObserver(function (muts) {
    /* perf root: scan only when a reader arrives/leaves or summon open;
       drawer/label churn in the main viewer must not rescan the DOM. */
    var relevant = S.open || muts.some(function (m) { return [...m.addedNodes, ...m.removedNodes].some(function (n) {
      return n.nodeType === 1 && (n.matches('.pdf-viewer,.ppt-viewer') || n.querySelector('.pdf-viewer,.ppt-viewer')); }); });
    if (!relevant || scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(function () { scanQueued = false; scan(); });
  });
  function start() {
    css(); scan();
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(function () { if (S.open && !document.hidden) placeGuard(); }, 2000); /* batt */
    loadIndex().catch(function () { /* picker retries on open */ });
    var warm = function () { if (navigator.onLine) loadThree().catch(function () { /* summon retries */ }); };
    if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 8000 }); else setTimeout(warm, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.addEventListener('apex:summon-anatomy', function (e) { open(e.detail || {}); });

  window.ApexAnatomyOverlay = {
    version: '1.4', boneColor: boneColor, isBone: isBone, open: open, close: close, minimize: minimize, restore: restore,
    summon: function (fjs) { open({ fjs: Array.isArray(fjs) ? fjs : [fjs] }); },
    summonQuery: function (q) { open({ query: q }); },
    state: state, rotateBy: rotateBy, zoomBy: zoomBy, resetView: resetView,
    setNameShown: setNameShown, setExplainShown: setExplainShown, explanationText: explanationText, resolveWord: function (text, context) { return loadIndex().then(function () { return resolveWordText(text, context); }); }, search: search, resolve: resolve,
    ready: function (fj) { return loadIndex().then(function () { return engineMissing(); }).then(function (m) { var out = { index: true, engineMissing: m.length }; if (!fj) return out; var x = byFj.get(fj) || resolve(fj); if (!x) return out; return packsMissing([x.pack]).then(function (pm) { out.pack = x.pack; out.packMissing = pm; return out; }); }); },
    packStatus: function (pack) { return packCached(pack).then(function (c) { return { pack: pack, cached: c }; }); }, _scan: scan,
    openSameh: openSameh, resolveSameh: function (id) { return loadSameh().then(function () { return resolveSameh(id); }); },
    samehForPage: function (p) { return loadSameh().then(function () { return samehForPage(p); }); },
    setSide: function (side) { if (S.sameh) { S.side = side; summon(fjsForSide(S.sameh, side), { primaryFj: S.sameh.primary }); } },
    focusFj: focusFj, summonHeart: function () { open({}); loadIndex().then(summonHeart); }, organStyle: organStyle, heartItems: function () { return loadIndex().then(function () { return heartItems().map(function (x) { return x.fj; }); }); }
  };
})();
