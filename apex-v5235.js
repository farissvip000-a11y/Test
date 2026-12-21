/* APEX v5.235 — full blood journey (heart→lungs→arteries→capillaries→veins),
   blood components, inside organs (kidney function deep), collapsible panel,
   one-tap framing. Arabic/English only. Progress autosaved on device;
   3D packs autosaved by the service worker after first download. */
(function () {
  'use strict';
  var KEY = 'apex.v5235.progress';
  function lang() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0 ? 'ar' : 'en'; }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(patch) {
    var v = Object.assign(load(), patch);
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    if (window.__apexAutosave) window.__apexAutosave('v5235');
    return v;
  }
  function el(tag, cls, text) { var d = document.createElement(tag); if (cls) d.className = cls; if (text != null) d.textContent = text; return d; }
  function btn(text, fn, cls) { var b = el('button', cls || 'an-chip', text); b.type = 'button'; b.onclick = fn; return b; }

  /* ---------- 3D jump: open the real pack, select the real part ---------- */
  function jump(sys, pack, re) {
    var A = window.__anatomy; if (!A) return Promise.resolve(false);
    var find = function () {
      var cur = window.__anatomy || A; // viewer restarts replace __anatomy
      var p = cur.parts.find(function (x) { return re.test(x.en || ''); });
      if (p) { cur.choose(p.i, true); return true; }
      return false;
    };
    var keep = function () { // LOD upgrade restarts the viewer and drops selection: re-pin
      var n = 0; var iv = setInterval(function () {
        n++; var cur = window.__anatomy;
        var selP = cur && cur.sel >= 0 ? cur.parts[cur.sel] : null;
        if (!selP || !re.test(selP.en || '')) find();
        if (n >= 10) clearInterval(iv);
      }, 800);
    };
    if (find()) { keep(); return Promise.resolve(true); }
    try { A.openSystem(sys, pack); } catch (e) { return Promise.resolve(false); }
    return new Promise(function (res) {
      var t0 = Date.now();
      var iv = setInterval(function () {
        if (find() || Date.now() - t0 > 9000) { clearInterval(iv); keep(); res(true); }
      }, 350);
    });
  }

  /* ---------- sheet shell ---------- */
  var sheet = null, timer = 0;
  function closeSheet() { clearInterval(timer); timer = 0; if (sheet) { sheet.remove(); sheet = null; } }
  function openSheet(title) {
    closeSheet();
    var root = document.querySelector('.an-root') || document.body;
    sheet = el('section', 'apex235-sheet');
    sheet.setAttribute('role', 'region'); sheet.setAttribute('aria-label', title);
    var head = el('div', 'apex235-head');
    head.append(el('b', null, title), btn(L('✕ إغلاق', '✕ Close'), closeSheet));
    var body = el('div', 'apex235-body');
    sheet.append(head, body); root.append(sheet);
    return body;
  }
  function dots(n, i, go) {
    var d = el('div', 'apex235-dots');
    for (var k = 0; k < n; k++) (function (k) {
      var b = btn(String(k + 1), function () { go(k); }, k === i ? 'on' : '');
      b.setAttribute('aria-label', L('محطة ', 'Station ') + (k + 1));
      d.append(b);
    })(k);
    return d;
  }
  function nav(i, n, go, playState) {
    var row = el('div', 'an-act apex235-nav');
    row.append(btn(L('السابق', 'Previous'), function () { go(Math.max(0, i - 1)); }));
    var play = btn(playState.on ? L('إيقاف ⏸', 'Pause ⏸') : L('تشغيل ▶', 'Play ▶'), function () {
      playState.on = !playState.on; clearInterval(timer);
      if (playState.on) timer = setInterval(function () {
        if (playState.i >= n - 1) { clearInterval(timer); playState.on = false; go(playState.i); return; }
        go(playState.i + 1);
      }, 3200);
      go(playState.i);
    }, 'pri');
    row.append(play, btn(L('التالي', 'Next'), function () { go(Math.min(n - 1, i + 1)); }));
    return row;
  }

  /* ---------- 1) Full blood journey ---------- */
  var JOURNEY = [
    { icon: '🫀', ar: 'القلب الأيمن — دم فقير بالأكسجين', en: 'Right heart — oxygen-poor blood',
      sys: 'cardiovascular', pack: 'heart', re: /wall of ventricle|cavity of ventricle/i,
      bodyAr: 'الدم الوريدي يصل الأذين الأيمن من الأجوفين، يعبر الصمام ثلاثي الشرفات إلى البطين الأيمن، ثم يُضخ في الشريان الرئوي. تشبع الأكسجين هنا ≈75% وضغط البطين الأيمن ≈25/5 mmHg — دائرة ضغط منخفض.',
      bodyEn: 'Venous blood reaches the right atrium from the venae cavae, crosses the tricuspid valve to the right ventricle, then is pumped into the pulmonary artery. Saturation ≈75%, RV pressure ≈25/5 mmHg — a low-pressure circuit.',
      trapAr: 'فخ: الشريان الرئوي يحمل دمًا غير مؤكسج — «شريان» تعني بعيدًا عن القلب، لا مؤكسجًا.',
      trapEn: 'Trap: the pulmonary artery carries deoxygenated blood — “artery” means away from the heart, not oxygenated.' },
    { icon: '🫁', ar: 'الرئتان — تبادل الغازات', en: 'Lungs — gas exchange',
      sys: 'respiratory', pack: 'respiratory', re: /bronchial tree|trachea/i,
      bodyAr: 'في الشعيرات حول الحويصلات: O₂ يدخل وCO₂ يخرج بالانتشار. PaO₂ يرتفع من ≈40 إلى ≈100 mmHg والتشبع من 75% إلى ≈98%. النموذج يُظهر الشجرة القصبية؛ الحويصلات نفسها أصغر من أن تُنمذج هنا (معلن).',
      bodyEn: 'In alveolar capillaries O₂ enters and CO₂ leaves by diffusion. PaO₂ rises ≈40→100 mmHg, saturation 75%→≈98%. The model shows the bronchial tree; alveoli themselves are below model scale (declared).',
      trapAr: 'فخ: الأوردة الرئوية الأربعة تحمل دمًا مؤكسجًا إلى الأذين الأيسر.',
      trapEn: 'Trap: the four pulmonary veins carry oxygenated blood to the left atrium.' },
    { icon: '🫀', ar: 'القلب الأيسر والأبهر — الضخ الجهازي', en: 'Left heart & aorta — systemic pump',
      sys: 'cardiovascular', pack: 'vessels', re: /^aorta|ascending aorta/i,
      bodyAr: 'من الأذين الأيسر عبر الصمام التاجي إلى البطين الأيسر الأقوى، ثم الأبهر بضغط ≈120/80 mmHg. النتاج القلبي في الراحة ≈5 لتر/دقيقة (70 مل × 72 نبضة).',
      bodyEn: 'Left atrium → mitral valve → powerful left ventricle → aorta at ≈120/80 mmHg. Resting cardiac output ≈5 L/min (70 mL × 72 beats).',
      trapAr: 'فخ: أول فروع الأبهر هي الشرايين التاجية التي تغذي القلب نفسه.',
      trapEn: 'Trap: the first aortic branches are the coronary arteries feeding the heart itself.' },
    { icon: '🔴', ar: 'الشرايين والشرينات — التوزيع والتحكم', en: 'Arteries & arterioles — distribution & control',
      sys: 'cardiovascular', pack: 'vessels', re: /femoral artery/i,
      bodyAr: 'الشرايين العضلية توزّع، والشرينات هي صمام المقاومة الرئيسي: انقباضها يرفع الضغط ويقلل جريان العضو. هنا يبدأ مسار الطرف السفلي في مرجعك (الشريان الفخذي، فصل 13).',
      bodyEn: 'Muscular arteries distribute; arterioles are the main resistance valve: constriction raises pressure and cuts organ flow. Your reference lower-limb route starts here (femoral artery, ch. 13).',
      trapAr: 'فخ: أكبر هبوط في الضغط يحدث عبر الشرينات، لا الشعيرات.',
      trapEn: 'Trap: the biggest pressure drop is across arterioles, not capillaries.' },
    { icon: '🧬', ar: 'الشعيرات — التبادل الحقيقي', en: 'Capillaries — the real exchange',
      sys: 'cardiovascular', pack: 'vessels', re: /dorsalis pedis artery/i,
      bodyAr: 'جدار من طبقة واحدة، سرعة جريان هي الأبطأ، ومساحة مقطع كلية هي الأكبر: O₂ والغذاء للخلايا، وCO₂ والفضلات للدم. الشعيرات نفسها دون مقياس النموذج (معلن) — المُبرز هنا شريان ظهر القدم قبل شبكتها.',
      bodyEn: 'One-cell wall, slowest flow velocity, largest total cross-section: O₂ and nutrients out, CO₂ and waste in. Capillaries are below model scale (declared) — highlighted is dorsalis pedis before its network.',
      trapAr: 'فخ: بطء الجريان الشعيري مقصود — يعطي زمنًا للتبادل.',
      trapEn: 'Trap: slow capillary flow is by design — it buys exchange time.' },
    { icon: '🔵', ar: 'الأوردة — العودة إلى القلب', en: 'Veins — return to the heart',
      sys: 'cardiovascular', pack: 'vessels', re: /inferior vena cava|femoral vein/i,
      bodyAr: 'الوريدات تجمع الدم، والأوردة تعيده بصمامات تمنع الرجوع ومضخة عضلة الساق تدفع لأعلى، حتى الأجوف السفلي فالأذين الأيمن — وتُغلق الدائرة. مرجعك: فصل 14.',
      bodyEn: 'Venules collect; veins return blood with valves preventing backflow and the calf muscle pump pushing upward, to the IVC and right atrium — circuit closed. Your reference: ch. 14.',
      trapAr: 'فخ: معظم حجم الدم (≈64%) مخزون في الأوردة — أوعية سعة.',
      trapEn: 'Trap: most blood volume (≈64%) sits in veins — capacitance vessels.' }
  ];
  function bloodJourney(start) {
    var st = { i: Math.max(0, Math.min(JOURNEY.length - 1, start != null ? start : (load().blood || 0))), on: false };
    var go = function (i) {
      st.i = i; save({ blood: i });
      var s = JOURNEY[i];
      var body = openSheet(L('🩸 رحلة الدم الكاملة — قلب، رئتان، شرايين، شعيرات، أوردة', '🩸 Full blood journey — heart, lungs, arteries, capillaries, veins'));
      body.dataset.apex235 = 'journey';
      var bar = el('div', 'apex235-bar'); bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-valuenow', String(i + 1)); bar.setAttribute('aria-valuemax', String(JOURNEY.length));
      var fill = el('i'); fill.style.width = Math.round((i + 1) / JOURNEY.length * 100) + '%'; bar.append(fill);
      body.append(el('div', 'apex235-stage', s.icon + ' ' + L('محطة ', 'Station ') + (i + 1) + '/' + JOURNEY.length), bar,
        el('h3', null, L(s.ar, s.en)), el('p', null, L(s.bodyAr, s.bodyEn)),
        el('p', 'apex235-trap', L(s.trapAr, s.trapEn)), dots(JOURNEY.length, i, go), nav(i, JOURNEY.length, go, st),
        el('p', 'small muted', L('محفوظ تلقائيًا على جهازك — يعمل أوفلاين بعد أول تنزيل.', 'Autosaved on your device — offline after first download.')));
      jump(s.sys, s.pack, s.re);
    };
    go(st.i);
  }

  /* ---------- 2) Blood components ---------- */
  var COMPONENTS = [
    { id: 'plasma', pct: 55, color: '#e8c766', ar: 'البلازما', en: 'Plasma',
      bodyAr: '≈55% من حجم الدم: ماء ≈92% + بروتينات (ألبومين للضغط الأسموزي، غلوبولينات للمناعة، فيبرينوجين للتجلط) + أملاح وغذاء وهرمونات وفضلات.',
      bodyEn: '≈55% of blood volume: ≈92% water + proteins (albumin for oncotic pressure, globulins for immunity, fibrinogen for clotting) + salts, nutrients, hormones, waste.',
      trapAr: 'فخ: المصل (serum) = بلازما بلا فيبرينوجين بعد التجلط.', trapEn: 'Trap: serum = plasma minus fibrinogen after clotting.' },
    { id: 'rbc', pct: 44, color: '#c62828', ar: 'كريات الدم الحمراء', en: 'Red blood cells',
      bodyAr: 'الهيماتوكريت ≈40–50%. العدد ≈4.5–5.5 مليون/µL، الهيموغلوبين ≈13–17 (ذكر) و12–15 (أنثى) g/dL. بلا نواة، قرص مقعر، عمرها ≈120 يومًا وتُكسَّر في الطحال.',
      bodyEn: 'Hematocrit ≈40–50%. Count ≈4.5–5.5 million/µL, hemoglobin ≈13–17 (male) / 12–15 (female) g/dL. No nucleus, biconcave disc, ≈120-day lifespan, removed in spleen.',
      trapAr: 'فخ: نقصها = أنيميا؛ زيادتها = كثرة الحمر (polycythemia).', trapEn: 'Trap: too few = anemia; too many = polycythemia.' },
    { id: 'wbc', pct: 0.7, color: '#7e57c2', ar: 'كريات الدم البيضاء', en: 'White blood cells',
      bodyAr: '≈4,000–11,000/µL. العدلات 40–70% (بكتيريا)، اللمفاويات 20–40% (فيروسات ومناعة)، الوحيدات 2–8%، الحمضات 1–4% (طفيليات وحساسية)، القعدات <1% (هيستامين).',
      bodyEn: '≈4,000–11,000/µL. Neutrophils 40–70% (bacteria), lymphocytes 20–40% (viral/immune), monocytes 2–8%, eosinophils 1–4% (parasites/allergy), basophils <1% (histamine).',
      trapAr: 'فخ: ارتفاع العدلات بكتيري غالبًا؛ اللمفاويات فيروسي غالبًا.', trapEn: 'Trap: neutrophilia usually bacterial; lymphocytosis usually viral.' },
    { id: 'plt', pct: 0.3, color: '#ef8f3c', ar: 'الصفائح الدموية', en: 'Platelets',
      bodyAr: '≈150,000–400,000/µL، شظايا خلايا نواء، عمرها 7–10 أيام. تصنع السدادة الأولية في الإرقاء (hemostasis) قبل شبكة الفيبرين.',
      bodyEn: '≈150,000–400,000/µL, megakaryocyte fragments, 7–10-day lifespan. They form the primary plug in hemostasis before the fibrin mesh.',
      trapAr: 'فخ: نقص الصفائح = نزف سطحي (petechiae)؛ نقص عوامل التجلط = نزف عميق.', trapEn: 'Trap: low platelets = superficial bleeding (petechiae); factor deficiency = deep bleeding.' }
  ];
  function bloodComponents(selId) {
    var cur = COMPONENTS.find(function (c) { return c.id === (selId || load().component); }) || COMPONENTS[0];
    save({ component: cur.id });
    var body = openSheet(L('🧫 مكونات الدم', '🧫 Blood components'));
    body.dataset.apex235 = 'components';
    var tube = el('div', 'apex235-tube'); tube.setAttribute('aria-hidden', 'true');
    COMPONENTS.forEach(function (c) {
      var seg = el('i'); seg.style.height = Math.max(2, c.pct) + '%'; seg.style.background = c.color;
      seg.title = L(c.ar, c.en) + ' ' + c.pct + '%'; tube.append(seg);
    });
    var row = el('div', 'an-act');
    COMPONENTS.forEach(function (c) {
      row.append(btn(L(c.ar, c.en) + ' · ' + c.pct + '%', function () { bloodComponents(c.id); }, c.id === cur.id ? 'pri' : 'an-chip'));
    });
    var out = el('div', 'small');
    var quiz = el('div', null);
    quiz.append(el('b', 'small', L('اختبر نفسك: أي مكوّن بلا نواة وعمره 120 يومًا؟', 'Test yourself: which component has no nucleus and lives 120 days?')));
    var qr = el('div', 'an-act');
    COMPONENTS.forEach(function (c) {
      qr.append(btn(L(c.ar, c.en), function () {
        var ok = c.id === 'rbc'; var p = load();
        save({ score: (p.score || 0) + (ok ? 1 : 0), answered: (p.answered || 0) + 1 });
        out.textContent = ok ? L('✅ صحيح', '✅ Correct') : L('❌ حاول تاني', '❌ Try again');
      }));
    });
    quiz.append(qr, out);
    body.append(tube, el('p', 'small muted', L('شريحة البيضاء والصفائح مكبّرة بصريًا للرؤية؛ النسب الحقيقية 0.7% و0.3%.', 'WBC/platelet bands are enlarged for visibility; true shares are 0.7% and 0.3%.')), row, el('h3', null, L(cur.ar, cur.en)), el('p', null, L(cur.bodyAr, cur.bodyEn)),
      el('p', 'apex235-trap', L(cur.trapAr, cur.trapEn)), quiz,
      el('p', 'small muted', L('مديات مرجعية تعليمية — تختلف قليلًا بين المختبرات، ليست تشخيصًا.', 'Educational reference ranges — vary slightly by lab, not diagnosis.')));
  }

  /* ---------- 3) Inside organs, kidney function deep ---------- */
  var ORGANS = {
    kidney: { icon: '🫘', ar: 'داخل الكلية — الوظيفة', en: 'Inside the kidney — function',
      sys: 'urinary', pack: 'urinary', re: /^kidney$/i,
      steps: [
        ['الترشيح الكبيبي', 'Glomerular filtration', 'كل كلية ≈مليون نفرون. معدل الترشيح GFR ≈125 مل/دقيقة = ≈180 لتر/يوم يُرشَّح، ويُعاد امتصاص ≈99% منه. النموذج يُظهر الكلية كاملة؛ النفرون مجهري (معلن).', '≈1 million nephrons per kidney. GFR ≈125 mL/min = ≈180 L/day filtered, ≈99% reabsorbed. Model shows the whole kidney; the nephron is microscopic (declared).'],
        ['الأنبوبة القريبة PCT', 'Proximal tubule (PCT)', 'تعيد امتصاص ≈65% من الماء والصوديوم، وكل الجلوكوز والأحماض الأمينية تقريبًا، ومعظم البيكربونات.', 'Reabsorbs ≈65% of water and sodium, nearly all glucose and amino acids, most bicarbonate.'],
        ['عروة هنلي', 'Loop of Henle', 'تصنع تدرج التركيز في النخاع: النازل يفقد ماء، والصاعد يضخ NaCl دون ماء — أساس تركيز البول.', 'Builds the medullary gradient: descending loses water, ascending pumps NaCl without water — the basis of urine concentration.'],
        ['الأنبوبة البعيدة والقناة الجامعة', 'Distal tubule & collecting duct', 'ADH يفتح قنوات الماء (بول مركز)، والألدوستيرون يعيد Na⁺ ويطرد K⁺/H⁺. الناتج النهائي بول ≈1–2 لتر/يوم.', 'ADH opens water channels (concentrated urine); aldosterone reclaims Na⁺, excretes K⁺/H⁺. Final urine ≈1–2 L/day.'],
        ['وظائف هرمونية', 'Endocrine roles', 'إريثروبويتين لصنع كريات الدم، تفعيل فيتامين D، الرينين لضغط الدم (RAAS)، وضبط الحمض–القاعدة.', 'Erythropoietin for red-cell production, vitamin D activation, renin for blood pressure (RAAS), acid–base balance.']
      ],
      trapAr: 'فخ: ارتفاع الكرياتينين يعني انخفاض GFR؛ والكلية ليست «مصفاة» فقط — هي غدة صماء أيضًا.',
      trapEn: 'Trap: rising creatinine means falling GFR; the kidney is also an endocrine gland, not just a filter.' },
    heart: { icon: '🫀', ar: 'داخل القلب', en: 'Inside the heart',
      sys: 'cardiovascular', pack: 'heart', re: /leaflet of mitral|wall of ventricle/i,
      steps: [
        ['الحجرات والصمامات', 'Chambers & valves', 'أذينان وبطينان؛ التاجي وثلاثي الشرفات بين الأذين والبطين، والأبهري والرئوي عند المخرج. الصمامات تمنع الرجوع وتقسم الدورتين.', 'Two atria, two ventricles; mitral/tricuspid between atrium and ventricle, aortic/pulmonary at the outlets. Valves prevent backflow and separate the circuits.'],
        ['التوصيل الكهربائي', 'Conduction', 'العقدة الجيبية SA (الناظم) ← الأذينان ← عقدة AV (تأخير) ← حزمة His ← ألياف Purkinje. التأخير يسمح بامتلاء البطينين.', 'SA node (pacemaker) → atria → AV node (delay) → bundle of His → Purkinje fibers. The delay lets ventricles fill.'],
        ['الدورة القلبية', 'Cardiac cycle', 'انقباض أذيني ثم بطيني ثم ارتخاء؛ الصوت الأول إغلاق التاجي/ثلاثي، والثاني إغلاق الأبهري/الرئوي.', 'Atrial then ventricular systole, then diastole; S1 = mitral/tricuspid closure, S2 = aortic/pulmonary closure.']
      ],
      trapAr: 'فخ: البطين الأيسر أسمك جدارًا لأنه يضخ ضد ضغط جهازي.', trapEn: 'Trap: the left ventricle has the thickest wall — it pumps against systemic pressure.' },
    lung: { icon: '🫁', ar: 'داخل الرئة', en: 'Inside the lung',
      sys: 'respiratory', pack: 'respiratory', re: /bronchial tree/i,
      steps: [
        ['الشجرة القصبية', 'Bronchial tree', 'القصبة ← قصبتان رئيسيتان ← فصية ← قطعية ← قصيبات ← حويصلات (≈300 مليون). النموذج يُظهر الشجرة؛ الحويصلات مجهرية (معلن).', 'Trachea → main → lobar → segmental bronchi → bronchioles → ≈300 million alveoli. Model shows the tree; alveoli are microscopic (declared).'],
        ['السرفاكتانت', 'Surfactant', 'خلايا النوع الثاني تفرزه ليخفض التوتر السطحي ويمنع انخماص الحويصلات عند الزفير.', 'Type II cells secrete it to lower surface tension and stop alveoli collapsing on expiration.'],
        ['التهوية/التروية V/Q', 'Ventilation/perfusion', 'تبادل فعال يحتاج هواءً ودمًا معًا في نفس الوحدة؛ اختلال النسبة سبب شائع لنقص الأكسجين.', 'Effective exchange needs air and blood in the same unit; V/Q mismatch is a common cause of hypoxia.']
      ],
      trapAr: 'فخ: القصبة اليمنى أوسع وأقصر وأكثر عمودية — الجسم الغريب يدخلها غالبًا.', trapEn: 'Trap: the right main bronchus is wider, shorter, more vertical — foreign bodies favor it.' },
    liver: { icon: '🟤', ar: 'داخل الكبد', en: 'Inside the liver',
      sys: 'cardiovascular', pack: 'vessels', re: /hepatic vein|liver/i,
      steps: [
        ['إمداد مزدوج', 'Dual supply', 'الوريد البابي ≈75% من الدم (غذاء من الأمعاء) والشريان الكبدي ≈25% (أكسجين). الفصيص الكبدي وحدة مجهرية (معلنة — غير منمذجة).', 'Portal vein ≈75% of flow (nutrients from gut), hepatic artery ≈25% (oxygen). The lobule is microscopic (declared, not modeled).'],
        ['الوظائف', 'Functions', 'صنع الألبومين وعوامل التجلط، إزالة السموم، تخزين الجليكوجين، إنتاج الصفراء، وتكسير كريات الدم القديمة.', 'Makes albumin and clotting factors, detoxifies, stores glycogen, produces bile, breaks down old red cells.']
      ],
      trapAr: 'فخ: دم البابي وريدي لكنه غني بالغذاء — «وريدي» لا تعني عديم الفائدة.', trapEn: 'Trap: portal blood is venous yet nutrient-rich — “venous” does not mean useless.' }
  };
  function insideOrgan(id, stepIdx) {
    var organ = ORGANS[id] || ORGANS.kidney;
    var st = { i: Math.max(0, Math.min(organ.steps.length - 1, stepIdx || 0)), on: false };
    var go = function (i) {
      st.i = i; save({ organ: id, organStep: i });
      var s = organ.steps[i];
      var body = openSheet(organ.icon + ' ' + L(organ.ar, organ.en));
      body.dataset.apex235 = 'organ-' + id;
      var picker = el('div', 'an-act');
      Object.keys(ORGANS).forEach(function (k) {
        picker.append(btn(ORGANS[k].icon + ' ' + L(ORGANS[k].ar.replace('داخل ', '').replace(' — الوظيفة', ''), ORGANS[k].en.replace('Inside the ', '').replace(' — function', '')),
          function () { insideOrgan(k, 0); }, k === id ? 'pri' : 'an-chip'));
      });
      body.append(picker, el('div', 'apex235-stage', L('خطوة ', 'Step ') + (i + 1) + '/' + organ.steps.length),
        el('h3', null, L(s[0], s[1])), el('p', null, L(s[2], s[3])),
        el('p', 'apex235-trap', L(organ.trapAr, organ.trapEn)),
        dots(organ.steps.length, i, go), nav(i, organ.steps.length, go, st));
      jump(organ.sys, organ.pack, organ.re);
    };
    go(st.i);
  }

  /* ---------- collapsible panel + framing + entry chips ---------- */
  function collapsedPref() {
    var v = load().panelCollapsed;
    return v == null ? window.innerWidth <= 480 : !!v; // phone: model first
  }
  function applyCollapsed(studio, on) {
    studio.classList.toggle('apex235-collapsed', on);
    var bar = studio.parentElement && studio.parentElement.querySelector(':scope > .an-bar');
    if (bar) bar.classList.toggle('apex235-collapsed', on);
    var t = studio.querySelector('.apex235-collapse');
    if (t) { t.setAttribute('aria-expanded', String(!on)); t.textContent = on ? L('▸ إظهار اللوحة', '▸ Show panel') : L('▾ طي اللوحة', '▾ Collapse panel'); }
  }
  function ensureTools() {
    var studio = document.querySelector('.an-root .an-studio');
    if (!studio || studio.dataset.apex235) return;
    studio.dataset.apex235 = '1';
    var tools = el('div', 'apex235-tools');
    var collapse = btn('', function () {
      var on = !studio.classList.contains('apex235-collapsed');
      save({ panelCollapsed: on }); applyCollapsed(studio, on);
    }, 'an-chip apex235-collapse');
    tools.append(
      btn(L('🩸 رحلة الدم الكاملة', '🩸 Full blood journey'), function () { bloodJourney(); }),
      btn(L('🧫 مكونات الدم', '🧫 Blood components'), function () { bloodComponents(); }),
      btn(L('🫀 داخل الأعضاء', '🫀 Inside organs'), function () { insideOrgan(load().organ || 'kidney', load().organStep || 0); }),
      btn(L('⛶ تأطير النموذج', '⛶ Frame model'), function () {
        if (window.__anatomy && window.__anatomy.frameAll) window.__anatomy.frameAll();
      }),
      collapse);
    studio.prepend(tools);
    applyCollapsed(studio, collapsedPref());
  }
  var mo = new MutationObserver(function () {
    if (document.body.classList.contains('anatomy-route')) ensureTools();
  });
  function boot() { ensureTools(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  window.__apexV5235 = { bloodJourney: bloodJourney, bloodComponents: bloodComponents, insideOrgan: insideOrgan, closeSheet: closeSheet, JOURNEY: JOURNEY, COMPONENTS: COMPONENTS, ORGANS: ORGANS };
})();
