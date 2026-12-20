/* APEX v5.236 — weak systems deep study (lymph/skin/joints), female path,
   CBC interpretation, more inside-organs, display tools (explode /
   transparency / labels). Honest declared limits; Arabic/English only;
   progress autosaved on device. */
(function () {
  'use strict';
  var KEY = 'apex.v5236.progress';
  function lang() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0 ? 'ar' : 'en'; }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(patch) {
    var v = Object.assign(load(), patch);
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    if (window.__apexAutosave) window.__apexAutosave('v5236');
    return v;
  }
  function el(tag, cls, text) { var d = document.createElement(tag); if (cls) d.className = cls; if (text != null) d.textContent = text; return d; }
  function btn(text, fn, cls) { var b = el('button', cls || 'an-chip', text); b.type = 'button'; b.onclick = fn; return b; }

  function jump(sys, pack, re) {
    var A = window.__anatomy; if (!A) return Promise.resolve(false);
    var find = function () {
      var cur = window.__anatomy || A;
      var p = cur.parts.find(function (x) { return re.test(x.en || ''); });
      if (p) { cur.choose(p.i, true); return true; }
      return false;
    };
    var keep = function () {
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

  var sheet = null, timer = 0;
  function closeSheet() { clearInterval(timer); timer = 0; if (sheet) { sheet.remove(); sheet = null; } }
  function openSheet(title, tag) {
    closeSheet();
    var root = document.querySelector('.an-root') || document.body;
    sheet = el('section', 'apex235-sheet apex236-sheet');
    sheet.setAttribute('role', 'region'); sheet.setAttribute('aria-label', title);
    if (tag) sheet.dataset.apex236 = tag;
    var head = el('div', 'apex235-head');
    head.append(el('b', null, title), btn(L('✕ إغلاق', '✕ Close'), closeSheet));
    var body = el('div', 'apex235-body');
    sheet.append(head, body); root.append(sheet);
    return body;
  }
  function stationSheet(cfg, idx, saveKey) {
    var st = { i: Math.max(0, Math.min(cfg.stations.length - 1, idx || 0)) };
    var go = function (i) {
      st.i = i; var patch = {}; patch[saveKey] = i; save(patch);
      var s = cfg.stations[i];
      var body = openSheet(cfg.icon + ' ' + L(cfg.ar, cfg.en), saveKey);
      if (cfg.picker) body.append(cfg.picker());
      body.append(
        el('div', 'apex235-stage', L('محطة ', 'Station ') + (i + 1) + '/' + cfg.stations.length),
        el('h3', null, L(s.ar, s.en)), el('p', null, L(s.bodyAr, s.bodyEn)));
      if (s.trapAr) body.append(el('p', 'apex235-trap', L(s.trapAr, s.trapEn)));
      if (cfg.limitAr) body.append(el('p', 'small muted', L(cfg.limitAr, cfg.limitEn)));
      var dots = el('div', 'apex235-dots');
      cfg.stations.forEach(function (_, k) {
        var b = btn(String(k + 1), function () { go(k); }, k === i ? 'on' : '');
        b.setAttribute('aria-label', L('محطة ', 'Station ') + (k + 1)); dots.append(b);
      });
      var nav = el('div', 'an-act apex235-nav');
      nav.append(btn(L('السابق', 'Previous'), function () { go(Math.max(0, i - 1)); }),
        btn(L('التالي', 'Next'), function () { go(Math.min(cfg.stations.length - 1, i + 1)); }, 'pri'));
      body.append(dots, nav);
      if (s.sys) jump(s.sys, s.pack, s.re);
    };
    go(st.i);
  }

  /* ---------- 1) Weak systems: lymphatic / skin / joints ---------- */
  var WEAK = {
    lymph: { icon: '🌿', ar: 'الجهاز اللمفي — دراسة عميقة', en: 'Lymphatic system — deep study',
      limitAr: 'حد معلن: النموذج ثلاثي الأبعاد فيه 3 عناصر فقط (طحال + فصا التوتة). العقد والأوعية اللمفية غير موجودة في المصدر المفتوح — تُدرَّس هنا نصيًا، والمُبرز في النموذج أقرب بنية حقيقية.',
      limitEn: 'Declared limit: the 3D model has only 3 elements (spleen + thymus lobes). Nodes and lymphatic vessels are absent from the open source — taught here as text; the highlighted 3D part is the nearest real structure.',
      stations: [
        { ar: 'وظيفة اللمف ومساره', en: 'Lymph function & route', sys: 'lymphatic', pack: 'lymphatic', re: /^spleen$/i,
          bodyAr: 'اللمف سائل بيني يُجمع في شعيرات لمفية عمياء النهاية، يمر بعقد لمفية للترشيح المناعي، ثم يعود للدم الوريدي. يوميًا يعود ≈2–3 لتر؛ بدونه يحدث وذمة ويفقد الجسم بروتين البلازما المتسرب.',
          bodyEn: 'Lymph is interstitial fluid collected by blind-ended lymphatic capillaries, filtered through nodes, then returned to venous blood. ≈2–3 L/day returns; without it edema forms and leaked plasma protein is lost.',
          trapAr: 'فخ: اللمف لا يملك مضخة قلبية — تحركه العضلات والصمامات والتنفس.', trapEn: 'Trap: lymph has no heart pump — muscle contraction, valves and breathing move it.' },
        { ar: 'القناة الصدرية واليمينية', en: 'Thoracic & right lymphatic ducts', sys: 'lymphatic', pack: 'lymphatic', re: /^spleen$/i,
          bodyAr: 'القناة الصدرية تصرّف الجسم كله عدا الربع العلوي الأيمن، وتصب عند ملتقى الوريد الوداجي الباطن والتحت ترقوي الأيسر. القناة اليمينية تصرّف الربع العلوي الأيمن فقط إلى الملتقى الأيمن.',
          bodyEn: 'The thoracic duct drains the whole body except the right upper quadrant, emptying at the left internal jugular–subclavian junction. The right lymphatic duct drains only the right upper quadrant to the right junction.',
          trapAr: 'فخ امتحان: الطرف السفلي الأيسر والأيمن معًا إلى القناة الصدرية — التقسيم بالربع العلوي فقط.', trapEn: 'Exam trap: both lower limbs drain to the thoracic duct — the split is only in the upper quadrants.' },
        { ar: 'مجموعات العقد المهمة', en: 'Key node groups', sys: 'lower-exact', pack: 'lower-exact', re: /inguinal lymph node/i,
          bodyAr: 'عنقية (رأس ورقبة)، إبطية (طرف علوي وثدي — مهمة لسرطان الثدي)، أربية (طرف سفلي وعجان)، وحول الأبهر/حرقفية (حوض وبطن). العقد الأربية الحقيقية موجودة في حزمة الطرف السفلي الدقيق — المُبرزة الآن.',
          bodyEn: 'Cervical (head/neck), axillary (upper limb & breast — key in breast cancer), inguinal (lower limb & perineum), para-aortic/iliac (pelvis/abdomen). Real inguinal nodes exist in the lower-exact pack — highlighted now.',
          trapAr: 'فخ: عقدة فيرشو فوق الترقوة اليسرى قد تعني سرطان معدة منتشرًا.', trapEn: 'Trap: Virchow node (left supraclavicular) can signal metastatic gastric cancer.' },
        { ar: 'الطحال', en: 'Spleen', sys: 'lymphatic', pack: 'lymphatic', re: /^spleen$/i,
          bodyAr: 'أكبر عضو لمفي: لب أحمر يرشّح كريات الدم القديمة ويخزن الصفائح (≈ثلثها)، ولب أبيض مناعي. يقع تحت الضلوع 9–11 يسارًا — كسره ينزف بشدة.',
          bodyEn: 'Largest lymphoid organ: red pulp filters old red cells and stores ≈1/3 of platelets; white pulp is immune. Lies under left ribs 9–11 — rupture bleeds heavily.',
          trapAr: 'فخ: بعد استئصال الطحال ترتفع خطورة عدوى المكورات المغلفة — التطعيم أساسي.', trapEn: 'Trap: after splenectomy, encapsulated-bacteria infection risk rises — vaccination is essential.' },
        { ar: 'الغدة التوتية (الثايمس)', en: 'Thymus', sys: 'lymphatic', pack: 'lymphatic', re: /lobe of thymus/i,
          bodyAr: 'في المنصف الأمامي خلف القص، أكبر في الطفولة وتضمر بعد البلوغ. تنضج فيها الخلايا التائية ويُحذف ذاتي التفاعل منها (التسامح المركزي).',
          bodyEn: 'Anterior mediastinum behind the sternum, largest in childhood, involutes after puberty. T cells mature here and self-reactive clones are deleted (central tolerance).',
          trapAr: 'فخ: ورم التوتة يرتبط بالوهن العضلي الوبيل (myasthenia gravis).', trapEn: 'Trap: thymoma is associated with myasthenia gravis.' }
      ] },
    skin: { icon: '🧴', ar: 'الجلد — دراسة عميقة', en: 'Skin — deep study',
      limitAr: 'حد معلن: النموذج سطحي (3 عناصر: جلد وشعر). الطبقات والغدد والبصيلات مجهرية/غير منمذجة — تُدرَّس نصيًا هنا، والمُبرز سطح الجلد الحقيقي.',
      limitEn: 'Declared limit: the model is surface-only (3 elements: skin + hair). Layers, glands and follicles are microscopic/not modeled — taught as text here; highlighted is the real skin surface.',
      stations: [
        { ar: 'طبقات الجلد', en: 'Skin layers', sys: 'skin', pack: 'skin', re: /^skin$/i,
          bodyAr: 'بشرة (epidermis) رقيقة متقرنة تتجدد من الطبقة القاعدية، وأدمة (dermis) وعائية فيها الكولاجين والغدد والبصيلات والمستقبلات، ثم نسيج تحت جلدي دهني للعزل والتوسيد.',
          bodyEn: 'Epidermis: thin keratinized, renewed from the basal layer. Dermis: vascular, with collagen, glands, follicles, receptors. Subcutaneous fat insulates and cushions.',
          trapAr: 'فخ: البشرة بلا أوعية — تتغذى بالانتشار من الأدمة.', trapEn: 'Trap: the epidermis is avascular — fed by diffusion from the dermis.' },
        { ar: 'وظائف الجلد', en: 'Skin functions', sys: 'skin', pack: 'skin', re: /^skin$/i,
          bodyAr: 'حاجز ضد الماء والميكروبات، تنظيم حرارة (عرق وتوسع أوعية)، إحساس، صنع فيتامين D، ومناعة (خلايا لانغرهانس). أكبر عضو في الجسم (≈2 م²).',
          bodyEn: 'Barrier to water and microbes, thermoregulation (sweat + vasodilation), sensation, vitamin D synthesis, immunity (Langerhans cells). Largest organ (≈2 m²).',
          trapAr: 'فخ: حرق واسع = فقد سوائل وبروتين وعدوى — الجلد حاجز حيوي لا غلاف فقط.', trapEn: 'Trap: extensive burns = fluid/protein loss and infection — skin is a vital barrier, not just wrapping.' },
        { ar: 'الغدد والشعر والأظافر', en: 'Glands, hair, nails', sys: 'skin', pack: 'skin', re: /hair of head/i,
          bodyAr: 'غدد عرقية إكرينية للتبريد في كل الجسم، وأبوكرينية في الإبط والعجان تنشط بالبلوغ، ودهنية تفرز الزهم في البصيلات. الشعر والأظافر كيراتين من البشرة.',
          bodyEn: 'Eccrine sweat glands cool the whole body; apocrine glands (axilla/perineum) activate at puberty; sebaceous glands secrete sebum into follicles. Hair and nails are epidermal keratin.',
          trapAr: 'فخ: حب الشباب = زهم زائد + انسداد بصيلة + بكتيريا — لا «وسخ» فقط.', trapEn: 'Trap: acne = excess sebum + follicle blockage + bacteria — not simply dirt.' },
        { ar: 'المستقبلات الحسية', en: 'Sensory receptors', sys: 'skin', pack: 'skin', re: /^skin$/i,
          bodyAr: 'مايسنر للمس الخفيف، باتشيني للاهتزاز والضغط العميق، ميركل للمس الدقيق، روفيني للشد، ونهايات حرة للألم والحرارة. كثافتها أعلى في الأصابع والشفتين.',
          bodyEn: 'Meissner: light touch. Pacinian: vibration/deep pressure. Merkel: fine touch. Ruffini: stretch. Free endings: pain/temperature. Densest in fingertips and lips.',
          trapAr: 'فخ: الألم والحرارة بنهايات حرة — لذلك إحساسهما أبطأ وأقل تحديدًا للمكان.', trapEn: 'Trap: pain/temperature use free endings — slower and less precisely localized.' },
        { ar: 'القطاعات الجلدية Dermatomes', en: 'Dermatomes', sys: 'nervous', pack: 'nervous', re: /spinal cord/i,
          bodyAr: 'كل جذر شوكي يغذي قطاعًا جلديًا: C6 الإبهام، T4 الحلمة، T10 السرة، L4 الركبة/الساق الإنسية، S1 القدم الوحشية. خريطة سريعة لتحديد مستوى الإصابة.',
          bodyEn: 'Each spinal root supplies a skin segment: C6 thumb, T4 nipple, T10 umbilicus, L4 knee/medial leg, S1 lateral foot. A fast map for lesion level.',
          trapAr: 'فخ: ألم الزائدة يبدأ حول السرة (T10) قبل أن يستقر بالحفرة الحرقفية اليمنى.', trapEn: 'Trap: appendicitis pain starts periumbilical (T10) before localizing to the right iliac fossa.' }
      ] },
    joints: { icon: '🦴', ar: 'المفاصل — دراسة عميقة', en: 'Joints — deep study',
      limitAr: 'حد معلن: قسم المفاصل العام 35 عنصرًا فقط. أربطة الركبة والهلالات حقيقية في «الطرف السفلي الدقيق» وتُبرز من هناك؛ أربطة الكتف/الورك غير مفصلة في المصدر.',
      limitEn: 'Declared limit: the general joints section has only 35 elements. Knee ligaments and menisci are real in Lower limb exact and highlighted from there; shoulder/hip ligaments are not detailed in the source.',
      stations: [
        { ar: 'تصنيف المفاصل', en: 'Joint classification', sys: 'joints', pack: 'joints', re: /calcaneal tendon|interosseous membrane/i,
          bodyAr: 'ليفية (دروز الجمجمة — ثابتة)، غضروفية (أقراص بين الفقرات، ارتفاق العانة — حركة قليلة)، وزلالية (معظم مفاصل الأطراف — حركة حرة).',
          bodyEn: 'Fibrous (skull sutures — fixed), cartilaginous (intervertebral discs, pubic symphysis — slight movement), synovial (most limb joints — free movement).',
          trapAr: 'فخ: القرص بين الفقرات مفصل غضروفي ثانوي، لا زلالي.', trapEn: 'Trap: the intervertebral disc is a secondary cartilaginous joint, not synovial.' },
        { ar: 'المفصل الزلالي من الداخل', en: 'Inside a synovial joint', sys: 'lower-exact', pack: 'lower-exact', re: /medial meniscus/i,
          bodyAr: 'غضروف مفصلي زجاجي يقلل الاحتكاك، كبسولة ليفية، غشاء زلالي يفرز سائلًا مغذيًا ومزلقًا، وأربطة تثبت. الهلال الإنسي الحقيقي مُبرز الآن من حزمة الطرف الدقيق.',
          bodyEn: 'Hyaline articular cartilage cuts friction; fibrous capsule; synovial membrane secretes nourishing lubricant; ligaments stabilize. The real medial meniscus is highlighted from the exact pack.',
          trapAr: 'فخ: الغضروف المفصلي بلا أوعية ولا أعصاب — يتغذى من السائل الزلالي ويشفى ببطء.', trapEn: 'Trap: articular cartilage has no vessels or nerves — fed by synovial fluid, heals slowly.' },
        { ar: 'الركبة: الصليبيان والهلالان', en: 'Knee: cruciates & menisci', sys: 'lower-exact', pack: 'lower-exact', re: /anterior cruciate ligament/i,
          bodyAr: 'الصليبي الأمامي ACL يمنع انزلاق الظنبوب للأمام، والخلفي PCL للخلف. الهلالان يوزعان الحمل ويعمّقان التجويف. إصابة ACL: «فرقعة» وتورم سريع وعدم ثبات.',
          bodyEn: 'ACL stops the tibia sliding forward; PCL backward. Menisci distribute load and deepen the socket. ACL tear: a “pop”, rapid swelling, instability.',
          trapAr: 'فخ: الثلاثي التعيس = ACL + رباط جانبي إنسي + هلال إنسي.', trapEn: 'Trap: unhappy triad = ACL + medial collateral + medial meniscus.' },
        { ar: 'أنواع المفاصل الزلالية', en: 'Synovial joint types', sys: 'skeleton', pack: 'upper', re: /humerus/i,
          bodyAr: 'كروي (كتف/ورك — كل الاتجاهات)، رزي (مرفق/ركبة تقريبًا — ثني وبسط)، محوري (أطلس/محور — دوران الرأس)، سرجي (إبهام)، ولقمي ومسطح.',
          bodyEn: 'Ball-and-socket (shoulder/hip — all directions), hinge (elbow — flexion/extension), pivot (atlanto-axial — head rotation), saddle (thumb), condyloid and plane.',
          trapAr: 'فخ: الكتف الأكثر حركة والأقل ثباتًا — الأكثر خلعًا؛ الورك أثبت بكبسولة وأربطة قوية.', trapEn: 'Trap: shoulder is most mobile, least stable — dislocates most; hip is far more stable.' },
        { ar: 'حركات المفصل ومصطلحاتها', en: 'Joint movements', sys: 'lower-exact', pack: 'lower-exact', re: /posterior cruciate ligament/i,
          bodyAr: 'ثني/بسط، إبعاد/تقريب، دوران إنسي/وحشي، كب/استلقاء (ساعد)، ثني ظهري/أخمصي (كاحل). المصطلح الدقيق نصف الإجابة في الامتحان العملي.',
          bodyEn: 'Flexion/extension, abduction/adduction, medial/lateral rotation, pronation/supination (forearm), dorsiflexion/plantarflexion (ankle). Precise terms are half the practical-exam answer.',
          trapAr: 'فخ: الإبعاد بعيد عن خط المنتصف — وإصبع القدم الثاني هو مرجع القدم لا خط الجسم.', trapEn: 'Trap: abduction is away from midline — for toes the reference is the 2nd toe, not the body midline.' }
      ] }
  };
  function weakPicker(cur) {
    var row = el('div', 'an-act');
    Object.keys(WEAK).forEach(function (k) {
      row.append(btn(WEAK[k].icon + ' ' + L(WEAK[k].ar.split(' —')[0], WEAK[k].en.split(' —')[0]),
        function () { weakSystem(k, 0); }, k === cur ? 'pri' : 'an-chip'));
    });
    return row;
  }
  function weakSystem(id, idx) { save({ weakLast: id });
    var cfg = Object.assign({}, WEAK[id] || WEAK.lymph);
    cfg.picker = function () { return weakPicker(id); };
    stationSheet(cfg, idx == null ? (load()['weak-' + id] || 0) : idx, 'weak-' + id);
  }

  /* ---------- 2) Female path (real HRA parts, honest scope) ---------- */
  var FEMALE = { icon: '♀', ar: 'مسار الأنثى الحقيقية (HRA)', en: 'Real female path (HRA)',
    limitAr: 'حد معلن: 62 عنصرًا أنثويًا حقيقيًا (HRA/HuBMAP CC BY 4.0) — تناسلي وثدي وحوض، وليست جسم أنثى كاملًا. الحزمة خفيفة فقط (≈0.31 MB) وتُحفظ على جهازك بعد أول فتح.',
    limitEn: 'Declared limit: 62 real female elements (HRA/HuBMAP CC BY 4.0) — reproductive, breast and pelvis, not a complete female body. Light pack only (≈0.31 MB), autosaved after first open.',
    stations: [
      { ar: 'الرحم', en: 'Uterus', sys: 'female-hra', pack: 'female-hra', re: /body of uterus/i,
        bodyAr: 'عضو عضلي أجوف: قاع وجسم وعنق. بطانته تتجدد كل دورة، وعضلته تنقبض في الولادة. يميل للأمام عادة فوق المثانة (anteverted).',
        bodyEn: 'Hollow muscular organ: fundus, body, cervix. Endometrium renews each cycle; myometrium contracts in labour. Usually anteverted over the bladder.',
        trapAr: 'فخ: عنق الرحم يُفحص بمسحة Pap — سرطان العنق مرتبط بـHPV وقابل للوقاية بالتطعيم والفحص.', trapEn: 'Trap: the cervix is screened by Pap smear — cervical cancer is HPV-linked and preventable by vaccine + screening.' },
      { ar: 'المبيضان والأنبوبان', en: 'Ovaries & uterine tubes', sys: 'female-hra', pack: 'female-hra', re: /ovary/i,
        bodyAr: 'المبيض ينتج البويضة والإستروجين/البروجسترون. الأنبوب (فالوب) يلتقط البويضة بأهدابه، والإخصاب غالبًا في الأمبولة (ampulla) أوسع أجزائه.',
        bodyEn: 'Ovary produces the oocyte and estrogen/progesterone. The tube captures the oocyte with fimbriae; fertilization usually occurs in the ampulla, its widest part.',
        trapAr: 'فخ: الحمل خارج الرحم غالبًا أنبوبي — ألم ونزف بعد انقطاع دورة = طارئ حتى يثبت العكس.', trapEn: 'Trap: ectopic pregnancy is usually tubal — pain + bleeding after missed period is an emergency until proven otherwise.' },
      { ar: 'الأربطة والأوعية الرحمية', en: 'Uterine ligaments & vessels', sys: 'female-hra', pack: 'female-hra', re: /uterine artery/i,
        bodyAr: 'المستدير يثبت الميل الأمامي، والقلبي (cardinal) الدعم الرئيسي من الجانبين، والرحمي العجزي للخلف. الشريان الرحمي فرع من الحرقفي الباطن ويعبر فوق الحالب.',
        bodyEn: 'Round ligament maintains anteversion; cardinal ligaments are the main lateral support; uterosacral supports posteriorly. Uterine artery (from internal iliac) crosses over the ureter.',
        trapAr: 'فخ جراحي: «الماء تحت الجسر» — الحالب يمر تحت الشريان الرحمي، فاحذره في استئصال الرحم.', trapEn: 'Surgical trap: “water under the bridge” — ureter passes under the uterine artery; protect it in hysterectomy.' },
      { ar: 'الثدي', en: 'Breast', sys: 'female-hra', pack: 'female-hra', re: /mammary lobes/i,
        bodyAr: 'فصوص غدية تنتج الحليب، قنوات لبنية إلى الحلمة، وأربطة معلقة (Cooper) للدعم. التصريف اللمفي غالبًا للإبط — أول محطة لانتشار سرطان الثدي.',
        bodyEn: 'Glandular lobes make milk; lactiferous ducts lead to the nipple; Cooper suspensory ligaments support. Lymph drains mainly to the axilla — first station for breast cancer spread.',
        trapAr: 'فخ: انكماش الجلد/الحلمة قد يعني شد أربطة Cooper بورم — علامة لا تُهمل.', trapEn: 'Trap: skin/nipple retraction can mean Cooper ligaments pulled by a tumour — never ignore it.' },
      { ar: 'حوض الأنثى', en: 'Female pelvis', sys: 'female-hra', pack: 'female-hra', re: /ilium/i,
        bodyAr: 'أوسع وأقصر من حوض الذكر، مدخل بيضوي وزاوية تحت عانية واسعة (>90°) — تكيّف للولادة. عظام حقيقية من نفس مصدر HRA مُبرزة الآن.',
        bodyEn: 'Wider and shallower than the male pelvis, oval inlet, wide subpubic angle (>90°) — adapted for childbirth. Real HRA pelvis bones highlighted now.',
        trapAr: 'فخ: قياس الحوض مهم في الولادة — أضيق مستوى عمليًا هو الشوكتان الإسكيتان.', trapEn: 'Trap: pelvic dimensions matter in labour — the ischial spines mark the narrowest practical plane.' }
    ] };
  function femalePath(idx) { stationSheet(FEMALE, idx == null ? (load().female || 0) : idx, 'female'); }

  /* ---------- 3) Blood deep: CBC interpretation trainer ---------- */
  var CBC_CASES = [
    { qAr: 'Hb 9 g/dL، MCV 68 fL (منخفض)، RDW مرتفع. التشخيص الأرجح؟', qEn: 'Hb 9 g/dL, MCV 68 fL (low), RDW high. Most likely?',
      opts: [['أنيميا نقص حديد', 'Iron-deficiency anemia'], ['أنيميا نقص B12', 'B12-deficiency anemia'], ['كثرة حمر', 'Polycythemia']], ok: 0,
      whyAr: 'صغر الكريات (MCV منخفض) + تفاوت أحجام (RDW مرتفع) = نقص حديد كلاسيكيًا. ابحث عن مصدر فقد دم.', whyEn: 'Microcytic (low MCV) + high RDW = classic iron deficiency. Look for a blood-loss source.' },
    { qAr: 'Hb 10، MCV 112 fL (مرتفع)، لسان أملس مؤلم. الأرجح؟', qEn: 'Hb 10, MCV 112 fL (high), sore smooth tongue. Most likely?',
      opts: [['نقص حديد', 'Iron deficiency'], ['نقص B12/فولات', 'B12/folate deficiency'], ['نزف حاد', 'Acute bleeding']], ok: 1,
      whyAr: 'كبر الكريات (MCV مرتفع) = خلل صنع DNA: نقص B12 أو فولات. B12 يضيف أعراضًا عصبية.', whyEn: 'Macrocytic (high MCV) = defective DNA synthesis: B12 or folate deficiency. B12 adds neurological signs.' },
    { qAr: 'WBC 18,000 مع عدلات 85% وحمى. التفسير؟', qEn: 'WBC 18,000 with 85% neutrophils and fever. Interpretation?',
      opts: [['عدوى فيروسية', 'Viral infection'], ['عدوى بكتيرية غالبًا', 'Likely bacterial infection'], ['حساسية', 'Allergy']], ok: 1,
      whyAr: 'كثرة بيضاء بعدلات = بكتيري غالبًا. اللمفاويات ترتفع في الفيروسي، والحمضات في الطفيليات/الحساسية.', whyEn: 'Neutrophilic leukocytosis = usually bacterial. Lymphocytes rise in viral, eosinophils in parasites/allergy.' },
    { qAr: 'صفائح 40,000 مع نقط نزفية جلدية (petechiae). الخطر؟', qEn: 'Platelets 40,000 with skin petechiae. The risk?',
      opts: [['تجلط زائد', 'Excess clotting'], ['نزف سطحي/مخاطي', 'Superficial/mucosal bleeding'], ['لا خطر', 'No risk']], ok: 1,
      whyAr: 'نقص الصفائح = نزف سطحي (جلد ولثة وأنف). نزف المفاصل العميق = نقص عوامل تجلط لا صفائح.', whyEn: 'Low platelets = superficial bleeding (skin, gums, nose). Deep joint bleeding = clotting-factor deficiency, not platelets.' },
    { qAr: 'Hb 17.5، هيماتوكريت 54% عند مدخن يعيش بمرتفعات. الأرجح؟', qEn: 'Hb 17.5, hematocrit 54% in a smoker at altitude. Most likely?',
      opts: [['أنيميا', 'Anemia'], ['كثرة حمر ثانوية لنقص الأكسجين', 'Secondary polycythemia from hypoxia'], ['جفاف فقط دائمًا', 'Always just dehydration']], ok: 1,
      whyAr: 'نقص أكسجين مزمن (مرتفعات/تدخين/رئة) يرفع الإريثروبويتين فتزيد الكريات — تعويض قد يضر بلزوجة الدم.', whyEn: 'Chronic hypoxia (altitude/smoking/lung) raises erythropoietin and red-cell mass — compensation that can harm via viscosity.' },
    { qAr: 'أي مؤشر يفرّق نقص الحديد عن الثلاسيميا الصغرى؟', qEn: 'Which index helps separate iron deficiency from thalassemia trait?',
      opts: [['RDW مرتفع في نقص الحديد', 'RDW high in iron deficiency'], ['MCV طبيعي في الاثنين', 'MCV normal in both'], ['الصفائح صفر', 'Platelets zero']], ok: 0,
      whyAr: 'في الثلاسيميا الصغرى الكريات صغيرة لكن متجانسة (RDW طبيعي غالبًا) والعدد محفوظ نسبيًا؛ نقص الحديد متفاوت الأحجام.', whyEn: 'In thalassemia trait cells are small but uniform (RDW usually normal) with preserved count; iron deficiency is variable-sized.' }
  ];
  function cbcTrainer(idx) {
    var i = Math.max(0, Math.min(CBC_CASES.length - 1, idx || 0));
    var c = CBC_CASES[i];
    var body = openSheet(L('🩸 تفسير صورة الدم CBC', '🩸 CBC interpretation'), 'cbc');
    var p = load();
    body.append(el('div', 'apex235-stage', L('حالة ', 'Case ') + (i + 1) + '/' + CBC_CASES.length +
      ' · ' + L('نتيجتك المحفوظة: ', 'Saved score: ') + (p.cbcScore || 0) + '/' + (p.cbcAnswered || 0)),
      el('h3', null, L(c.qAr, c.qEn)));
    var out = el('div', 'small');
    var row = el('div', 'an-act');
    c.opts.forEach(function (o, k) {
      row.append(btn(L(o[0], o[1]), function () {
        var ok = k === c.ok; var cur = load();
        save({ cbcScore: (cur.cbcScore || 0) + (ok ? 1 : 0), cbcAnswered: (cur.cbcAnswered || 0) + 1, cbcCase: i });
        out.textContent = (ok ? '✅ ' : '❌ ') + L(c.whyAr, c.whyEn);
        row.querySelectorAll('button').forEach(function (b, bi) { b.disabled = true; if (bi === c.ok) b.classList.add('pri'); });
      }));
    });
    var nav = el('div', 'an-act apex235-nav');
    nav.append(btn(L('الحالة السابقة', 'Previous case'), function () { cbcTrainer(i - 1); }),
      btn(L('الحالة التالية', 'Next case'), function () { cbcTrainer((i + 1) % CBC_CASES.length); }, 'pri'));
    body.append(row, out,
      el('p', 'small', L('مؤشرات سريعة: MCV 80–100 fL (حجم الكرية) · MCH 27–33 pg · RDW 11.5–14.5% (تفاوت الأحجام) · هيماتوكريت ≈40–50%. الإرقاء: انقباض وعاء ← سدادة صفائح ← شبكة فيبرين ← انحلال الجلطة.',
        'Quick indices: MCV 80–100 fL (cell size) · MCH 27–33 pg · RDW 11.5–14.5% (size variation) · hematocrit ≈40–50%. Hemostasis: vasoconstriction → platelet plug → fibrin mesh → clot dissolution.')),
      el('p', 'small muted', L('مديات تعليمية تختلف بين المختبرات — ليست تشخيصًا.', 'Educational ranges vary by lab — not diagnosis.')), nav);
  }

  /* ---------- 4) More inside-organs ---------- */
  var ORGANS2 = {
    brain: { icon: '🧠', ar: 'داخل الدماغ', en: 'Inside the brain',
      limitAr: 'حد معلن: الفصوص والبنى الكبيرة منمذجة؛ المشابك والنواقل مجهرية/كيميائية وتُدرَّس نصيًا.',
      limitEn: 'Declared limit: lobes and large structures are modeled; synapses and transmitters are microscopic/chemical, taught as text.',
      stations: [
        { ar: 'الفصوص الأربعة', en: 'The four lobes', sys: 'nervous', pack: 'nervous', re: /frontal lobe|cerebrum|brain/i,
          bodyAr: 'جبهي: حركة وتخطيط وشخصية. جداري: إحساس. صدغي: سمع وذاكرة. قذالي: بصر. الشق المركزي يفصل الحركي (أمام) عن الحسي (خلف).',
          bodyEn: 'Frontal: movement, planning, personality. Parietal: sensation. Temporal: hearing, memory. Occipital: vision. Central sulcus separates motor (front) from sensory (back).',
          trapAr: 'فخ: إصابة بروكا (جبهي) = فهم سليم وكلام متعثر؛ فيرنيكه (صدغي) = كلام طليق بلا معنى.', trapEn: 'Trap: Broca (frontal) = comprehension intact, speech broken; Wernicke (temporal) = fluent but meaningless speech.' },
        { ar: 'السائل الدماغي الشوكي', en: 'Cerebrospinal fluid', sys: 'nervous', pack: 'nervous', re: /spinal cord/i,
          bodyAr: 'يُنتج في الضفائر المشيمية بالبطينات (≈500 مل/يوم، والحجم الكلي ≈150 مل)، يحمي ويغذي، ويُمتص في الجيوب الوريدية. انسداد تصريفه = استسقاء.',
          bodyEn: 'Made by choroid plexus in ventricles (≈500 mL/day; total ≈150 mL), cushions and nourishes, absorbed into venous sinuses. Blocked drainage = hydrocephalus.',
          trapAr: 'فخ: البزل القطني أسفل L3–L4 لأن الحبل الشوكي ينتهي عند L1–L2.', trapEn: 'Trap: lumbar puncture below L3–L4 because the cord ends at L1–L2.' },
        { ar: 'الحاجز الدموي الدماغي', en: 'Blood–brain barrier', sys: 'nervous', pack: 'nervous', re: /brain|cerebrum/i,
          bodyAr: 'وصلات محكمة بين خلايا بطانة شعيرات الدماغ تمنع معظم المواد والأدوية — حماية وعبء علاجي معًا. الجلوكوز يعبر بناقل خاص.',
          bodyEn: 'Tight junctions in brain capillary endothelium block most substances and drugs — protection and therapeutic obstacle in one. Glucose crosses by a specific transporter.',
          trapAr: 'فخ: ليست كل المضادات تعبر الحاجز — اختيار علاج التهاب السحايا يراعي ذلك.', trapEn: 'Trap: not all antibiotics cross the barrier — meningitis drug choice depends on it.' }
      ] },
    gut: { icon: '🍽', ar: 'داخل الجهاز الهضمي', en: 'Inside the gut',
      limitAr: 'حد معلن: الأعضاء الكبيرة منمذجة؛ الزغابات والإنزيمات مجهرية/كيميائية وتُدرَّس نصيًا.',
      limitEn: 'Declared limit: large organs are modeled; villi and enzymes are microscopic/chemical, taught as text.',
      stations: [
        { ar: 'المعدة', en: 'Stomach', sys: 'digestive', pack: 'digestive', re: /stomach/i,
          bodyAr: 'حمض HCl ينشّط الببسينوجين إلى ببسين ويقتل الميكروبات؛ المخاط والبيكربونات يحميان الجدار. الخلط يحوّل الطعام إلى كيموس.',
          bodyEn: 'HCl activates pepsinogen to pepsin and kills microbes; mucus + bicarbonate protect the wall. Churning makes chyme.',
          trapAr: 'فخ: العامل الداخلي من خلايا المعدة الجدارية لازم لامتصاص B12 — فقدانه = أنيميا خبيثة.', trapEn: 'Trap: intrinsic factor from parietal cells is required for B12 absorption — its loss = pernicious anemia.' },
        { ar: 'الأمعاء الدقيقة والامتصاص', en: 'Small intestine & absorption', sys: 'digestive', pack: 'digestive', re: /jejunum|ileum|small intestine/i,
          bodyAr: 'الزغابات والخملات الدقيقة تضاعف السطح لمئات الأمتار المربعة. الحديد والكالسيوم في الاثني عشر، B12 وأملاح الصفراء في اللفائفي الطرفي.',
          bodyEn: 'Villi and microvilli multiply surface to hundreds of square metres. Iron/calcium in duodenum; B12 and bile salts in terminal ileum.',
          trapAr: 'فخ: استئصال اللفائفي الطرفي = نقص B12 وإسهال دهني.', trapEn: 'Trap: terminal ileum resection = B12 deficiency and fatty diarrhea.' },
        { ar: 'البنكرياس والصفراء', en: 'Pancreas & bile', sys: 'digestive', pack: 'digestive', re: /pancreas/i,
          bodyAr: 'البنكرياس يفرز إنزيمات (ليباز، أميلاز، تربسين) وبيكربونات تعادل الحمض، وهرمونات (إنسولين/غلوكاغون). الصفراء تستحلب الدهون بلا إنزيمات.',
          bodyEn: 'Pancreas secretes enzymes (lipase, amylase, trypsin), bicarbonate to neutralize acid, and hormones (insulin/glucagon). Bile emulsifies fat, with no enzymes.',
          trapAr: 'فخ: الصفراء ليست إنزيمًا — استحلاب فيزيائي يزيد سطح الدهن لليباز.', trapEn: 'Trap: bile is not an enzyme — physical emulsification increases fat surface for lipase.' }
      ] },
    eye: { icon: '👁', ar: 'داخل العين', en: 'Inside the eye',
      limitAr: 'حد معلن: كرة العين وعضلاتها منمذجة؛ الشبكية طبقيًا والمستقبلات الضوئية مجهرية وتُدرَّس نصيًا.',
      limitEn: 'Declared limit: eyeball and muscles are modeled; retinal layers and photoreceptors are microscopic, taught as text.',
      stations: [
        { ar: 'مسار الضوء والانكسار', en: 'Light path & refraction', sys: 'sensory', pack: 'sensory', re: /eyeball|cornea|lens/i,
          bodyAr: 'قرنية (أقوى انكسار) ← حدقة تنظم الكمية ← عدسة للتركيز الدقيق (تكيف) ← شبكية. الصورة على الشبكية مقلوبة ومعكوسة.',
          bodyEn: 'Cornea (strongest refraction) → pupil regulates amount → lens fine-focuses (accommodation) → retina. The retinal image is inverted and reversed.',
          trapAr: 'فخ: قصر النظر صورة أمام الشبكية (عدسة مقعرة)؛ طوله خلفها (محدبة).', trapEn: 'Trap: myopia focuses in front of the retina (concave lens); hyperopia behind it (convex).' },
        { ar: 'الشبكية والبقعة', en: 'Retina & macula', sys: 'sensory', pack: 'sensory', re: /retina|eyeball/i,
          bodyAr: 'عصي للرؤية الليلية، ومخاريط للألوان والحدة تتركز في البقعة/النقرة. القرص البصري بلا مستقبلات = البقعة العمياء.',
          bodyEn: 'Rods for night vision; cones for colour and acuity, concentrated in macula/fovea. The optic disc has no receptors = blind spot.',
          trapAr: 'فخ: اعتلال الشبكية السكري سبب رئيسي للعمى — فحص قاع العين دوري لمرضى السكري.', trapEn: 'Trap: diabetic retinopathy is a leading cause of blindness — regular fundus checks in diabetes.' },
        { ar: 'ضغط العين والجلوكوما', en: 'Eye pressure & glaucoma', sys: 'sensory', pack: 'sensory', re: /eyeball/i,
          bodyAr: 'الخلط المائي يُنتج ويُصرّف بتوازن؛ انسداد التصريف يرفع الضغط ويدمر العصب البصري تدريجيًا — غالبًا بلا ألم حتى يتقدم فقد البصر المحيطي.',
          bodyEn: 'Aqueous humour production and drainage balance; blocked drainage raises pressure and slowly destroys the optic nerve — often painless until peripheral vision is lost.',
          trapAr: 'فخ: الجلوكوما «سارق البصر الصامت» — الكشف المبكر بالفحص لا بالأعراض.', trapEn: 'Trap: glaucoma is the “silent thief of sight” — detected by screening, not symptoms.' }
      ] },
    bone: { icon: '🦴', ar: 'داخل العظم والعضلة', en: 'Inside bone & muscle',
      limitAr: 'حد معلن: العظام والعضلات الكبيرة منمذجة؛ الخلايا العظمية والألياف العضلية مجهرية وتُدرَّس نصيًا.',
      limitEn: 'Declared limit: bones and large muscles are modeled; bone cells and muscle fibres are microscopic, taught as text.',
      stations: [
        { ar: 'إعادة تشكيل العظم', en: 'Bone remodeling', sys: 'skeleton', pack: 'lower', re: /femur/i,
          bodyAr: 'ناقضات العظم تهدم، وبانيات العظم تبني، والخلايا العظمية تستشعر الحمل. التوازن يتأثر بالكالسيوم وفيتامين D وهرمون جار الدرقية والحركة.',
          bodyEn: 'Osteoclasts resorb, osteoblasts build, osteocytes sense load. Balance is driven by calcium, vitamin D, PTH and mechanical loading.',
          trapAr: 'فخ: هشاشة العظام = هدم يفوق البناء؛ الكسر قد يكون أول عرض.', trapEn: 'Trap: osteoporosis = resorption outpacing formation; a fracture may be the first sign.' },
        { ar: 'انقباض العضلة: الخيوط المنزلقة', en: 'Muscle contraction: sliding filaments', sys: 'muscles', pack: 'leg', re: /quadriceps|rectus femoris/i,
          bodyAr: 'كالسيوم يكشف مواقع الارتباط على الأكتين، رؤوس الميوسين تسحب، وATP يفك الارتباط ويعيد الشحن. الساركومير يقصر دون أن تقصر الخيوط نفسها.',
          bodyEn: 'Calcium exposes actin binding sites, myosin heads pull, ATP detaches and re-cocks them. The sarcomere shortens; filaments themselves do not.',
          trapAr: 'فخ: بلا ATP تبقى الرؤوس ملتصقة — أساس التيبس الرمي بعد الموت.', trapEn: 'Trap: without ATP heads stay attached — the basis of rigor mortis.' },
        { ar: 'أنواع الألياف العضلية', en: 'Muscle fibre types', sys: 'muscles', pack: 'leg', re: /soleus|gastrocnemius/i,
          bodyAr: 'بطيئة مؤكسدة (I) للتحمل والوضعية كالنعلية، وسريعة (II) للقوة والسرعة مع تعب أسرع. التدريب يكيّف النسب جزئيًا.',
          bodyEn: 'Slow oxidative (I) for endurance/posture like soleus; fast (II) for power/speed, fatiguing sooner. Training partly adapts the mix.',
          trapAr: 'فخ: عدّاء الماراثون أليافه البطيئة أكثر؛ العدّاء السريع عكسه — وراثة وتدريب معًا.', trapEn: 'Trap: marathoners carry more slow fibres, sprinters the reverse — genetics plus training.' }
      ] }
  };
  function organs2Picker(cur) {
    var row = el('div', 'an-act');
    Object.keys(ORGANS2).forEach(function (k) {
      row.append(btn(ORGANS2[k].icon + ' ' + L(ORGANS2[k].ar.replace('داخل ', ''), ORGANS2[k].en.replace('Inside the ', '').replace('Inside ', '')),
        function () { organ2(k, 0); }, k === cur ? 'pri' : 'an-chip'));
    });
    return row;
  }
  function organ2(id, idx) { save({ organ2Last: id });
    var cfg = Object.assign({}, ORGANS2[id] || ORGANS2.brain);
    cfg.picker = function () { return organs2Picker(id); };
    stationSheet(cfg, idx == null ? (load()['organ2-' + id] || 0) : idx, 'organ2-' + id);
  }

  /* ---------- 5) Display tools: explode / transparency / labels ---------- */
  function displayTools() {
    var A = window.__anatomy;
    var body = openSheet(L('🎛 أدوات العرض', '🎛 Display tools'), 'display');
    body.append(el('p', 'small', L('تباعد الأجزاء (Explode) — تنفصل عن المركز للدراسة، والتسميات واللمس يتبعانها.',
      'Explode — parts spread from the centre for study; labels and tapping follow them.')));
    var exVal = el('b', 'small', Math.round(((A && A.explode) || 0) * 100) + '%');
    var ex = el('input'); ex.type = 'range'; ex.min = '0'; ex.max = '100'; ex.step = '1';
    ex.value = String(Math.round(((A && A.explode) || 0) * 100));
    ex.setAttribute('aria-label', L('تباعد الأجزاء', 'Explode amount'));
    ex.oninput = function () {
      exVal.textContent = ex.value + '%';
      var target = Number(ex.value) / 100;
      var slider = document.querySelector('.an-bar input[aria-label*="تباعد"], .an-bar input[aria-label*="Exploded"]');
      if (slider) slider.value = ex.value;
      var cur = window.__anatomy;
      if (cur && cur.setExplode) { /* smooth animate (setExplode itself is instant) */
        var from = cur.explode || 0, t0 = Date.now();
        var iv = setInterval(function () {
          var k = Math.min(1, (Date.now() - t0) / 320);
          if (window.__anatomy) window.__anatomy.setExplode(from + (target - from) * k);
          if (k >= 1) clearInterval(iv);
        }, 30);
      }
      save({ explode: Number(ex.value) });
    };
    var exRow = el('div', 'an-act'); exRow.append(ex, exVal);
    [0, 50, 100].forEach(function (v) {
      exRow.append(btn(v + '%', function () { ex.value = String(v); ex.oninput(); }));
    });
    body.append(exRow);
    body.append(el('p', 'small', L('شفافية الطبقة الحالية — اختر نسبة أو حرّك المنزلق في اللوحة (خطوات 5%).',
      'Current-layer transparency — pick a preset or use the panel slider (5% steps).')));
    var opRow = el('div', 'an-act');
    [15, 40, 70, 100].forEach(function (v) {
      opRow.append(btn(v + '%', function () {
        var cur = window.__anatomy;
        if (cur && cur.setLayerOpacity) cur.setLayerOpacity(cur.curSys, v / 100);
        save({ opacity: v, opacitySys: cur.curSys });
        opRow.querySelectorAll('button').forEach(function (b) { b.classList.remove('pri'); });
        this.classList.add('pri');
      }));
    });
    body.append(opRow);
    var labRow = el('div', 'an-act');
    var labBtn = btn('', function () {
      var cur = window.__anatomy; if (!cur) return;
      cur.setLabels(!cur.labelsOn); save({ labels: !!cur.labelsOn }); syncLab();
    });
    function syncLab() {
      var on = !!(window.__anatomy && window.__anatomy.labelsOn);
      labBtn.textContent = on ? L('🏷 الأسماء: ظاهرة', '🏷 Labels: on') : L('🏷 الأسماء: مخفية (تظهر باللمس)', '🏷 Labels: off (tap to reveal)');
      labBtn.setAttribute('aria-pressed', String(on));
    }
    syncLab();
    labRow.append(labBtn, btn(L('⛶ تأطير النموذج', '⛶ Frame model'), function () {
      if (window.__anatomy && window.__anatomy.frameAll) window.__anatomy.frameAll();
    }));
    body.append(labRow, el('p', 'small muted', L('تفضيلاتك تُحفظ على الجهاز تلقائيًا.', 'Your preferences autosave on this device.')));
  }

  /* ---------- entry chips in the tools row ---------- */
  function ensureTools() {
    var tools = document.querySelector('.an-root .an-studio .apex235-tools');
    if (!tools || tools.dataset.apex236) return;
    tools.dataset.apex236 = '1';
    var collapse = tools.querySelector('.apex235-collapse');
    var mine = [
      btn(L('🌿 لمفي/جلد/مفاصل', '🌿 Lymph/skin/joints'), function () { weakSystem(load().weakLast || 'lymph'); }),
      btn(L('♀ مسار الأنثى', '♀ Female path'), function () { femalePath(); }),
      btn(L('🩸 تفسير CBC', '🩸 CBC trainer'), function () { cbcTrainer(load().cbcCase || 0); }),
      btn(L('🧠 أعضاء أكثر', '🧠 More organs'), function () { organ2(load().organ2Last || 'brain'); }),
      btn(L('🎛 تباعد/شفافية/أسماء', '🎛 Explode/opacity/labels'), function () { displayTools(); })
    ];
    mine.forEach(function (b) { b.classList.add('apex236-chip'); tools.insertBefore(b, collapse || null); });
  }
  var mo = new MutationObserver(function () {
    if (document.body.classList.contains('anatomy-route')) ensureTools();
  });
  /* LOD upgrade restarts the viewer and resets explode/opacity/labels:
     re-apply the saved display preferences to the new viewer instance. */
  var lastViewer = null;
  setInterval(function () {
    var A = window.__anatomy;
    if (!A || A === lastViewer) return;
    lastViewer = A;
    var p = load();
    try {
      if (p.explode != null && A.setExplode) A.setExplode(p.explode / 100);
      if (p.opacity != null && p.opacitySys && A.setLayerOpacity) A.setLayerOpacity(p.opacitySys, p.opacity / 100);
      if (p.labels != null && A.setLabels) A.setLabels(!!p.labels);
    } catch (e) { /* viewer mid-restart */ }
  }, 900);
  function boot() { ensureTools(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  window.__apexV5236 = { weakSystem: weakSystem, femalePath: femalePath, cbcTrainer: cbcTrainer,
    organ2: organ2, displayTools: displayTools, closeSheet: closeSheet, WEAK: WEAK, FEMALE: FEMALE, CBC_CASES: CBC_CASES, ORGANS2: ORGANS2 };
})();
