/* APEX 27 v10 — Human-Body-Diagram movement architecture, assembled whole.
   Fariss 2026-12-29: «ركب Human-Body-Diagram كامل كمعمارية حركة مع
   Z-Anatomy، بدون ترقيع». The movement core is the complete
   Human-Body-Diagram engine (Rust/WASM, WebGPU + WebGL2 fallback):
   135 joints, 98 DOFs, 59 movements, scapula gliding on the ribs,
   muscles on bone-held tracks bending around joints, volume-preserving
   shortening/thickening, per-muscle work/yield roles with timing.
   It replaces the invented 21-movement layer outright — no patched
   weights, no imaginary movement. The Z-Anatomy atlas (3,398 named
   structures, Arabic, offline, PDF/PPT summon) stays untouched beside
   it for full exploration; both derive from Z-Anatomy/BodyParts3D.
   Male body only (Fariss cancelled the female model): the female
   switch, packs and figures are removed from the shipped copy.
   Nothing downloads until Fariss presses; then packs cache for offline.
   Licences: engine code MIT © 2026 Farzam Karimi; model CC BY-SA 4.0,
   adapted from Z-Anatomy by Gauthier Kervyn and contributors, itself
   built on BodyParts3D © DBCLS CC BY 4.0. Credit also in-panel. */
(function () {
  'use strict';
  /* move.html, not index.html: the anatomy runtime cache is keyed by bare
     filename, so an edited index.html would never reach an installed
     phone. The new entry name fetches fresh while every hashed asset
     still hits the existing cache (no re-download). */
  var SRC = 'anatomy/hbd/move.html#move';
  var open = false;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function css() {
    if (document.getElementById('apex-hbd-css')) return;
    var s = el('style'); s.id = 'apex-hbd-css';
    s.textContent =
      '.hbd-btn{min-height:44px;background:#2a2340;color:#f2eef8;border:1px solid #4a3d6e;border-radius:12px;padding:8px 14px;cursor:pointer;font:inherit}' +
      '.hbd-entry{margin-inline-start:8px}' +
      '.hbd-panel{position:absolute;inset:0;z-index:90;background:#171226;display:flex;flex-direction:column}' +
      '.hbd-head{display:flex;align-items:center;gap:6px;padding:6px 8px;color:#f2eef8;flex:none}' +
      '.hbd-head b{font-size:14px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '.hbd-head .hbd-btn{min-height:44px;padding:6px 10px;white-space:nowrap}' +
      '.hbd-head .sp{flex:1}' +
      '.hbd-frame{flex:1;min-height:0;border:0;width:100%;display:block;background:#171226}'+
      '.hbd-choose h3{overflow-wrap:anywhere;line-height:1.4}' +
      '.hbd-consent{padding:12px;color:#f2eef8;line-height:1.8;max-width:640px;margin:auto;overflow:auto}' +
      '.hbd-consent .hbd-btn{background:#7c6bb0;border-color:#7c6bb0;color:#fff;padding:12px 20px}' +
      '.hbd-choose{position:absolute;inset:0;z-index:5;background:#120d20;color:#f2eef8;display:flex;flex-direction:column;padding:10px;gap:8px}' +
      '.hbd-choose h3{margin:0;font-size:17px;color:#f2eef8}' +
      '.hbd-choose input{background:#241c3d;color:#f2eef8;border:1px solid #4a3d6e;border-radius:12px;padding:11px 12px;font:inherit;width:100%;box-sizing:border-box}' +
      '.hbd-list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:6px}' +
      '.hbd-item{display:flex;align-items:center;gap:8px;text-align:start;background:#241c3d;color:#f2eef8;border:1px solid #3a2f5c;border-radius:12px;padding:8px 10px;cursor:pointer;font:inherit;min-height:48px}' +
      '.hbd-item .en{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;writing-mode:horizontal-tb}' +
      '.hbd-item .en{direction:ltr;unicode-bidi:embed;font-weight:600}' +
      '.hbd-item .n{margin-inline-start:auto;background:#3a2f5c;border-radius:999px;padding:2px 9px;font-size:12px;white-space:nowrap}' +
      '.hbd-item.none{opacity:.55}' +
      '.hbd-note{color:#cbbfe8;line-height:1.8}' +
      '.hbd-status{color:#cbbfe8;font-size:13px}' +
      '.hbd-guide{overflow:auto;display:flex;flex-direction:column;gap:10px;padding-bottom:16px}' +
      '.hbd-guide{direction:rtl;text-align:start}'+
      '.hbd-guide h4{margin:10px 0 0;font-size:16px;color:#ffffff;background:#3a2f5c;border-inline-start:4px solid #b7a6e8;border-radius:8px;padding:7px 10px;line-height:1.5}' +
      '.hbd-guide .en{opacity:.65;font-weight:400;font-size:11px;direction:ltr;unicode-bidi:embed}'+
      '.hbd-choose{direction:rtl}'+
      '.hbd-item .en{font-size:12px}' +
      '.hbd-chips{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px}' +
      '.hbd-chips .hbd-item{justify-content:flex-start}' +
      '.hbd-role{display:flex;gap:8px;align-items:baseline;background:#241c3d;border:1px solid #3a2f5c;border-radius:12px;padding:8px 10px}' +
      '.hbd-role b{white-space:nowrap}' +
      /* Fariss .23 screenshot: atlas card interleaved with the muscle list. One panel only while HBD is open. */
      'body:has(#apex-hbd-panel) .an-card,body:has(#apex-hbd-panel) .an-list,body:has(#apex-hbd-panel) .apex238-panel,body:has(#apex-hbd-panel) .an-drawer{display:none!important} /* .33 root: hiding derives from panel presence; a stuck body class after studio rebuild hid drawers forever (Fariss video) */' +
      /* .42 declutter (Fariss: crowded screen): landscape/tablet card
         sheet becomes a side panel so the model stays visible instead
         of a full dark screen; top bars compact, no button hidden. */
      '@media (min-width:700px){.hbd-choose{inset-inline-start:auto;width:min(400px,42vw);border-inline-start:1px solid #4a3d6e;box-shadow:-8px 0 24px rgba(0,0,0,.35)}' +
      '.apex-section-bar{min-height:0!important;padding-block:2px!important}' +
      '.an-top{gap:6px!important;padding-block:4px!important}' +
      '.an-modes button{min-height:40px!important;padding:6px 12px!important}}';
    document.head.appendChild(s);
  }
  function entryButton() {
    var top = document.querySelector('.an-top');
    if (!top || top.querySelector('.hbd-entry')) return;
    css();
    var b = el('button', 'hbd-btn hbd-entry', 'الحركة المتناسقة');
    b.type = 'button';
    b.setAttribute('aria-label', 'الحركة المتناسقة — Human-Body-Diagram');
    b.onclick = openPanel;
    top.appendChild(b);
  }
  function watch() {
    entryButton();
    new MutationObserver(entryButton).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();

  function openPanel() {
    /* P1 freeze root: studio rebuilds can remove the panel from the DOM
       without the close button; a stale `open` flag then made the
       «الحركة المتناسقة» button dead forever. Trust the DOM, not the flag. */
    var existing = document.getElementById('apex-hbd-panel');
    if (open && existing && existing.isConnected) return;
    open = true; css();
    var root = document.querySelector('.an-studio-root') || document.body;
    var panel = el('section', 'hbd-panel'); panel.id = 'apex-hbd-panel';
    var head = el('div', 'hbd-head');
    head.appendChild(el('b', null, 'الحركة المتناسقة — 135 مفصلًا · 59 حركة'));
    head.appendChild(el('span', 'sp'));
    var pick = el('button', 'hbd-btn', 'عضلة وحركاتها'); pick.type = 'button';
    pick.setAttribute('aria-label', 'اختر عضلة واسأل عن حركاتها');
    pick.onclick = function () { openChooser(panel); };
    head.appendChild(pick);
    var guide = el('button', 'hbd-btn', 'دليل عربي'); guide.type = 'button';
    guide.setAttribute('aria-label', 'دليل عربي لواجهة نواة الحركة');
    guide.onclick = function () { openGuide(panel); };
    head.appendChild(guide);
    var close = el('button', 'hbd-btn', 'إغلاق'); close.type = 'button';
    close.onclick = function () { open = false; panel.remove(); document.body.classList.remove('apex-hbd-open');
      document.querySelectorAll('.apex238-panel,.an-drawer,.an-card,.an-list').forEach(function (n) {
        if (n.dataset.hbdPrevHidden != null) { n.hidden = n.dataset.hbdPrevHidden === '1'; delete n.dataset.hbdPrevHidden; }
      });
      restoreAtlas(); };
    head.appendChild(close);
    panel.appendChild(head);
    var consent = el('div', 'hbd-consent');
    consent.appendChild(el('p', null,
      'نواة حركة Human-Body-Diagram كاملة: جسم واحد متناسق، لوح الكتف ينزلق على الأضلاع، ' +
      'العضلات على مسارات تثبتها العظام وتنحني حول المفاصل، والعضلة القصيرة تسمك بحفظ الحجم. ' +
      '59 حركة بأدوار العضلات وتوقيتها. أطلس Z-Anatomy الكامل (3,398 تركيبًا) باقٍ كما هو للاستكشاف.'));
    consent.appendChild(el('p', null,
      'كل الحركات والطبقات بتنزل مرة واحدة مع التحديث (حوالي 24MB مضغوطة مرة واحدة)، وبعدها تشتغل أوفلاين تماماً بدون نت. ' +
      'على الهاتف يبدأ بإعداد خفيف (Lighter ودقة رسم مقيدة) للسلاسة، وتقدر ترفع التفاصيل من Settings داخل النواة.'));
    var go = el('button', 'hbd-btn', 'تشغيل نواة الحركة'); go.type = 'button';
    go.id = 'apex-hbd-go';
    go.onclick = function () {
      consent.remove();
      var f = el('iframe', 'hbd-frame');
      f.id = 'apex-hbd-frame';
      f.title = 'Human-Body-Diagram — الحركة المتناسقة';
      f.src = SRC;
      panel.appendChild(f);
    };
    consent.appendChild(go);
    consent.appendChild(el('p', null,
      'المصدر: Human-Body-Diagram (الكود MIT © Farzam Karimi)، النموذج CC BY-SA 4.0 مقتبس من Z-Anatomy ' +
      'لـGauthier Kervyn ومساهمين، المبني على BodyParts3D © DBCLS.'));
    panel.appendChild(consent);
    /* P2: atlas card/drawers must not overlap the movement window */
    document.body.classList.add('apex-hbd-open');
    document.querySelectorAll('.apex238-panel,.an-drawer,.an-card,.an-list').forEach(function (n) {
      if (n.dataset.hbdPrevHidden == null) n.dataset.hbdPrevHidden = n.hidden ? '1' : '0';
      n.hidden = true;
    });
    root.appendChild(panel);
    /* .38 Fariss ≤1s + offline: core assets are precached with the update,
       so start the core immediately on panel open — no consent download
       gate, WASM compile overlaps reading/choosing. */
    var goNow = panel.querySelector('#apex-hbd-go'); if (goNow) goNow.click();
    /* stage .58: restore saved muscle after reload (was saved, never read) */
    setTimeout(function () { if (!panel.querySelector('.hbd-choose')) restoreSaved(); }, 0);
  }
  /* Fariss condition (2026-12-29): a muscle with several movements must
     ask «عايز ياتو حركة؟» before playing. The core is movement-first and
     never asks (proven on Biceps brachii), so the question lives in this
     wrapper. The muscle->movements map is extracted from the core's own
     movement definitions (work lists) by
     scripts/build-hbd-muscle-movements.mjs — no invented movement, and a
     muscle with no driven movement in the core is said so plainly. */
  /* Identity link: exact normalized English name first, then the
     documented alias table in muscle-movements.json (Fariss
     2026-12-30, muscles reported unmatched by name): synonym =
     same muscle another name, part-of = atlas part / core whole,
     split = atlas whole / core parts (UI asks which part). The
     relation is stated to the student; a name with no exact,
     synonym, part or whole in the core is said plainly «غير موجودة
     في استوديو الحركة» with the reason — never invented. */
  function normName(t) {
    /* Fariss 2026-12-30: 'pectoralis major' said not found on device.
       Matching is case/space/order/side/suffix-insensitive at the root:
       lowercase, drop side words (EN+AR), drop 'muscle'/'the' tokens. */
    return String(t || '').toLowerCase()
      .replace(/\((right|left)\)/g, ' ')
      .replace(/يمين|يسار|الأيمن|الأيسر|ايمن|ايسر/g, ' ')
      .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim()
      .split(' ').filter(function (w) { return w && w !== 'muscle' && w !== 'muscles' && w !== 'the'; }).join(' ');
  }
  function sortedKey(t) { return normName(t).split(' ').sort().join(' '); }
  function sideOf(name) {
    var m = String(name || '').match(/\((right|left)\)/i);
    return m ? m[1].toLowerCase() : null;
  }
  function coreEntry(data, coreName, side) {
    var ident = null;
    if (data.identity) { /* exact identity owns the core name; synonyms share it */
      var eks = Object.keys(data.identity);
      for (var ei = 0; ei < eks.length; ei++)
        if (data.identity[eks[ei]].rel === 'exact' && data.identity[eks[ei]].core &&
            data.identity[eks[ei]].core.indexOf(coreName) >= 0) { ident = data.identity[eks[ei]]; break; }
    }
    if (!ident) ident = data.identity && data.identity[normName(coreName)];
    if (!ident && data.identity) { /* norm drops 'the': identity keys keep it */
      var ks = Object.keys(data.identity);
      for (var i = 0; i < ks.length; i++)
        if (data.identity[ks[i]].rel === 'exact' && data.identity[ks[i]].core && data.identity[ks[i]].core.indexOf(coreName) >= 0) { ident = data.identity[ks[i]]; break; }
    }
    return { name: coreName, moves: data.muscles[coreName] || [],
      id: ident ? ident.id : 'muscle:' + normName(coreName).replace(/ /g, '-'),
      side: side || null };
  }
  function matchMuscle(data, name) {
    var want = normName(name);
    var side = sideOf(name);
    if (!want || !data) return null;
    var rawKey = String(name || '').toLowerCase().replace(/\((right|left)\)/g, '').replace(/\s+/g, ' ').trim();
    var ident = data.identity && (data.identity[rawKey] || data.identity[want]);
    if (!ident && data.identity) { /* identity keys keep 'the'/'muscle' */
      var iks = Object.keys(data.identity);
      for (var ii = 0; ii < iks.length; ii++)
        if (normName(iks[ii]) === want) { ident = data.identity[iks[ii]]; break; }
    }
    if (ident && ident.rel === 'exact')
      return coreEntry(data, ident.core[0], side);
    var names = Object.keys(data.muscles);
    for (var i = 0; i < names.length; i++)
      if (normName(names[i]) === want) { var mh = coreEntry(data, names[i], side); if (ident) mh.id = ident.id; return mh; }
    for (var j = 0; j < data.noMovement.length; j++)
      if (normName(data.noMovement[j]) === want) { var nh = coreEntry(data, data.noMovement[j], side); if (ident) nh.id = ident.id; return nh; }
    var al = data.aliases && data.aliases[want];
    if (!al && data.aliases) {
      var aks = Object.keys(data.aliases);
      for (var ai = 0; ai < aks.length; ai++)
        if (normName(aks[ai]) === want) { al = data.aliases[aks[ai]]; break; }
    }
    if (al) {
      if (al.core.length === 1) {
        var hit = coreEntry(data, al.core[0], side);
        hit.id = ident ? ident.id : hit.id;
        hit.rel = al.rel; hit.atlasName = name;
        return hit;
      }
      return { id: ident ? ident.id : null, side: side,
        parts: al.core.map(function (c) { return coreEntry(data, c, side); }),
        rel: al.rel, atlasName: name };
    }
    /* Named heads/parts of split muscles resolve to their core part. */
    var HEAD = PART_CORE;
    if (HEAD[want]) { var hh = coreEntry(data, HEAD[want], side); hh.rel = 'part-of'; hh.atlasName = name; return hh; }
    /* Word-order-insensitive match over muscles/noMovement/aliases. */
    var sk = sortedKey(name);
    var pools = [names, data.noMovement, Object.keys(data.aliases || {})];
    for (var pi = 0; pi < pools.length; pi++)
      for (var pj = 0; pj < pools[pi].length; pj++)
        if (sortedKey(pools[pi][pj]) === sk) {
          if (pi < 2) return coreEntry(data, pools[pi][pj], side);
          var al2 = data.aliases[pools[pi][pj]];
          if (al2.core.length === 1) { var h2 = coreEntry(data, al2.core[0], side); h2.rel = al2.rel; h2.atlasName = name; return h2; }
          return { id: null, side: side, parts: al2.core.map(function (c) { return coreEntry(data, c, side); }), rel: al2.rel, atlasName: name };
        }
    /* Generic part-of: «<part> head/part of <muscle>» resolves to the
       parent muscle (declared part-of, never invented) so a tapped
       part can never dead-end at «غير موجودة» when its muscle exists. */
    var region = want.match(/^(.+?)\s+(?:colli|capitis|thoracis|lumborum|cervicis)$/);
    if (region) { var rp = matchMuscle(data, region[1]);
      if (rp) { rp.rel = 'part-of'; rp.atlasName = name;
        if (side && !rp.side) rp.side = side; return rp; } }
    var pm = want.match(/^.+?\b(?:head|part|belly|division)\s+of\s+(.+)$/);
    if (pm && pm[1] !== want) {
      var parent = matchMuscle(data, pm[1]);
      if (parent) { parent.rel = 'part-of'; parent.atlasName = name;
        if (side && !parent.side) parent.side = side; return parent; }
    }
    return null;
  }
  function relNote(muscle) {
    if (!muscle.rel || !muscle.atlasName) return null;
    if (muscle.rel === 'synonym')
      return 'الاسم في الأطلس «' + muscle.atlasName + '» وفي استوديو الحركة «' +
        muscle.name + '» — نفس العضلة باسم تاني.';
    if (muscle.rel === 'part-of')
      return '«' + muscle.atlasName + '» جزء من «' + muscle.name +
        '»، والاستوديو يشغّل «' + muscle.name + '» كاملة، فالحركات الجاية حركاتها هي.';
    return null;
  }
  var atlasSnapshot = null;
  function snapshotAtlas() {
    var A = window.__anatomy;
    atlasSnapshot = A ? { sel: A.sel, cam: A.cam ? JSON.parse(JSON.stringify(A.cam)) : null } : null;
  }
  function restoreAtlas() {
    var A = window.__anatomy;
    if (!A || !atlasSnapshot) return;
    if (atlasSnapshot.sel >= 0 && A.sel !== atlasSnapshot.sel && A.choose)
      A.choose(atlasSnapshot.sel, false);
    if (atlasSnapshot.cam && A.goto) A.goto(atlasSnapshot.cam);
    atlasSnapshot = null;
  }
  function saveState(st) { try { sessionStorage.setItem('apex-hbd-state', JSON.stringify(st)); } catch (e) {} }
  function loadState() { try { return JSON.parse(sessionStorage.getItem('apex-hbd-state') || 'null'); } catch (e) { return null; } }
  /* P0 cycle 6: opening/restoring never plays a movement. The saved
     state only reopens the question; movementId exists solely after
     the student's own pick. */
  function restoreSaved() {
    var st = loadState();
    if (st && (st.entityId || st.name || st.muscle) && Date.now() - (st.at || 0) < 86400000) {
      openForMuscle({ entityId: st.entityId || null, side: st.side || null,
        name: st.name || st.muscle || null });
      return true;
    }
    return false;
  }
  function asContract(x) {
    if (!x) return { entityId: null, side: null, name: null };
    if (typeof x === 'string') return { entityId: null, side: sideOf(x), name: x };
    return { entityId: x.entityId || null, side: x.side || null, name: x.name || null };
  }
  function openForMuscle(contractOrName) {
    var contract = asContract(contractOrName);
    saveState({ entityId: contract.entityId, side: contract.side,
      name: contract.name, at: Date.now() });
    snapshotAtlas();
    openPanel();
    var panel = document.getElementById('apex-hbd-panel');
    if (panel) openChooser(panel, contract);
  }
  /* Atlas head/part -> the core part that actually drives it
     (anatomical: clavicular deltoid = anterior, acromial = middle,
     scapular-spinal = posterior; trapezius descending/transverse/
     ascending = upper/middle/lower; triceps lateral+medial heads are
     the core's 'short heads'). A tapped part already answers
     «ياتو جزء؟» — asking again, or landing on a part with no
     movement, was the reported defect. Movement is still asked. */
  var PART_CORE = {
    'clavicular part of deltoid': 'Front deltoid',
    'acromial part of deltoid': 'Middle deltoid',
    'scapular spinal part of deltoid': 'Rear deltoid',
    'clavicular head of pectoralis major': 'Upper pectoralis major',
    'sternocostal head of pectoralis major': 'Lower pectoralis major',
    'abdominal part of pectoralis major': 'Lower pectoralis major',
    'descending part of trapezius': 'Upper trapezius',
    'transverse part of trapezius': 'Middle trapezius',
    'ascending part of trapezius': 'Lower trapezius',
    'long head of triceps brachii': 'Triceps, long head',
    'lateral head of triceps brachii': 'Triceps, short heads',
    'medial head of triceps brachii': 'Triceps, short heads',
    'long head of biceps brachii': 'Biceps brachii',
    'short head of biceps brachii': 'Biceps brachii'
  };
  /* Resolve a contract to a core muscle/part set. entityId is the
     authority (491 registry); name matching is only a fallback for
     callers that could not resolve an id, and its result still
     carries the resolved entityId forward. */
  function resolveContract(data, contract) {
    var S = window.ApexIdentitySearch;
    /* Fariss device 2026-12-30 (.23 screenshot): tapped part
       «Sternocostal head of pectoralis major muscle» said غير موجودة.
       A tapped head/part name is the most specific evidence there is:
       resolve it first, and never let a stale/unknown entityId veto
       a name that resolves — fall through to the name instead. */
    if (contract.name && PART_CORE[normName(contract.name)]) {
      var ph = coreEntry(data, PART_CORE[normName(contract.name)], contract.side);
      ph.rel = 'part-of'; ph.atlasName = contract.name;
      return ph;
    }
    if (contract.entityId && S) {
      var ent = S.entityById(data, contract.entityId);
      if (!ent || !ent.core || !ent.core.length) {
        if (contract.name) {
          var fb = matchMuscle(data, contract.name);
          if (fb && contract.side && !fb.side) fb.side = contract.side;
          return fb;
        }
        return null;
      }
      if (ent.core.length > 1) {
        var partCore = contract.name && PART_CORE[normName(contract.name)];
        if (partCore && ent.core.indexOf(partCore) >= 0) {
          var pe = coreEntry(data, partCore, contract.side);
          pe.rel = 'part-of'; pe.atlasName = contract.name;
          return pe;
        }
        return { id: ent.id, side: contract.side, atlasName: contract.name || ent.key,
          rel: ent.rel,
          parts: ent.core.map(function (c) {
            var e = coreEntry(data, c, contract.side);
            return e;
          }) };
      }
      var single = coreEntry(data, ent.core[0], contract.side);
      single.id = ent.id;
      return single;
    }
    if (contract.name) {
      var hit = matchMuscle(data, contract.name);
      if (hit && contract.side && !hit.side) hit.side = contract.side;
      return hit;
    }
    return null;
  }
  var choiceData = null; var choicePromise = null; var arByCoreCache = null;
  function loadChoiceData() {
    if (choiceData) return Promise.resolve(choiceData);
    if (choicePromise) return choicePromise; /* single-flight: repeated presses share one load */
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : null;
    choicePromise = fetch('anatomy/hbd/muscle-movements.json?v=' + ((document.querySelector('meta[name=apex-build]') || {}).content || '10'),
        ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) { choiceData = j; return j; })
      .catch(function (e) { choicePromise = null; throw e; }) /* failure retries on next press, never poisons */
      .then(function (j) { if (timer) clearTimeout(timer); return j; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
    return choicePromise;
  }
  function prewarmCore(panel) {
    /* .38 ≤1s: start the (precached, offline) core as soon as the muscle
       chooser opens, so WASM compile + first packs finish while Fariss
       picks; the movement tap then only drives clicks. */
    var go = panel && panel.querySelector('#apex-hbd-go');
    if (go) go.click();
  }
  function openChooser(panel, preselect) {
    prewarmCore(panel);
    var stale = panel.querySelector('.hbd-choose');
    if (stale) {
      if (!preselect) { stale.scrollIntoView(); return; } /* same sheet: bring it to the student */
      stale.remove(); /* new muscle press must never look frozen behind an old sheet */
    }
    var sheet = el('section', 'hbd-choose');
    sheet.setAttribute('aria-label', 'اختيار عضلة وحركتها');
    var top = el('div'); top.style.display = 'flex'; top.style.gap = '8px'; top.style.alignItems = 'center';
    top.appendChild(el('h3', null, 'عضلة وحركاتها'));
    var sp = el('span'); sp.style.flex = '1'; top.appendChild(sp);
    var back = el('button', 'hbd-btn', 'رجوع'); back.type = 'button';
    back.onclick = function () { sheet.remove(); };
    top.appendChild(back);
    sheet.appendChild(top);
    var status = el('div', 'hbd-status', 'بنزّل خريطة العضلات وحركاتها من النواة…');
    sheet.appendChild(status);
    panel.appendChild(sheet);
    loadChoiceData().then(function (data) {
      status.remove();
      var byId0 = {};
      data.movements.forEach(function (mv) { byId0[mv.id] = mv; });
      var contract = asContract(preselect);
      if (contract.entityId || contract.name) {
        var hit = resolveContract(data, contract);
        if (hit && hit.parts) { askPart(panel, sheet, hit, byId0); return; }
        if (hit) { askMovement(panel, sheet, hit, byId0); return; }
        var label = contract.name || contract.entityId;
        var warn = el('p', 'hbd-note',
          'العضلة «' + label + '» غير موجودة في استوديو الحركة: ما في عضلة ' +
          'بالاسم ده ولا مرادف ولا جزء أو كل مطابق ليها في قائمة عضلات النواة، ' +
          'فما حنخترع ليها ربط. دي قائمة عضلات النواة — اختار بنفسك لو عايز:');
        warn.setAttribute('data-hbd-unmatched', label);
        sheet.appendChild(warn);
      }
      var byId = {};
      data.movements.forEach(function (mv) { byId[mv.id] = mv; });
      var search = el('input');
      search.type = 'search';
      search.placeholder = 'ابحث بالعربية أو الإنجليزية… مثال: الصدرية، Biceps'; search.setAttribute('dir', 'auto');
      search.setAttribute('aria-label', 'ابحث عن عضلة');
      sheet.appendChild(search);
      var list = el('div', 'hbd-list');
      sheet.appendChild(list);
      var aka = {};
      Object.keys(data.aliases || {}).forEach(function (k) {
        data.aliases[k].core.forEach(function (c) {
          (aka[c] = aka[c] || []).push(k);
        });
      });
      var all = Object.keys(data.muscles).sort().map(function (n) {
        return { name: n, moves: data.muscles[n], aka: aka[n] || [] };
      }).concat(data.noMovement.map(function (n) {
        return { name: n, moves: [], aka: aka[n] || [] };
      }));
      /* Arabic names borrowed from the atlas names index (same data,
         no invented translation); loaded once, search stays instant. */
      var arByCore = arByCoreCache || {};
      if (arByCoreCache) { all.forEach(function (it) { it.ar = arByCore[it.name] || ''; }); }
      else fetch('anatomy/names.json?v='+((document.querySelector('meta[name=apex-build]')||{}).content||'10')).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (names) {
          var S0 = window.ApexIdentitySearch;
          if (!names || !S0) return;
          S0.buildEntries(names, data).entries.forEach(function (e) {
            if (e.kind !== 'identity') return;
            var ar = (e.aliases || []).filter(function (a) { return /[\u0600-\u06FF]/.test(a); })[0];
            if (!ar) return;
            (e.core || []).forEach(function (c) { if (!arByCore[c]) arByCore[c] = ar.replace(/\s*—.*$/, ''); });
          });
          arByCoreCache = arByCore;
          all.forEach(function (it) { it.ar = arByCore[it.name] || ''; it._toks = null; });
          render(search.value.trim());
        }).catch(function () { /* English search still works; Arabic returns on retry */ });
      function render(q) {
        list.textContent = '';
        var shown = 0;
        var S = window.ApexIdentitySearch;
        var items = all;
        if (q && S) {
          items = all.map(function (it) {
            if (!it._toks) it._toks = S.weightedTokens(it.name, (it.aka || []).concat(it.ar ? [it.ar] : []));
            return { it: it, sc: S.scoreTokens(q, it._toks) };
          }).filter(function (r) { return r.sc >= 0; })
            .sort(function (a, b) { return b.sc - a.sc; }).map(function (r) { return r.it; });
        }
        items.forEach(function (it) {
          if (++shown > 60) return;
          var b = el('button', 'hbd-item' + (it.moves.length ? '' : ' none'));
          b.type = 'button';
          var en = el('span', 'en', (it.ar ? it.ar + ' · ' : '') + it.name); b.appendChild(en);
          b.appendChild(el('span', 'n', it.moves.length
            ? it.moves.length + (it.moves.length === 1 ? ' حركة' : ' حركات')
            : 'ما عندها حركة في النواة'));
          b.setAttribute('data-hbd-muscle', it.name);
          b.onclick = function () { askMovement(panel, sheet, coreEntry(data, it.name, null), byId); };
          list.appendChild(b);
        });
        if (!shown) list.appendChild(el('p', 'hbd-note', 'ما لقينا عضلة بالاسم ده في النواة — جرّب العربية أو الإنجليزية أو اختصارًا مثل Pec، وما حنبدّلها بعضلة تانية.'));
        else if (shown > 60) list.appendChild(el('p', 'hbd-note', 'يعرض أول 60 — اكتب أكتر عشان تضيّق النتائج.'));
      }
      search.oninput = function () { render(search.value.trim()); };
      render('');
      search.focus();
    }).catch(function () {
      status.textContent = window.ApexIdentitySearch ? window.ApexIdentitySearch.errorAr('load', 'خريطة العضلات') : 'تعذّر تحميل خريطة العضلات — اتأكد من النت أول مرة، وبعدها بتشتغل من الكاش.';
    });
  }

  /* P0 cycle 6: no code-chosen movement. Even the mode entry asks
     «عايز ياتو حركة؟» — only the student's own pick ever plays. */
  function playForMuscle(contractOrName) {
    var contract = asContract(contractOrName);
    snapshotAtlas(); openPanel();
    var panel = document.getElementById('apex-hbd-panel');
    if (!panel) return false;
    openChooser(panel, contract);
    return true;
  }
  function askPart(panel, sheet, hit, byId) {
    sheet.textContent = '';
    var top = el('div'); top.style.display = 'flex'; top.style.gap = '8px'; top.style.alignItems = 'center';
    var title = el('h3', null, hit.atlasName); title.style.direction = 'ltr';
    top.appendChild(title);
    var sp = el('span'); sp.style.flex = '1'; top.appendChild(sp);
    var back = el('button', 'hbd-btn', 'رجوع'); back.type = 'button';
    back.onclick = function () { sheet.remove(); openChooser(panel); };
    top.appendChild(back);
    sheet.appendChild(top);
    sheet.appendChild(el('p', 'hbd-note',
      'العضلة دي في استوديو الحركة مقسمة أجزاء، وكل جزء بيتحرك براه — عايز ياتو جزء؟'));
    var list = el('div', 'hbd-list');
    hit.parts.forEach(function (part) {
      var b = el('button', 'hbd-item' + (part.moves.length ? '' : ' none'));
      b.type = 'button';
      b.setAttribute('data-hbd-part', part.name);
      b.appendChild(el('span', 'en', part.name));
      b.appendChild(el('span', 'n', part.moves.length
        ? part.moves.length + (part.moves.length === 1 ? ' حركة' : ' حركات')
        : 'ما عندها حركة في النواة'));
      b.onclick = function () { askMovement(panel, sheet, part, byId); };
      list.appendChild(b);
    });
    sheet.appendChild(list);
  }
  function askMovement(panel, sheet, muscle, byId) {
    /* .37 prewarm: user is choosing a movement — start the core now
       (from precache, no extra download) so WASM compile overlaps the
       choice instead of starting after it. */
    var go0 = panel.querySelector('#apex-hbd-go'); if (go0) go0.click();
    sheet.textContent = '';
    var top = el('div'); top.style.display = 'flex'; top.style.gap = '8px'; top.style.alignItems = 'center';
    var title = el('h3', null, muscle.name); title.style.direction = 'ltr';
    top.appendChild(title);
    var sp = el('span'); sp.style.flex = '1'; top.appendChild(sp);
    var back = el('button', 'hbd-btn', 'رجوع'); back.type = 'button';
    back.onclick = function () { sheet.remove(); openChooser(panel); };
    top.appendChild(back);
    sheet.appendChild(top);
    var rn = relNote(muscle);
    if (rn) sheet.appendChild(el('p', 'hbd-note', rn));
    if (muscle.side) sheet.appendChild(el('p', 'hbd-note',
      'الجهة: ' + (muscle.side === 'right' ? 'يمين Right' : 'يسار Left') +
      ' — اختار نفس الجهة من Side داخل النواة لو الحركة أحادية الجهة.'));
    if (muscle.id) sheet.setAttribute('data-hbd-canonical-id', muscle.id);
    if (window.__anatomy && window.__anatomy.hasPartExact &&
        window.__anatomy.hasPartExact(muscle.name)) {
      var toAtlas = el('button', 'hbd-btn', 'افتحها في الأطلس'); toAtlas.type = 'button';
      toAtlas.setAttribute('data-hbd-to-atlas', muscle.name);
      toAtlas.onclick = function () {
        if (window.__anatomy.openPartByName(muscle.name)) {
          open = false; panel.remove();
        }
      };
      sheet.appendChild(toAtlas);
    }
    if (!muscle.moves.length) {
      var none = el('p', 'hbd-note',
        'العضلة دي موجودة في النواة بالاسم، لكن ما عندها حركة مشغّلة فيها، ' +
        'فما حنخترع ليها حركة. تقدر تشوفها في وضع Explore داخل النواة، أو اختار عضلة تانية:');
      none.setAttribute('data-hbd-no-movement', muscle.name);
      sheet.appendChild(none);
      var another = el('button', 'hbd-btn', 'اختار عضلة تانية'); another.type = 'button';
      another.onclick = function () { sheet.remove(); openChooser(panel); };
      sheet.appendChild(another);
      return;
    }
    sheet.appendChild(el('p', 'hbd-note', muscle.moves.length === 1
      ? 'عندها حركة واحدة في النواة — اضغطها بنفسك عشان تشتغل، ما في تشغيل تلقائي:'
      : 'العضلة دي عندها ' + muscle.moves.length + ' حركات — عايز ياتو حركة؟'));
    var list = el('div', 'hbd-list');
    muscle.moves.forEach(function (ref) {
      var mv = byId[ref.id];
      var b = el('button', 'hbd-item'); b.type = 'button';
      b.setAttribute('data-movement-id', mv.id);
      if (muscle.id) b.setAttribute('data-entity-id', muscle.id);
      if (muscle.side) b.setAttribute('data-side', muscle.side);
      b.appendChild(el('span', null, mv.arSci || mv.ar));
      var en = el('span', 'en', mv.sci || mv.name); en.style.opacity = '.75'; en.style.fontWeight = '400';
      b.appendChild(en);
      b.appendChild(el('span', 'n', 'جهد ' + Math.round(ref.effort * 100) + '%'));
      b.disabled = true; b.setAttribute('data-hbd-waiting-core', '1');
      b.onclick = function () {
        if (playToken) return; /* a play is already running: extra taps do nothing, never race */
        list.querySelectorAll('button').forEach(function (x) { x.disabled = true; x.setAttribute('aria-busy', 'true'); });
        b.appendChild(el('span', 'n', 'جارٍ التشغيل…'));
        playMovement(panel, sheet, { entityId: muscle.id || null,
          side: muscle.side || null, movementId: mv.id, name: muscle.name });
      };
      list.appendChild(b);
    });
    sheet.appendChild(list);
    /* .38 ≤1s gate: movement buttons enable only when the core's Move
       mode has mounted (.pick-move exists), so the tap itself only drives
       clicks and the movement appears within a second. Until then the
       note says plainly the core is preparing (offline, from cache). */
    var readyNote = el('p', 'hbd-note', 'بنجهّز نواة الحركة من الكاش أوفلاين… الأزرار تتفعّل أول ما تجهز، والحركة تظهر في ثانية من ضغطتك.');
    readyNote.setAttribute('data-hbd-core-ready', '0');
    sheet.appendChild(readyNote);
    (function awaitCore() {
      if (!sheet.isConnected) return;
      var f = panel.querySelector('#apex-hbd-frame');
      var d = f && f.contentDocument;
      var ready = false;
      try {
        var pickEl = d && d.querySelector('.pick-move');
        /* .42: wide layout has no .pick-move; nav.moves alone is ready.
           Requiring pickEl disabled every card button forever in
           landscape/tablet (Fariss: movements stopped even online). */
        ready = !!(d && d.querySelector('nav.moves button.move'));
        if (pickEl && !ready && !sheet.dataset.hbdListOpened) {
          sheet.dataset.hbdListOpened = '1'; pickEl.click(); /* first-play pack/shader warm-up during preparation */
        }
        if (!ready && d) { /* enter Move during preparation, not after tap */
          var modes = d.querySelectorAll('button.mode');
          for (var i = 0; i < modes.length; i++)
            if (modes[i].textContent.trim() === 'Move') { modes[i].click(); break; }
        }
      } catch (e) {}
      if (ready) {
        readyNote.textContent = 'النواة جاهزة أوفلاين — اضغط الحركة وتظهر في ثانية.';
        readyNote.setAttribute('data-hbd-core-ready', '1');
        list.querySelectorAll('button[data-hbd-waiting-core]').forEach(function (x) {
          x.disabled = false; x.removeAttribute('data-hbd-waiting-core');
        });
        return;
      }
      setTimeout(awaitCore, 100);
    })();
    sheet.appendChild(el('p', 'hbd-note',
      'دي الحركات البتشتغل فيها العضلة فعلاً داخل النواة، مرتبة بقوة مشاركتها. ' +
      'الجهد تقدير تعليمي من النواة، ما قياس.'));
  }
  function leafByText(doc, text) {
    var walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue.trim() === text) return node.parentElement;
    }
    return null;
  }
  function clickLeaf(doc, text) {
    var e = leafByText(doc, text);
    if (!e) return false;
    var n = e.closest ? (e.closest('button,[role=button],a') || e) : e;
    if (n.click) n.click();
    return true;
  }
  function waitFor(fn, timeoutMs) {
    var t0 = Date.now();
    return new Promise(function (resolve) {
      (function tick() {
        var v = null;
        try { v = fn(); } catch (e) { /* frame still loading */ }
        if (v) return resolve(v);
        if (Date.now() - t0 > timeoutMs) return resolve(null);
        setTimeout(tick, 16); /* .38 Fariss ≤1s: frame-rate polling, 60ms steps ate the budget */
      })();
    });
  }
  /* P0 cycle 6 root fix. Old code clicked the first text leaf that
     matched a movement name (starting the core default, e.g.
     "Lift the head forward"), then treated mere text presence as
     success. Now: validate the exact {entityId, side, movementId}
     contract, pause any default, open the list via .pick-move,
     click only nav.moves' exact button, verify aria-current/current
     heading. Failure is explicit Arabic and starts nothing else. */
  var playToken = null;
  function playMovement(panel, sheet, contract) {
    contract = contract || {};
    if (playToken) return; /* single-flight: second press never starts a rival chain */
    var token = playToken = { cancelled: false, t0: Date.now() };
    var stageAr = 'بنجهّز الحركة المختارة';
    sheet.textContent = '';
    var status = el('p', 'hbd-note', stageAr + '…');
    status.setAttribute('role', 'status');
    status.setAttribute('data-hbd-play-status', '1');
    sheet.appendChild(status);
    var cancel = el('button', 'hbd-btn', 'إلغاء التشغيل'); cancel.type = 'button';
    cancel.onclick = function () {
      token.cancelled = true; playToken = null;
      status.textContent = 'اتلغى التشغيل بطلبك — ما اشتغلت أي حركة. اختار حركة تانية أو اقفل اللوحة.';
      cancel.remove();
      var back2 = el('button', 'hbd-btn', 'رجوع لاختيار الحركة'); back2.type = 'button';
      back2.onclick = function () { sheet.remove(); openChooser(panel, contract); };
      sheet.appendChild(back2);
    };
    sheet.appendChild(cancel);
    var tick = setInterval(function () {
      if (token.cancelled || playToken !== token) { clearInterval(tick); return; }
      var sec = Math.round((Date.now() - token.t0) / 1000);
      status.textContent = stageAr + '… (' + sec + ' ثانية — اللوحة ما مجمدة، تقدر تلغي أو تقفل في أي لحظة)';
    }, 1000);
    function done() { clearInterval(tick); if (playToken === token) playToken = null; }
    function failAr(msg) {
      done(); cancel.remove();
      status.textContent = msg;
      sheet.setAttribute('data-hbd-play-error', contract.movementId || '');
      var back = el('button', 'hbd-btn', 'رجوع لاختيار الحركة'); back.type = 'button';
      back.onclick = function () { sheet.remove(); openChooser(panel, contract); };
      sheet.appendChild(back);
      var close = el('button', 'hbd-btn', 'إغلاق'); close.type = 'button';
      close.onclick = function () { sheet.remove(); };
      sheet.appendChild(close);
    }
    loadChoiceData().then(function (data) {
      var S = window.ApexIdentitySearch;
      if (!S) { failAr('وحدة عقد الحركة ما اتحمّلت، فما حنشغّل أي حركة. حدّث الصفحة وجرّب تاني.'); return; }
      var verdict = S.validateMovementSelection(data, contract);
      if (!verdict.ok) { failAr(verdict.errorAr); return; }
      if (token.cancelled) return;
      var mv = verdict.movement;
      stageAr = 'بنشغّل «' + (mv.arSci || mv.ar) + '» (' + (mv.sci || mv.name) + ') فقط — بنفتح نواة الحركة';
      status.textContent = stageAr + '…';
      var go = panel.querySelector('#apex-hbd-go');
      if (go) go.click();
      return waitFor(function () {
        var f = panel.querySelector('#apex-hbd-frame');
        /* .42 stale-doc root: about:blank has a body instantly, so the
           old check captured a dead document before navigation to
           move.html and every poll missed Move/.pick-move forever.
           Wait for the real core document. */
        try {
          return f && f.contentDocument && f.contentDocument.body &&
            /move\.html$/.test(f.contentWindow.location.pathname) ? f : null;
        } catch (e) { return null; }
      }, 60000).then(function (frame) {
        if (token.cancelled) return;
        if (!frame) { failAr('نواة الحركة ما فتحت خلال المهلة، فحركة «' + (mv.arSci || mv.ar) + '» ما اشتغلت وما بدّلناها بغيرها. اتأكد من النت أول مرة وجرّب تاني.'); return; }
        stageAr = 'النواة فتحت — بننتظر جاهزيتها لتشغيل «' + (mv.arSci || mv.ar) + '»';
        var doc = function () { return frame.contentDocument; };
        /* .35: driveCoreMovement owns entering Move (bounded re-clicks
           until .pick-move mounts). The old single text-leaf Move click
           landed before the engine was ready and was lost, failing the
           whole auto-play (medial rotation, browser-proven). */
        stageAr = 'بنشغّل «' + (mv.arSci || mv.ar) + '» بالضبط';
        return S.driveCoreMovement(doc(), mv,
          { side: verdict.contract.side, waitFor: waitFor })
          .then(function (result) {
            if (!result || token.cancelled) { done(); return; }
            done();
            panel.setAttribute('data-hbd-played-movement-id',
              result.ok ? mv.id : '');
            panel.setAttribute('data-hbd-play-stage', result.stage);
            if (!result.ok) {
              failAr('ما قدرنا نشغّل «' + (mv.arSci || mv.ar) + '» (' + (mv.sci || mv.name) + ') تلقائياً، ' +
                'وما شغّلنا أي حركة بديلة. النواة مفتوحة قدامك: اختار Move ثم «' +
                mv.name + '» بنفسك من قائمة الحركات.');
              return;
            }
            saveState({ entityId: verdict.contract.entityId,
              side: verdict.contract.side, name: contract.name || null,
              movementId: mv.id, at: Date.now() });
            /* Arabic status stays above the English core: what is playing,
               in Arabic first, with the core's own name beside it. */
            var arBar = panel.querySelector('[data-hbd-ar-status]');
            if (!arBar) {
              arBar = el('div', 'hbd-note'); arBar.setAttribute('data-hbd-ar-status', '1');
              arBar.setAttribute('role', 'status');
              arBar.style.cssText = 'flex:none;padding:6px 10px;background:#241c3d;color:#f2eef8';
              var frameEl = panel.querySelector('#apex-hbd-frame');
              if (frameEl) panel.insertBefore(arBar, frameEl); else panel.appendChild(arBar);
            }
            arBar.textContent = 'الحركة الحالية: ' + (mv.arSci || mv.ar) + ' (' + (mv.sci || mv.name) + ')' +
              (verdict.contract.side ? ' — الجهة: ' + (verdict.contract.side === 'right' ? 'يمين Right' : 'يسار Left') : '') +
              ' · الإيقاف/التشغيل من زر Play داخل النواة، و«دليل عربي» فوق بيشرح الواجهة.';
            sheet.remove();
          });
      });
    }).catch(function () {
      failAr('تعذر تحميل خريطة العضلات، فما اشتغلت أي حركة. اتأكد من النت أول مرة، وبعدها بتشتغل من الكاش.');
    });
  }
  /* Stage 3 (Fariss «نفذ» 2026-12-30): Arabic-first guide in the APEX
     wrapper around the core. The core UI text lives inside its compiled
     bundle (assets/index-*.js + WASM) and its database names must not
     change, so the wrapper arabizes around it: modes and the 59
     movements are Arabic buttons here that drive the core by its own
     English labels; layers/roles/speed/weight/side/messages are
     explained Arabic-first with the English word beside, so what Fariss
     sees inside the core is already understood. Nothing invented: mode,
     layer and movement names are the core's own (extracted/audited). */
  var MODES = [
    ['الاستكشاف', 'Explore', 'دوّر الجسم، اضغط أي تركيب لاسمه، وقشّر الطبقات.'],
    ['الحركة', 'Move', 'الحركات الـ59 بأدوار العضلات وتوقيتها.'],
    ['الدم', 'Blood', 'تتبّع جريان الدم في الأوعية والقلب.'],
    ['الإشارات', 'Signals', 'تتبّع إشارة العصب من الدماغ إلى العضلة.']
  ];
  var LAYERS_AR = [
    ['الجلد', 'Skin'], ['الدهن', 'Fat'], ['اللفافة', 'Fascia'],
    ['العضلات', 'Muscles'], ['الهيكل العظمي', 'Skeleton'], ['المفاصل', 'Joints'],
    ['الأوعية', 'Vessels'], ['الأعصاب', 'Nerves'], ['الأعضاء', 'Organs'],
    ['اللمفي', 'Lymph'], ['عمق التقشير', 'Depth']
  ];
  var ROLES_AR = [
    ['تقصير', 'Shortening', 'العضلة تقصر وتسمك وهي تشدّ الحركة.'],
    ['تثبيت', 'Holding', 'العضلة ثابتة الطول تمسك الوضع ضد الجاذبية.'],
    ['إطالة متحكّمة', 'Lengthening', 'العضلة تطول وهي تشدّ، فتتحكم في العودة.'],
    ['تمدد', 'Stretching', 'عضلة معاكسة تُمدّ ولا تشدّ.'],
    ['راحة', 'Resting', 'لا عمل يذكر في هذه اللحظة.']
  ];
  var REGION_AR = {
    'Neck': 'الرقبة', 'Shoulder blade': 'لوح الكتف', 'Shoulder': 'الكتف',
    'Elbow and forearm': 'المرفق والساعد', 'Wrist and hand': 'الرسغ واليد',
    'Trunk and breathing': 'الجذع والتنفس', 'Hip': 'الورك', 'Knee': 'الركبة',
    'Ankle and foot': 'الكاحل والقدم', 'Jaw and throat': 'الفك والحلق',
    'Whole body': 'الجسم كله'
  };
  function driveMode(panel, sheet, modeEn) {
    sheet.textContent = '';
    var status = el('p', 'hbd-note', 'بنفتح وضع «' + modeEn + '» في النواة…');
    sheet.appendChild(status);
    var go = panel.querySelector('#apex-hbd-go');
    if (go) go.click();
    waitFor(function () {
      var f = panel.querySelector('#apex-hbd-frame');
      return f && f.contentDocument && f.contentDocument.body ? f : null;
    }, 30000).then(function (frame) {
      if (!frame) throw new Error('frame');
      /* .35: exact mode button, bounded re-clicks until it is the
         active mode — a single early click is lost while mounting. */
      var lastClick = 0;
      return waitFor(function () {
        var modes = frame.contentDocument.querySelectorAll('button.mode');
        var btn = null;
        for (var i = 0; i < modes.length; i++)
          if (modes[i].textContent.trim() === modeEn) btn = modes[i];
        if (!btn) return null;
        if (btn.getAttribute('aria-current') || btn.className.indexOf('active') >= 0 ||
            btn.getAttribute('aria-pressed') === 'true') return btn;
        var now = Date.now();
        if (now - lastClick > 1200) { lastClick = now; btn.click(); }
        return null;
      }, 15000).then(function (btn) {
        if (!btn) {
          /* Mode buttons carry no active marker in some builds: one
             final exact click is the honest best effort. */
          var modes = frame.contentDocument.querySelectorAll('button.mode');
          for (var i = 0; i < modes.length; i++)
            if (modes[i].textContent.trim() === modeEn) modes[i].click();
        }
        sheet.remove();
      });
    }).catch(function () {
      status.textContent = 'ما قدرنا نفتح الوضع تلقائياً. النواة مفتوحة قدامك: اضغط «' + modeEn + '» تحت.';
      var close = el('button', 'hbd-btn', 'تمام'); close.type = 'button';
      close.onclick = function () { sheet.remove(); };
      sheet.appendChild(close);
    });
  }
  function openGuide(panel) {
    if (panel.querySelector('.hbd-choose')) return;
    var sheet = el('section', 'hbd-choose');
    sheet.setAttribute('aria-label', 'دليل عربي لواجهة نواة الحركة');
    var top = el('div'); top.style.display = 'flex'; top.style.gap = '8px'; top.style.alignItems = 'center';
    top.appendChild(el('h3', null, 'دليل عربي — واجهة النواة'));
    var sp = el('span'); sp.style.flex = '1'; top.appendChild(sp);
    var back = el('button', 'hbd-btn', 'رجوع'); back.type = 'button';
    back.onclick = function () { sheet.remove(); };
    top.appendChild(back);
    sheet.appendChild(top);
    var body = el('div', 'hbd-guide');
    sheet.appendChild(body);
    panel.appendChild(sheet);

    body.appendChild(el('h4', null, 'الأوضاع الأربعة — اضغط ويفتح في النواة'));
    var modeChips = el('div', 'hbd-chips');
    MODES.forEach(function (m) {
      var b = el('button', 'hbd-item'); b.type = 'button';
      b.setAttribute('data-hbd-mode', m[1]);
      var t = el('span', null, m[0] + ' ');
      var en = el('span', 'en', m[1]); t.appendChild(en);
      b.appendChild(t);
      b.onclick = function () { driveMode(panel, sheet, m[1]); };
      modeChips.appendChild(b);
      var note = el('p', 'hbd-note', m[0] + ': ' + m[2]);
      note.style.margin = '0';
      modeChips.appendChild(note);
    });
    body.appendChild(modeChips);

    body.appendChild(el('h4', null, 'الحركات الـ59 — بالعربي، اضغط وتشتغل في النواة'));
    var moveBox = el('div', null);
    moveBox.appendChild(el('p', 'hbd-note', 'بنزّل قائمة الحركات من النواة…'));
    body.appendChild(moveBox);
    loadChoiceData().then(function (data) {
      moveBox.textContent = '';
      var regions = [];
      data.movements.forEach(function (mv) {
        if (regions.indexOf(mv.region) < 0) regions.push(mv.region);
      });
      regions.forEach(function (region) {
        moveBox.appendChild(el('h4', null,
          (REGION_AR[region] || region) + ' — ' + region));
        var chips = el('div', 'hbd-chips');
        data.movements.filter(function (mv) { return mv.region === region; })
          .forEach(function (mv) {
            var b = el('button', 'hbd-item'); b.type = 'button';
            b.setAttribute('data-hbd-movement', mv.id);
            var t = el('span', null, (mv.arSci || mv.ar) + ' ');
            var en = el('span', 'en', mv.sci || mv.name); t.appendChild(en);
            b.appendChild(t);
            b.onclick = function () { playMovement(panel, sheet, { entityId: null, side: null, movementId: mv.id }); };
            chips.appendChild(b);
          });
        moveBox.appendChild(chips);
      });
    }).catch(function () {
      moveBox.textContent = '';
      moveBox.appendChild(el('p', 'hbd-note',
        'تعذر تحميل قائمة الحركات. اتأكد من النت أول مرة، وبعدها بتشتغل من الكاش.'));
    });

    body.appendChild(el('h4', null, 'الطبقات — في وضع الاستكشاف Explore'));
    body.appendChild(el('p', 'hbd-note',
      'داخل النواة أسماء الطبقات بالإنجليزي؛ دي ترجمتها بالترتيب من السطحي للعميق. ' +
      'اختار طبقة واحدة أو قشّر بالمنزلق من الجلد للعظام. العظام وحدها: اضغط Skeleton ثم وضع الحركة Move.'));
    var layerChips = el('div', 'hbd-chips');
    LAYERS_AR.forEach(function (l) {
      var d = el('div', 'hbd-role');
      d.appendChild(el('b', null, l[0]));
      var en = el('span', 'en', l[1]); d.appendChild(en);
      layerChips.appendChild(d);
    });
    body.appendChild(layerChips);

    body.appendChild(el('h4', null, 'أدوار العضلة أثناء الحركة'));
    body.appendChild(el('p', 'hbd-note',
      'جنب كل عضلة في النواة دورها ونسبة جهدها. النسبة تقدير تعليمي لوزن في اليد، ' +
      'كنسبة من أقصى كل عضلة — ما قياس.'));
    ROLES_AR.forEach(function (r) {
      var d = el('div', 'hbd-role');
      d.appendChild(el('b', null, r[0]));
      var en = el('span', 'en', r[1]); d.appendChild(en);
      d.appendChild(el('span', null, r[2]));
      body.appendChild(d);
    });

    body.appendChild(el('h4', null, 'السرعة والوزن والجهة — داخل وضع الحركة Move'));
    [
      ['السرعة', 'Speed', '¼× ربع السرعة، ½× نصفها، 1× الطبيعية. الافتراضي 1×.'],
      ['الوزن', 'Weight', 'No weight بدون وزن، Light خفيف (الافتراضي)، Heavy ثقيل. الوزن يرفع نسب الجهد.'],
      ['الجهة', 'Side', 'Left يسار (الافتراضي)، Right يمين. حركات الجسم كله والجهتين ما عندها جهة.'],
      ['المراحل', 'Move / Hold / Return', 'حركة، ثم ثبات في الذروة، ثم عودة متحكّمة — العودة ما سقوط.'],
      ['إيقاف وتشغيل', 'Pause / Play', 'أوقف الحركة ومرّر على المسار بنفسك لتشوف الأدوار لحظة بلحظة.']
    ].forEach(function (r) {
      var d = el('div', 'hbd-role');
      d.appendChild(el('b', null, r[0]));
      var en = el('span', 'en', r[1]); d.appendChild(en);
      d.appendChild(el('span', null, r[2]));
      body.appendChild(d);
    });

    body.appendChild(el('h4', null, 'رسائل النواة بالعربي'));
    [
      '«Movements» = قائمة الحركات. «Search the body» = ابحث في الجسم بالاسم الإنجليزي.',
      '«Settings» = الإعدادات: التفاصيل Lighter أخف للهاتف، وFinest أدق وأثقل.',
      '«Lets go and is stretched» = عضلات معاكسة ترتخي وتتمدد أثناء الحركة.',
      'أثناء التحميل تظهر نسبة مئوية — النواة تنزّل حزمها مرة ثم تعمل من الكاش أوفلاين.',
      'أسماء العضلات والعظام داخل النواة بالإنجليزي كما هي في قاعدة بياناتها؛ ' +
        'البحث والبطاقات العربية الكاملة في أطلس APEX، والربط بينهما بالاسم الدقيق فقط.'
    ].forEach(function (t) {
      var p = el('p', 'hbd-note', t); p.style.margin = '0';
      body.appendChild(p);
    });
  }
  window.APEX_HBD = { open: openPanel, openForMuscle: openForMuscle, matchMuscle: matchMuscle, resolveContract: resolveContract, normName: normName, sideOf: sideOf, loadState: loadState, saveState: saveState,
    src: SRC, joints: 135, movements: 59, chooseMuscle: openChooser, restoreSaved: restoreSaved, playForMuscle: playForMuscle, guide: openGuide,
    modes: MODES, layersAr: LAYERS_AR, rolesAr: ROLES_AR };
})();
