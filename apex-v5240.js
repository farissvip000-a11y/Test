/* APEX v5.240 — real human heart, no boxes (Fariss 2026-12-21 02:24).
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
    var old = root.querySelector('.apex240-heart'); if (old) old.remove();
    var sheet = el('section', 'apex235-sheet apex238-sheet apex240-heart');
    var head = el('div', 'apex235-head');
    head.append(el('b', null, L('❤️ قلب بشري حقيقي ينبض ويضخ', '❤️ Real human heart — beating and pumping')),
      btn(L('✕ إغلاق', '✕ Close'), function () {
        clearInterval(timer);
        if (window.__anatomy && window.__anatomy.stopHeartPump) window.__anatomy.stopHeartPump();
        sheet.remove(); sync();
      }));
    var body = el('div', 'apex235-body');
    var status = el('p', 'apex240-status', L('جارٍ فتح القلب الحقيقي داخل المجسم…', 'Opening the real heart inside the model…'));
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
      if (window.__anatomy) window.__anatomy.setHeartRate(Number(bpm.value));
    };
    var row = el('div', 'an-act'); row.append(playBtn);
    var stationRow = el('div', 'an-act');
    STATIONS.forEach(function (s, i) {
      stationRow.append(btn((i + 1) + ' · ' + L(s[1].split(' — ')[0], s[2].split(' — ')[0]), function () {
        var A = window.__anatomy; if (!A) return;
        A.setHeartPlaying(false); A.setHeartPhase(s[0]);
        playBtn.textContent = L('▶ تشغيل النبض', '▶ Play beat');
        status.textContent = L(s[1], s[2]);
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
    body.append(status, facts, row,
      el('label', 'small', L('النبض', 'Heart rate')), bpm, bpmVal,
      el('h3', null, L('محطات النبضة — اضغط لتراها في القلب', 'Beat stations — tap to see it in the heart')),
      stationRow,
      el('h3', null, L('مكونات الدم المتحركة', 'Moving blood components')),
      compRow, note);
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
          facts.textContent = L('أجزاء قلب حقيقية: ', 'Real heart parts: ') + st.parts +
            L(' · حجرات: ', ' · chambers: ') + st.chambers +
            L(' · صمامات: ', ' · valves: ') + st.valves +
            L(' · جسيمات دم: ', ' · blood particles: ') + st.particles +
            ' · ' + st.bpm + ' bpm · ' + L('نتاج القلب ≈', 'cardiac output ≈') +
            (st.bpm * 0.07).toFixed(1) + L(' لتر/دقيقة', ' L/min');
          sync();
          [450, 1100].forEach(function (ms) { setTimeout(function () {
            if (sheet.isConnected && window.__anatomy && window.__anatomy.heartState().on)
              window.__anatomy.goto({ yaw: -0.35, pitch: 0.10, dist: 0.48, t: window.__anatomy.heartState().center });
          }, ms); });
          return;
        }
      }
      if (++tries > 40) {
        clearInterval(timer);
        status.textContent = L('تعذّر بدء القلب — افتح نظام القلب والأوعية ثم حاول تاني.',
          'Could not start the heart — open the cardiovascular system and retry.');
      }
    }, 300);
    return sheet;
  }

  function relabelChip() {
    document.querySelectorAll('.an-root button').forEach(function (b) {
      if (/قلب يضخ ووظائف|Beating heart & functions/.test(b.textContent) && !b.dataset.apex240) {
        b.dataset.apex240 = '1';
        b.textContent = L('❤️ قلب بشري ينبض', '❤️ Human heart beating');
        b.onclick = openHeart;
      }
    });
  }
  var mo = new MutationObserver(relabelChip);
  function boot() { relabelChip(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  window.__apexHeart240 = { open: openHeart, stations: STATIONS.length,
    state: function () { return window.__anatomy && window.__anatomy.heartState ? window.__anatomy.heartState() : null; } };
})();
