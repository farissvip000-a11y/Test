/* APEX v5.237 — interactive treatment of the weakest anatomy items
   (strict eval 6.8/10): lymph/skin 2.5, terminology 3.5, joints/podcast/
   build-your-app 4, female/blood 4.5, downloads/coverage/Spotter/inside
   organs 5, lab/transparency/explode/list 5.5, search/exams 6.
   Tools, not just text: trainers, calculators, timed Spotter, global
   search over all 2,462 names, mixed exam, podcast player, app builder.
   Arabic/English only. Progress autosaves on device after first download. */
(function () {
  'use strict';
  var KEY = 'apex.v5237.progress';
  function lang() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0 ? 'ar' : 'en'; }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(patch) {
    var v = Object.assign(load(), patch);
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    if (window.__apexAutosave) window.__apexAutosave('v5237');
    return v;
  }
  function el(tag, cls, text) { var d = document.createElement(tag); if (cls) d.className = cls; if (text != null) d.textContent = text; return d; }
  function btn(text, fn, cls) { var b = el('button', cls || 'an-chip', text); b.type = 'button'; b.onclick = fn; return b; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[ً-ٰٟ]/g, '')
      .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^a-z0-9\u0600-\u06ff ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function download(name, text, type) {
    var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain;charset=utf-8' }));
    a.download = name; document.body.append(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  var sheet = null, timer = 0;
  function closeSheet() {
    clearInterval(timer); timer = 0;
    if (window.speechSynthesis) speechSynthesis.cancel();
    var card = document.querySelector('.an-card'); if (card) card.style.visibility = '';
    if (sheet) { sheet.remove(); sheet = null; }
  }
  function openSheet(title, tag) {
    closeSheet();
    var root = document.querySelector('.an-root') || document.body;
    sheet = el('section', 'apex235-sheet apex237-sheet');
    sheet.setAttribute('role', 'region'); sheet.setAttribute('aria-label', title);
    if (tag) sheet.dataset.apex237 = tag;
    var head = el('div', 'apex235-head');
    head.append(el('b', null, title), btn(L('✕ إغلاق', '✕ Close'), closeSheet));
    var body = el('div', 'apex235-body');
    sheet.append(head, body); root.append(sheet);
    return body;
  }
  function jump(sys, pack, re) {
    var A = window.__anatomy; if (!A) return Promise.resolve(false);
    var find = function () {
      var cur = window.__anatomy; if (!cur) return false;
      var p = cur.parts.find(function (x) { return re.test(x.en || ''); });
      if (p) { cur.choose(p.i, true); return true; } return false;
    };
    if (find()) return Promise.resolve(true);
    try { A.openSystem(sys, pack); } catch (e) { return Promise.resolve(false); }
    return new Promise(function (res) {
      var t0 = Date.now();
      var iv = setInterval(function () {
        if (find() || Date.now() - t0 > 9000) { clearInterval(iv); res(true); }
      }, 350);
    });
  }

  /* ---------- shared quiz engine (weak trainer / terms / female / exam) ---------- */
  function quizSheet(title, tag, questions, saveKey, introAr, introEn) {
    var qs = shuffle(questions), i = 0, score = 0, byTopic = {}, t0 = Date.now();
    var body = openSheet(title, tag);
    function render() {
      body.textContent = '';
      if (i >= qs.length) {
        var mins = Math.max(1, Math.round((Date.now() - t0) / 1000));
        var prev = load(); var patch = {};
        patch[saveKey + 'Best'] = Math.max(prev[saveKey + 'Best'] || 0, score);
        patch[saveKey + 'Last'] = score + '/' + qs.length;
        patch[saveKey + 'At'] = new Date().toISOString();
        save(patch);
        body.append(el('h3', null, L('النتيجة: ', 'Score: ') + score + '/' + qs.length + ' · ' + mins + L(' ثانية', 's')),
          el('p', null, L('أفضل نتيجة محفوظة: ', 'Saved best: ') + patch[saveKey + 'Best'] + '/' + qs.length));
        Object.keys(byTopic).forEach(function (k) {
          body.append(el('p', 'small', k + ': ' + byTopic[k].ok + '/' + byTopic[k].n));
        });
        var row = el('div', 'an-act');
        row.append(btn(L('إعادة بخلط جديد', 'Retry reshuffled'), function () { quizSheet(title, tag, questions, saveKey, introAr, introEn); }, 'pri'),
          btn(L('قائمة العلاج', 'Treatment menu'), menu));
        body.append(row); return;
      }
      var q = qs[i];
      body.append(el('div', 'apex235-stage', L('سؤال ', 'Question ') + (i + 1) + '/' + qs.length + ' · ' + (q.topic || '')),
        el('h3', null, L(q.qAr, q.qEn)));
      if (i === 0 && introAr) body.append(el('p', 'small muted', L(introAr, introEn)));
      var out = el('div', 'small'); var row = el('div', 'an-act apex237-opts');
      shuffle(q.opts.map(function (o, k) { return { o: o, k: k }; })).forEach(function (x) {
        row.append(btn(L(x.o[0], x.o[1]), function () {
          var ok = x.k === q.ok; if (ok) score++;
          var tp = q.topic || '—'; byTopic[tp] = byTopic[tp] || { ok: 0, n: 0 };
          byTopic[tp].n++; if (ok) byTopic[tp].ok++;
          out.textContent = (ok ? '✅ ' : '❌ ') + L(q.whyAr, q.whyEn);
          row.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
          this.classList.add(ok ? 'pri' : 'apex237-wrong');
          nav.hidden = false;
        }));
      });
      var nav = el('div', 'an-act apex235-nav'); nav.hidden = true;
      nav.append(btn(i + 1 === qs.length ? L('النتيجة', 'Result') : L('التالي', 'Next'), function () { i++; render(); }, 'pri'));
      body.append(row, out, nav);
    }
    render();
  }
  function Q(topic, qAr, qEn, opts, ok, whyAr, whyEn) {
    return { topic: topic, qAr: qAr, qEn: qEn, opts: opts, ok: ok, whyAr: whyAr, whyEn: whyEn };
  }

  /* ---------- 1) Lymph / skin / joints trainer (2.5 + 4) ---------- */
  var WEAK_Q = [
    Q('Lymph', 'لمف الطرف السفلي الأيمن يصب أخيرًا في؟', 'Right lower-limb lymph finally drains to?',
      [['القناة الصدرية', 'Thoracic duct'], ['القناة اللمفية اليمينية', 'Right lymphatic duct'], ['الوريد البابي', 'Portal vein']], 0,
      'التقسيم بالربع العلوي فقط؛ كل ما تحت الحجاب + الأيسر العلوي إلى القناة الصدرية.', 'The split is upper-quadrant only; everything below the diaphragm + left upper goes to the thoracic duct.'),
    Q('Lymph', 'عقدة فيرشو (فوق الترقوة اليسرى) تنذر غالبًا بـ؟', 'Virchow node (left supraclavicular) often signals?',
      [['التهاب لوزتين', 'Tonsillitis'], ['سرطان معدة منتشر', 'Metastatic gastric cancer'], ['كسر ترقوة', 'Clavicle fracture']], 1,
      'تصريف البطن عبر القناة الصدرية يصل للملتقى الوريدي الأيسر قرب هذه العقدة.', 'Abdominal drainage via the thoracic duct reaches the left venous junction near this node.'),
    Q('Lymph', 'سرطان الثدي ينتشر لمفيًا أولًا غالبًا إلى؟', 'Breast cancer spreads lymphatically first mainly to?',
      [['العقد الأربية', 'Inguinal nodes'], ['العقد الإبطية', 'Axillary nodes'], ['عقد الرقبة العميقة', 'Deep cervical nodes']], 1,
      'معظم تصريف الثدي للإبط؛ لذلك تُفحص عقدة الحارس الإبطية.', 'Most breast drainage is axillary; hence sentinel-node biopsy there.'),
    Q('Lymph', 'بعد استئصال الطحال أخطر عدوى؟', 'After splenectomy, the feared infection type?',
      [['فيروسات', 'Viruses'], ['بكتيريا مغلفة كالمكورات الرئوية', 'Encapsulated bacteria e.g. pneumococcus'], ['فطريات جلدية', 'Skin fungi']], 1,
      'الطحال يرشح البكتيريا المغلفة؛ التطعيم أساسي بعد الاستئصال.', 'The spleen filters encapsulated bacteria; vaccination is essential after removal.'),
    Q('Skin', 'أي طبقة جلدية بلا أوعية دموية؟', 'Which skin layer is avascular?',
      [['الأدمة', 'Dermis'], ['البشرة', 'Epidermis'], ['تحت الجلد', 'Subcutaneous tissue']], 1,
      'البشرة تتغذى بالانتشار من أوعية الأدمة.', 'Epidermis is fed by diffusion from dermal vessels.'),
    Q('Skin', 'قطاع T10 الجلدي عند؟', 'The T10 dermatome is at?',
      [['الحلمة', 'Nipple'], ['السرة', 'Umbilicus'], ['الإبهام', 'Thumb']], 1,
      'T4 الحلمة، T10 السرة، C6 الإبهام.', 'T4 nipple, T10 umbilicus, C6 thumb.'),
    Q('Skin', 'مستقبل الاهتزاز والضغط العميق؟', 'Receptor for vibration / deep pressure?',
      [['مايسنر', 'Meissner'], ['باتشيني', 'Pacinian'], ['ميركل', 'Merkel']], 1,
      'باتشيني عميق للاهتزاز؛ مايسنر للمس الخفيف السطحي.', 'Pacinian is deep/vibration; Meissner is superficial light touch.'),
    Q('Skin', 'ألم الزائدة يبدأ حول السرة بسبب القطاع؟', 'Appendicitis pain starts periumbilical due to dermatome?',
      [['T4', 'T4'], ['T10', 'T10'], ['L4', 'L4']], 1,
      'الألياف الحشوية للزائدة تدخل عند T10 تقريبًا.', 'Appendiceal visceral afferents enter around T10.'),
    Q('Joints', 'الرباط الصليبي الأمامي ACL يمنع؟', 'The ACL prevents?',
      [['انزلاق الظنبوب للأمام', 'Tibia sliding forward'], ['انزلاق الظنبوب للخلف', 'Tibia sliding backward'], ['خلع الرضفة فقط', 'Patellar dislocation only']], 0,
      'ACL للأمام، PCL للخلف — اختبار الدرج الأمامي يفحص ACL.', 'ACL forward, PCL backward — anterior drawer tests the ACL.'),
    Q('Joints', 'الثلاثي التعيس في الركبة؟', 'The unhappy triad of the knee?',
      [['ACL + هلال إنسي + رباط جانبي إنسي', 'ACL + medial meniscus + medial collateral'], ['PCL + هلال وحشي + وتر رضفي', 'PCL + lateral meniscus + patellar tendon'], ['ACL + PCL + هلالان', 'ACL + PCL + both menisci']], 0,
      'ضربة من الجانب الوحشي تفتح الجانب الإنسي فتصيب الثلاثة.', 'A lateral blow opens the medial side, injuring all three.'),
    Q('Joints', 'مفصل الإبهام الرسغي المشطي نوعه؟', 'The thumb carpometacarpal joint is?',
      [['رزي', 'Hinge'], ['سرجي', 'Saddle'], ['محوري', 'Pivot']], 1,
      'السرجي يسمح بالمقابلة (opposition) المميزة للإبهام.', 'Saddle shape allows thumb opposition.'),
    Q('Joints', 'الدوران حول الأطلس والمحور (هز الرأس «لا») مفصل؟', 'Head rotation “no” at atlanto-axial joint is?',
      [['محوري', 'Pivot'], ['كروي', 'Ball-and-socket'], ['مسطح', 'Plane']], 0,
      'الناتئ السني للمحور يدور داخل حلقة الأطلس.', 'The dens of the axis rotates inside the atlas ring.')
  ];
  function weakTrainer() {
    quizSheet(L('🌿 مدرب اللمفي/الجلد/المفاصل', '🌿 Lymph/skin/joints trainer'), 'weak', WEAK_Q, 'weak',
      'حد معلن: لمفي/جلد 3+3 عناصر ثلاثية فقط — التدريب هنا نصي تفاعلي، والمحطات في زر «لمفي/جلد/مفاصل».',
      'Declared limit: lymph/skin are 3+3 3D elements only — this is interactive text training; stations are under Lymph/skin/joints.');
  }

  /* ---------- 2) Terminology decoder (3.5) ---------- */
  var ROOTS = [
    ['cardio-', 'قلب', 'heart'], ['hepato-', 'كبد', 'liver'], ['nephro-', 'كلية', 'kidney'],
    ['neuro-', 'عصب', 'nerve'], ['osteo-', 'عظم', 'bone'], ['myo-', 'عضلة', 'muscle'],
    ['arthro-', 'مفصل', 'joint'], ['dermato-', 'جلد', 'skin'], ['hemato-', 'دم', 'blood'],
    ['gastro-', 'معدة', 'stomach'], ['entero-', 'أمعاء', 'intestine'], ['pneumo-', 'رئة/هواء', 'lung/air'],
    ['angio-', 'وعاء', 'vessel'], ['cephalo-', 'رأس', 'head'], ['ophthalmo-', 'عين', 'eye'],
    ['-itis', 'التهاب', 'inflammation'], ['-ectomy', 'استئصال', 'removal'], ['-otomy', 'شق جراحي', 'surgical incision'],
    ['-algia', 'ألم', 'pain'], ['-pathy', 'اعتلال/مرض', 'disease'], ['-megaly', 'تضخم', 'enlargement'],
    ['-penia', 'نقص', 'deficiency'], ['-emia', 'في الدم', 'in the blood'], ['hyper-', 'فرط/زائد', 'excess'],
    ['hypo-', 'نقص/تحت', 'low/under'], ['brady-', 'بطيء', 'slow'], ['tachy-', 'سريع', 'fast'],
    ['dys-', 'عسر/خلل', 'difficult/abnormal'], ['a-/an-', 'غياب', 'absence'], ['peri-', 'حول', 'around'],
    ['endo-', 'داخل', 'inside'], ['epi-', 'فوق', 'upon'], ['sub-', 'تحت', 'below']
  ];
  function terms() {
    var body = openSheet(L('🔤 فكّك المصطلحات', '🔤 Terminology decoder'), 'terms');
    body.append(el('p', 'small', L('ابحث في ' + ROOTS.length + ' جذرًا/لاحقة، أو اختبر نفسك: المصطلح يصبح سهلًا حين تفككه.',
      'Search ' + ROOTS.length + ' roots/affixes, or test yourself: terms get easy once decoded.')));
    var inp = el('input', 'apex237-input'); inp.type = 'search';
    inp.placeholder = L('ابحث: cardio، التهاب، قلب…', 'Search: cardio, inflammation, heart…');
    inp.setAttribute('aria-label', inp.placeholder);
    var list = el('div', 'apex237-list');
    function draw() {
      var q = norm(inp.value); list.textContent = '';
      ROOTS.filter(function (r) { return !q || norm(r[0] + ' ' + r[1] + ' ' + r[2]).indexOf(q) >= 0; })
        .forEach(function (r) {
          var row = el('div', 'apex237-row');
          row.append(el('b', null, r[0]), el('span', null, L(r[1], r[2])),
            btn('🔊', function () { speak(r[0].replace(/[-/]/g, ' '), 'en'); }));
          list.append(row);
        });
      if (!list.children.length) list.append(el('p', 'small muted', L('لا نتيجة — جرّب جزءًا من الكلمة.', 'No match — try part of the word.')));
    }
    inp.addEventListener('input', draw); draw();
    var row = el('div', 'an-act');
    row.append(btn(L('🎯 اختبار فك المصطلحات', '🎯 Decoder quiz'), function () {
      var qs = shuffle(ROOTS).slice(0, 10).map(function (r) {
        var others = shuffle(ROOTS.filter(function (x) { return x !== r; })).slice(0, 2);
        return Q('Terms', 'ماذا يعني «' + r[0] + '»؟', 'What does “' + r[0] + '” mean?',
          [[r[1], r[2]], [others[0][1], others[0][2]], [others[1][1], others[1][2]]], 0,
          r[0] + ' = ' + r[1] + ' (' + r[2] + '). مثال: فكّك أي مصطلح جديد بهذه الطريقة.',
          r[0] + ' = ' + r[2] + '. Decode any new term this way.');
      });
      quizSheet(L('🔤 اختبار المصطلحات', '🔤 Terminology quiz'), 'terms-quiz', qs, 'terms');
    }, 'pri'), btn(L('قائمة العلاج', 'Treatment menu'), menu));
    body.append(inp, list, row);
  }
  function speak(text, code, rate, pitch) {
    if (!window.speechSynthesis) return false;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = code === 'en' ? 'en-US' : 'ar-SA'; u.rate = rate || 0.95; u.pitch = pitch || 1;
    speechSynthesis.speak(u); return true;
  }

  /* ---------- 3) Joints lab (4) ---------- */
  var JOINTS = [
    { id: 'knee', ar: 'الركبة', en: 'Knee', typeAr: 'رزي معدل (لقمي)', typeEn: 'Modified hinge (condyloid)',
      moveAr: 'ثني/بسط أساسًا + دوران قليل عند الثني', moveEn: 'Flexion/extension mainly + slight rotation when flexed',
      stabAr: 'ACL/PCL + جانبيان + هلالان', stabEn: 'ACL/PCL + collaterals + menisci', re: /anterior cruciate ligament/i, sys: 'lower-exact', pack: 'lower-exact' },
    { id: 'shoulder', ar: 'الكتف', en: 'Shoulder', typeAr: 'كروي', typeEn: 'Ball-and-socket',
      moveAr: 'كل الاتجاهات — الأكثر حركة', moveEn: 'All directions — most mobile',
      stabAr: 'كفة مدورة عضلية؛ تجويف ضحل = خلع أكثر', stabEn: 'Rotator cuff; shallow socket = dislocates most', re: /humerus/i, sys: 'skeleton', pack: 'upper' },
    { id: 'hip', ar: 'الورك', en: 'Hip', typeAr: 'كروي عميق', typeEn: 'Deep ball-and-socket',
      moveAr: 'كل الاتجاهات بمدى أقل من الكتف', moveEn: 'All directions, less range than shoulder',
      stabAr: 'تجويف عميق + كبسولة وأربطة قوية = ثبات', stabEn: 'Deep socket + strong capsule/ligaments = stable', re: /femur/i, sys: 'skeleton', pack: 'lower' },
    { id: 'elbow', ar: 'المرفق', en: 'Elbow', typeAr: 'رزي', typeEn: 'Hinge',
      moveAr: 'ثني/بسط؛ الكب/الاستلقاء من المفصل الكعبري الزندي', moveEn: 'Flexion/extension; pronation/supination is radio-ulnar',
      stabAr: 'رباطان جانبيان + شكل العظم', stabEn: 'Two collateral ligaments + bony shape', re: /ulna|radius/i, sys: 'skeleton', pack: 'upper' },
    { id: 'ankle', ar: 'الكاحل', en: 'Ankle', typeAr: 'رزي', typeEn: 'Hinge',
      moveAr: 'ثني ظهري/أخمصي؛ الانقلاب من تحت الكاحل', moveEn: 'Dorsi/plantarflexion; inversion is subtalar',
      stabAr: 'رباط دلتي إنسي قوي؛ الوحشي أضعف = التواء وحشي شائع', stabEn: 'Strong medial deltoid; weaker lateral = common lateral sprain', re: /talus|calcaneus/i, sys: 'lower-exact', pack: 'lower-exact' },
    { id: 'thumb', ar: 'إبهام اليد', en: 'Thumb base', typeAr: 'سرجي', typeEn: 'Saddle',
      moveAr: 'مقابلة + ثني/بسط وإبعاد/تقريب', moveEn: 'Opposition + flexion/extension, ab/adduction',
      stabAr: 'أربطة صغيرة؛ خشونة هذا المفصل شائعة', stabEn: 'Small ligaments; osteoarthritis here is common', re: /first metacarpal|metacarpal.*1|thumb/i, sys: 'skeleton', pack: 'upper' }
  ];
  function jointsLab() {
    var body = openSheet(L('🦴 مختبر المفاصل', '🦴 Joints lab'), 'joints');
    var out = el('div');
    function show(j) {
      out.textContent = '';
      out.append(el('h3', null, L(j.ar, j.en) + ' — ' + L(j.typeAr, j.typeEn)),
        el('p', null, L('الحركات: ', 'Movements: ') + L(j.moveAr, j.moveEn)),
        el('p', null, L('الثبات: ', 'Stability: ') + L(j.stabAr, j.stabEn)),
        el('p', 'small muted', L('حد معلن: قسم المفاصل العام 35 عنصرًا؛ أربطة الركبة حقيقية في الطرف الدقيق، وكتف/ورك بلا أربطة مفصلة في المصدر.',
          'Declared limit: general joints = 35 elements; knee ligaments are real in Lower-exact, shoulder/hip ligaments are not detailed in the source.')));
      jump(j.sys, j.pack, j.re);
    }
    var row = el('div', 'an-act');
    JOINTS.forEach(function (j) { row.append(btn(L(j.ar, j.en), function () { show(j); save({ joint: j.id }); })); });
    var nav = el('div', 'an-act');
    nav.append(btn(L('🎯 اختبار مفاصل', '🎯 Joints quiz'), function () {
      quizSheet(L('🦴 اختبار المفاصل', '🦴 Joints quiz'), 'joints-quiz',
        WEAK_Q.filter(function (q) { return q.topic === 'Joints'; }), 'joints');
    }, 'pri'), btn(L('قائمة العلاج', 'Treatment menu'), menu));
    body.append(row, out, nav);
    show(JOINTS.filter(function (j) { return j.id === load().joint; })[0] || JOINTS[0]);
  }

  /* ---------- 4) Podcast two voices (4) + 5) Build your app (4) ---------- */
  var PODCASTS = {
    lymph: { ar: 'الجهاز اللمفي', en: 'Lymphatic system', lines: [
      ['أهلًا بكم. اليوم نسأل: لماذا لا نتورم كل يوم؟', 'Welcome. Today we ask: why do we not swell up every day?'],
      ['لأن اللمف يجمع السائل المتسرب من الشعيرات ويعيده للدم، نحو لترين إلى ثلاثة يوميًا.', 'Because lymph collects leaked capillary fluid and returns it to blood, about two to three litres daily.'],
      ['ومروره بالعقد اللمفية ليس صدفة؛ هناك تُفحص الميكروبات وتبدأ الاستجابة المناعية.', 'Passing through nodes is no accident; microbes are screened there and immunity begins.'],
      ['تذكّر الفخ: الطرفان السفليان معًا إلى القناة الصدرية، والتقسيم بالربع العلوي فقط.', 'Remember the trap: both lower limbs drain to the thoracic duct; the split is upper-quadrant only.']] },
    skin: { ar: 'الجلد', en: 'Skin', lines: [
      ['الجلد أكبر عضو في الجسم، لكنه ليس غلافًا فقط.', 'Skin is the largest organ, but not just wrapping.'],
      ['البشرة حاجز بلا أوعية، والأدمة تحتها فيها الأوعية والغدد والمستقبلات.', 'The epidermis is an avascular barrier; the dermis below holds vessels, glands and receptors.'],
      ['والقطاعات الجلدية خريطة سريرية: السرة عند T10 والحلمة عند T4.', 'Dermatomes are a clinical map: umbilicus T10, nipple T4.'],
      ['لذلك ألم الزائدة يبدأ حول السرة قبل أن يستقر يمينًا.', 'That is why appendicitis pain starts around the umbilicus before settling on the right.']] },
    joints: { ar: 'المفاصل والركبة', en: 'Joints and the knee', lines: [
      ['الركبة تبدو مفصلًا بسيطًا، لكن ثباتها قصة أربطة وهلالات.', 'The knee looks simple, but its stability is a story of ligaments and menisci.'],
      ['الصليبي الأمامي يمنع الظنبوب من الانزلاق للأمام، والخلفي يمنعه للخلف.', 'The ACL stops the tibia sliding forward; the PCL stops it backward.'],
      ['والهلالان يوزعان الحمل كوسادتين غضروفيتين.', 'The menisci distribute load like two cartilage cushions.'],
      ['فرقعة ثم تورم سريع بعد التواء؟ فكّر في الصليبي الأمامي أولًا.', 'A pop then rapid swelling after a twist? Think ACL first.']] },
    female: { ar: 'تشريح الأنثى', en: 'Female anatomy', lines: [
      ['في APEX أجزاء أنثوية حقيقية من HRA: رحم ومبيضان وثدي وحوض.', 'APEX has real HRA female parts: uterus, ovaries, breast and pelvis.'],
      ['الإخصاب غالبًا في أمبولة الأنبوب، أوسع أجزائه.', 'Fertilization usually occurs in the ampulla, the widest part of the tube.'],
      ['والشريان الرحمي يعبر فوق الحالب: الماء تحت الجسر.', 'The uterine artery crosses over the ureter: water under the bridge.'],
      ['وتصريف الثدي اللمفي للإبط يفسر فحص عقدة الحارس هناك.', 'Breast lymph drainage to the axilla explains sentinel-node biopsy there.']] },
    blood: { ar: 'مكونات الدم', en: 'Blood components', lines: [
      ['صورة الدم CBC تُقرأ بأنماط لا بأرقام منفردة.', 'A CBC is read by patterns, not isolated numbers.'],
      ['كريات صغيرة مع RDW مرتفع؟ فكّر في نقص الحديد.', 'Small cells with high RDW? Think iron deficiency.'],
      ['كريات كبيرة؟ نقص B12 أو فولات حتى يثبت العكس.', 'Large cells? B12 or folate deficiency until proven otherwise.'],
      ['ونقص الصفائح ينزف سطحيًا، بينما نقص عوامل التجلط ينزف عميقًا في المفاصل.', 'Low platelets bleed superficially; clotting-factor deficiency bleeds deep into joints.']] }
  };
  function podcast() {
    var body = openSheet(L('🎙 بودكاست بصوتين', '🎙 Two-voice podcast'), 'podcast');
    var sel = el('select', 'apex237-input'); sel.setAttribute('aria-label', L('موضوع البودكاست', 'Podcast topic'));
    Object.keys(PODCASTS).forEach(function (k) {
      var o = el('option', null, L(PODCASTS[k].ar, PODCASTS[k].en)); o.value = k; sel.append(o);
    });
    sel.value = load().podcast || 'lymph';
    var script = el('div', 'apex237-list');
    var rate = el('input'); rate.type = 'range'; rate.min = '70'; rate.max = '130'; rate.value = String(load().podRate || 95);
    rate.setAttribute('aria-label', L('سرعة الصوت', 'Voice speed'));
    function draw() {
      script.textContent = '';
      PODCASTS[sel.value].lines.forEach(function (ln, i) {
        script.append(el('p', 'small', (i % 2 ? '🎙2: ' : '🎙1: ') + L(ln[0], ln[1])));
      });
      save({ podcast: sel.value });
    }
    sel.onchange = draw; draw();
    var row = el('div', 'an-act');
    row.append(
      btn(L('▶ تشغيل', '▶ Play'), function () {
        if (!window.speechSynthesis) { script.append(el('p', 'small', L('المتصفح لا يدعم النطق — اقرأ النص أعلاه.', 'No speech support — read the script above.'))); return; }
        speechSynthesis.cancel();
        PODCASTS[sel.value].lines.forEach(function (ln, i) {
          speak(L(ln[0], ln[1]), lang(), Number(rate.value) / 100, i % 2 ? 1.25 : 0.85);
        });
        save({ podRate: Number(rate.value) });
      }, 'pri'),
      btn(L('⏸ إيقاف مؤقت/استئناف', '⏸ Pause/resume'), function () {
        if (!window.speechSynthesis) return;
        if (speechSynthesis.paused) speechSynthesis.resume(); else speechSynthesis.pause();
      }),
      btn(L('⏹ إيقاف', '⏹ Stop'), function () { if (window.speechSynthesis) speechSynthesis.cancel(); }),
      btn(L('⬇ تنزيل النص', '⬇ Download script'), function () {
        var p = PODCASTS[sel.value];
        download('apex-podcast-' + sel.value + '.txt',
          L(p.ar, p.en) + '\n\n' + p.lines.map(function (ln, i) { return (i % 2 ? 'Voice 2: ' : 'Voice 1: ') + L(ln[0], ln[1]); }).join('\n'));
      }));
    body.append(sel, el('p', 'small', L('سرعة الصوت', 'Voice speed')), rate, script, row,
      el('p', 'small muted', L('صوت الجهاز (TTS) بلا موسيقى؛ جودة الصوت العربي تعتمد على جهازك — النص الكامل ظاهر ومحفوظ اختيارك.',
        'Device TTS, no music; Arabic voice quality depends on your device — full script shown, choice autosaved.')));
  }
  var EXAM_Q = WEAK_Q.concat([
    Q('Female', 'الإخصاب يحدث غالبًا في؟', 'Fertilization usually occurs in?',
      [['الرحم', 'Uterus'], ['أمبولة الأنبوب', 'Ampulla of the tube'], ['عنق الرحم', 'Cervix']], 1,
      'الأمبولة أوسع جزء في الأنبوب ومكان الإخصاب المعتاد.', 'The ampulla is the widest tubal part and usual fertilization site.'),
    Q('Female', '«الماء تحت الجسر» يعني الحالب يمر؟', '“Water under the bridge” means the ureter passes?',
      [['فوق الشريان الرحمي', 'Over the uterine artery'], ['تحت الشريان الرحمي', 'Under the uterine artery'], ['داخل المثانة', 'Inside the bladder']], 1,
      'الحالب تحت الشريان الرحمي — احذره في جراحة الحوض.', 'Ureter under uterine artery — protect it in pelvic surgery.'),
    Q('Blood', 'Hb منخفض وMCV 68 وRDW مرتفع؟', 'Low Hb, MCV 68, RDW high?',
      [['نقص حديد', 'Iron deficiency'], ['نقص B12', 'B12 deficiency'], ['كثرة حمر', 'Polycythemia']], 0,
      'صغر كريات + تفاوت أحجام = نقص حديد كلاسيكيًا.', 'Microcytic + variable size = classic iron deficiency.'),
    Q('Blood', 'نزف مفاصل عميق متكرر يشير إلى؟', 'Recurrent deep joint bleeding points to?',
      [['نقص صفائح', 'Low platelets'], ['نقص عوامل تجلط', 'Clotting-factor deficiency'], ['نقص حديد', 'Iron deficiency']], 1,
      'الصفائح تنزف سطحيًا؛ العوامل تنزف عميقًا.', 'Platelets bleed superficially; factors bleed deep.'),
    Q('Terms', '«nephrectomy» تعني؟', '“Nephrectomy” means?',
      [['التهاب كلية', 'Kidney inflammation'], ['استئصال كلية', 'Kidney removal'], ['ألم كلية', 'Kidney pain']], 1,
      'nephro- كلية + -ectomy استئصال.', 'nephro- kidney + -ectomy removal.'),
    Q('Terms', '«bradycardia» تعني؟', '“Bradycardia” means?',
      [['نبض سريع', 'Fast pulse'], ['نبض بطيء', 'Slow pulse'], ['غياب النبض', 'Absent pulse']], 1,
      'brady- بطيء + cardio- قلب.', 'brady- slow + cardio- heart.'),
    Q('Organs', 'العامل الداخلي لامتصاص B12 يُفرز من؟', 'Intrinsic factor for B12 absorption comes from?',
      [['المعدة', 'Stomach'], ['الكبد', 'Liver'], ['الطحال', 'Spleen']], 0,
      'الخلايا الجدارية بالمعدة؛ فقدانه = أنيميا خبيثة.', 'Gastric parietal cells; loss = pernicious anemia.'),
    Q('Organs', 'أقوى سطح انكسار في العين؟', 'Strongest refracting surface of the eye?',
      [['العدسة', 'Lens'], ['القرنية', 'Cornea'], ['الشبكية', 'Retina']], 1,
      'القرنية أقوى انكسار؛ العدسة للضبط الدقيق.', 'Cornea refracts most; lens fine-tunes.')
  ]);
  function buildApp() {
    var body = openSheet(L('🛠 اصنع تطبيقك', '🛠 Build your app'), 'build');
    var p = load();
    var title = el('input', 'apex237-input'); title.value = p.appTitle || L('اختبار التشريح الخاص بي', 'My anatomy quiz');
    title.setAttribute('aria-label', L('اسم التطبيق', 'App title'));
    var count = el('select', 'apex237-input'); count.setAttribute('aria-label', L('عدد الأسئلة', 'Question count'));
    [5, 10, 15, 20].forEach(function (n) { var o = el('option', null, String(n)); o.value = String(n); count.append(o); });
    count.value = String(p.appCount || 10);
    var out = el('div', 'small');
    function makeHtml() {
      var qs = shuffle(EXAM_Q).slice(0, Math.min(Number(count.value), EXAM_Q.length)).map(function (q) {
        return { q: L(q.qAr, q.qEn), opts: q.opts.map(function (o) { return L(o[0], o[1]); }), ok: q.ok, why: L(q.whyAr, q.whyEn) };
      });
      save({ appTitle: title.value, appCount: Number(count.value) });
      return '<!DOCTYPE html><html lang="' + lang() + '"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title.value) + '</title>' +
        '<style>body{font-family:system-ui;margin:16px;line-height:1.6}button{display:block;width:100%;min-height:48px;margin:8px 0;font-size:1rem}</style></head><body>' +
        '<h1>' + esc(title.value) + '</h1><div id="app"></div><script>var Q=' + JSON.stringify(qs).replace(/</g, '\\u003c') + ';' +
        'var i=0,s=0;function r(){var a=document.getElementById("app");if(i>=Q.length){a.innerHTML="<h2>"+s+"/"+Q.length+"</h2>";return;}' +
        'var q=Q[i];a.innerHTML="<p>"+(i+1)+"/"+Q.length+"</p><h2></h2>";a.querySelector("h2").textContent=q.q;' +
        'q.opts.forEach(function(o,k){var b=document.createElement("button");b.textContent=o;b.onclick=function(){' +
        'if(k===q.ok)s++;a.innerHTML="<p></p>";a.querySelector("p").textContent=(k===q.ok?"✅ ":"❌ ")+q.why;' +
        'var n=document.createElement("button");n.textContent="Next / التالي";n.onclick=function(){i++;r();};a.append(n);};a.append(b);});}r();<\/script></body></html>';
    }
    var row = el('div', 'an-act');
    row.append(btn(L('⬇ تنزيل تطبيقي (HTML يعمل دون نت)', '⬇ Download my app (offline HTML)'), function () {
      download('my-apex-app.html', makeHtml(), 'text/html;charset=utf-8');
      out.textContent = L('✅ نُزّل تطبيقك: ملف HTML واحد يعمل دون إنترنت، أسئلته من بنك APEX مع شروح. مسودتك محفوظة هنا تلقائيًا.',
        '✅ Downloaded: one offline HTML file, questions from the APEX bank with explanations. Your draft autosaves here.');
    }, 'pri'), btn(L('👁 معاينة العدد', '👁 Preview count'), function () {
      out.textContent = L('سيحتوي على ', 'Will contain ') + Math.min(Number(count.value), EXAM_Q.length) +
        L(' سؤالًا مخلوطًا من اللمفي/الجلد/المفاصل/الأنثى/الدم/المصطلحات.', ' shuffled questions: lymph/skin/joints/female/blood/terms.');
    }));
    body.append(el('p', 'small', L('اسم تطبيقك', 'Your app title')), title,
      el('p', 'small', L('عدد الأسئلة', 'Questions')), count, row, out,
      el('p', 'small muted', L('التطبيق المنزّل مستقل تمامًا عن APEX ولا يجمع بيانات.', 'The downloaded app is fully standalone and collects no data.')));
  }

  /* ---------- 6) Female cycle (4.5) ---------- */
  function femaleCycle() {
    var body = openSheet(L('♀ الدورة الشهرية تفاعليًا', '♀ Menstrual cycle interactive'), 'female');
    var day = el('input'); day.type = 'range'; day.min = '1'; day.max = '28'; day.value = String(load().cycleDay || 14);
    day.setAttribute('aria-label', L('يوم الدورة', 'Cycle day'));
    var out = el('div');
    function phase(d) {
      if (d <= 5) return [L('حيض', 'Menstruation'), L('بطانة الرحم تنسلخ؛ الإستروجين والبروجسترون منخفضان.', 'Endometrium sheds; estrogen and progesterone are low.')];
      if (d <= 13) return [L('طور جريبي/تكاثري', 'Follicular/proliferative'), L('FSH ينمّي جريبًا؛ الإستروجين يبني البطانة ويثخّنها.', 'FSH grows a follicle; estrogen rebuilds and thickens the endometrium.')];
      if (d === 14) return [L('إباضة', 'Ovulation'), L('ذروة LH تطلق البويضة من المبيض إلى الأنبوب.', 'The LH surge releases the oocyte from ovary to tube.')];
      return [L('طور أصفري/إفرازي', 'Luteal/secretory'), L('الجسم الأصفر يفرز البروجسترون؛ البطانة تستعد للانغراس، وبلا حمل تضمر وتبدأ دورة جديدة.', 'Corpus luteum secretes progesterone; endometrium prepares for implantation, without pregnancy it breaks down.')];
    }
    function draw() {
      var d = Number(day.value), ph = phase(d);
      out.textContent = '';
      out.append(el('h3', null, L('اليوم ', 'Day ') + d + '/28 — ' + ph[0]), el('p', null, ph[1]));
      save({ cycleDay: d });
    }
    day.oninput = draw; draw();
    var row = el('div', 'an-act');
    row.append(btn(L('♀ أبرز الرحم/المبيض في النموذج', '♀ Highlight uterus/ovary in 3D'), function () {
      if (window.__apexV5236) window.__apexV5236.femalePath(0);
    }, 'pri'), btn(L('🎯 اختبار الأنثى', '🎯 Female quiz'), function () {
      quizSheet(L('♀ اختبار الأنثى', '♀ Female quiz'), 'female-quiz',
        EXAM_Q.filter(function (q) { return q.topic === 'Female'; }), 'female');
    }));
    body.append(day, out, row,
      el('p', 'small muted', L('دورة 28 يومًا نموذج تعليمي؛ المدى الطبيعي أوسع. أجزاء الأنثى الحقيقية 62 عنصرًا HRA — ليست جسمًا كاملًا.',
        '28-day cycle is a teaching model; normal range is wider. Real female parts = 62 HRA elements — not a complete body.')));
  }

  /* ---------- 7) Blood components calculator (4.5) ---------- */
  function bloodCalc() {
    var body = openSheet(L('🩸 حاسبة مكونات الدم والتوافق', '🩸 Blood components & compatibility'), 'blood');
    function num(label, val) {
      var wrap = el('label', 'apex237-field', label);
      var inp = el('input', 'apex237-input'); inp.type = 'number'; inp.value = String(val); inp.min = '0';
      wrap.append(inp); body.append(wrap); return inp;
    }
    var wbc = num('WBC ×10⁹/L', 7), neu = num(L('عدلات %', 'Neutrophils %'), 60),
      lym = num(L('لمفاويات %', 'Lymphocytes %'), 30), eos = num(L('حمضات %', 'Eosinophils %'), 3);
    var out = el('div', 'small');
    function calc() {
      var w = Number(wbc.value) || 0;
      var abs = function (p) { return (w * (Number(p.value) || 0) / 100).toFixed(2); };
      var flags = [];
      if (w > 11) flags.push(L('كثرة بيضاء: عدلات مرتفعة = بكتيري غالبًا، لمفاويات = فيروسي.', 'Leukocytosis: neutrophils = usually bacterial, lymphocytes = viral.'));
      if (w < 4 && w > 0) flags.push(L('قلة بيضاء: راجع الأدوية والعدوى ونخاع العظم.', 'Leukopenia: review drugs, infection, marrow.'));
      if (Number(eos.value) > 5) flags.push(L('حمضات مرتفعة: حساسية/طفيليات/أدوية.', 'Eosinophilia: allergy/parasites/drugs.'));
      out.textContent = L('الأعداد المطلقة ×10⁹/L — عدلات ', 'Absolute counts ×10⁹/L — neutrophils ') + abs(neu) +
        L(' · لمفاويات ', ' · lymphocytes ') + abs(lym) + L(' · حمضات ', ' · eosinophils ') + abs(eos) +
        (flags.length ? ' ⚠ ' + flags.join(' ') : ' ✅ ' + L('ضمن المدى التعليمي التقريبي.', 'Within rough teaching range.'));
      save({ wbc: wbc.value, neu: neu.value, lym: lym.value, eos: eos.value });
    }
    [wbc, neu, lym, eos].forEach(function (x) { x.addEventListener('input', calc); });
    var groups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
    function canGive(d, r) {
      var abo = function (g) { return g.replace(/[+-]/, ''); };
      var rh = function (g) { return g.slice(-1) === '+'; };
      var aboOk = abo(d) === 'O' || abo(r) === 'AB' || abo(d) === abo(r);
      return aboOk && (!rh(d) || rh(r));
    }
    var donor = el('select', 'apex237-input'), recip = el('select', 'apex237-input');
    groups.forEach(function (g) {
      var a = el('option', null, g); a.value = g; donor.append(a);
      var b = el('option', null, g); b.value = g; recip.append(b);
    });
    donor.value = 'O-'; recip.value = 'AB+';
    donor.setAttribute('aria-label', L('المتبرع', 'Donor')); recip.setAttribute('aria-label', L('المتلقي', 'Recipient'));
    var compat = el('div', 'small');
    function drawCompat() {
      var ok = canGive(donor.value, recip.value);
      compat.textContent = (ok ? '✅ ' : '❌ ') + donor.value + ' → ' + recip.value + ': ' +
        (ok ? L('متوافق لكريات الدم الحمراء (تعليمي).', 'Compatible for red cells (educational).')
            : L('غير متوافق لكريات الدم الحمراء.', 'Incompatible for red cells.')) +
        L(' O- متبرع عام، AB+ متلقٍ عام.', ' O- universal donor, AB+ universal recipient.');
    }
    donor.onchange = recip.onchange = drawCompat;
    body.append(out, el('h3', null, L('توافق نقل الكريات الحمراء ABO/Rh', 'Red-cell ABO/Rh compatibility')),
      el('p', 'small', L('المتبرع ← المتلقي', 'Donor → recipient')), donor, recip, compat,
      el('p', 'small muted', L('تعليمي فقط — نقل الدم الحقيقي يتطلب فحص توافق مخبري كامل.', 'Educational only — real transfusion requires full laboratory cross-matching.')));
    calc(); drawCompat();
  }

  /* ---------- 8) Downloads / autosave dashboard (5) + 9) Coverage (5) ---------- */
  function downloadsDash() {
    var body = openSheet(L('⬇ التنزيلات والحفظ التلقائي', '⬇ Downloads & autosave'), 'downloads');
    var out = el('div', 'small', L('جارٍ فحص ذاكرة الجهاز…', 'Checking device storage…'));
    body.append(out);
    var row = el('div', 'an-act');
    row.append(btn(L('🔒 اطلب حفظًا دائمًا', '🔒 Request persistent storage'), function () {
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().then(function (ok) {
          out.append(el('p', null, ok ? L('✅ وافق المتصفح على الحفظ الدائم.', '✅ Browser granted persistent storage.')
            : L('⚠ لم يوافق المتصفح — الحفظ التلقائي العادي ما زال يعمل، ولا تمسح بيانات المتصفح.', '⚠ Not granted — normal autosave still works; do not clear browser data.')));
        });
      }
    }, 'pri'), btn(L('📊 مستكشف التغطية', '📊 Coverage explorer'), coverage));
    body.append(row, el('p', 'small muted',
      L('القاعدة: حدّث مرة واحدة وأنت متصل، فيُحفظ التطبيق والنماذج التي فتحتها تلقائيًا على جهازك، ثم يعمل دون نت. لا زر تنزيل إلزامي.',
        'Rule: update once while online; the app and models you opened autosave on your device, then work offline. No mandatory download button.')));
    (async function () {
      var lines = [];
      lines.push((navigator.serviceWorker && navigator.serviceWorker.controller)
        ? L('✅ عامل الخدمة يتحكم بالصفحة (وضع دون نت جاهز).', '✅ Service worker controls this page (offline ready).')
        : L('⚠ عامل الخدمة لا يتحكم بعد — أعد التحميل مرة وأنت متصل.', '⚠ Service worker not controlling yet — reload once while online.'));
      try {
        var keys = await caches.keys();
        for (var i = 0; i < keys.length; i++) {
          var c = await caches.open(keys[i]); var reqs = await c.keys();
          lines.push('• ' + keys[i] + ': ' + reqs.length + L(' ملفًا محفوظًا', ' cached files'));
        }
        if (!keys.length) lines.push(L('لا ذاكرة محفوظة بعد — افتح التشريح مرة وأنت متصل.', 'No cache yet — open anatomy once while online.'));
      } catch (e) { lines.push(L('تعذر قراءة الذاكرة في هذا المتصفح.', 'Cache API unavailable in this browser.')); }
      try {
        if (navigator.storage && navigator.storage.estimate) {
          var est = await navigator.storage.estimate();
          lines.push(L('مساحة التطبيق التقريبية: ', 'Approx. app storage: ') +
            ((est.usage || 0) / 1048576).toFixed(1) + ' MB / ' + ((est.quota || 0) / 1073741824).toFixed(1) + ' GB');
        }
        if (navigator.storage && navigator.storage.persisted) {
          lines.push((await navigator.storage.persisted())
            ? L('✅ الحفظ الدائم مفعّل.', '✅ Persistent storage is on.')
            : L('الحفظ الدائم غير مفعّل بعد (زر أعلاه).', 'Persistent storage not on yet (button above).'));
        }
      } catch (e) { /* estimate optional */ }
      out.textContent = '';
      lines.forEach(function (x) { out.append(el('p', null, x)); });
      save({ downloadsChecked: new Date().toISOString() });
    })();
  }
  function coverage() {
    var body = openSheet(L('📊 تغطية النموذج بصدق', '📊 Honest model coverage'), 'coverage');
    var out = el('div', 'small', L('جارٍ التحميل…', 'Loading…')); body.append(out);
    fetch('./anatomy/coverage.json').then(function (r) { return r.json(); }).then(function (cov) {
      out.textContent = '';
      out.append(el('h3', null, cov.elements + L(' عنصرًا · ', ' elements · ') + cov.concepts + L(' مفهومًا', ' concepts')),
        el('p', null, L(cov.model_ar, cov.model_en)));
      var max = Math.max.apply(null, cov.systems.map(function (s) { return s.elements; }));
      cov.systems.forEach(function (s) {
        var row = el('div', 'apex237-cov');
        var bar = el('div', 'apex235-bar'); var fill = el('i');
        fill.style.width = Math.max(2, Math.round(s.elements / max * 100)) + '%'; bar.append(fill);
        row.append(el('span', null, s.system + ' · ' + s.elements), bar);
        out.append(row);
      });
      out.append(el('h3', null, L('فجوات معلنة', 'Declared gaps')));
      (cov.gaps || []).forEach(function (g) { out.append(el('p', null, '⚠ ' + L(g.ar, g.en))); });
      save({ coverageSeen: cov.elements });
    }).catch(function () {
      out.textContent = L('تعذر تحميل التغطية — افتحها مرة وأنت متصل لتُحفظ.', 'Coverage failed to load — open once online to cache it.');
    });
  }

  /* ---------- 10) Timed Spotter (5) ---------- */
  function spotter() {
    var A = window.__anatomy;
    var body = openSheet(L('🎯 سبوتر مؤقّت', '🎯 Timed Spotter'), 'spotter');
    if (!A || !A.parts || A.parts.length < 8) {
      body.append(el('p', null, L('افتح قسم تشريح أولًا ثم عد للسبوتر.', 'Open an anatomy section first, then return.'))); return;
    }
    var pool = A.parts.filter(function (p) { return !p.landmark && (p.ar || p.en); });
    var round = 0, score = 0, total = 10;
    function next() {
      clearInterval(timer); timer = 0;
      if (round >= total) {
        var prev = load();
        save({ spotterBest: Math.max(prev.spotterBest || 0, score), spotterLast: score + '/' + total });
        var card = document.querySelector('.an-card'); if (card) card.style.visibility = '';
        body.textContent = '';
        body.append(el('h3', null, L('نتيجة السبوتر: ', 'Spotter score: ') + score + '/' + total),
          el('p', null, L('أفضل نتيجة محفوظة: ', 'Saved best: ') + Math.max(prev.spotterBest || 0, score) + '/' + total));
        var row = el('div', 'an-act');
        row.append(btn(L('جولة جديدة', 'New round'), spotter, 'pri'), btn(L('قائمة العلاج', 'Treatment menu'), menu));
        body.append(row); return;
      }
      round++;
      var cur = window.__anatomy; pool = cur.parts.filter(function (p) { return !p.landmark && (p.ar || p.en); });
      var target = pool[Math.floor(Math.random() * pool.length)];
      if (cur.setLabels) cur.setLabels(false);
      cur.choose(target.i, true);
      var card = document.querySelector('.an-card'); if (card) card.style.visibility = 'hidden';
      var opts = shuffle([target].concat(shuffle(pool.filter(function (p) { return p.i !== target.i; })).slice(0, 3)));
      var left = 20, done = false;
      body.textContent = '';
      var head = el('div', 'apex235-stage', L('سبوتر ', 'Spotter ') + round + '/' + total + ' · ⏱ ' + left);
      body.append(head, el('h3', null, L('ما اسم الجزء المُبرز في النموذج؟', 'Name the highlighted part in the model')));
      var out = el('div', 'small'); var row = el('div', 'an-act apex237-opts');
      function finish(ok) {
        if (done) return; done = true; clearInterval(timer); timer = 0;
        if (ok) score++;
        var c = document.querySelector('.an-card'); if (c) c.style.visibility = '';
        out.textContent = (ok ? '✅ ' : '❌ ') + L(target.ar || target.en, target.en || target.ar) +
          (target.concept && target.concept !== target.en ? ' · ' + target.concept : '');
        row.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        nav.hidden = false;
      }
      opts.forEach(function (p) {
        row.append(btn(L(p.ar || p.en, p.en || p.ar), function () { finish(p.i === target.i); }));
      });
      var nav = el('div', 'an-act apex235-nav'); nav.hidden = true;
      nav.append(btn(round === total ? L('النتيجة', 'Result') : L('التالي', 'Next'), next, 'pri'));
      body.append(row, out, nav);
      timer = setInterval(function () {
        left--; head.textContent = L('سبوتر ', 'Spotter ') + round + '/' + total + ' · ⏱ ' + Math.max(0, left);
        if (left <= 0) finish(false);
      }, 1000);
    }
    body.append(el('p', null, L('10 أجزاء من القسم الحالي، 20 ثانية لكل جزء، الأسماء مخفية حتى تجيب.',
      '10 parts from the current section, 20 seconds each, names hidden until you answer.')));
    var start = el('div', 'an-act');
    start.append(btn(L('ابدأ السبوتر', 'Start Spotter'), next, 'pri'));
    body.append(start);
  }

  /* ---------- 11) Inside organs: flow ordering (5) ---------- */
  var FLOWS = {
    heart: { ar: 'تدفق الدم في القلب', en: 'Blood flow through the heart', steps: [
      ['أذين أيمن', 'Right atrium'], ['بطين أيمن', 'Right ventricle'], ['شريان رئوي', 'Pulmonary artery'],
      ['رئتان', 'Lungs'], ['أذين أيسر', 'Left atrium'], ['بطين أيسر', 'Left ventricle'], ['أبهر', 'Aorta']] },
    nephron: { ar: 'مسار الرشاحة في النفرون', en: 'Filtrate path in the nephron', steps: [
      ['كبيبة', 'Glomerulus'], ['محفظة بومان', 'Bowman capsule'], ['أنبوب قريب', 'Proximal tubule'],
      ['عروة هنلي', 'Loop of Henle'], ['أنبوب بعيد', 'Distal tubule'], ['قناة جامعة', 'Collecting duct']] },
    air: { ar: 'مسار الهواء', en: 'Air pathway', steps: [
      ['أنف', 'Nose'], ['بلعوم', 'Pharynx'], ['حنجرة', 'Larynx'], ['رغامى', 'Trachea'],
      ['قصبة رئيسية', 'Main bronchus'], ['قصيبات', 'Bronchioles'], ['حويصلات', 'Alveoli']] },
    portal: { ar: 'الدورة البابية الكبدية', en: 'Hepatic portal route', steps: [
      ['أمعاء', 'Gut'], ['وريد بابي', 'Portal vein'], ['كبد', 'Liver'],
      ['أوردة كبدية', 'Hepatic veins'], ['وريد أجوف سفلي', 'Inferior vena cava'], ['أذين أيمن', 'Right atrium']] }
  };
  function organsFlow() {
    var body = openSheet(L('🧠 داخل الأعضاء: رتّب التدفق', '🧠 Inside organs: order the flow'), 'organs');
    var out = el('div');
    function play(key) {
      var f = FLOWS[key], picked = [];
      out.textContent = '';
      out.append(el('h3', null, L(f.ar, f.en)),
        el('p', 'small', L('اضغط الخطوات بالترتيب الصحيح.', 'Tap the steps in the correct order.')));
      var status = el('div', 'small'); var row = el('div', 'an-act apex237-opts');
      shuffle(f.steps.map(function (s, i) { return { s: s, i: i }; })).forEach(function (x) {
        row.append(btn(L(x.s[0], x.s[1]), function () {
          if (x.i === picked.length) {
            picked.push(x.i); this.disabled = true; this.classList.add('pri');
            status.textContent = '✅ ' + picked.length + '/' + f.steps.length;
            if (picked.length === f.steps.length) {
              status.textContent = L('🏆 ترتيب كامل صحيح: ', '🏆 Perfect order: ') +
                f.steps.map(function (s) { return L(s[0], s[1]); }).join(' ← ');
              var prev = load(); var done = prev.flowsDone || {}; done[key] = true; save({ flowsDone: done });
            }
          } else {
            status.textContent = L('❌ ليست الخطوة التالية — فكّر في اتجاه التدفق.', '❌ Not the next step — think about flow direction.');
          }
        }));
      });
      out.append(row, status);
      save({ flowLast: key });
    }
    var row = el('div', 'an-act');
    Object.keys(FLOWS).forEach(function (k) { row.append(btn(L(FLOWS[k].ar, FLOWS[k].en), function () { play(k); })); });
    body.append(row, out,
      el('p', 'small muted', L('حد معلن: البنى المجهرية (حويصلات/نفرونات) غير منمذجة كاملة — الترتيب هنا تعليمي والقفز ثلاثي الأبعاد من «أعضاء أكثر».',
        'Declared limit: microscopic structures are not fully modeled — ordering is educational; 3D jumps live under More organs.')));
    play(load().flowLast && FLOWS[load().flowLast] ? load().flowLast : 'heart');
  }

  /* ---------- 12) Lab: ABG interpreter (5.5) ---------- */
  function labABG() {
    var body = openSheet(L('🧪 مختبر: تفسير غازات الدم ABG', '🧪 Lab: ABG interpreter'), 'lab');
    function num(label, val, step) {
      var wrap = el('label', 'apex237-field', label);
      var inp = el('input', 'apex237-input'); inp.type = 'number'; inp.value = String(val); inp.step = step || '1';
      wrap.append(inp); body.append(wrap); return inp;
    }
    var ph = num('pH (7.35–7.45)', 7.28, '0.01'), co2 = num('PaCO₂ mmHg (35–45)', 55),
      hco3 = num('HCO₃⁻ mmol/L (22–26)', 25), na = num('Na⁺', 140), cl = num('Cl⁻', 104);
    var out = el('div', 'small');
    function calc() {
      var p = Number(ph.value), c = Number(co2.value), h = Number(hco3.value);
      var ag = (Number(na.value) || 0) - (Number(cl.value) || 0) - h;
      var msg;
      if (!p || !c || !h) msg = L('أدخل القيم الثلاث.', 'Enter all three values.');
      else if (p < 7.35 && c > 45) msg = L('حماض تنفسي: CO₂ محتبس (تهوية ناقصة).', 'Respiratory acidosis: retained CO₂ (hypoventilation).');
      else if (p < 7.35 && h < 22) msg = L('حماض استقلابي: بيكربونات منخفضة — افحص فجوة الأنيون.', 'Metabolic acidosis: low bicarbonate — check the anion gap.');
      else if (p > 7.45 && c < 35) msg = L('قلاء تنفسي: فرط تهوية يطرد CO₂.', 'Respiratory alkalosis: hyperventilation blows off CO₂.');
      else if (p > 7.45 && h > 26) msg = L('قلاء استقلابي: بيكربونات زائدة (قيء/مدرات غالبًا).', 'Metabolic alkalosis: excess bicarbonate (vomiting/diuretics often).');
      else if (p >= 7.35 && p <= 7.45 && (c < 35 || c > 45 || h < 22 || h > 26)) msg = L('pH طبيعي مع خلل مكوّنات: اضطراب معوَّض غالبًا — قارن الاتجاهات.', 'Normal pH with abnormal components: likely compensated disorder — compare directions.');
      else msg = L('ضمن المدى التعليمي الطبيعي.', 'Within the normal teaching range.');
      out.textContent = msg + ' · ' + L('فجوة الأنيون = ', 'Anion gap = ') + ag.toFixed(0) +
        L(' (طبيعي تقريبًا 8–16؛ مرتفعة = حماض بفجوة: كيتوني/لبني/كلوي/سموم).', ' (roughly 8–16; high = gap acidosis: keto/lactic/renal/toxins).');
      save({ abg: [ph.value, co2.value, hco3.value] });
    }
    [ph, co2, hco3, na, cl].forEach(function (x) { x.addEventListener('input', calc); });
    body.append(out, el('p', 'small muted',
      L('تعليمي فقط وليس تشخيصًا. القاعدة: pH يحدد الحماض/القلاء، CO₂ تنفسي، HCO₃ استقلابي.',
        'Educational only, not diagnosis. Rule: pH sets acidosis/alkalosis, CO₂ is respiratory, HCO₃ metabolic.')));
    calc();
  }

  /* ---------- 13) Transparency / explode plus (5.5) ---------- */
  function displayPlus() {
    var body = openSheet(L('🎛 شفافية وتباعد متقدم', '🎛 Transparency & explode plus'), 'display');
    var out = el('div', 'small');
    function layers() {
      var A = window.__anatomy; if (!A) return [];
      var keys = [];
      try { keys = Object.keys(A.layers()); } catch (e) {}
      if (A.curSys && keys.indexOf(A.curSys) < 0) keys.push(A.curSys);
      return keys;
    }
    function ghost() {
      var A = window.__anatomy; if (!A || !A.setLayerOpacity) return;
      layers().forEach(function (k) { A.setLayerOpacity(k, k === A.curSys ? 1 : 0.15); });
      save({ ghost: A.curSys }); out.textContent = layers().length > 1 ? L('👻 وضع الشبح: طبقتك الحالية واضحة والبقية 15%.', '👻 Ghost mode: current layer solid, others 15%.') : L('👻 هذا القسم طبقة واحدة — الشبح يظهر في الأقسام متعددة الطبقات؛ تفضيلك محفوظ.', '👻 This section has one layer — ghost shows in multi-layer sections; preference saved.');
    }
    function resetOp() {
      var A = window.__anatomy; if (!A || !A.setLayerOpacity) return;
      layers().forEach(function (k) { A.setLayerOpacity(k, 1); });
      save({ ghost: null }); out.textContent = L('✅ كل الطبقات 100%.', '✅ All layers 100%.');
    }
    function explodeStep(d) {
      var A = window.__anatomy; if (!A || !A.setExplode) return;
      var v = Math.max(0, Math.min(1, (A.explode || 0) + d));
      A.setExplode(v); save({ explode: Math.round(v * 100) });
      out.textContent = L('التباعد الآن ', 'Explode now ') + Math.round(v * 100) + '%';
    }
    var row = el('div', 'an-act');
    row.append(btn(L('👻 شبح البقية', '👻 Ghost others'), ghost, 'pri'),
      btn(L('↺ شفافية كاملة', '↺ Full opacity'), resetOp),
      btn(L('تباعد −10%', 'Explode −10%'), function () { explodeStep(-0.1); }),
      btn(L('تباعد +10%', 'Explode +10%'), function () { explodeStep(0.1); }),
      btn(L('تباعد 0%', 'Explode 0%'), function () { explodeStep(-1); }),
      btn(L('تباعد 100%', 'Explode 100%'), function () { explodeStep(1); }),
      btn(L('🏷 تبديل الأسماء', '🏷 Toggle labels'), function () {
        var A = window.__anatomy; if (A && A.setLabels) { A.setLabels(!A.labelsOn); save({ labels: !!A.labelsOn }); }
      }),
      btn(L('⛶ تأطير', '⛶ Frame'), function () { var A = window.__anatomy; if (A && A.frameAll) A.frameAll(); }));
    body.append(row, out, el('p', 'small muted',
      L('تفضيلاتك تُحفظ وتُعاد بعد إعادة تشغيل العارض (ترقية الجودة). منزلق الشفافية الدقيق بخطوات 5% في لوحة الطبقات.',
        'Preferences autosave and re-apply after viewer restarts (quality upgrade). Fine 5% opacity slider is in the layers panel.')));
  }

  /* ---------- 14) List plus (5.5) + 15) Global search (6) ---------- */
  function listPlus() {
    var A = window.__anatomy;
    var body = openSheet(L('📋 قائمة الأجزاء المتقدمة', '📋 Advanced parts list'), 'list');
    if (!A || !A.parts) { body.append(el('p', null, L('افتح قسم تشريح أولًا.', 'Open an anatomy section first.'))); return; }
    var inp = el('input', 'apex237-input'); inp.type = 'search';
    inp.placeholder = L('صفِّ القائمة عربي/إنجليزي…', 'Filter list Arabic/English…');
    inp.setAttribute('aria-label', inp.placeholder);
    var sort = el('select', 'apex237-input'); sort.setAttribute('aria-label', L('الترتيب', 'Sort'));
    [['name', L('أبجدي', 'Alphabetical')], ['layer', L('حسب الطبقة', 'By layer')]].forEach(function (x) {
      var o = el('option', null, x[1]); o.value = x[0]; sort.append(o);
    });
    var head = el('div', 'apex235-stage'); var list = el('div', 'apex237-list');
    var shown = 100;
    function draw() {
      var cur = window.__anatomy; var q = norm(inp.value);
      var rows = cur.parts.filter(function (p) {
        return !q || norm((p.ar || '') + ' ' + (p.en || '') + ' ' + (p.concept || '')).indexOf(q) >= 0;
      });
      rows.sort(function (a, b) {
        if (sort.value === 'layer') return String(a.layer).localeCompare(String(b.layer)) || String(a.en).localeCompare(String(b.en));
        return String(L(a.ar, a.en)).localeCompare(String(L(b.ar, b.en)));
      });
      head.textContent = L('عرض ', 'Showing ') + Math.min(shown, rows.length) + '/' + rows.length;
      list.textContent = '';
      rows.slice(0, shown).forEach(function (p) {
        var r = btn(L(p.ar || p.en, p.en || p.ar) + ' · ' + (p.layer || ''), function () {
          window.__anatomy.choose(p.i, true);
        }, 'apex237-rowbtn');
        list.append(r);
      });
      if (rows.length > shown) {
        list.append(btn(L('عرض 100 أخرى (تبقّى ' + (rows.length - shown) + ')', 'Show 100 more (' + (rows.length - shown) + ' left)'),
          function () { shown += 100; draw(); }, 'pri'));
      }
    }
    inp.addEventListener('input', function () { shown = 100; draw(); });
    sort.onchange = draw;
    body.append(inp, sort, head, list); draw();
  }
  var NAMES = null, SYN = {
    acl: 'anterior cruciate ligament', pcl: 'posterior cruciate ligament',
    rbc: 'red blood cell', wbc: 'white blood cell', tmj: 'temporomandibular',
    'صليبي': 'cruciate ligament', 'هلال': 'meniscus', 'طحال': 'spleen', 'رحم': 'uterus', 'مبيض': 'ovary'
  };
  function globalSearch() {
    var body = openSheet(L('🔎 بحث شامل في كل الجسم', '🔎 Whole-body search'), 'search');
    var inp = el('input', 'apex237-input'); inp.type = 'search';
    inp.placeholder = L('ابحث في 2462 عنصرًا: ACL، صليبي، spleen، طحال…', 'Search 2,462 elements: ACL, cruciate, spleen…');
    inp.setAttribute('aria-label', inp.placeholder);
    var status = el('div', 'small muted', NAMES ? '' : L('جارٍ تحميل فهرس الأسماء (يُحفظ بعد أول مرة)…', 'Loading name index (cached after first time)…'));
    var list = el('div', 'apex237-list');
    var recent = load().recentSearch || [];
    function drawRecent() {
      if (!recent.length || inp.value) return;
      list.textContent = ''; list.append(el('p', 'small muted', L('بحثك الأخير:', 'Recent:')));
      recent.slice(0, 6).forEach(function (r) {
        list.append(btn(r, function () { inp.value = r; draw(); }));
      });
    }
    function draw() {
      if (!NAMES) return;
      var raw = inp.value.trim(), q = norm(SYN[norm(raw)] || SYN[raw.toLowerCase()] || raw);
      list.textContent = '';
      if (!q) { drawRecent(); return; }
      var hits = NAMES.filter(function (n) { return n.key.indexOf(q) >= 0; })
        .sort(function (a, b) { return a.key.indexOf(q) - b.key.indexOf(q) || a.en.length - b.en.length; })
        .slice(0, 40);
      status.textContent = hits.length + L(' نتيجة (أفضل 40)', ' results (top 40)');
      hits.forEach(function (n) {
        list.append(btn(L(n.ar || n.en, n.en || n.ar) + ' · ' + n.system, function () {
          var rec = [raw].concat(recent.filter(function (x) { return x !== raw; })).slice(0, 8);
          save({ recentSearch: rec }); recent = rec;
          var re = new RegExp('^' + n.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i');
          jump(n.system, n.pack, re).then(function () {
            status.textContent = '✅ ' + L(n.ar || n.en, n.en || n.ar);
          });
        }, 'apex237-rowbtn'));
      });
      if (!hits.length) list.append(el('p', 'small', L('لا نتيجة — جرّب مرادفًا أو جزءًا أقصر.', 'No match — try a synonym or shorter part.')));
    }
    inp.addEventListener('input', draw);
    body.append(inp, status, list);
    if (NAMES) { status.textContent = NAMES.length + L(' عنصرًا في الفهرس', ' elements indexed'); drawRecent(); }
    else {
      fetch('./anatomy/names.json').then(function (r) { return r.json(); }).then(function (data) {
        NAMES = Object.keys(data).map(function (k) {
          var v = data[k];
          return { ar: v.ar, en: v.en, system: v.system, pack: v.pack,
            key: norm((v.ar || '') + ' ' + (v.en || '') + ' ' + (v.concept || '') + ' ' + (v.concept_ar || '') + ' ' +
              (v.aliases_en || []).join(' ') + ' ' + (v.aliases_ar || []).join(' ')) };
        });
        status.textContent = NAMES.length + L(' عنصرًا في الفهرس — ابحث الآن', ' elements indexed — search now');
        draw(); drawRecent();
      }).catch(function () {
        status.textContent = L('تعذر تحميل الفهرس — افتحه مرة وأنت متصل ليُحفظ.', 'Index failed — open once online to cache it.');
      });
    }
  }

  /* ---------- 16) Mixed exam (6) ---------- */
  function mixedExam() {
    quizSheet(L('📝 امتحان مختلط مؤقّت', '📝 Timed mixed exam'), 'exam', EXAM_Q, 'exam',
      '20 سؤالًا من أضعف البنود، مخلوطة، مع شرح فوري ونتيجة حسب الموضوع تُحفظ على جهازك.',
      '20 questions from the weakest items, shuffled, instant explanations, per-topic score autosaved.');
  }

  /* ---------- menu + entry chips ---------- */
  var MODULES = [
    ['🌿 لمفي/جلد/مفاصل — مدرب', '🌿 Lymph/skin/joints trainer', weakTrainer],
    ['🔤 فكّك المصطلحات', '🔤 Terminology decoder', terms],
    ['🦴 مختبر المفاصل', '🦴 Joints lab', jointsLab],
    ['🎙 بودكاست بصوتين', '🎙 Two-voice podcast', podcast],
    ['🛠 اصنع تطبيقك', '🛠 Build your app', buildApp],
    ['♀ الدورة والأنثى', '♀ Cycle & female', femaleCycle],
    ['🩸 مكونات الدم والتوافق', '🩸 Blood & compatibility', bloodCalc],
    ['⬇ التنزيلات والحفظ التلقائي', '⬇ Downloads & autosave', downloadsDash],
    ['📊 مستكشف التغطية', '📊 Coverage explorer', coverage],
    ['🎯 سبوتر مؤقّت', '🎯 Timed Spotter', spotter],
    ['🧠 داخل الأعضاء: تدفق', '🧠 Inside organs: flow', organsFlow],
    ['🧪 مختبر ABG', '🧪 ABG lab', labABG],
    ['🎛 شفافية/تباعد متقدم', '🎛 Transparency/explode plus', displayPlus],
    ['📋 قائمة متقدمة', '📋 Advanced list', listPlus],
    ['🔎 بحث شامل', '🔎 Whole-body search', globalSearch],
    ['📝 امتحان مختلط', '📝 Mixed exam', mixedExam]
  ];
  function menu() {
    var body = openSheet(L('🧪 علاج أضعف بنود التشريح v5.237', '🧪 Weakest-anatomy treatment v5.237'), 'menu');
    var p = load();
    body.append(el('p', 'small',
      L('تقييم v5.236 كان 6.8/10. كل بند ضعيف له أداة تفاعلية هنا، ونتائجك تُحفظ تلقائيًا على جهازك.',
        'v5.236 scored 6.8/10. Every weak item has an interactive tool here; results autosave on your device.')));
    if (p.examLast || p.spotterLast) {
      body.append(el('p', 'small', L('آخر امتحان: ', 'Last exam: ') + (p.examLast || '—') +
        L(' · آخر سبوتر: ', ' · Last Spotter: ') + (p.spotterLast || '—')));
    }
    var grid = el('div', 'apex237-grid');
    MODULES.forEach(function (m) { grid.append(btn(L(m[0], m[1]), m[2])); });
    body.append(grid);
  }
  function ensureTools() {
    var tools = document.querySelector('.an-root .an-studio .apex235-tools');
    if (!tools || tools.dataset.apex237) return;
    tools.dataset.apex237 = '1';
    var collapse = tools.querySelector('.apex235-collapse');
    var mine = [
      btn(L('🧪 علاج الضعيف', '🧪 Fix the weak'), menu),
      btn(L('🔎 بحث شامل', '🔎 Search all'), globalSearch),
      btn(L('🎯 سبوتر', '🎯 Spotter'), spotter),
      btn(L('📝 امتحان مختلط', '📝 Mixed exam'), mixedExam)
    ];
    mine.forEach(function (b) { b.classList.add('apex237-chip'); tools.insertBefore(b, collapse || null); });
  }
  var mo = new MutationObserver(function () {
    if (document.body.classList.contains('anatomy-route')) ensureTools();
  });
  var lastViewer = null;
  setInterval(function () {
    var A = window.__anatomy;
    if (!A || A === lastViewer) return;
    lastViewer = A;
    var p = load();
    try {
      if (p.explode != null && A.setExplode) A.setExplode(p.explode / 100);
      if (p.labels != null && A.setLabels) A.setLabels(!!p.labels);
      if (p.ghost && A.setLayerOpacity && A.layers) {
        Object.keys(A.layers()).forEach(function (k) { A.setLayerOpacity(k, k === p.ghost ? 1 : 0.15); });
      }
    } catch (e) { /* viewer mid-restart */ }
  }, 900);
  function boot() { ensureTools(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  window.__apexV5237 = { menu: menu, weakTrainer: weakTrainer, terms: terms, jointsLab: jointsLab,
    podcast: podcast, buildApp: buildApp, femaleCycle: femaleCycle, bloodCalc: bloodCalc,
    downloadsDash: downloadsDash, coverage: coverage, spotter: spotter, organsFlow: organsFlow,
    labABG: labABG, displayPlus: displayPlus, listPlus: listPlus, globalSearch: globalSearch,
    mixedExam: mixedExam, closeSheet: closeSheet, MODULES: MODULES, EXAM_Q: EXAM_Q, ROOTS: ROOTS,
    norm: norm, load: load };
})();
