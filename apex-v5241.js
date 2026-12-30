/* APEX v5.241 — real human heart, no boxes (Fariss 2026-12-21 02:24).
   The licensed BodyParts3D heart geometry itself beats inside the model;
   blood components travel between actual chamber/vessel centres.
   All controls live in the reserved panel — nothing covers the model. */
(function () {
  'use strict';
  function lang() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0 ? 'ar' : 'en'; }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }
  function el(tag, cls, text) { var d = document.createElement(tag); if (cls) d.className = cls; if (text != null) d.textContent = text; return d; }
  function btn(text, fn, cls) { var b = el('button', cls || 'an-chip', text); b.type = 'button'; b.onclick = fn; return b; }
  function sync() { if (window.__apexV5238) window.__apexV5238.sync(); }

  var KINDS = ['atria', 'avvalves', 'ventricles', 'semilunar', 'filling'];
  var STATIONS = [
    [0.02, 'الأذينان ينقبضان — دفع أخير للبطينين', 'Atria contract — final push into ventricles', /cavity of atrium/i, /يمين/],
    [0.18, 'الصمامات الأذينية البطينية تغلق — صوت القلب الأول', 'AV valves close — first heart sound', /leaflet of (mitral|tricuspid)/i, null],
    [0.30, 'البطينان ينقبضان — الدم يخرج للأبهر والشريان الرئوي', 'Ventricles contract — blood ejects to aorta and pulmonary artery', /wall of ventricle/i, null],
    [0.48, 'الصمامات الشريانية تغلق — صوت القلب الثاني', 'Arterial valves close — second heart sound', /cusp of (aortic|pulmonary) valve/i, null],
    [0.68, 'انبساط وامتلاء — الدم يعود من الأجوفين والأوردة الرئوية', 'Relaxation and filling — blood returns from cavae and pulmonary veins', /cavity of atrium/i, /يسار/]
  ];
  var timer = 0;

  function openHeart() {
    var root = document.querySelector('.an-root') || document.body;
    var old = root.querySelector('.apex241-heart'); if (old) old.remove();
    var sheet = el('section', 'apex235-sheet apex238-sheet apex241-heart');
    var head = el('div', 'apex235-head');
    head.append(el('b', null, L('❤️ قلب بشري حقيقي ينبض ويضخ', '❤️ Real human heart — beating and pumping')),
      btn(L('✕ إغلاق', '✕ Close'), function () {
        clearInterval(timer);
        if (window.__anatomy && window.__anatomy.stopHeartPump) { window.__anatomy.stopHeartPump(); if (window.__anatomy.clearHeartHighlight) window.__anatomy.clearHeartHighlight(); }
        sheet.remove(); sync();
      }));
    var body = el('div', 'apex235-body');
    var status = el('p', 'apex241-status', L('جارٍ فتح القلب الحقيقي داخل المجسم…', 'Opening the real heart inside the model…'));
    status.setAttribute('aria-live', 'polite');
    var facts = el('p', 'small');
    var playBtn = btn(L('⏸ إيقاف النبض', '⏸ Pause beat'), function () {
      var A = window.__anatomy; if (!A || !A.heartState) return;
      var st = A.setHeartPlaying(!A.heartState().playing);
      playBtn.textContent = st.playing ? L('⏸ إيقاف النبض', '⏸ Pause beat') : L('▶ تشغيل النبض', '▶ Play beat');
    }, 'pri');
    var bpm = el('input'); bpm.type = 'range'; bpm.min = '40'; bpm.max = '140'; bpm.value = '72';
    bpm.setAttribute('aria-label', L('نبض القلب في الدقيقة', 'Heart rate bpm'));
    var bpmVal = el('span', 'small', '72 bpm');
    bpm.oninput = function () {
      bpmVal.textContent = bpm.value + ' bpm';
      if (window.__anatomy) updateFacts(window.__anatomy.setHeartRate(Number(bpm.value)));
    };
    var row = el('div', 'an-act'); row.append(playBtn);
    var ecg = el('div', 'apex241-ecg');
    ecg.innerHTML = '<svg viewBox="0 0 300 60" width="100%" height="54" aria-hidden="true"><polyline fill="none" stroke="#e11d48" stroke-width="2.5" points="0,42 40,42 52,34 64,42 92,42 100,50 108,8 116,54 124,42 160,42 176,30 196,42 300,42"/><line class="apex241-ecgmark" x1="0" y1="2" x2="0" y2="58" stroke="#2563eb" stroke-width="2"/></svg>';
    var cond = el('p', 'small', L('التوصيل (تعليمي، الجهاز غير موجود في النموذج): SA ← AV ← أذينان ← بطينان · P ثم QRS ثم T',
      'Conduction (educational, system absent from model): SA → AV → atria → ventricles · P, QRS, T'));
    function updateFacts(st) {
      if (!st) return;
      facts.textContent = L('أجزاء قلب حقيقية: ', 'Real heart parts: ') + st.parts +
        L(' · 4 حجرات (', ' · 4 chambers (') + st.chamberParts + L(' جزء جدار/تجويف)', ' wall/cavity pieces)') +
        L(' · 4 صمامات (', ' · 4 valves (') + st.valves + L(' وريقة)', ' leaflets)') +
        L(' · جسيمات دم: ', ' · blood particles: ') + st.particles +
        ' · ' + st.bpm + ' bpm · SV ' + st.sv + ' mL · EF ' + Math.round(st.sv/st.edv*100) + '% · ' + L('نتاج القلب ≈', 'cardiac output ≈') +
        st.co.toFixed(1) + L(' لتر/دقيقة', ' L/min');
    }
    var stationRow = el('div', 'an-act');
    STATIONS.forEach(function (s, i) {
      stationRow.append(btn((i + 1) + ' · ' + L(s[1], s[2]).split(' — ')[0], function () {
        var A = window.__anatomy; if (!A) return;
        A.setHeartPlaying(false); A.setHeartPhase(s[0]);
        var hl = A.highlightHeartStation ? A.highlightHeartStation(KINDS[i]) : 0;
        stationRow.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        this.setAttribute('aria-pressed', 'true');
        playBtn.textContent = L('▶ تشغيل النبض', '▶ Play beat');
        status.textContent = L(s[1], s[2]) + L(' — أجزاء مبرزة فعليًا: ', ' — parts actually highlighted: ') + hl;
        sync();
      }));
    });
    var compRow = el('div', 'an-act');
    [['rbc', '🔴 كريات حمراء', '🔴 RBC'], ['wbc', '⚪ كريات بيضاء', '⚪ WBC'],
     ['plt', '🟡 صفائح', '🟡 Platelets'], ['plasma', '🟠 بلازما', '🟠 Plasma']].forEach(function (c) {
      var on = true;
      var b = btn(L(c[1], c[2]), function () {
        on = !on; b.setAttribute('aria-pressed', String(on)); b.style.opacity = on ? '1' : '.45';
        if (window.__anatomy) window.__anatomy.setBloodShow(c[0], on);
      });
      b.setAttribute('aria-pressed', 'true'); compRow.append(b);
    });
    var note = el('p', 'small', L(
      'هذا قلب BodyParts3D البشري المرخص نفسه (CC BY 4.0) — جدران وتجاويف وصمامات حقيقية تنقبض، لا مربعات. الدم الأحمر مؤكسج والأزرق فقير بالأكسجين؛ الشريان الرئوي يحمل دمًا غير مؤكسج (فخ امتحان). جهاز التوصيل الكهربائي غير موجود في النموذج، فالتوقيت تعليمي معلن.',
      'This is the licensed BodyParts3D human heart itself (CC BY 4.0) — real walls, cavities and valves contracting, no boxes. Red blood is oxygenated, blue is oxygen-poor; the pulmonary artery carries deoxygenated blood (exam trap). The conduction system is absent from the model, so timing is declared educational.'));
    var details = el('details', 'apex241-details');
    var sum = el('summary', null, L('مكونات الدم وحجم الضربة', 'Blood components & stroke volume'));
    var edv = el('input'); edv.type = 'range'; edv.min = '80'; edv.max = '160'; edv.value = '120';
    edv.setAttribute('aria-label', 'EDV mL');
    var esv = el('input'); esv.type = 'range'; esv.min = '30'; esv.max = '90'; esv.value = '50';
    esv.setAttribute('aria-label', 'ESV mL');
    var loadVal = el('span', 'small', 'EDV 120 · ESV 50 · SV 70 mL');
    function onLoad() { loadVal.textContent = 'EDV ' + edv.value + ' · ESV ' + esv.value + ' · SV ' + (edv.value - esv.value) + ' mL';
      if (window.__anatomy) updateFacts(window.__anatomy.setHeartLoad(Number(edv.value), Number(esv.value))); }
    edv.oninput = onLoad; esv.oninput = onLoad;
    details.append(sum, el('h3', null, L('مكونات الدم المتحركة', 'Moving blood components')), compRow,
      el('label', 'small', 'EDV'), edv, el('label', 'small', 'ESV'), esv, loadVal);
    body.append(status, facts, ecg, cond, row,
      el('label', 'small', L('النبض', 'Heart rate')), bpm, bpmVal,
      el('h3', null, L('محطات النبضة — اضغط لتراها مبرزة في القلب', 'Beat stations — tap to see it highlighted in the heart')),
      stationRow, details, note);
    sheet.append(head, body); root.append(sheet); sync();

    var A = window.__anatomy;
    if (A && A.openSystem) A.openSystem('cardiovascular', 'all');
    var tries = 0;
    clearInterval(timer);
    timer = setInterval(function () {
      var cur = window.__anatomy;
      if (cur && cur.startHeartPump) {
        var st = cur.startHeartPump({ bpm: Number(bpm.value) });
        if (st && st.ok !== false && st.parts > 0) {
          clearInterval(timer);
          status.textContent = L('القلب الحقيقي ينبض الآن داخل المجسم — دوّر وقرّب بحرية، لا شيء يغطيه.',
            'The real heart is beating inside the model — rotate and zoom freely, nothing covers it.');
          updateFacts(st);
          var mark = ecg.querySelector('.apex241-ecgmark');
          var ecgTimer = setInterval(function () {
            if (!sheet.isConnected) { clearInterval(ecgTimer); return; }
            var hs = window.__anatomy && window.__anatomy.heartState();
            if (hs && mark) { var x = String(Math.round(hs.phase * 300)); mark.setAttribute('x1', x); mark.setAttribute('x2', x); }
          }, 120);
          sync();
          var touched = false;
          var cv = document.querySelector('.an-stage canvas.gl');
          if (cv) cv.addEventListener('pointerdown', function () { touched = true; }, { once: true });
          setTimeout(function () {
            if (!touched && sheet.isConnected && window.__anatomy && window.__anatomy.heartState().on)
              window.__anatomy.goto({ yaw: -0.35, pitch: 0.10, dist: 0.48, t: window.__anatomy.heartState().center });
          }, 600);
          return;
        }
      }
      if (++tries > 40) {
        clearInterval(timer);
        status.textContent = L('تعذّر بدء نبض المجسم الرئيسي — افتح القلب المركّب الحقيقي بدلًا منه.',
          'Main-model beat could not start — open the real composite heart instead.');
        body.append(btn(L('❤️ افتح القلب المركّب', '❤️ Open composite heart'), function () {
          if (window.ApexAnatomyOverlay && ApexAnatomyOverlay.summonHeart) ApexAnatomyOverlay.summonHeart();
        }, 'pri'));
      }
    }, 300);
    return sheet;
  }


  function openSkeleton() {
    var root = document.querySelector('.an-root') || document.body;
    var old = root.querySelector('.apex241-skel'); if (old) old.remove();
    var sheet = el('section', 'apex235-sheet apex238-sheet apex241-skel');
    var head = el('div', 'apex235-head');
    head.append(el('b', null, L('🦴 هيكل عظمي حي', '🦴 Living skeleton')),
      btn(L('✕ إغلاق', '✕ Close'), function () {
        if (window.__anatomy && window.__anatomy.stopSkeletonAlive) window.__anatomy.stopSkeletonAlive();
        sheet.remove(); sync();
      }));
    var body = el('div', 'apex235-body');
    var status = el('p', 'apex241-status', L('جارٍ إحياء الهيكل…', 'Bringing the skeleton to life…'));
    status.setAttribute('aria-live', 'polite');
    body.append(status, el('p', 'small', L(
      'هندسة BodyParts3D المرخصة نفسها (CC BY 4.0) تتنفس: القفص الصدري يتسع 12 مرة/دقيقة، الكتفان يرتفعان، العمود يتمايل، الجمجمة تومئ والفك يتحرك — لا رسم بديل ولا شيء يغطي المجسم.',
      'The licensed BodyParts3D geometry itself breathes: ribcage expands 12/min, shoulders rise, spine sways, skull nods and jaw moves — no substitute drawing, nothing covers the model.')));
    sheet.append(head, body); root.append(sheet); sync();
    var A = window.__anatomy;
    if (A && A.openSystem) A.openSystem('skeleton', 'all');
    var tries = 0;
    var iv = setInterval(function () {
      var cur = window.__anatomy;
      var isSkel = cur && cur.parts && cur.parts.length > 50 &&
        cur.parts.some(function (p) { return /rib|vertebra|femur|humerus/i.test(p.en || ''); }) &&
        !cur.parts.some(function (p) { return /cavity of ventricle/i.test(p.en || ''); });
      if (isSkel && cur.startSkeletonAlive) {
        /* start ONCE: re-calling every 300ms reset the breath phase (stutter).
           Only re-apply if a pack/LOD rebuild actually turned it off. */
        var st = (cur.skeletonState && cur.skeletonState().on) ? { on: true } : cur.startSkeletonAlive();
        if (st && st.on) {
          status.textContent = L('الهيكل حي الآن: يتنفس ويتمايل — دوّر وقرّب بحرية.', 'The skeleton is alive now: breathing and swaying — rotate and zoom freely.');
          sync();
          if (++tries > 25) clearInterval(iv);
          return;
        }
      }
      if (++tries > 90) { clearInterval(iv); status.textContent = L('تعذّر بدء الهيكل الحي — افتح الهيكل العظمي ثم حاول تاني.', 'Could not start — open the skeleton and retry.'); }
    }, 300);
    return sheet;
  }
  function addSkelChip() {
    var bar = document.querySelector('.an-root .apex235-tools');
    if (!bar || bar.querySelector('.apex241-skelbtn')) return;
    var b = btn(L('🦴 هيكل حي', '🦴 Living skeleton'), openSkeleton, 'an-chip apex241-skelbtn');
    bar.append(b);
  }
  function relabelChip() { addSkelChip();
    document.querySelectorAll('.an-root button').forEach(function (b) {
      if (/قلب يضخ ووظائف|Beating heart & functions/.test(b.textContent) && !b.dataset.apex241) {
        b.dataset.apex241 = '1';
        b.textContent = L('❤️ قلب بشري ينبض', '❤️ Human heart beating');
        b.onclick = openHeart;
      }
    });
  }
  var relabelQueued = false;
  var mo = new MutationObserver(function (muts) {
    /* perf root: relabel only when a button/tools bar actually arrives,
       coalesced — never scan all anatomy buttons per mutation batch. */
    var relevant = muts.some(function (m) { return [...m.addedNodes].some(function (n) {
      return n.nodeType === 1 && (n.matches('button,.apex235-tools,.an-root') || n.querySelector('button,.apex235-tools')); }); });
    if (!relevant || relabelQueued) return;
    relabelQueued = true;
    requestAnimationFrame(function () { relabelQueued = false; relabelChip(); });
  });
  function boot() { relabelChip(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  window.__apexHeart240 = window.__apexHeart241 = { open: openHeart, stations: STATIONS.length,
    state: function () { return window.__anatomy && window.__anatomy.heartState ? window.__anatomy.heartState() : null; }, openSkeleton: openSkeleton };
})();
