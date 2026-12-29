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
      '.hbd-btn{background:#2a2340;color:#f2eef8;border:1px solid #4a3d6e;border-radius:12px;padding:8px 14px;cursor:pointer;font:inherit}' +
      '.hbd-entry{margin-inline-start:8px}' +
      '.hbd-panel{position:absolute;inset:0;z-index:40;background:#171226;display:flex;flex-direction:column}' +
      '.hbd-head{display:flex;align-items:center;gap:6px;padding:6px 8px;color:#f2eef8;flex:none}' +
      '.hbd-head b{font-size:14px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '.hbd-head .hbd-btn{min-height:44px;padding:6px 10px;white-space:nowrap}' +
      '.hbd-head .sp{flex:1}' +
      '.hbd-frame{flex:1;min-height:0;border:0;width:100%;background:#171226}' +
      '.hbd-consent{padding:12px;color:#f2eef8;line-height:1.8;max-width:640px;margin:auto;overflow:auto}' +
      '.hbd-consent .hbd-btn{background:#7c6bb0;border-color:#7c6bb0;color:#fff;padding:12px 20px}' +
      '.hbd-choose{position:absolute;inset:0;z-index:5;background:rgba(18,13,32,.97);color:#f2eef8;display:flex;flex-direction:column;padding:10px;gap:8px}' +
      '.hbd-choose h3{margin:0;font-size:17px}' +
      '.hbd-choose input{background:#241c3d;color:#f2eef8;border:1px solid #4a3d6e;border-radius:12px;padding:11px 12px;font:inherit;width:100%;box-sizing:border-box}' +
      '.hbd-list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:6px}' +
      '.hbd-item{display:flex;align-items:center;gap:8px;text-align:start;background:#241c3d;color:#f2eef8;border:1px solid #3a2f5c;border-radius:12px;padding:8px 10px;cursor:pointer;font:inherit;min-height:48px}' +
      '.hbd-item .en{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;writing-mode:horizontal-tb}' +
      '.hbd-item .en{direction:ltr;unicode-bidi:embed;font-weight:600}' +
      '.hbd-item .n{margin-inline-start:auto;background:#3a2f5c;border-radius:999px;padding:2px 9px;font-size:12px;white-space:nowrap}' +
      '.hbd-item.none{opacity:.55}' +
      '.hbd-note{color:#cbbfe8;line-height:1.8}' +
      '.hbd-status{color:#cbbfe8;font-size:13px}';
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
    if (open) return;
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
    var close = el('button', 'hbd-btn', 'إغلاق'); close.type = 'button';
    close.onclick = function () { open = false; panel.remove(); };
    head.appendChild(close);
    panel.appendChild(head);
    var consent = el('div', 'hbd-consent');
    consent.appendChild(el('p', null,
      'نواة حركة Human-Body-Diagram كاملة: جسم واحد متناسق، لوح الكتف ينزلق على الأضلاع، ' +
      'العضلات على مسارات تثبتها العظام وتنحني حول المفاصل، والعضلة القصيرة تسمك بحفظ الحجم. ' +
      '59 حركة بأدوار العضلات وتوقيتها. أطلس Z-Anatomy الكامل (3,398 تركيبًا) باقٍ كما هو للاستكشاف.'));
    consent.appendChild(el('p', null,
      'ما في تنزيل إلا بضغطتك: البداية حوالي 2MB، وتفاصيل أدق تصل تدريجيًا حسب ما تفتح، ثم يعمل من الكاش أوفلاين. ' +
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
    root.appendChild(panel);
  }
  /* Fariss condition (2026-12-29): a muscle with several movements must
     ask «عايز ياتو حركة؟» before playing. The core is movement-first and
     never asks (proven on Biceps brachii), so the question lives in this
     wrapper. The muscle->movements map is extracted from the core's own
     movement definitions (work lists) by
     scripts/build-hbd-muscle-movements.mjs — no invented movement, and a
     muscle with no driven movement in the core is said so plainly. */
  /* Identity link (stage 5): exact normalized English name only.
     Atlas «Deltoid» vs core «Front/Middle/Rear deltoid» is NOT a
     proven match and is said so plainly — never invented. */
  function normName(t) {
    return String(t || '').toLowerCase().replace(/\((right|left)\)/g, '')
      .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function matchMuscle(data, name) {
    var want = normName(name);
    if (!want || !data) return null;
    var names = Object.keys(data.muscles);
    for (var i = 0; i < names.length; i++)
      if (normName(names[i]) === want) return { name: names[i], moves: data.muscles[names[i]] };
    for (var j = 0; j < data.noMovement.length; j++)
      if (normName(data.noMovement[j]) === want) return { name: data.noMovement[j], moves: [] };
    return null;
  }
  function openForMuscle(name) {
    openPanel();
    var panel = document.getElementById('apex-hbd-panel');
    if (panel) openChooser(panel, name);
  }
  var choiceData = null;
  function loadChoiceData() {
    if (choiceData) return Promise.resolve(choiceData);
    return fetch('anatomy/hbd/muscle-movements.json')
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) { choiceData = j; return j; });
  }
  function openChooser(panel, preselect) {
    if (panel.querySelector('.hbd-choose')) return;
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
      if (preselect) {
        var hit = matchMuscle(data, preselect);
        if (hit) { askMovement(panel, sheet, hit, byId0); return; }
        var warn = el('p', 'hbd-note',
          'العضلة «' + preselect + '» غير مطابقة بالاسم الدقيق لأي عضلة في نواة الحركة، ' +
          'فما حنخترع ليها ربط. دي قائمة عضلات النواة — اختار بنفسك لو عايز:');
        warn.setAttribute('data-hbd-unmatched', preselect);
        sheet.appendChild(warn);
      }
      var byId = {};
      data.movements.forEach(function (mv) { byId[mv.id] = mv; });
      var search = el('input');
      search.type = 'search';
      search.placeholder = 'ابحث عن عضلة… مثال Biceps';
      search.setAttribute('aria-label', 'ابحث عن عضلة');
      sheet.appendChild(search);
      var list = el('div', 'hbd-list');
      sheet.appendChild(list);
      var all = Object.keys(data.muscles).sort().map(function (n) {
        return { name: n, moves: data.muscles[n] };
      }).concat(data.noMovement.map(function (n) { return { name: n, moves: [] }; }));
      function render(q) {
        list.textContent = '';
        var shown = 0;
        all.forEach(function (it) {
          if (q && it.name.toLowerCase().indexOf(q) < 0) return;
          if (++shown > 120) return;
          var b = el('button', 'hbd-item' + (it.moves.length ? '' : ' none'));
          b.type = 'button';
          var en = el('span', 'en', it.name); b.appendChild(en);
          b.appendChild(el('span', 'n', it.moves.length
            ? it.moves.length + (it.moves.length === 1 ? ' حركة' : ' حركات')
            : 'ما عندها حركة في النواة'));
          b.onclick = function () { askMovement(panel, sheet, it, byId); };
          list.appendChild(b);
        });
        if (!shown) list.appendChild(el('p', 'hbd-note', 'ما لقينا عضلة بالاسم ده في النواة.'));
        else if (shown > 120) list.appendChild(el('p', 'hbd-note', 'اكتب أكتر عشان تضيّق النتائج.'));
      }
      search.oninput = function () { render(search.value.trim().toLowerCase()); };
      render('');
      search.focus();
    }).catch(function () {
      status.textContent = 'تعذر تحميل خريطة العضلات. اتأكد من النت أول مرة، وبعدها بتشتغل من الكاش.';
    });
  }
  function askMovement(panel, sheet, muscle, byId) {
    sheet.textContent = '';
    var top = el('div'); top.style.display = 'flex'; top.style.gap = '8px'; top.style.alignItems = 'center';
    var title = el('h3', null, muscle.name); title.style.direction = 'ltr';
    top.appendChild(title);
    var sp = el('span'); sp.style.flex = '1'; top.appendChild(sp);
    var back = el('button', 'hbd-btn', 'رجوع'); back.type = 'button';
    back.onclick = function () { sheet.remove(); openChooser(panel); };
    top.appendChild(back);
    sheet.appendChild(top);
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
      sheet.appendChild(el('p', 'hbd-note',
        'العضلة دي موجودة في النواة بالاسم، لكن ما عندها حركة مشغّلة فيها، ' +
        'فما حنخترع ليها حركة. تقدر تشوفها في وضع Explore داخل النواة.'));
      return;
    }
    if (muscle.moves.length === 1) {
      sheet.appendChild(el('p', 'hbd-note', 'عندها حركة واحدة بس، بنشغّلها طوالي بدون سؤال.'));
      playMovement(panel, sheet, muscle.name, byId[muscle.moves[0].id]);
      return;
    }
    sheet.appendChild(el('p', 'hbd-note',
      'العضلة دي عندها ' + muscle.moves.length + ' حركات — عايز ياتو حركة؟'));
    var list = el('div', 'hbd-list');
    muscle.moves.forEach(function (ref) {
      var mv = byId[ref.id];
      var b = el('button', 'hbd-item'); b.type = 'button';
      b.appendChild(el('span', null, mv.ar));
      var en = el('span', 'en', mv.name); en.style.opacity = '.75'; en.style.fontWeight = '400';
      b.appendChild(en);
      b.appendChild(el('span', 'n', 'جهد ' + Math.round(ref.effort * 100) + '%'));
      b.onclick = function () { playMovement(panel, sheet, muscle.name, mv); };
      list.appendChild(b);
    });
    sheet.appendChild(list);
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
    var n = e;
    for (var d = 0; d < 4 && n; d++) { if (n.click) n.click(); n = n.parentElement; }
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
        setTimeout(tick, 400);
      })();
    });
  }
  function playMovement(panel, sheet, muscleName, mv) {
    sheet.textContent = '';
    var status = el('p', 'hbd-note', 'بنشغّل «' + mv.ar + '» وبنبرز ' + muscleName + '…');
    sheet.appendChild(status);
    var go = panel.querySelector('#apex-hbd-go');
    if (go) go.click();
    waitFor(function () {
      var f = panel.querySelector('#apex-hbd-frame');
      return f && f.contentDocument && f.contentDocument.body ? f : null;
    }, 30000).then(function (frame) {
      if (!frame) throw new Error('frame');
      var doc = function () { return frame.contentDocument; };
      return waitFor(function () { return leafByText(doc(), 'Move'); }, 90000)
        .then(function (moveBtn) {
          if (!moveBtn) throw new Error('core-load');
          clickLeaf(doc(), 'Move');
          return waitFor(function () {
            return choiceData.movements.some(function (m) { return leafByText(doc(), m.name); });
          }, 30000);
        })
        .then(function (ready) {
          if (!ready) throw new Error('move-mode');
          if (!leafByText(doc(), mv.name) || !leafByText(doc(), 'Movements')) {
            var current = choiceData.movements.filter(function (m) { return leafByText(doc(), m.name); })[0];
            if (current) clickLeaf(doc(), current.name);
          }
          return waitFor(function () { return leafByText(doc(), 'Movements'); }, 15000);
        })
        .then(function (listOpen) {
          if (listOpen) clickLeaf(doc(), mv.name);
          return waitFor(function () {
            return leafByText(doc(), mv.name) && leafByText(doc(), muscleName);
          }, 30000);
        })
        .then(function (shown) {
          if (!shown) throw new Error('movement');
          clickLeaf(doc(), muscleName);
          sheet.remove();
        });
    }).catch(function () {
      status.textContent = 'ما قدرنا نشغّل الحركة تلقائياً. النواة مفتوحة قدامك: ' +
        'اختار Move ثم «' + mv.name + '» من قائمة الحركات.';
      var close = el('button', 'hbd-btn', 'تمام، بشغّلها بنفسي'); close.type = 'button';
      close.onclick = function () { sheet.remove(); };
      sheet.appendChild(close);
    });
  }
  window.APEX_HBD = { open: openPanel, openForMuscle: openForMuscle,
    matchMuscle: matchMuscle, normName: normName,
    src: SRC, joints: 135, movements: 59, chooseMuscle: openChooser };
})();
