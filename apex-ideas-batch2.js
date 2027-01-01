/* APEX ideas batch 2 (Fariss order 2027-01-01): 1, 6, 8, 9, 10, 11, 12,
 * 13, 16, 17, 18, 20. In-flow only: NO floating button (Zolai alone
 * floats). Offline/local first; muscle data from the precached
 * muscle-movements.json + APEX_MUSCLE_OI + LESIONS (lesionFor). The
 * teacher engine (apex-teacher-local.js) loads lazily on first press.
 * Trial, DEVICE UNVERIFIED. */
(function (root) {
  'use strict';
  /* ---------- pure logic (Node-testable) ---------- */
  var COLOR_KEY = [
    { key: 'mover', color: '#16a34a', ar: 'أخضر = عضلة محرّكة (prime mover)', en: 'Green = prime mover' },
    { key: 'antagonist', color: '#ea580c', ar: 'برتقالي = عضلة مضادة (antagonist / yield)', en: 'Orange = antagonist (yield)' },
    { key: 'other', color: '#64748b', ar: 'رمادي = ليست محرّكة ولا مضادة لهذه الحركة', en: 'Grey = neither for this movement' }
  ];
  function moversOf(data, moveId) {
    var out = [];
    Object.keys((data && data.muscles) || {}).forEach(function (m) {
      (data.muscles[m] || []).forEach(function (r) { if (r.id === moveId) out.push({ name: m, effort: r.effort || 0 }); });
    });
    return out.sort(function (a, b) { return b.effort - a.effort; });
  }
  function quizFromMovements(data, rand) {
    rand = rand || Math.random;
    var moves = ((data && data.movements) || []).filter(function (mv) {
      return moversOf(data, mv.id).length >= 1 && (mv.yield || []).length >= 1;
    });
    if (!moves.length) return null;
    var mv = moves[Math.floor(rand() * moves.length)];
    var movers = moversOf(data, mv.id);
    var askAntagonist = rand() < 0.5;
    var correct = askAntagonist ? mv.yield[Math.floor(rand() * mv.yield.length)] : movers[0].name;
    var pool = [];
    movers.forEach(function (m) { if (m.name !== correct) pool.push({ name: m.name, role: 'mover' }); });
    (mv.yield || []).forEach(function (n) { if (n !== correct) pool.push({ name: n, role: 'antagonist' }); });
    Object.keys(data.muscles || {}).forEach(function (n) {
      if (n !== correct && !pool.some(function (p) { return p.name === n; })) pool.push({ name: n, role: 'other' });
    });
    var opts = [{ name: correct, role: askAntagonist ? 'antagonist' : 'mover' }];
    var guard = 0;
    while (opts.length < 4 && guard++ < 200) {
      var c = pool[Math.floor(rand() * pool.length)];
      if (c && !opts.some(function (o) { return o.name === c.name; })) opts.push(c);
    }
    opts.sort(function () { return rand() - 0.5; });
    return { movement: mv, askAntagonist: askAntagonist, correct: correct, options: opts,
      movers: movers, antagonists: (mv.yield || []).slice() };
  }
  /* 6: upper-limb muscle groups (region data) + OI keys present in data */
  var GROUPS = [
    { id: 'shoulder-girdle', ar: 'حزام الكتف والكتف', en: 'Shoulder girdle & shoulder',
      muscles: ['trapezius', 'serratus anterior', 'rhomboid major', 'rhomboid minor', 'levator scapulae', 'pectoralis major', 'pectoralis minor', 'deltoid', 'supraspinatus', 'infraspinatus', 'teres minor', 'teres major', 'subscapularis'] },
    { id: 'arm-anterior', ar: 'العضد الأمامية (ثني المرفق)', en: 'Anterior arm (elbow flexors)',
      muscles: ['biceps brachii', 'brachialis', 'coracobrachialis'] },
    { id: 'arm-posterior', ar: 'العضد الخلفية (بسط المرفق)', en: 'Posterior arm (elbow extensors)',
      muscles: ['triceps brachii', 'anconeus'] },
    { id: 'forearm-anterior', ar: 'الساعد الأمامية (ثني الرسغ والأصابع)', en: 'Anterior forearm (wrist/finger flexors)',
      muscles: ['pronator teres', 'flexor carpi radialis', 'palmaris longus', 'flexor carpi ulnaris', 'flexor digitorum superficialis', 'flexor digitorum profundus', 'flexor pollicis longus', 'pronator quadratus', 'brachioradialis'] },
    { id: 'forearm-posterior', ar: 'الساعد الخلفية (بسط الرسغ والأصابع)', en: 'Posterior forearm (wrist/finger extensors)',
      muscles: ['extensor carpi radialis longus', 'extensor carpi radialis brevis', 'extensor digitorum', 'extensor digiti minimi', 'extensor carpi ulnaris', 'supinator', 'extensor pollicis longus', 'extensor pollicis brevis', 'extensor indicis'] },
    { id: 'hand', ar: 'عضلات اليد الذاتية', en: 'Intrinsic hand muscles',
      muscles: ['abductor pollicis brevis', 'flexor pollicis brevis', 'opponens pollicis', 'adductor pollicis', 'abductor digiti minimi of hand', 'flexor digiti minimi brevis of hand', 'opponens digiti minimi of hand', 'lumbricals of hand', 'dorsal interossei of hand', 'palmar interossei of hand'] }
  ];
  function groupLesson(group, oi) {
    oi = oi || {};
    var present = group.muscles.filter(function (m) { return oi[m]; });
    var steps = [{ kind: 'objectives', title: 'الأهداف',
      body: 'في نهاية الدرس المصغّر: تسمّي عضلات «' + group.ar + '» (' + present.length + ' عضلة في بيانات APEX)، وتذكر منشأ ومغرز وعمل كل واحدة، وتميّز المحرّكة من المضادة.' }];
    present.forEach(function (m) {
      var e = oi[m];
      steps.push({ kind: 'muscle', title: m, muscle: m,
        body: 'المنشأ Origin: ' + (e.oAr || e.o || '—') + '\nالمغرز Insertion: ' + (e.iAr || e.i || '—') + '\nالعمل Action: ' + (e.aAr || e.a || '—') });
    });
    steps.push({ kind: 'recall', title: 'استرجاع نشط',
      body: 'أغلق النص وعدّد عضلات المجموعة وأعمالها من ذاكرتك، ثم ارجع وقارن. الناقص يتحول لبطاقات من زر «بطاقات الدرس».' });
    return { id: group.id, titleAr: group.ar, titleEn: group.en, muscles: present, steps: steps };
  }
  function lessonCards(lesson, oi) {
    return (lesson.muscles || []).map(function (m) {
      var e = (oi || {})[m] || {};
      return { front: 'ما منشأ ومغرز وعمل ' + m + '؟',
        back: 'المنشأ: ' + (e.oAr || e.o || '—') + ' · المغرز: ' + (e.iAr || e.i || '—') + ' · العمل: ' + (e.aAr || e.a || '—'),
        tags: ['anatomy', 'upper-limb', lesson.id] };
    });
  }
  function normKey(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function dedupeCards(existing, fresh) {
    var seen = {};
    (existing || []).forEach(function (c) {
      var f = c && c.fields ? c.fields.front : (c && c.front);
      if (f) seen[normKey(String(f).replace(/<[^>]+>/g, ' '))] = 1;
    });
    return (fresh || []).filter(function (c) { return !seen[normKey(c.front)]; });
  }
  /* 8: real exercises — standard resistance-training kinesiology
   * (ACSM-style prime movers); educational, no invented linkage. */
  var EXERCISES = [
    { ar: 'ثني الذراع بالدمبل', en: 'Dumbbell biceps curl', muscle: 'Biceps brachii', moveAr: 'ثني المرفق', ref: 'ACSM resistance training: elbow flexion prime movers' },
    { ar: 'دفع الترايسبس بالكابل', en: 'Cable triceps pushdown', muscle: 'Triceps brachii', moveAr: 'بسط المرفق', ref: 'ACSM: elbow extension prime mover' },
    { ar: 'رفع جانبي بالدمبل', en: 'Dumbbell lateral raise', muscle: 'Deltoid', moveAr: 'إبعاد الكتف', ref: 'ACSM: shoulder abduction, middle deltoid' },
    { ar: 'ضغط الصدر (بنش)', en: 'Bench press', muscle: 'Pectoralis major', moveAr: 'تقريب أفقي للكتف + بسط مرفق', ref: 'ACSM: pectoralis major, anterior deltoid, triceps' },
    { ar: 'سحب علوي (لات)', en: 'Lat pulldown', muscle: 'Latissimus dorsi', moveAr: 'تقريب وبسط الكتف', ref: 'ACSM: latissimus dorsi prime mover' },
    { ar: 'تجديف بالبار', en: 'Barbell row', muscle: 'Latissimus dorsi', moveAr: 'بسط الكتف وسحب لوح الكتف', ref: 'ACSM: lats, rhomboids, middle trapezius' },
    { ar: 'ضغط فوق الرأس', en: 'Overhead press', muscle: 'Deltoid', moveAr: 'ثني/إبعاد الكتف + بسط المرفق', ref: 'ACSM: deltoid + triceps' },
    { ar: 'قرفصاء (سكوات)', en: 'Squat', muscle: 'Rectus femoris', moveAr: 'بسط الركبة والورك', ref: 'ACSM: quadriceps + gluteus maximus' },
    { ar: 'رفعة ميتة (ديدليفت)', en: 'Deadlift', muscle: 'Gluteus maximus', moveAr: 'بسط الورك', ref: 'ACSM: gluteus maximus, hamstrings, erector spinae' },
    { ar: 'ثني الساق بالجهاز', en: 'Leg curl', muscle: 'Biceps femoris', moveAr: 'ثني الركبة', ref: 'ACSM: hamstrings prime movers' },
    { ar: 'رفع الكعب واقفًا', en: 'Standing calf raise', muscle: 'Gastrocnemius', moveAr: 'انثناء أخمصي', ref: 'ACSM: gastrocnemius + soleus' },
    { ar: 'ثني الرسغ بالدمبل', en: 'Wrist curl', muscle: 'Flexor carpi radialis', moveAr: 'ثني الرسغ', ref: 'ACSM: wrist flexors' }
  ];
  /* 12: lesion cases — names only; deficit text comes from LESIONS
   * (ApexAnatomyComplete.lesionFor), never re-invented here. */
  var NERVES = ['Axillary nerve', 'Musculocutaneous nerve', 'Radial nerve', 'Median nerve',
    'Ulnar nerve', 'Long thoracic nerve', 'Accessory nerve', 'Femoral nerve', 'Obturator nerve',
    'Superior gluteal nerve', 'Inferior gluteal nerve', 'Sciatic nerve', 'Common fibular nerve',
    'Superficial fibular nerve', 'Tibial nerve', 'Phrenic nerve', 'Facial nerve',
    'Hypoglossal nerve', 'Oculomotor nerve', 'Trochlear nerve', 'Abducens nerve'];
  /* 16 */
  function sourceOfQuestion(q, docsById, subjectsById) {
    if (!q) return { kind: 'none', label: 'لا مصدر مسجل' };
    if (q.sourceDocId) {
      var d = (docsById || {})[q.sourceDocId];
      return { kind: 'doc', docId: q.sourceDocId, page: q.sourcePage || null,
        label: (d ? (d.name || 'مستند') : 'مستند المصدر') + (q.sourcePage ? ' — صفحة ' + q.sourcePage : '') };
    }
    if (q.source) return { kind: 'label', label: 'المصدر: ' + q.source };
    if (q.subjectId && (subjectsById || {})[q.subjectId]) return { kind: 'label', label: 'المادة: ' + subjectsById[q.subjectId].name };
    return { kind: 'none', label: 'لا مصدر مسجل' };
  }
  function hasExplanation(q) { return !!(q && String(q.explanation || '').trim()); }
  /* 17 */
  function playlistNext(list, idx) {
    if (!list || !list.length) return { idx: 0, item: null, done: true };
    var n = idx + 1;
    if (n >= list.length) return { idx: list.length - 1, item: null, done: true };
    return { idx: n, item: list[n], done: false };
  }
  function itemRoute(item) {
    if (!item) return '#/home';
    if (item.kind === 'doc') return '#/library/doc/' + encodeURIComponent(item.id);
    if (item.kind === 'deck') return '#/flashcards/review/' + encodeURIComponent(item.id);
    if (item.kind === 'exam') return '#/exams/take/' + encodeURIComponent(item.id);
    if (item.kind === 'anatomy') return '#/anatomy';
    return '#/home';
  }
  /* 11 */
  function todayPlan(dueCount, questionCount, groupTitle) {
    return [
      { id: 'cards', ar: 'بطاقات مستحقة (' + dueCount + ')', route: '#/flashcards/review/all', done: false },
      { id: 'lesson', ar: 'درس موجّه: ' + (groupTitle || 'مجموعة عضلية'), route: null, done: false },
      { id: 'questions', ar: 'أسئلة من البنك (' + questionCount + ' متاحة)', route: '#/exams', done: false }
    ];
  }
  /* 20 calculators */
  function bmi(weightKg, heightCm) {
    if (!(weightKg > 0) || !(heightCm > 0)) return null;
    var m = heightCm / 100, v = weightKg / (m * m);
    var cat = v < 18.5 ? 'نقص وزن' : v < 25 ? 'طبيعي' : v < 30 ? 'زيادة وزن' : 'سمنة';
    return { value: Math.round(v * 10) / 10, categoryAr: cat };
  }
  function mapCalc(sbp, dbp) {
    if (!(sbp > 0) || !(dbp > 0) || sbp <= dbp) return null;
    return { value: Math.round((dbp + (sbp - dbp) / 3) * 10) / 10 };
  }
  /* CKD-EPI 2021 (no race): 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^-1.200
   * × 0.9938^Age × 1.012 if female; κ=0.7F/0.9M, α=-0.241F/-0.302M */
  function egfr2021(scrMgDl, age, female) {
    if (!(scrMgDl > 0) || !(age > 0)) return null;
    var k = female ? 0.7 : 0.9, a = female ? -0.241 : -0.302, r = scrMgDl / k;
    var v = 142 * Math.pow(Math.min(r, 1), a) * Math.pow(Math.max(r, 1), -1.2) *
      Math.pow(0.9938, age) * (female ? 1.012 : 1);
    return { value: Math.round(v), unit: 'mL/min/1.73m²' };
  }
  var api = { COLOR_KEY: COLOR_KEY, moversOf: moversOf, quizFromMovements: quizFromMovements,
    GROUPS: GROUPS, groupLesson: groupLesson, lessonCards: lessonCards, dedupeCards: dedupeCards,
    EXERCISES: EXERCISES, NERVES: NERVES, sourceOfQuestion: sourceOfQuestion,
    hasExplanation: hasExplanation, playlistNext: playlistNext, itemRoute: itemRoute,
    todayPlan: todayPlan, bmi: bmi, mapCalc: mapCalc, egfr2021: egfr2021 };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.ApexIdeasBatch2 = api;
  if (typeof document === 'undefined') return;

  /* ================= browser UI (in-flow only) ================= */
  var L = function (a, e) { return (document.documentElement.lang || 'ar') !== 'en' ? a : e; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function idb(store, mode, fn) {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open('fariss-uni');
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) { db.close(); resolve(mode === 'readonly' ? [] : null); return; }
        var tx = db.transaction(store, mode), out;
        try { out = fn(tx.objectStore(store)); } catch (e) { db.close(); reject(e); return; }
        tx.oncomplete = function () { db.close(); resolve(out && out._v !== undefined ? out._v : out); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      };
    });
  }
  function idbAll(store) {
    return idb(store, 'readonly', function (os) { var b = { _v: [] }, r = os.getAll();
      r.onsuccess = function () { b._v = r.result || []; }; return b; }).catch(function () { return []; });
  }
  function idbPut(store, rec) { return idb(store, 'readwrite', function (os) { os.put(rec); return { _v: rec }; }); }
  function uid(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var style = document.createElement('style');
  style.textContent = '.aib2{border:1px solid #0002;border-radius:14px;padding:10px 12px;margin:10px 0;background:var(--card,#fff3)}'
    + '.aib2-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.aib2 button{min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;font:inherit}'
    + '.aib2 input,.aib2 select,.aib2 textarea{min-height:44px;padding:6px 10px;border-radius:10px;font:inherit;max-width:100%}'
    + '.aib2-item{border-top:1px solid #0001;padding:8px 0;white-space:pre-line}'
    + '.aib2-dot{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-inline-end:6px;border:1px solid #0003}'
    + '.aib2-badge{border:1px solid #b45309;color:#b45309;border-radius:999px;padding:1px 8px;font-size:12px}'
    + '.aib2-stage{position:relative;overflow:hidden;border-radius:12px;background:#111;min-height:320px;touch-action:none}'
    + '.aib2-stage img{position:absolute;max-width:none;user-select:none;-webkit-user-drag:none}'
    + 'body.aib2-table .an-lab{font-size:34px!important;line-height:1.3!important}'
    + '.aib2-table-card{position:absolute;inset-inline:8px;bottom:8px;background:#000c;color:#fff;border-radius:14px;padding:12px;z-index:95}'
    + '.aib2-table-name{font-size:clamp(28px,6vw,54px);font-weight:800;line-height:1.25}';
  document.head.appendChild(style);

  var moveData = null;
  function loadMoves() {
    if (moveData) return Promise.resolve(moveData);
    var build = (document.querySelector('meta[name=apex-build]') || {}).content || '10';
    return fetch('anatomy/hbd/muscle-movements.json?v=' + build)
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) { moveData = j; return j; });
  }
  function oi() { return root.APEX_MUSCLE_OI || {}; }
  function colorKeyHtml() {
    return '<p class="small">' + L('مفتاح الألوان: ', 'Colour key: ') + COLOR_KEY.map(function (c) {
      return '<span class="aib2-dot" style="background:' + c.color + '"></span>' + esc(L(c.ar, c.en));
    }).join(' · ') + '</p>';
  }

  /* ---- hub ---- */
  var SECTIONS = [
    ['today', '١١ جلسة اليوم الموحدة'], ['quiz', '١ اختبار محرّكة/مضادة'],
    ['groups', '٦ دروس مجموعات الطرف العلوي'], ['exercise', '٨ عضلة وتمرين حقيقي'],
    ['lesions', '١٢ حالات مرضية (إصابات أعصاب)'], ['mirror', '١٠ مرآة صورة'],
    ['table', '٩ وضع طاولة التابلت'], ['qbank', '١٦ مصادر أسئلة البنك'],
    ['playlist', '١٧ قوائم تشغيل موضوع'], ['teacher', '١٨ اشرح بكلماتك (معلم محلي)'],
    ['calc', '٢٠ حاسبات طبية']
  ];
  function mountHub(host) {
    if (!host || host.querySelector(':scope > .aib2-hub')) return;
    var box = document.createElement('section'); box.className = 'aib2 aib2-hub';
    box.innerHTML = '<div class="aib2-row"><b>' + L('دفعة أفكار ٢ — تشريح ودراسة وحاسبات (أوفلاين)', 'Ideas batch 2 — anatomy, study, calculators (offline)') + '</b></div>'
      + '<div class="aib2-row" style="margin-top:6px">' + SECTIONS.map(function (s) {
          return '<button type="button" data-aib2="' + s[0] + '">' + esc(s[1]) + '</button>';
        }).join('') + '</div><div data-aib2-body></div>';
    host.prepend(box);
    box.querySelectorAll('[data-aib2]').forEach(function (b) {
      b.onclick = function () { openSection(b.dataset.aib2, box.querySelector('[data-aib2-body]')); };
    });
  }
  function openSection(kind, body) {
    if (!body) { var h = document.querySelector('#view, #main, main'); mountHub(h);
      var hub = h && h.querySelector('.aib2-hub'); body = hub && hub.querySelector('[data-aib2-body]');
      if (hub) hub.scrollIntoView({ block: 'start' }); }
    if (!body) return;
    ({ today: secToday, quiz: secQuiz, groups: secGroups, exercise: secExercise,
       lesions: secLesions, mirror: secMirror, table: secTable, qbank: secQbank,
       playlist: secPlaylist, teacher: secTeacher, calc: secCalc }[kind] || secToday)(body);
  }

  /* ---- 1 quiz ---- */
  function secQuiz(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('اختبار العضلات المحرّكة والمضادة — من بيانات الحركة المتناسقة نفسها', 'Mover/antagonist quiz — from the coordinated-movement data itself') + '</b>' + colorKeyHtml() + '<div data-q>…</div></div>';
    var host = body.querySelector('[data-q]');
    var score = lsGet('apex-aib2-quiz', { c: 0, n: 0 });
    loadMoves().then(function (data) {
      function next() {
        var q = quizFromMovements(data);
        if (!q) { host.textContent = L('بيانات الحركة غير متاحة.', 'Movement data unavailable.'); return; }
        host.innerHTML = '<p><b>' + esc(q.askAntagonist
            ? L('في حركة «', 'In “') + (q.movement.arSci || q.movement.ar) + '» (' + (q.movement.sci || q.movement.name) + L(') — أي عضلة مضادة (تُرخي/تقاوم)؟', ') — which muscle is an antagonist?')
            : L('في حركة «', 'In “') + (q.movement.arSci || q.movement.ar) + '» (' + (q.movement.sci || q.movement.name) + L(') — أي عضلة هي المحرّكة الأساسية؟', ') — which is the prime mover?'))
          + '</b></p><div class="aib2-row">' + q.options.map(function (o, i) {
            return '<button type="button" data-opt="' + i + '" dir="ltr">' + esc(o.name) + '</button>';
          }).join('') + '</div><div data-res></div>'
          + '<p class="small">' + L('نتيجتك المحفوظة: ', 'Saved score: ') + score.c + '/' + score.n + '</p>';
        host.querySelectorAll('[data-opt]').forEach(function (b) {
          b.onclick = function () {
            var o = q.options[+b.dataset.opt], ok = o.name === q.correct;
            score.n++; if (ok) score.c++; lsSet('apex-aib2-quiz', score);
            host.querySelectorAll('[data-opt]').forEach(function (x, i) {
              var role = q.options[i].role;
              x.style.background = COLOR_KEY.filter(function (c) { return c.key === role; })[0].color;
              x.style.color = '#fff'; x.disabled = true;
            });
            host.querySelector('[data-res]').innerHTML = '<p>' + (ok ? '✅ ' + L('صحيح', 'Correct') : '❌ ' + L('الصحيح: ', 'Correct: ') + esc(q.correct))
              + '</p><p class="small" dir="auto">' + L('المحرّكات: ', 'Movers: ')
              + q.movers.map(function (m) { return esc(m.name) + ' ' + Math.round(m.effort * 100) + '%'; }).join('، ')
              + '<br>' + L('المضادة: ', 'Antagonists: ') + q.antagonists.map(esc).join('، ') + '</p>'
              + '<div class="aib2-row"><button type="button" data-next>' + L('سؤال تالي', 'Next question') + '</button>'
              + '<button type="button" data-hbd>' + L('شوفها في الحركة المتناسقة', 'See it in Coordinated Movement') + '</button></div>';
            host.querySelector('[data-next]').onclick = next;
            host.querySelector('[data-hbd]').onclick = function () {
              location.hash = '#/anatomy';
              setTimeout(function () { if (root.APEX_HBD) root.APEX_HBD.openForMuscle({ name: q.correct }); }, 900);
            };
          };
        });
      }
      next();
    }).catch(function () { host.textContent = L('تعذّر تحميل بيانات الحركة — أول مرة تحتاج نت أو كاش التحديث.', 'Movement data failed to load.'); });
  }

  /* ---- 6 + 13 groups ---- */
  function secGroups(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('دروس مصغّرة — مجموعات عضلية الطرف العلوي', 'Mini-lessons — upper-limb muscle groups') + '</b>'
      + '<div class="aib2-row" style="margin-top:6px">' + GROUPS.map(function (g) {
          var p = lsGet('apex-aib2-lesson-' + g.id, null);
          return '<button type="button" data-g="' + g.id + '">' + esc(g.ar) + (p && p.done ? ' ✓' : p ? ' (' + (p.step + 1) + ')' : '') + '</button>';
        }).join('') + '</div><div data-lesson></div></div>';
    body.querySelectorAll('[data-g]').forEach(function (b) {
      b.onclick = function () { runGroupLesson(b.dataset.g, body.querySelector('[data-lesson]')); };
    });
  }
  /* generalized guided lesson (same shape as startGuidedLesson:
   * objectives -> parts -> recall, progress persisted) */
  function runGroupLesson(groupId, host) {
    var group = GROUPS.filter(function (g) { return g.id === groupId; })[0] || GROUPS[0];
    var lesson = groupLesson(group, oi());
    var saved = lsGet('apex-aib2-lesson-' + group.id, null);
    var step = saved && !saved.done ? Math.min(saved.step || 0, lesson.steps.length - 1) : 0;
    function show() {
      lsSet('apex-aib2-lesson-' + group.id, { step: step, done: step >= lesson.steps.length - 1, ts: Date.now() });
      var st = lesson.steps[step];
      host.innerHTML = '<div class="aib2-item"><b>🎓 ' + esc(lesson.titleAr) + ' — ' + (step + 1) + '/' + lesson.steps.length + '</b>'
        + '<h4 dir="auto">' + esc(st.title) + '</h4><div dir="auto">' + esc(st.body) + '</div>'
        + '<div class="aib2-row" style="margin-top:8px">'
        + '<button type="button" data-p ' + (step === 0 ? 'disabled' : '') + '>' + L('السابق', 'Prev') + '</button>'
        + (step < lesson.steps.length - 1
            ? '<button type="button" data-n>' + L('التالي', 'Next') + '</button>'
            : '<button type="button" data-cards>' + L('١٣ أضف بطاقات الدرس لحزمة مصنّفة', '13 Add lesson cards to classified deck') + '</button>')
        + (st.muscle ? '<button type="button" data-hbd>' + L('حركتها في HBD', 'Its movement in HBD') + '</button>' : '')
        + '</div><div data-msg></div></div>';
      var p = host.querySelector('[data-p]'); if (p) p.onclick = function () { step--; show(); };
      var n = host.querySelector('[data-n]'); if (n) n.onclick = function () { step++; show(); };
      var hb = host.querySelector('[data-hbd]');
      if (hb) hb.onclick = function () { location.hash = '#/anatomy';
        setTimeout(function () { if (root.APEX_HBD) root.APEX_HBD.openForMuscle({ name: st.muscle }); }, 900); };
      var cb = host.querySelector('[data-cards]');
      if (cb) cb.onclick = function () { addLessonCards(lesson, host.querySelector('[data-msg]')); };
    }
    show();
    return lesson;
  }
  function addLessonCards(lesson, msg) {
    var deckName = 'تشريح · الطرف العلوي · ' + lesson.titleAr;
    Promise.all([idbAll('decks'), idbAll('cards')]).then(function (res) {
      var deck = res[0].filter(function (d) { return d && d.name === deckName; })[0];
      var ensure = deck ? Promise.resolve(deck)
        : idbPut('decks', { id: uid('deck'), name: deckName, parentId: null, created: Date.now() });
      return ensure.then(function (dk) {
        var mine = res[1].filter(function (c) { return c && c.deckId === dk.id; });
        var fresh = dedupeCards(mine, lessonCards(lesson, oi()));
        var now = Date.now();
        return Promise.all(fresh.map(function (c, i) {
          var id = uid('card');
          return idbPut('cards', { id: id, deckId: dk.id, noteId: 'note-' + id, guid: id.slice(-12),
            ord: 0, type: 'basic', fields: { front: esc(c.front), back: esc(c.back) },
            tags: c.tags, state: 'new', step: 0, due: now, interval: 0, ease: 2500,
            reps: 0, lapses: 0, created: now + i, updated: now });
        })).then(function () {
          if (msg) msg.innerHTML = '<p>✅ ' + L('أُضيفت ', 'Added ') + fresh.length
            + L(' بطاقة جديدة لحزمة «', ' new cards to deck “') + esc(deckName) + '»'
            + (fresh.length < lesson.muscles.length ? L(' — الباقي موجود أصلًا، بلا تكرار.', ' — the rest already existed, no duplicates.') : '.') + '</p>';
        });
      });
    }).catch(function () { if (msg) msg.textContent = L('تعذّرت الإضافة.', 'Could not add cards.'); });
  }

  /* ---- 8 exercises ---- */
  function secExercise(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('عضلة وتمرين حقيقي', 'Muscle ↔ real exercise') + '</b>'
      + '<p class="small">' + L('الربط من كينيسيولوجيا تمارين المقاومة القياسية (أسلوب ACSM: العضلة المحرّكة الأساسية لكل تمرين) — تعليمي، ليس وصفة تدريب أو علاج. أوقف عند الألم وراجع مختصًا عند الإصابة.', 'Standard resistance-training kinesiology (ACSM-style prime movers) — educational, not a training or treatment prescription. Stop with pain; see a professional if injured.') + '</p>'
      + EXERCISES.map(function (x, i) {
          return '<div class="aib2-item"><div class="aib2-row"><b>' + esc(x.ar) + '</b><span dir="ltr">' + esc(x.en) + '</span>'
            + '<span>' + L('المحرّكة: ', 'Prime mover: ') + '<span dir="ltr">' + esc(x.muscle) + '</span> · ' + esc(x.moveAr) + '</span>'
            + '<button type="button" data-ex="' + i + '">' + L('حركة HBD — وزن ثقيل', 'HBD movement — heavy load') + '</button></div>'
            + '<span class="small" dir="auto">' + esc(x.ref) + '</span></div>';
        }).join('')
      + '<p class="small">' + L('«وزن ثقيل» هنا محاكاة تعليمية: تفتح حركة العضلة في الحركة المتناسقة وتتخيل حملًا ثقيلًا بإيقاع بطيء (نزول ٣ ثوانٍ) — النواة نفسها لا تضيف وزنًا مرئيًا، فلا ندّعي غير ذلك.', '“Heavy load” is an educational simulation: it opens the muscle movement in Coordinated Movement; imagine a heavy load, slow tempo (3s lowering). The core adds no visible weight — we claim no more.') + '</p></div>';
    body.querySelectorAll('[data-ex]').forEach(function (b) {
      b.onclick = function () {
        var x = EXERCISES[+b.dataset.ex];
        location.hash = '#/anatomy';
        setTimeout(function () { if (root.APEX_HBD) root.APEX_HBD.openForMuscle({ name: x.muscle }); }, 900);
      };
    });
  }

  /* ---- 9 table mode ---- */
  function secTable(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('وضع طاولة التابلت', 'Tablet table mode') + '</b>'
      + '<p class="small">' + L('يفتح التشريح ملء الشاشة بتسمية كبيرة وبطاقة مختصرة أسفل الشاشة — مناسب للتابلت على الطاولة أثناء المذاكرة الجماعية. اضغط أي تركيب في النموذج ويظهر اسمه كبيرًا.', 'Opens anatomy full-screen with a large label and a compact card — for a tablet on the table. Tap any structure and its name shows large.') + '</p>'
      + '<button type="button" data-table>' + L('شغّل وضع الطاولة', 'Start table mode') + '</button></div>';
    body.querySelector('[data-table]').onclick = startTableMode;
  }
  function startTableMode() {
    location.hash = '#/anatomy';
    setTimeout(function () {
      var rootEl = document.querySelector('.an-studio-root') || document.querySelector('#view, #main, main') || document.body;
      document.body.classList.add('aib2-table');
      var old = document.getElementById('aib2-table-card'); if (old) old.remove();
      var card = document.createElement('div');
      card.className = 'aib2-table-card'; card.id = 'aib2-table-card';
      card.innerHTML = '<div class="aib2-table-name" data-name>' + L('اضغط تركيبًا في النموذج', 'Tap a structure') + '</div>'
        + '<div class="small" data-sub></div>'
        + '<div class="aib2-row"><button type="button" data-exit>' + L('خروج من وضع الطاولة', 'Exit table mode') + '</button></div>';
      rootEl.appendChild(card);
      if (rootEl.requestFullscreen) rootEl.requestFullscreen().catch(function () {});
      var timer = setInterval(function () {
        if (!card.isConnected) { clearInterval(timer); return; }
        var A = root.__anatomy;
        if (A && A.parts && A.sel >= 0 && A.parts[A.sel]) {
          var p = A.parts[A.sel];
          card.querySelector('[data-name]').textContent = (p.ar ? p.ar + ' · ' : '') + (p.en || p.name || '');
          card.querySelector('[data-sub]').textContent = p.side ? (p.side === 'right' ? 'يمين Right' : 'يسار Left') : '';
        }
      }, 400);
      card.querySelector('[data-exit]').onclick = function () {
        clearInterval(timer); card.remove(); document.body.classList.remove('aib2-table');
        if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      };
    }, 900);
  }

  /* ---- 10 mirror image (NOT AR) ---- */
  function secMirror(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('مرآة صورة', 'Image mirror') + '</b>'
      + '<p class="small">' + L('نموذج شبه شفاف فوق صورة تختارها من جهازك — الصورة تبقى محلية ولا تُرفع أبدًا. هذه محاذاة يدوية بالسحب والتكبير، ليست واقعًا معززًا ولا تتبعًا تلقائيًا.', 'A semi-transparent model over an image you pick from your device — the image stays local, never uploaded. Manual drag/scale alignment, not augmented reality and no automatic tracking.') + '</p>'
      + '<div class="aib2-row"><label>' + L('صورتك: ', 'Your image: ') + '<input type="file" accept="image/*" data-user></label>'
      + '<button type="button" data-snap>' + L('التقط النموذج الحالي من التشريح', 'Capture current model from anatomy') + '</button>'
      + '<label>' + L('شفافية النموذج ', 'Model opacity ') + '<input type="range" min="10" max="100" value="55" data-op></label>'
      + '<label>' + L('حجم النموذج ', 'Model size ') + '<input type="range" min="30" max="250" value="100" data-scale></label></div>'
      + '<div class="aib2-stage" data-stage><img data-bg alt="" style="inset:0;width:100%;height:100%;object-fit:contain">'
      + '<img data-model alt="" style="left:25%;top:5%;width:50%;opacity:.55;cursor:grab"></div>'
      + '<p class="small" data-msg>' + L('اسحب النموذج فوق صورتك وحاذِه بمنزلق الحجم والشفافية.', 'Drag the model over your image; align with size and opacity sliders.') + '</p></div>';
    var stage = body.querySelector('[data-stage]'), bg = body.querySelector('[data-bg]'),
      model = body.querySelector('[data-model]'), msg = body.querySelector('[data-msg]');
    body.querySelector('[data-user]').onchange = function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      if (bg.dataset.url) URL.revokeObjectURL(bg.dataset.url);
      bg.dataset.url = URL.createObjectURL(f); bg.src = bg.dataset.url;
      msg.textContent = L('صورتك محلية على جهازك فقط. الآن التقط النموذج أو اسحبه للمحاذاة.', 'Your image is local only. Now capture the model or drag to align.');
    };
    body.querySelector('[data-snap]').onclick = function () {
      var A = root.__anatomy;
      if (!A || !A.snapshot) { msg.textContent = L('افتح التشريح أولًا ثم ارجع والتقط النموذج — أو افتح «دفعة ٢» من شريط التشريح.', 'Open anatomy first, then capture the model.'); return; }
      Promise.resolve(A.snapshot()).then(function (s) {
        var blob = s && (s.blob || s);
        if (blob instanceof Blob) { model.src = URL.createObjectURL(blob); msg.textContent = L('النموذج فوق صورتك — اسحب وحاذِ.', 'Model over your image — drag to align.'); }
        else msg.textContent = L('تعذّرت لقطة النموذج.', 'Model snapshot failed.');
      }).catch(function () { msg.textContent = L('تعذّرت لقطة النموذج.', 'Model snapshot failed.'); });
    };
    body.querySelector('[data-op]').oninput = function (e) { model.style.opacity = e.target.value / 100; };
    body.querySelector('[data-scale]').oninput = function (e) { model.style.width = (e.target.value / 2) + '%'; };
    var drag = null;
    model.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX - model.offsetLeft, y: e.clientY - model.offsetTop };
      model.setPointerCapture(e.pointerId); e.preventDefault();
    });
    model.addEventListener('pointermove', function (e) {
      if (!drag) return;
      model.style.left = (e.clientX - drag.x) + 'px';
      model.style.top = (e.clientY - drag.y) + 'px';
    });
    model.addEventListener('pointerup', function () { drag = null; });
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var w = parseFloat(model.style.width) || 50;
      model.style.width = Math.max(10, Math.min(200, w + (e.deltaY < 0 ? 4 : -4))) + '%';
    }, { passive: false });
  }

  /* ---- 11 today session ---- */
  function secToday(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('جلسة اليوم الموحدة', 'Unified today session') + '</b><div data-t>…</div></div>';
    var host = body.querySelector('[data-t]');
    var today = new Date().toISOString().slice(0, 10);
    Promise.all([idbAll('cards'), idbAll('questions')]).then(function (res) {
      var now = Date.now();
      var due = res[0].filter(function (c) { return c && (c.state === 'new' || (c.due || 0) <= now); }).length;
      var weakest = GROUPS.map(function (g) { return { g: g, p: lsGet('apex-aib2-lesson-' + g.id, null) }; })
        .filter(function (x) { return !(x.p && x.p.done); })[0] || { g: GROUPS[0] };
      var saved = lsGet('apex-aib2-today', null);
      var plan = (saved && saved.date === today) ? saved.plan : todayPlan(due, res[1].length, weakest.g.ar);
      function draw() {
        lsSet('apex-aib2-today', { date: today, plan: plan });
        var done = plan.filter(function (s) { return s.done; }).length;
        host.innerHTML = '<p class="small">' + L('تقدم اليوم المحفوظ: ', 'Saved progress today: ') + done + '/' + plan.length + '</p>'
          + plan.map(function (s, i) {
              return '<div class="aib2-row"><span>' + (s.done ? '✅' : '⬜') + ' ' + esc(s.ar) + '</span>'
                + '<button type="button" data-go="' + i + '">' + L('ابدأ', 'Start') + '</button>'
                + '<button type="button" data-done="' + i + '">' + (s.done ? L('إلغاء الإنجاز', 'Undo') : L('أنجزتها', 'Mark done')) + '</button></div>';
            }).join('');
        host.querySelectorAll('[data-done]').forEach(function (b) {
          b.onclick = function () { plan[+b.dataset.done].done = !plan[+b.dataset.done].done; draw(); };
        });
        host.querySelectorAll('[data-go]').forEach(function (b) {
          b.onclick = function () {
            var s = plan[+b.dataset.go];
            if (s.id === 'lesson') { openSection('groups', body); return; }
            if (s.route) location.hash = s.route;
          };
        });
      }
      draw();
    });
  }

  /* ---- 12 lesions ---- */
  function secLesions(body) {
    var C = root.ApexAnatomyComplete;
    body.innerHTML = '<div class="aib2-item"><b>' + L('حالات مرضية أوفلاين — إصابات الأعصاب', 'Offline clinical cases — nerve lesions') + '</b>'
      + '<p class="small">' + L('اختر التركيب المصاب: يظهر العجز المتوقع وفحصه من بيانات LESIONS في APEX، وتُبرز العضلات التي يغذيها العصب، وزر يبرزه في النموذج إن كان محمّلًا. تعليمي — ليس تشخيصًا.', 'Pick the injured structure: expected deficit and test from APEX LESIONS data, supplied muscles listed, highlight in the model when loaded. Educational — not diagnosis.') + '</p>'
      + '<div class="aib2-row"><select data-nerve>' + NERVES.map(function (n) {
          return '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }).join('') + '</select>'
      + '<button type="button" data-show>' + L('اعرض الحالة', 'Show case') + '</button></div><div data-case></div></div>';
    body.querySelector('[data-show]').onclick = function () {
      var nerve = body.querySelector('[data-nerve]').value;
      var host = body.querySelector('[data-case]');
      var deficit = C && C.lesionFor ? C.lesionFor(nerve) : '';
      var test = C && C.clinicalTestFor ? C.clinicalTestFor(nerve) : '';
      var supplied = [];
      if (C && C.SUPPLY) Object.keys(C.SUPPLY).forEach(function (m) {
        if (String(C.SUPPLY[m][0]).toLowerCase().indexOf(nerve.replace(/ nerve$/i, '').toLowerCase()) >= 0) supplied.push(m);
      });
      host.innerHTML = '<div class="aib2-item"><b dir="ltr">' + esc(nerve) + '</b>'
        + '<p>' + L('العجز المتوقع: ', 'Expected deficit: ') + esc(deficit || L('غير موثق في LESIONS — لا نخترع.', 'Not documented in LESIONS — not invented.')) + '</p>'
        + (test ? '<p>' + esc(test) + '</p>' : '')
        + (supplied.length ? '<p class="small" dir="auto">' + L('عضلات موثقة التغذية بهذا العصب: ', 'Documented supplied muscles: ') + supplied.map(esc).join('، ') + '</p>' : '')
        + '<div class="aib2-row"><button type="button" data-hl>' + L('أبرز التركيب المصاب في النموذج', 'Highlight injured structure in model') + '</button></div>'
        + '<div data-msg></div></div>';
      host.querySelector('[data-hl]').onclick = function () {
        location.hash = '#/anatomy';
        setTimeout(function () {
          var A = root.__anatomy, msg = host.querySelector('[data-msg]');
          if (!A || !A.parts) { if (msg) msg.textContent = L('النموذج لسه بيتحمّل — افتح التشريح وجرّب تاني.', 'Model still loading.'); return; }
          var rootName = nerve.replace(/ nerve$/i, '').toLowerCase();
          var hits = A.parts.filter(function (p) { return String(p.en || '').toLowerCase().indexOf(rootName) >= 0; });
          if (hits.length && A.setHighlight) { A.setHighlight(hits.map(function (p) { return p.i; })); A.choose(hits[0].i, true); }
          else if (msg) msg.textContent = L('التركيب غير محمّل في حزم النموذج الحالية — الحالة أعلاه من البيانات، بلا إبراز مخترع.', 'Structure not in current model packs — case above is from data, no invented highlight.');
        }, 1200);
      };
    };
  }

  /* ---- 16 qbank sources ---- */
  function secQbank(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('مصدر كل سؤال في البنك', 'Source of every bank question') + '</b><div data-qb>…</div></div>';
    var host = body.querySelector('[data-qb]');
    Promise.all([idbAll('questions'), idbAll('documents'), idbAll('subjects')]).then(function (res) {
      var docs = {}, subs = {};
      res[1].forEach(function (d) { if (d) docs[d.id] = d; });
      res[2].forEach(function (s) { if (s) subs[s.id] = s; });
      var qs = res[0].filter(Boolean);
      var noExpl = qs.filter(function (q) { return !hasExplanation(q); }).length;
      var onlyNo = false;
      function draw() {
        var shown = onlyNo ? qs.filter(function (q) { return !hasExplanation(q); }) : qs;
        host.innerHTML = '<div class="aib2-row"><span>' + qs.length + L(' سؤالًا · ', ' questions · ') + noExpl
          + L(' بلا شرح', ' without explanation') + '</span>'
          + '<button type="button" data-filter>' + (onlyNo ? L('اعرض الكل', 'Show all') : L('اعرض بلا شرح فقط', 'Only no-explanation')) + '</button></div>'
          + (shown.length ? shown.slice(0, 100).map(function (q, i) {
              var src = sourceOfQuestion(q, docs, subs);
              return '<div class="aib2-item"><div dir="auto">' + esc(String(q.text || '').slice(0, 220)) + '</div>'
                + '<div class="aib2-row">'
                + (hasExplanation(q) ? '' : '<span class="aib2-badge">' + L('بلا شرح', 'No explanation') + '</span>')
                + '<button type="button" data-src="' + i + '">' + L('المصدر: ', 'Source: ') + esc(src.label) + '</button></div></div>';
            }).join('') : '<p>' + L('لا أسئلة مطابقة.', 'No matching questions.') + '</p>')
          + (shown.length > 100 ? '<p class="small">' + L('يعرض أول ١٠٠.', 'Showing first 100.') + '</p>' : '');
        host.querySelector('[data-filter]').onclick = function () { onlyNo = !onlyNo; draw(); };
        host.querySelectorAll('[data-src]').forEach(function (b) {
          b.onclick = function () {
            var q = shown[+b.dataset.src], src = sourceOfQuestion(q, docs, subs);
            if (src.kind === 'doc') location.hash = '#/library/doc/' + encodeURIComponent(src.docId) + (src.page ? '?page=' + src.page : '');
            else alert(src.label + (hasExplanation(q) ? '\n' + L('الشرح: ', 'Explanation: ') + q.explanation : '\n' + L('هذا السؤال بلا شرح.', 'This question has no explanation.')));
          };
        });
      }
      draw();
    });
  }

  /* ---- 17 playlists ---- */
  function secPlaylist(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('قوائم تشغيل موضوع', 'Topic playlists') + '</b>'
      + '<p class="small">' + L('اجمع ملفًا وحزمة بطاقات وامتحانًا وتشريحًا بترتيبك، وشغّلها بزر التالي. محفوظة على جهازك أوفلاين.', 'Combine a file, a deck, an exam and anatomy in your order; play with Next. Saved on-device, offline.') + '</p>'
      + '<div data-pl>…</div></div>';
    var host = body.querySelector('[data-pl]');
    Promise.all([idbAll('documents'), idbAll('decks'), idbAll('exams')]).then(function (res) {
      var lists = lsGet('apex-aib2-playlists', []);
      var draft = [];
      function options(kind, rows, label) {
        return '<select data-add="' + kind + '"><option value="">' + label + '</option>'
          + rows.filter(Boolean).slice(0, 200).map(function (r) {
              return '<option value="' + esc(r.id) + '">' + esc(r.name || r.title || r.id) + '</option>'; }).join('') + '</select>';
      }
      function draw() {
        host.innerHTML = '<div class="aib2-row"><input data-name placeholder="' + L('اسم الموضوع', 'Topic name') + '">'
          + options('doc', res[0], L('＋ ملف', '+ file')) + options('deck', res[1], L('＋ حزمة', '+ deck'))
          + options('exam', res[2], L('＋ امتحان', '+ exam'))
          + '<button type="button" data-add-anatomy>' + L('＋ تشريح', '+ anatomy') + '</button>'
          + '<button type="button" data-save>' + L('احفظ القائمة', 'Save playlist') + '</button></div>'
          + '<div class="small">' + L('المسودة بالترتيب: ', 'Draft in order: ')
          + (draft.length ? draft.map(function (d, i) { return (i + 1) + ') ' + esc(d.label); }).join(' · ') : L('فارغة', 'empty')) + '</div>'
          + lists.map(function (pl, li) {
              var st = lsGet('apex-aib2-pl-state-' + pl.id, { idx: 0 });
              return '<div class="aib2-item"><b>' + esc(pl.name) + '</b> (' + pl.items.length + ') '
                + '<span class="small">' + L('عند العنصر ', 'at item ') + Math.min(st.idx + 1, pl.items.length) + '/' + pl.items.length + '</span>'
                + '<div class="small">' + pl.items.map(function (d, i) { return (i + 1) + ') ' + esc(d.label); }).join(' · ') + '</div>'
                + '<div class="aib2-row"><button type="button" data-play="' + li + '">' + L('تشغيل الحالي', 'Play current') + '</button>'
                + '<button type="button" data-next="' + li + '">' + L('التالي', 'Next') + '</button>'
                + '<button type="button" data-del="' + li + '">' + L('حذف', 'Delete') + '</button></div></div>';
            }).join('');
        host.querySelectorAll('[data-add]').forEach(function (sel) {
          sel.onchange = function () {
            if (!sel.value) return;
            draft.push({ kind: sel.dataset.add, id: sel.value,
              label: sel.options[sel.selectedIndex].textContent });
            draw();
          };
        });
        host.querySelector('[data-add-anatomy]').onclick = function () {
          draft.push({ kind: 'anatomy', id: 'anatomy', label: L('التشريح', 'Anatomy') }); draw();
        };
        host.querySelector('[data-save]').onclick = function () {
          var name = host.querySelector('[data-name]').value.trim();
          if (!name || !draft.length) { alert(L('سمِّ الموضوع وأضف عنصرًا واحدًا على الأقل.', 'Name the topic and add at least one item.')); return; }
          lists.push({ id: uid('pl'), name: name, items: draft.slice() });
          draft = []; lsSet('apex-aib2-playlists', lists); draw();
        };
        host.querySelectorAll('[data-play]').forEach(function (b) {
          b.onclick = function () {
            var pl = lists[+b.dataset.play], st = lsGet('apex-aib2-pl-state-' + pl.id, { idx: 0 });
            location.hash = itemRoute(pl.items[Math.min(st.idx, pl.items.length - 1)]);
          };
        });
        host.querySelectorAll('[data-next]').forEach(function (b) {
          b.onclick = function () {
            var pl = lists[+b.dataset.next], st = lsGet('apex-aib2-pl-state-' + pl.id, { idx: 0 });
            var nx = playlistNext(pl.items, st.idx);
            lsSet('apex-aib2-pl-state-' + pl.id, { idx: nx.idx });
            if (nx.done) { alert(L('خلصت القائمة — أحسنت.', 'Playlist finished.')); draw(); }
            else location.hash = itemRoute(nx.item);
          };
        });
        host.querySelectorAll('[data-del]').forEach(function (b) {
          b.onclick = function () { lists.splice(+b.dataset.del, 1); lsSet('apex-aib2-playlists', lists); draw(); };
        });
      }
      draw();
    });
  }

  /* ---- 18 teacher local (lazy) ---- */
  var teacherPromise = null;
  function loadTeacher() {
    if (root.ApexTeacherLocal) return Promise.resolve(root.ApexTeacherLocal);
    if (teacherPromise) return teacherPromise;
    teacherPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var build = (document.querySelector('meta[name=apex-build]') || {}).content || '10';
      s.src = 'apex-teacher-local.js?v=' + build; /* precached: offline after update */
      s.onload = function () { resolve(root.ApexTeacherLocal); };
      s.onerror = function () { teacherPromise = null; reject(new Error('teacher load')); };
      document.head.appendChild(s);
    });
    return teacherPromise;
  }
  function secTeacher(body) {
    body.innerHTML = '<div class="aib2-item"><b>' + L('اشرح بكلماتك — معلم محلي أوفلاين', 'Explain in your words — local offline teacher') + '</b>'
      + '<p class="small">' + L('المحرك المحلي بيتحمّل كسولًا عند أول ضغطة بس (من الكاش، بلا نت ولا مفاتيح). اختر مجموعة، اكتب شرحك، وحيقارنه بالنقاط المرجعية من بيانات العضلات؛ الناقص يتحول لبطاقات بضغطة.', 'The local engine lazy-loads on first press (from cache, no network/keys). Pick a group, write your explanation; missing points become cards in one tap.') + '</p>'
      + '<div class="aib2-row"><select data-g>' + GROUPS.map(function (g) {
          return '<option value="' + g.id + '">' + esc(g.ar) + '</option>'; }).join('') + '</select></div>'
      + '<textarea data-answer rows="5" style="width:100%" placeholder="' + L('اشرح المجموعة بكلماتك: العضلات وأعمالها…', 'Explain the group in your words…') + '"></textarea>'
      + '<div class="aib2-row"><button type="button" data-check>' + L('قيّم شرحي', 'Score my explanation') + '</button></div>'
      + '<div data-out></div></div>';
    body.querySelector('[data-check]').onclick = function () {
      var out = body.querySelector('[data-out]');
      out.textContent = L('بنحمّل المعلم المحلي من الكاش…', 'Loading local teacher from cache…');
      loadTeacher().then(function (T) {
        var group = GROUPS.filter(function (g) { return g.id === body.querySelector('[data-g]').value; })[0];
        var lesson = groupLesson(group, oi());
        var points = lesson.muscles.map(function (m) { return m + ' ' + ((oi()[m] || {}).aAr || ''); });
        var r = T.teachBackScore(body.querySelector('[data-answer]').value, points);
        if (!r.ok) { out.textContent = r.reason; return; }
        out.innerHTML = '<p><b>' + L('تغطية النقاط: ', 'Point coverage: ') + Math.round(r.ratio * 100) + '%</b> — ' + esc(r.feedback) + '</p>'
          + (r.missing.length ? '<p class="small">' + L('نقاط ناقصة: ', 'Missing: ') + r.missing.map(esc).join(' · ') + '</p>'
              + '<button type="button" data-missing-cards>' + L('حوّل الناقص لبطاقات', 'Turn missing into cards') + '</button><div data-msg></div>' : '');
        var mb = out.querySelector('[data-missing-cards]');
        if (mb) mb.onclick = function () {
          var missingMuscles = lesson.muscles.filter(function (m) {
            return r.missing.some(function (p) { return p.indexOf(m) === 0; });
          });
          addLessonCards({ id: lesson.id, titleAr: lesson.titleAr, muscles: missingMuscles },
            out.querySelector('[data-msg]'));
        };
      }).catch(function () { out.textContent = L('تعذّر تحميل المعلم المحلي من الكاش.', 'Local teacher failed to load from cache.'); });
    };
  }

  /* ---- 20 calculators ---- */
  function secCalc(body) {
    var warn = '<p class="small">⚠️ ' + L('حاسبات تعليمية للمذاكرة فقط — ليست تشخيصًا ولا قرار علاج. راجع مرجعك والمختص في الحالات الحقيقية.', 'Educational calculators for study only — not diagnosis or treatment decisions.') + '</p>';
    body.innerHTML = '<div class="aib2-item"><b>' + L('شاشة الحاسبات الطبية', 'Medical calculators') + '</b>' + warn
      + '<div class="aib2-row"><button type="button" data-blood>' + L('🩸 مكونات الدم والتوافق', 'Blood components') + '</button>'
      + '<button type="button" data-abg>' + L('🧪 غازات الدم ABG', 'ABG interpreter') + '</button></div>'
      + '<div class="aib2-item"><b>eGFR — CKD-EPI 2021</b>'
      + '<p class="small">' + L('المعادلة: 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1.200 × 0.9938^العمر (×1.012 للأنثى)؛ κ=0.7 أنثى/0.9 ذكر، α=−0.241/−0.302. تُستخدم لتقدير وظيفة الكلى وتصنيف CKD من الكرياتينين — بلا عامل عرق في نسخة 2021.', 'CKD-EPI 2021 without race; estimates GFR from creatinine for CKD staging.') + '</p>'
      + '<div class="aib2-row"><label>Scr mg/dL <input type="number" step="0.01" data-scr></label>'
      + '<label>' + L('العمر', 'Age') + ' <input type="number" data-age></label>'
      + '<label><input type="checkbox" data-female> ' + L('أنثى', 'Female') + '</label>'
      + '<button type="button" data-egfr>' + L('احسب', 'Calculate') + '</button><b data-egfr-out></b></div></div>'
      + '<div class="aib2-item"><b>BMI — ' + L('مؤشر كتلة الجسم', 'Body mass index') + '</b>'
      + '<p class="small">' + L('المعادلة: الوزن كجم ÷ (الطول بالمتر)². يُستخدم لفرز فئات الوزن عند البالغين — لا يميّز العضلات من الدهون.', 'kg/m²; adult weight-category screening; does not separate muscle from fat.') + '</p>'
      + '<div class="aib2-row"><label>' + L('الوزن كجم', 'kg') + ' <input type="number" step="0.1" data-w></label>'
      + '<label>' + L('الطول سم', 'cm') + ' <input type="number" data-h></label>'
      + '<button type="button" data-bmi>' + L('احسب', 'Calculate') + '</button><b data-bmi-out></b></div></div>'
      + '<div class="aib2-item"><b>MAP — ' + L('متوسط الضغط الشرياني', 'Mean arterial pressure') + '</b>'
      + '<p class="small">' + L('المعادلة: الانبساطي + (الانقباضي − الانبساطي) ÷ ٣. يُستخدم لتقدير ضغط تروية الأعضاء؛ قيمة ≥٦٥ تُذكر غالبًا كهدف تروية في سياقات العناية — تعليمي فقط.', 'DBP + (SBP−DBP)/3; estimates organ perfusion pressure.') + '</p>'
      + '<div class="aib2-row"><label>SBP <input type="number" data-sbp></label>'
      + '<label>DBP <input type="number" data-dbp></label>'
      + '<button type="button" data-map>' + L('احسب', 'Calculate') + '</button><b data-map-out></b></div></div>'
      + warn + '</div>';
    var num = function (sel) { return parseFloat(body.querySelector(sel).value); };
    body.querySelector('[data-blood]').onclick = function () {
      if (root.__apexV5237 && root.__apexV5237.bloodCalc) root.__apexV5237.bloodCalc();
      else alert(L('حاسبة الدم بتتحمّل مع التشريح — افتح التشريح مرة ثم ارجع.', 'Blood calculator loads with anatomy.'));
    };
    body.querySelector('[data-abg]').onclick = function () {
      if (root.__apexV5237 && root.__apexV5237.labABG) root.__apexV5237.labABG();
      else alert(L('مختبر ABG بيتحمّل مع التشريح — افتح التشريح مرة ثم ارجع.', 'ABG lab loads with anatomy.'));
    };
    body.querySelector('[data-egfr]').onclick = function () {
      var r = egfr2021(num('[data-scr]'), num('[data-age]'), body.querySelector('[data-female]').checked);
      body.querySelector('[data-egfr-out]').textContent = r ? r.value + ' ' + r.unit : L('أدخل قيمًا صحيحة', 'Enter valid values');
    };
    body.querySelector('[data-bmi]').onclick = function () {
      var r = bmi(num('[data-w]'), num('[data-h]'));
      body.querySelector('[data-bmi-out]').textContent = r ? r.value + ' — ' + r.categoryAr : L('أدخل قيمًا صحيحة', 'Enter valid values');
    };
    body.querySelector('[data-map]').onclick = function () {
      var r = mapCalc(num('[data-sbp]'), num('[data-dbp]'));
      body.querySelector('[data-map-out]').textContent = r ? r.value + ' mmHg' : L('أدخل قيمًا صحيحة (الانقباضي أكبر من الانبساطي)', 'Enter valid values');
    };
  }

  /* ---- mounting: hub in-flow + anatomy/HBD in-flow buttons ---- */
  function scan() {
    var hash = location.hash || '#/home';
    if (/^#\/(home|today|flashcards|exams)?(\/|$|\?)/.test(hash) || hash === '#/' || hash === '') {
      mountHub(document.querySelector('#view, #main, main'));
    }
    var top = document.querySelector('.an-top');
    if (top && !top.querySelector('[data-aib2-anatomy]')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'hbd-btn'; b.dataset.aib2Anatomy = '1';
      b.textContent = L('دفعة ٢', 'Batch 2');
      b.setAttribute('aria-label', L('أدوات دفعة أفكار ٢: اختبار محركة ومضادة، مرآة صورة، طاولة، حالات', 'Batch 2 tools'));
      b.onclick = function () {
        var host = document.querySelector('.an-studio-root') || document.body;
        var old = document.getElementById('aib2-anatomy-panel');
        if (old) { old.remove(); return; }
        var panel = document.createElement('section');
        panel.className = 'aib2'; panel.id = 'aib2-anatomy-panel';
        panel.style.cssText = 'position:absolute;inset-inline:8px;top:56px;z-index:94;max-height:82%;overflow:auto;background:var(--surface,#fff)';
        host.appendChild(panel);
        mountHub(panel);
      };
      top.appendChild(b);
    }
    var hbdHead = document.querySelector('#apex-hbd-panel .hbd-head');
    if (hbdHead && !hbdHead.querySelector('[data-aib2-quiz]')) {
      var qb = document.createElement('button');
      qb.type = 'button'; qb.className = 'hbd-btn'; qb.dataset.aib2Quiz = '1';
      qb.textContent = L('اختبار محرّكة/مضادة', 'Mover/antagonist quiz');
      qb.onclick = function () {
        var panel = document.getElementById('apex-hbd-panel');
        var old = panel.querySelector('.aib2-hbd-quiz');
        if (old) { old.remove(); return; }
        var sheet = document.createElement('section');
        sheet.className = 'aib2 aib2-hbd-quiz';
        sheet.style.cssText = 'position:absolute;inset-inline:8px;top:56px;z-index:96;max-height:85%;overflow:auto;background:#241c3d;color:#f2eef8';
        panel.appendChild(sheet);
        secQuiz(sheet);
      };
      hbdHead.insertBefore(qb, hbdHead.lastChild);
    }
  }
  var scheduled = false;
  function schedule() { if (!scheduled) { scheduled = true; setTimeout(function () { scheduled = false; scan(); }, 250); } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', schedule);
  schedule();
  root.__apexIdeasBatch2 = { openSection: openSection, runGroupLesson: runGroupLesson,
    startTableMode: startTableMode, loadTeacher: loadTeacher };
})(typeof window !== 'undefined' ? window : globalThis);
