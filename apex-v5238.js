/* APEX v5.238 — model never covered + evaluation treatment round 2.
   Fariss 2026-12-20 22:47: buttons/explanation beside the model cover it.
   Fix is structural, not cosmetic: every overlay that used to float over
   the canvas (nav, bars, studio, card, lists, sheets, spotter, toasts,
   modals, view buttons, cube, exit) is relocated into reserved layout
   rows outside the stage rectangle. Opening a panel shrinks the stage
   and refits the camera. Also treats weakest eval items: terminology
   roots 33->73, mixed exam 20->40 questions. Arabic/English only. */
(function () {
  'use strict';
  var KEY = 'apex.v5238.layout';
  function lang() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0 ? 'ar' : 'en'; }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(p) { var v = Object.assign(load(), p); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} if (window.__apexAutosave) window.__apexAutosave('v5238'); return v; }
  function el(tag, cls, text) { var d = document.createElement(tag); if (cls) d.className = cls; if (text != null) d.textContent = text; return d; }
  function btn(text, fn, cls) { var b = el('button', cls || 'an-chip', text); b.type = 'button'; b.onclick = fn; return b; }

  var PANEL_SEL = '.an-card,.an-list:not([data-anatomy-regions]),#decisive-spotter,.apex235-sheet,.modal-back'; /* v5.415 regions panel stays in wrap, never the hidden explanation panel */
  var syncing = false, refitTimer = 0, lastPanelHas = false;

  function visible(n) {
    if (!n || n.hidden) return false;
    var s = getComputedStyle(n);
    return s.display !== 'none' && s.visibility !== 'hidden'; // panel itself may be display:none until .has — rects would deadlock
  }
  function refit() {
    clearTimeout(refitTimer);
    refitTimer = setTimeout(function () {
      /* v5.368 freeze fix: choose() already flew to the bone; a second
         frameSel fly + resize here restarted the animation and buttons
         hung after femur appeared. Panel is an overlay now — resize only. */
      window.dispatchEvent(new Event('resize'));
    }, 90);
  }

  function ensureChrome(root) {
    if (root.dataset.apex238 && root._apex238) return;
    // v5.255 merge fix: the dataset flag was set BEFORE the chrome was built;
    // any interruption left dataset set with _apex238 undefined, and sync()
    // then threw on ui.top forever (14 offline-e2e exceptions). Flag now
    // requires the built object, so a half-built chrome self-heals.
    root.dataset.apex238 = '1';
    var pref = load();
    var top = el('div', 'apex238-top');
    top.append(el('span', 'apex238-title', L('🧍 المجسم أولًا', '🧍 Model first')));
    var navBtn = btn(pref.navFold ? L('☰ الأنظمة', '☰ Systems') : L('✕ طي الأنظمة', '✕ Fold systems'), function () {
      var on = root.classList.toggle('apex238-navfold'); save({ navFold: on });
      navBtn.textContent = on ? L('☰ الأنظمة', '☰ Systems') : L('✕ طي الأنظمة', '✕ Fold systems'); refit();
    });
    var viewBtn = btn(L('🧭 الاتجاهات', '🧭 Views'), function () {
      var dock = root.querySelector('.apex238-viewdock');
      if (dock) { var on = dock.classList.toggle('open'); viewBtn.setAttribute('aria-expanded', String(on)); refit(); }
    });
    viewBtn.setAttribute('aria-expanded', 'false');
    var onlyBtn = btn(L('⛶ المجسم فقط', '⛶ Model only'), function () {
      var on = root.classList.toggle('apex238-modelonly');
      onlyBtn.textContent = on ? L('☰ إظهار الأزرار', '☰ Show buttons') : L('⛶ المجسم فقط', '⛶ Model only');
      save({ modelOnly: on }); refit();
    });
    /* v5.377 Fariss: folding the explanation cancels it entirely — it
       never reappears on a new tap/selection. Only the user re-enables
       it, via this one button, and the choice persists. */
    var explainBtn = btn(L('☰ تشغيل الشرح', '☰ Show explanation'), function () {
      save({ explainOff: false });
      root.classList.remove('apex238-explainoff');
      explainBtn.hidden = true;
      sync(); refit();
    });
    explainBtn.hidden = !pref.explainOff;
    top.append(navBtn, viewBtn, onlyBtn, explainBtn);
    root.prepend(top);
    if (pref.navFold) root.classList.add('apex238-navfold');
    if (pref.modelOnly) { root.classList.add('apex238-modelonly'); onlyBtn.textContent = L('☰ إظهار الأزرار', '☰ Show buttons'); }

    var panel = el('section', 'apex238-panel');
    panel.setAttribute('aria-label', L('لوحة الشرح — خارج منطقة المجسم', 'Explanation panel — outside the model area'));
    var bar = el('div', 'apex238-panelbar');
    var title = el('b', null, L('الشرح', 'Explanation'));
    var expandBtn = btn(L('⤢ توسيع', '⤢ Expand'), function () {
      var on = root.classList.toggle('apex238-panelfull');
      expandBtn.textContent = on ? L('⤡ تصغير', '⤡ Shrink') : L('⤢ توسيع', '⤢ Expand'); refit();
    });
    var foldBtn = btn(L('✕ طي الشرح', '✕ Fold panel'), function () {
      /* v5.377: fold = cancel entirely until the user re-enables it.
         Persisted; sync() suppresses every explanation candidate while
         off, so tapping bones/parts never brings it back. */
      save({ explainOff: true });
      root.classList.add('apex238-explainoff');
      if (root._apex238 && root._apex238.explainBtn) root._apex238.explainBtn.hidden = false;
      sync(); refit();
    });
    bar.append(title, expandBtn, foldBtn);
    panel.append(bar);
    var toasts = el('div', 'apex238-toasts');
    root.append(panel, toasts);
    if (pref.explainOff) root.classList.add('apex238-explainoff');
    root._apex238 = { top: top, panel: panel, panelTitle: title, toasts: toasts, explainBtn: explainBtn };
  }

  function ensureViewDock(root) {
    var wrap = root.querySelector('.an'); if (!wrap) return null;
    var dock = wrap.querySelector('.apex238-viewdock');
    if (!dock) {
      dock = el('div', 'apex238-viewdock');
      dock.setAttribute('aria-label', L('أزرار الاتجاه — خارج منطقة المجسم', 'View buttons — outside the model area'));
      var stage = wrap.querySelector('.an-stage');
      if (stage) stage.after(dock); else wrap.prepend(dock);
    }
    return dock;
  }

  function sync() {
    if (syncing) return;
    var root = document.querySelector('.an-root');
    if (!root || !document.body.classList.contains('anatomy-route')) return;
    syncing = true;
    try {
      ensureChrome(root);
      var ui = root._apex238;
      if (!ui || !ui.top || !ui.panel) return; // chrome not built yet; next mutation retries
      var dock = ensureViewDock(root);
      // view buttons + cube + exit + spotter toggle: reserved rows only
      if (dock) root.querySelectorAll('.an-stage .an-views,.an-stage .an-cube-wrap').forEach(function (n) { dock.append(n); });
      root.querySelectorAll(':scope > .an-exit,:scope > .an-spotter-toggle').forEach(function (n) { ui.top.append(n); });
      // load pill: out of the stage, into the reserved top strip
      var pill = root.querySelector('.an-load-pill');
      if (pill && pill.parentElement !== ui.top) ui.top.append(pill);
      // toasts: reserved row
      var toasts = document.getElementById('toasts');
      if (toasts && toasts.parentElement !== ui.toasts) ui.toasts.append(toasts);
      // explanation candidates -> reserved panel row
      root.querySelectorAll(PANEL_SEL).forEach(function (n) {
        if (n.parentElement !== ui.panel) ui.panel.append(n);
      });
      document.querySelectorAll('body > .apex235-sheet,body > .modal-back').forEach(function (n) { ui.panel.append(n); });
      // mutual exclusion: a sheet/modal wins; card/lists wait underneath
      var winner = ui.panel.querySelector('.apex235-sheet,.modal-back');
      var explainOff = !!load().explainOff;
      if (ui.explainBtn) ui.explainBtn.hidden = !explainOff;
      root.classList.toggle('apex238-explainoff', explainOff);
      var anyVisible = false, titleText = '', cardVisible = false;
      ui.panel.querySelectorAll(PANEL_SEL).forEach(function (n) {
        var suppress = (explainOff && !n.classList.contains('an-card') && !n.classList.contains('an-list')) || (winner && n !== winner && !n.classList.contains('apex235-sheet') && !n.classList.contains('modal-back'));
        if (suppress && visible(n)) { n.dataset.apex238Suppressed = '1'; n.style.display = 'none'; }
        else if (!suppress && n.dataset.apex238Suppressed) { delete n.dataset.apex238Suppressed; n.style.display = ''; }
        if (visible(n)) {
          anyVisible = true;
          if (n.classList.contains('an-card')) cardVisible = true;
          if (!titleText) {
            var h = n.querySelector('.apex235-head b,.an-card b,h3,h4');
            titleText = (h && h.textContent.trim()) || n.getAttribute('aria-label') || '';
          }
        }
      });
      /* Fariss 2026-12-29: tapped Flexor carpi radialis, label showed but
         no card — the open Layers drawer squeezed/covered the card row.
         Selecting a structure closes drawers so the card is on screen. */
      if (cardVisible) root.querySelectorAll('.an-drawer:not([hidden])').forEach(function (d) {
        d.hidden = true;
        root.querySelectorAll('.an-tray button[aria-pressed="true"]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      });
      ui.panel.classList.toggle('has', anyVisible);
      root.classList.toggle('apex238-panelopen', anyVisible);
      if (titleText) ui.panelTitle.textContent = titleText.slice(0, 60);
      if (anyVisible !== lastPanelHas) { lastPanelHas = anyVisible; refit(); }
    } finally { syncing = false; }
  }

  /* occlusion audit: visible UI intersecting the canvas rectangle.
     Labels/load-pill annotate the model and are pointer-transparent. */
  function occlusionAudit() {
    var cv = document.querySelector('.an-stage canvas.gl');
    if (!cv) return { ok: false, reason: 'no-canvas' };
    var c = cv.getBoundingClientRect();
    var bad = [];
    document.querySelectorAll('.an-root button,.an-root input,.an-root select,.an-root .an-card,.an-root .an-list,.an-root .apex235-sheet,.an-root .an-nav,.an-root .an-bar,.an-root .an-oldtools,#toasts .toast,.modal-back')
      .forEach(function (n) {
        if (!visible(n) || n.closest('.an-stage')) return;
        var r = n.getBoundingClientRect();
        // Clipped by an overflow ancestor = not actually covering the model.
        var anc = n.parentElement, clipped = false;
        while (anc && anc !== document.body) {
          var cs = getComputedStyle(anc);
          if (/(hidden|auto|scroll)/.test(cs.overflowY + cs.overflowX)) {
            var ar = anc.getBoundingClientRect();
            if (r.bottom <= ar.top + 1 || r.top >= ar.bottom - 1 ||
                r.right <= ar.left + 1 || r.left >= ar.right - 1) { clipped = true; break; }
            // partial clip: shrink rect to the visible part
            r = { top: Math.max(r.top, ar.top), bottom: Math.min(r.bottom, ar.bottom),
                  left: Math.max(r.left, ar.left), right: Math.min(r.right, ar.right) };
          }
          anc = anc.parentElement;
        }
        if (clipped) return;
        var ix = Math.max(0, Math.min(r.right, c.right) - Math.max(r.left, c.left));
        var iy = Math.max(0, Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top));
        if (ix > 2 && iy > 2) bad.push({ el: n.className || n.tagName, text: (n.textContent || '').trim().slice(0, 40), area: Math.round(ix * iy), top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) });
      });
    var stage = document.querySelector('.an-stage').getBoundingClientRect();
    return { ok: bad.length === 0, bad: bad.slice(0, 20),
      canvas: { w: Math.round(c.width), h: Math.round(c.height), top: Math.round(c.top), bottom: Math.round(c.bottom) },
      stage: { w: Math.round(stage.width), h: Math.round(stage.height) },
      panelOpen: !!document.querySelector('.apex238-panel.has') };
  }

  /* ---- evaluation treatment: roots 33->73, exam 20->40 ---- */
  var EXTRA_ROOTS = [
    ['cardio-', 'قلب', 'heart'], ['pulmo-', 'رئة', 'lung'], ['reno-', 'كلية', 'kidney'],
    ['spleno-', 'طحال', 'spleen'], ['chole-', 'مرارة/صفراء', 'bile'], ['cysto-', 'مثانة/كيس', 'bladder/cyst'],
    ['hystero-', 'رحم', 'uterus'], ['oo-', 'بيضة/مبيض', 'egg/ovary'], ['orchido-', 'خصية', 'testis'],
    ['procto-', 'مستقيم/شرج', 'rectum/anus'], ['glosso-', 'لسان', 'tongue'], ['rhino-', 'أنف', 'nose'],
    ['oto-', 'أذن', 'ear'], ['blepharo-', 'جفن', 'eyelid'], ['onycho-', 'ظفر', 'nail'],
    ['tricho-', 'شعر', 'hair'], ['adeno-', 'غدة', 'gland'], ['lipo-', 'دهن', 'fat'],
    ['chondro-', 'غضروف', 'cartilage'], ['teno-', 'وتر', 'tendon'], ['phlebo-', 'وريد', 'vein'],
    ['arterio-', 'شريان', 'artery'], ['lympho-', 'لمف', 'lymph'], ['myelo-', 'نخاع', 'marrow/spinal cord'],
    ['encephalo-', 'دماغ', 'brain'], ['meningo-', 'سحايا', 'meninges'], ['-scopy', 'تنظير', 'visual examination'],
    ['-graphy', 'تصوير/تسجيل', 'recording/imaging'], ['-stomy', 'فغرة/فتحة', 'opening'], ['-plasty', 'إصلاح/تجميل', 'repair'],
    ['-lysis', 'تحلل/فك', 'breakdown'], ['-genesis', 'تكوّن', 'formation'], ['-phagia', 'بلع/أكل', 'eating/swallowing'],
    ['-pnea', 'تنفس', 'breathing'], ['-uria', 'بول', 'urine'], ['-rrhea', 'سيلان', 'flow/discharge'],
    ['-rrhage', 'نزف', 'bursting forth/bleeding'], ['oligo-', 'قليل', 'few/scant'], ['poly-', 'كثير', 'many'],
    ['hemi-', 'نصف', 'half'], ['salpingo-', 'أنبوب رحمي', 'uterine tube']
  ];
  function Q(topic, qAr, qEn, opts, ok, whyAr, whyEn) {
    return { topic: topic, qAr: qAr, qEn: qEn, opts: opts, ok: ok, whyAr: whyAr, whyEn: whyEn };
  }
  var EXTRA_Q = [
    Q('Lymph', 'القناة الصدرية تصب عند ملتقى؟', 'Thoracic duct empties at the junction of?',
      [['الوداجي والتحت ترقوي الأيسرين', 'Left jugular + left subclavian'], ['الأيمنين', 'Right side'], ['البابي والطحالي', 'Portal + splenic']], 0,
      'الملتقى الوريدي الأيسر — لذلك عقدة فيرشو يسارية.', 'Left venous angle — hence Virchow node is left-sided.'),
    Q('Lymph', 'أكبر عضو لمفي؟', 'Largest lymphoid organ?',
      [['اللوزة', 'Tonsil'], ['الطحال', 'Spleen'], ['الزعترية', 'Thymus']], 1,
      'الطحال يرشح الدم؛ العقد ترشح اللمف.', 'Spleen filters blood; nodes filter lymph.'),
    Q('Skin', 'قطاع C6 الجلدي عند؟', 'C6 dermatome is at?',
      [['الإبهام', 'Thumb'], ['الخنصر', 'Little finger'], ['السرة', 'Umbilicus']], 0,
      'C6 إبهام، C8 خنصر، T10 سرة.', 'C6 thumb, C8 little finger, T10 umbilicus.'),
    Q('Skin', 'خلايا ميركل مسؤولة عن؟', 'Merkel cells sense?',
      [['الاهتزاز العميق', 'Deep vibration'], ['اللمس الدقيق والضغط المستمر', 'Fine touch / sustained pressure'], ['الحرارة فقط', 'Heat only']], 1,
      'ميركل في البشرة للمس الدقيق.', 'Merkel cells in epidermis: fine touch.'),
    Q('Joints', 'الغضروف الهلالي الإنسي أكثر إصابة لأنه؟', 'Medial meniscus tears more because it is?',
      [['أقل حركة وارتباطًا بالرباط الجانبي الإنسي', 'Less mobile, attached to MCL'], ['أكبر حجمًا فقط', 'Simply bigger'], ['بلا دم إطلاقًا', 'Totally avascular']], 0,
      'ثباته النسبي يجعله يُحبس بين العظمتين.', 'Its relative fixity traps it between the bones.'),
    Q('Joints', 'مفصل الكتف نوعه وسبب خلعه المتكرر؟', 'Shoulder joint type and why it dislocates?',
      [['كروي، تجويف ضحل مقابل رأس كبير', 'Ball-and-socket, shallow socket vs big head'], ['رزي، أربطة قوية', 'Hinge, strong ligaments'], ['سرجي', 'Saddle']], 0,
      'الحرية الواسعة ثمنها الثبات.', 'Wide mobility trades against stability.'),
    Q('Female', 'هرمون الإباضة المحفز LH يبلغ ذروته؟', 'LH surge occurs?',
      [['قبل الإباضة بيوم تقريبًا', 'About a day before ovulation'], ['أثناء الحيض', 'During menses'], ['بعد الولادة', 'After delivery']], 0,
      'ذروة LH تطلق البويضة بعد 24-36 ساعة.', 'LH surge releases the oocyte 24-36h later.'),
    Q('Female', 'أضيق جزء في قناة الولادة عظميًا؟', 'Narrowest bony part of the birth canal?',
      [['مدخل الحوض', 'Pelvic inlet'], ['مخرج الحوض', 'Pelvic outlet'], ['تجويف الحوض', 'Pelvic cavity']], 0,
      'المدخل أضيق؛ رأس الجنين يتكيف معه.', 'The inlet is narrowest; the fetal head moulds to it.'),
    Q('Blood', 'MCV مرتفع مع Hb منخفض ولسان أملس؟', 'High MCV, low Hb, smooth tongue?',
      [['نقص حديد', 'Iron deficiency'], ['نقص B12/فولات', 'B12/folate deficiency'], ['ثلاسيميا', 'Thalassemia']], 1,
      'أنيميا كبيرة الكريات.', 'Macrocytic anemia.'),
    Q('Blood', 'أول ما ينقص في النزف الحاد مخبريًا؟', 'First lab change in acute bleeding?',
      [['Hb فورًا', 'Hb immediately'], ['لا شيء فورًا — Hb ينقص بعد تعويض السوائل', 'Nothing at once — Hb falls after fluid shift'], ['الصفائح تختفي', 'Platelets vanish']], 1,
      'فقد دم كامل بنفس التركيز أولًا.', 'Whole blood is lost at the same concentration first.'),
    Q('Terms', '«hepatectomy» تعني؟', '“Hepatectomy” means?',
      [['التهاب كبد', 'Liver inflammation'], ['استئصال كبد/جزء منه', 'Liver resection'], ['تضخم كبد', 'Liver enlargement']], 1,
      'hepato- كبد + -ectomy استئصال.', 'hepato- liver + -ectomy removal.'),
    Q('Terms', '«dyspnea» تعني؟', '“Dyspnea” means?',
      [['عسر تنفس', 'Difficult breathing'], ['غياب تنفس', 'Absent breathing'], ['تنفس سريع', 'Fast breathing']], 0,
      'dys- عسر + -pnea تنفس.', 'dys- difficult + -pnea breathing.'),
    Q('Organs', 'النفرون يبدأ بـ؟', 'The nephron begins with?',
      [['الكبيبة ومحفظة بومان', 'Glomerulus + Bowman capsule'], ['حلقة هنلي', 'Loop of Henle'], ['القناة الجامعة', 'Collecting duct']], 0,
      'الترشيح يبدأ في الكبيبة.', 'Filtration starts at the glomerulus.'),
    Q('Organs', 'ADH يعمل أساسًا على؟', 'ADH acts mainly on?',
      [['القناة الجامعة لزيادة إعادة امتصاص الماء', 'Collecting duct: more water reabsorption'], ['الكبيبة لزيادة الترشيح', 'Glomerulus: more filtration'], ['المثانة', 'Bladder']], 0,
      'ADH يركز البول.', 'ADH concentrates urine.'),
    Q('Organs', 'أقوى عضلة تنفسية؟', 'Main muscle of inspiration?',
      [['بين الضلوع الخارجية', 'External intercostals'], ['الحجاب الحاجز', 'Diaphragm'], ['البطنية المستقيمة', 'Rectus abdominis']], 1,
      'الحجاب يقوم بمعظم التهوية الهادئة.', 'Diaphragm does most quiet ventilation.'),
    Q('Blood', 'فصيلة AB+ تستقبل من؟', 'AB+ can receive from?',
      [['O- فقط', 'O- only'], ['كل الفصائل', 'All groups'], ['AB+ فقط', 'AB+ only']], 1,
      'AB+ مستقبل عام للكريات الحمراء.', 'AB+ is the universal RBC recipient.'),
    Q('Lymph', 'لمف الأمعاء الدقيقة يسمى؟', 'Intestinal lymph is called?',
      [['كيلوس', 'Chyle'], ['بلازما', 'Plasma'], ['مصل', 'Serum']], 0,
      'غني بالدهون فيبدو حليبيًا.', 'Fat-rich, hence milky.'),
    Q('Joints', 'سائل المفصل الزليلي وظيفته؟', 'Synovial fluid function?',
      [['تزييت وتغذية الغضروف', 'Lubrication + cartilage nutrition'], ['تجلط', 'Clotting'], ['نقل أكسجين', 'Oxygen transport']], 0,
      'الغضروف بلا أوعية فيتغذى منه.', 'Avascular cartilage feeds from it.'),
    Q('Female', 'جسم أصفر يفرز أساسًا؟', 'Corpus luteum secretes mainly?',
      [['إستروجين فقط', 'Estrogen only'], ['بروجسترون', 'Progesterone'], ['LH', 'LH']], 1,
      'البروجسترون يجهز بطانة الرحم.', 'Progesterone prepares the endometrium.'),
    Q('Skin', 'أسمك جلد في الجسم؟', 'Thickest skin is on the?',
      [['الجفن', 'Eyelid'], ['راحة اليد وباطن القدم', 'Palms and soles'], ['الظهر', 'Back']], 1,
      'جلد سميك بلا شعر في الراحة والباطن.', 'Thick hairless skin on palms/soles.')
  ];
  function extendEval() {
    var V = window.__apexV5237; if (!V || V._apex238) return;
    V._apex238 = true;
    EXTRA_ROOTS.forEach(function (r) {
      if (!V.ROOTS.some(function (x) { return x[0] === r[0]; })) V.ROOTS.push(r);
    });
    EXTRA_Q.forEach(function (q) { V.EXAM_Q.push(q); });
  }
  function ensureChip() {
    var tools = document.querySelector('.an-root .an-oldtools .apex235-tools');
    if (!tools || tools.dataset.apex238) return;
    tools.dataset.apex238 = '1';
    var chip = btn(L('🧩 جذور وأسئلة موسعة', '🧩 More roots & questions'), function () {
      extendEval();
      var V = window.__apexV5237;
      var root = document.querySelector('.an-root');
      var old = root.querySelector('.apex238-sheet'); if (old) old.remove();
      var sheet = el('section', 'apex235-sheet apex238-sheet');
      var head = el('div', 'apex235-head');
      head.append(el('b', null, L('🧩 علاج التقييم: جذور وأسئلة', '🧩 Evaluation treatment: roots & questions')),
        btn(L('✕ إغلاق', '✕ Close'), function () { sheet.remove(); sync(); }));
      var body = el('div', 'apex235-body');
      body.append(el('p', 'small', L(
        'المصطلحات كانت 3.5 والامتحان 6: الجذور الآن ' + V.ROOTS.length + ' والأسئلة المختلطة ' + V.EXAM_Q.length + '، والشرح في لوحة محجوزة لا تغطي المجسم.',
        'Terminology was 3.5, exams 6: roots now ' + V.ROOTS.length + ', mixed questions ' + V.EXAM_Q.length + ', in a reserved panel that never covers the model.')));
      var row = el('div', 'an-act');
      row.append(btn(L('🔤 فكّك المصطلحات', '🔤 Terminology'), function () { sheet.remove(); V.terms(); sync(); }),
        btn(L('📝 امتحان مختلط 40', '📝 Mixed exam 40'), function () { sheet.remove(); V.mixedExam(); sync(); }));
      body.append(row); sheet.append(head, body); root.append(sheet); sync();
    });
    chip.classList.add('apex237-chip');
    var collapse = tools.querySelector('.apex235-collapse');
    tools.insertBefore(chip, collapse || null);
  }

  var syncQueued = false;
  function queueSync() {
    if (syncQueued) return; syncQueued = true;
    setTimeout(function () { syncQueued = false; extendEval(); ensureChip(); sync(); }, 60);
  }
  var mo = new MutationObserver(function (muts) {
    if (!document.body.classList.contains('anatomy-route')) return;
    // Ignore churn inside the panel (heart status text, canvas) — only
    // structural changes outside it can create a new overlay to relocate.
    var relevant = muts.some(function (m) {
      var t = m.target;
      /* perf (Fariss: buttons hang): label/canvas/tray/drawer churn inside
         the stage must never trigger a full panel sync + getComputedStyle. */
      if (t && t.closest && t.closest('.an-stage,.an-tray,.an-drawer') &&
          !(m.type === 'attributes' && m.attributeName === 'hidden' && t.matches && t.matches('.an-card,.an-list'))) return false;
      if (t && t.closest && t.closest('.apex238-panel')) {
        /* Fariss 2026-12-29 root cause: the card already lives inside the
           panel, so choose() unhiding it mutated only inside the panel and
           was ignored — sync never ran, panel.has stayed off, no card. */
        if (m.type === 'attributes' && m.attributeName === 'hidden' && t.matches && t.matches('.an-card,.an-list')) return true;
        return [...m.addedNodes].some(function (n) { return n.nodeType === 1 && n.matches && n.matches('.apex235-sheet,.modal-back'); });
      }
      return true;
    });
    if (relevant) queueSync();
  });
  function boot() {
    extendEval(); ensureChip(); sync();
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    addEventListener('hashchange', function () { setTimeout(sync, 80); });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  window.__apexV5238 = { sync: sync, occlusionAudit: occlusionAudit, refit: refit,
    extraRoots: EXTRA_ROOTS.length, extraQ: EXTRA_Q.length };
})();

/* APEX v5.238b — beating heart pump + visible blood tracking with its
   components + function of every system (Fariss 2026-12-20 22:49).
   Abstract chamber/flow diagram (not a schematic organ drawing: the real
   heart is the licensed 3D model above, one tap away). Everything lives
   in the reserved panel row — the model is never covered. */
(function () {
  'use strict';
  function lang() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0 ? 'ar' : 'en'; }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }
  function el(tag, cls, text) { var d = document.createElement(tag); if (cls) d.className = cls; if (text != null) d.textContent = text; return d; }
  function btn(text, fn, cls) { var b = el('button', cls || 'an-chip', text); b.type = 'button'; b.onclick = fn; return b; }
  function sync() { if (window.__apexV5238) window.__apexV5238.sync(); }

  var SYSTEMS_FN = [
    ['skeleton', '🦴 الهيكل العظمي', '🦴 Skeleton', 'الدعم والحماية والحركة مع العضلات، إنتاج خلايا الدم في النقي، مخزن كالسيوم وفوسفات.', 'Support, protection, movement with muscles, blood-cell production in marrow, calcium store.', '206 عظمة عند البالغ · إنتاج ≈200 مليار كرية حمراء/يوم', 'العظم نسيج حي يتجدد، لا هيكل ميت.', 'Bone is living, remodelling tissue.', 'all'],
    ['muscles', '💪 العضلات', '💪 Muscles', 'الحركة والوضعية وإنتاج الحرارة وضخ الدم الوريدي بمضخة الساق.', 'Movement, posture, heat, venous return via calf pump.', '≈40% من وزن الجسم · أكثر من 600 عضلة هيكلية', 'العضلة تسحب فقط، لا تدفع — لذلك توجد مضادات.', 'Muscles only pull, never push — hence antagonists.', 'all'],
    ['joints', '🦵 المفاصل', '🦵 Joints', 'السماح بالحركة بدرجات مضبوطة وتوزيع الحمل، والسائل الزليلي يزيت ويغذي الغضروف.', 'Controlled movement and load distribution; synovial fluid lubricates and feeds cartilage.', 'الركبة أكبر مفصل · الغضروف بلا أوعية', 'ACL يمنع انزلاق الظنبوب للأمام، PCL للخلف.', 'ACL stops tibia sliding forward, PCL backward.', 'joints'],
    ['cardiovascular', '❤️ القلب والأوعية', '❤️ Cardiovascular', 'ضخ الدم: أكسجين وغذاء وهرمونات للخلايا، وفضلات CO₂ للخارج، وتنظيم الضغط والحرارة.', 'Pumps blood: O₂, nutrients, hormones to cells; CO₂ and waste out; pressure and heat regulation.', 'نتاج ≈5 لتر/دقيقة راحة · 70 مل × 72 نبضة · ضغط 120/80', 'الشريان الرئوي يحمل دمًا غير مؤكسج.', 'Pulmonary artery carries deoxygenated blood.', 'heart'],
    ['nervous', '🧠 الأعصاب', '🧠 Nervous', 'استقبال المنبهات ومعالجتها والاستجابة: حس، حركة، ذاكرة، وتنسيق كل الأجهزة.', 'Sensing, processing, responding: sensation, movement, memory, coordination.', '≈86 مليار عصبون · إشارات حتى 120 م/ثانية', 'المادة البيضاء ألياف مغطاة بالميلين، الرمادية أجسام خلايا.', 'White matter is myelinated fibres; grey is cell bodies.', 'nervous'],
    ['digestive', '🍽 الهضمي', '🍽 Digestive', 'تفكيك الطعام ميكانيكيًا وكيميائيًا وامتصاص الغذاء والماء وطرح الفضلات.', 'Mechanical and chemical breakdown, absorption of nutrients and water, waste excretion.', 'طول القناة ≈9 أمتار · امتصاص معظم الغذاء في الصائم', 'العصارة الصفراوية تستحلب الدهن، لا تهضمه كيميائيًا.', 'Bile emulsifies fat; it does not chemically digest it.', 'digestive'],
    ['respiratory', '🫁 التنفسي', '🫁 Respiratory', 'تبادل الغازات: O₂ للداخل وCO₂ للخارج، وتنظيم حموضة الدم والصوت.', 'Gas exchange: O₂ in, CO₂ out; acid-base balance and voice.', 'حجم مدي ≈500 مل · PaO₂ ≈100 mmHg', 'الحجاب الحاجز عضلة الشهيق الرئيسية.', 'Diaphragm is the main inspiratory muscle.', 'respiratory'],
    ['urinary', '🫘 البولي', '🫘 Urinary', 'ترشيح الدم وتنظيم الماء والأملاح والضغط والحموضة وإنتاج الإريثروبويتين وفيتامين D النشط.', 'Filters blood; regulates water, salts, pressure, pH; makes erythropoietin and active vitamin D.', 'GFR ≈125 مل/دقيقة · بول ≈1.5 لتر/يوم', 'ADH يركز البول في القناة الجامعة.', 'ADH concentrates urine in the collecting duct.', 'urinary'],
    ['lymphatic', '🌿 اللمفي', '🌿 Lymphatic', 'تصريف السائل الخلالي، امتصاص دهون الأمعاء، والمناعة عبر العقد والطحال والزعترية.', 'Drains interstitial fluid, absorbs intestinal fat, immunity via nodes, spleen, thymus.', 'هندسة النموذج 3 عناصر فقط (معلن) · لمف ≈2-3 لتر/يوم', 'كل لمف ما تحت الحجاب إلى القناة الصدرية.', 'All lymph below the diaphragm goes to the thoracic duct.', 'lymphatic'],
    ['sensory', '👁 الحسي', '👁 Sensory', 'تحويل الضوء والصوت واللمس والتذوق والشم إلى إشارات عصبية.', 'Converts light, sound, touch, taste, smell into neural signals.', 'القرنية أقوى سطح انكسار في العين', 'العدسة للضبط الدقيق، لا أقوى انكسار.', 'Lens fine-tunes; cornea refracts most.', 'sensory'],
    ['endocrine', '🧪 الصماء', '🧪 Endocrine', 'رسائل هرمونية بطيئة طويلة الأثر: نمو، أيض، سكر، ضغط، تكاثر، بتغذية راجعة.', 'Slow, long-lasting hormonal messages: growth, metabolism, glucose, pressure, reproduction, with feedback.', 'الإنسولين يخفض السكر، الجلوكاجون يرفعه', 'الهرمون يعمل على مستقبلاته فقط مهما انتشر.', 'A hormone acts only where its receptors are.', 'endocrine'],
    ['skin', '🧴 الجلد', '🧴 Skin', 'حاجز حماية، تنظيم حرارة، إحساس، فيتامين D، ومنع فقد الماء.', 'Protective barrier, temperature regulation, sensation, vitamin D, water-loss prevention.', 'أكبر عضو ≈2 م² · هندسة النموذج 3 عناصر (معلن)', 'البشرة بلا أوعية وتتغذى بالانتشار.', 'Epidermis is avascular, fed by diffusion.', 'skin'],
    ['lower-exact', '🦵 الطرف السفلي الدقيق', '🦵 Lower limb exact', 'أعصاب وأربطة وهلالات ولفافة وعقد الطرف السفلي مرتبطة بمرجع سامح دوز صفحة بصفحة.', 'Lower-limb nerves, ligaments, menisci, fascia, nodes linked page-by-page to the Sameh Doss reference.', '142 درسًا · 133 فعلي/8 بديل معلن/1 غائب', 'البديل المعلن ليس تطابقًا — اقرأ التسمية.', 'A declared proxy is not an exact match — read the label.', 'lower-exact'],
  ];

  var STATIONS = [
    [0.00, '🩸 أوردة الجسم — دم فقير بالأكسجين عائد', '🩸 Body veins — oxygen-poor blood returning'],
    [0.14, 'الأذين الأيمن — يستقبل من الأجوفين', 'Right atrium — receives from venae cavae'],
    [0.28, 'البطين الأيمن — يضخ للرئتين (25/5)', 'Right ventricle — pumps to lungs (25/5)'],
    [0.42, '🫁 الرئتان — O₂ يدخل وCO₂ يخرج', '🫁 Lungs — O₂ in, CO₂ out'],
    [0.58, 'الأذين الأيسر — دم مؤكسج من الأوردة الرئوية', 'Left atrium — oxygenated blood from pulmonary veins'],
    [0.70, 'البطين الأيسر — أقوى ضخ (120/80)', 'Left ventricle — strongest pump (120/80)'],
    [0.84, '🔴 الأبهر والشرايين — توزيع للجسم', '🔴 Aorta & arteries — distribution'],
    [0.94, '🧬 الشعيرات — تبادل مع الخلايا', '🧬 Capillaries — exchange with cells']
  ];
  // circuit path (normalized): body -> RA -> RV -> lungs -> LA -> LV -> aorta -> body
  var PATH = [[0.08,0.78],[0.30,0.62],[0.38,0.50],[0.38,0.72],[0.20,0.30],[0.08,0.18],
              [0.30,0.30],[0.55,0.42],[0.62,0.66],[0.78,0.30],[0.92,0.18],[0.92,0.78],[0.55,0.86],[0.08,0.78]];
  function pathPoint(t) {
    var seg = PATH.length - 1, x = ((t % 1) + 1) % 1 * seg, i = Math.floor(x), f = x - i;
    var a = PATH[i], b = PATH[Math.min(seg, i + 1)];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  function stationAt(t) {
    var s = STATIONS[0];
    STATIONS.forEach(function (x) { if (t >= x[0]) s = x; });
    return s;
  }

  var raf = 0;
  /* Living function animation for every system — visible motion, not text.
     Abstract flow/particle diagrams; real anatomy stays the 3D model. */
  var LIVING = {
    skeleton: [['نقي العظم ينتج خلايا الدم', 'Marrow makes blood cells'], ['كالسيوم يدخل ويخرج من العظم', 'Calcium in and out of bone'], ['العظم يتجدد باستمرار', 'Bone constantly remodels']],
    muscles: [['إشارة عصبية تصل العضلة', 'Nerve signal reaches muscle'], ['الساركومير يقصر — انقباض', 'Sarcomere shortens — contraction'], ['استرخاء بعودة الكالسيوم', 'Relaxation as calcium returns']],
    joints: [['المفصل ينثني وينبسط', 'Joint flexes and extends'], ['السائل الزليلي يزيت الغضروف', 'Synovial fluid lubricates cartilage'], ['الأربطة تثبت وتمنع الخلع', 'Ligaments stabilise']],
    cardiovascular: [['القلب يضخ — موجة نبض', 'Heart pumps — pulse wave'], ['الضغط ينتقل في الشرايين', 'Pressure travels in arteries'], ['الدم يعود بالأوردة والصمامات', 'Veins and valves return blood']],
    nervous: [['منبه يولد إشارة', 'Stimulus fires a signal'], ['الإشارة تقفز على المحور', 'Signal jumps along the axon'], ['مشبك ينقل للخلية التالية', 'Synapse passes it on']],
    digestive: [['الطعام يتحرك بالتمعج', 'Food moves by peristalsis'], ['إنزيمات تفكك الغذاء', 'Enzymes break food down'], ['الامتصاص إلى الدم', 'Absorption into blood']],
    respiratory: [['شهيق — هواء يدخل', 'Inhale — air in'], ['تبادل غازات في الحويصلات', 'Gas exchange in alveoli'], ['زفير — CO₂ يخرج', 'Exhale — CO₂ out']],
    urinary: [['الدم يدخل الكبيبة', 'Blood enters the glomerulus'], ['ترشيح: ماء وأملاح وفضلات', 'Filtration: water, salts, waste'], ['إعادة امتصاص ثم بول', 'Reabsorption, then urine']],
    lymphatic: [['سائل خلالي يدخل اللمف', 'Interstitial fluid enters lymph'], ['عقدة لمفية ترشح وتفحص', 'Node filters and inspects'], ['اللمف يعود إلى الوريد', 'Lymph returns to the vein']],
    sensory: [['ضوء وصوت يصلان الحواس', 'Light and sound reach the senses'], ['تحويل إلى إشارات عصبية', 'Converted to nerve signals'], ['الدماغ يفسر الإحساس', 'Brain interprets sensation']],
    endocrine: [['غدة تفرز هرمونًا في الدم', 'Gland releases hormone into blood'], ['الهرمون يصل هدفه', 'Hormone reaches its target'], ['تغذية راجعة توقف الإفراز', 'Feedback switches secretion off']],
    skin: [['حاجز يمنع الجفاف والجراثيم', 'Barrier blocks drying and germs'], ['عرق يبرد الجسم', 'Sweat cools the body'], ['مستقبلات تحس اللمس والحرارة', 'Receptors sense touch and heat']],
    'lower-exact': [['خطوة: عضلات وأعصاب ومفاصل', 'A step: muscles, nerves, joints'], ['مضخة الساق تعيد الدم الوريدي', 'Calf pump returns venous blood'], ['إحساس القدم يوازن الجسم', 'Foot sensation balances the body']],
  };
  var livingRaf = 0;
  function livingCanvas(key) {
    cancelAnimationFrame(livingRaf);
    var wrap = el('div');
    var cv = el('canvas'); cv.width = 680; cv.height = 340;
    cv.style.cssText = 'width:100%;height:auto;display:block;border-radius:14px;background:#141b38';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', L('محاكاة حية متحركة لوظيفة الجهاز', 'Live animated simulation of the system function'));
    var status = el('p', 'small'); status.setAttribute('aria-live', 'polite');
    var GLYPH = { skeleton: '🦴', muscles: '💪', joints: '🦵', cardiovascular: '❤️', nervous: '🧠', digestive: '🍽', respiratory: '🫁', urinary: '🫘', lymphatic: '🌿', sensory: '👁', endocrine: '🧪', skin: '🧴', 'lower-exact': '🦵' };
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var on = !reduced, visible = true;
    var play = btn(on ? L('⏸ إيقاف الحركة', '⏸ Pause motion') : L('▶ تشغيل الحركة', '▶ Play motion'), function () {
      on = !on; play.textContent = on ? L('⏸ إيقاف الحركة', '⏸ Pause motion') : L('▶ تشغيل الحركة', '▶ Play motion');
    });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
    wrap.append(cv, status, play);
    var stages = LIVING[key] || LIVING.cardiovascular;
    var g = cv.getContext('2d'), t = 0, last = performance.now();
    var dots = [];
    for (var i = 0; i < 42; i++) dots.push({ p: i / 42, off: Math.sin(i * 29.3) * 26, r: 4 + (i % 4) });
    var wasConnected = false;
    function draw(now) {
      if (!cv.isConnected) { if (!wasConnected) livingRaf = requestAnimationFrame(draw); return; }
      wasConnected = true;
      now = (typeof now === 'number' && isFinite(now)) ? now : performance.now();
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      if (on && visible && !document.hidden) t = (t + dt / 9) % 1; /* offscreen/hidden: no motion, no battery drain */
      var W = cv.width, H = cv.height, stage = Math.min(2, Math.floor(t * 3));
      g.clearRect(0, 0, W, H);
      var grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, 'rgba(105,72,204,.22)'); grad.addColorStop(1, 'rgba(14,124,102,.20)');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      // flow channel
      g.lineWidth = 34; g.lineCap = 'round'; g.strokeStyle = 'rgba(120,160,255,.28)';
      g.beginPath(); g.moveTo(40, H * 0.55);
      g.bezierCurveTo(W * 0.3, H * (0.55 - 0.22 * Math.sin(t * 6.28)), W * 0.7, H * (0.55 + 0.22 * Math.sin(t * 6.28)), W - 40, H * 0.55);
      g.stroke();
      // filter / organ gate in the middle, pulsing
      var pulse = 1 + 0.10 * Math.sin(now / 280);
      g.fillStyle = 'rgba(255,180,90,.92)';
      g.beginPath(); g.ellipse(W / 2, H * 0.55, 54 * pulse, 74 * pulse, 0, 0, 7); g.fill();
      g.font = '44px system-ui'; g.textAlign = 'center';
      g.fillText(GLYPH[key] || '🧍', W / 2, H * 0.55 + 16); /* the organ itself, not a generic gear */
      // particles: colour changes after the gate (function happens there)
      dots.forEach(function (d, i) {
        var p = (d.p + t) % 1;
        var x = 40 + p * (W - 80);
        var y = H * 0.55 + Math.sin(p * 6.28 + t * 6.28) * H * 0.10 + d.off * 0.5;
        g.beginPath(); g.arc(x, y, d.r, 0, 7);
        g.fillStyle = p < 0.5 ? '#e53935' : i % 5 === 0 ? '#f5f5f5' : '#69f0ae';
        g.fill();
      });
      // stage markers
      stages.forEach(function (s, i) {
        var x = W * (0.18 + i * 0.32);
        g.beginPath(); g.arc(x, H * 0.16, i === stage ? 17 : 12, 0, 7);
        g.fillStyle = i === stage ? '#ffd54f' : 'rgba(255,255,255,.35)'; g.fill();
        g.fillStyle = '#141b38'; g.font = '800 16px system-ui';
        g.fillText(String(i + 1), x, H * 0.16 + 6);
      });
      var txt = L(stages[stage][0], stages[stage][1]);
      if (status.textContent !== txt) status.textContent = '▶ ' + txt;
      livingRaf = requestAnimationFrame(draw);
    }
    draw(performance.now()); // first frame now, not raf-dependent
    return wrap;
  }
  function openHeart() {
    if (window.__apexHeart240) return window.__apexHeart240.open(); /* v5.240 real human heart, no boxes */
    cancelAnimationFrame(raf);
    var root = document.querySelector('.an-root') || document.body;
    var old = root.querySelector('.apex238-heart'); if (old) old.remove();
    var sheet = el('section', 'apex235-sheet apex238-sheet apex238-heart');
    var head = el('div', 'apex235-head');
    head.append(el('b', null, L('❤️ القلب يضخ — تتبع الدم ومكوناته', '❤️ Beating heart — track blood & its components')),
      btn(L('✕ إغلاق', '✕ Close'), function () { cancelAnimationFrame(raf); sheet.remove(); sync(); }));
    var body = el('div', 'apex235-body');
    var cv = el('canvas'); cv.width = 680; cv.height = 520;
    cv.style.cssText = 'width:100%;height:auto;display:block;border-radius:14px;background:#141b38';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', L('محاكاة ضخ القلب وتدفق مكونات الدم', 'Heart pump and blood-component flow simulation'));
    var status = el('p', 'small'); status.setAttribute('aria-live', 'polite');
    var st = { on: true, bpm: 72, t: 0, follow: true,
      show: { rbc: true, wbc: true, plt: true, plasma: true } };
    var parts = [];
    for (var i = 0; i < 96; i++) {
      var type = i < 68 ? 'rbc' : i < 76 ? 'wbc' : 'plt';
      parts.push({ type: type, t: i / 96, off: (Math.sin(i * 37.7) * 0.5) * 0.022, r: type === 'wbc' ? 9 : type === 'rbc' ? 6.5 : 3.2 });
    }
    var scrub = el('input'); scrub.type = 'range'; scrub.min = '0'; scrub.max = '1000'; scrub.value = '0';
    scrub.setAttribute('aria-label', L('موضع قطرة الدم المتتبعة', 'Tracked drop position'));
    scrub.oninput = function () { st.t = Number(scrub.value) / 1000; st.on = false; playBtn.textContent = L('▶ تشغيل', '▶ Play'); };
    var playBtn = btn(L('⏸ إيقاف', '⏸ Pause'), function () {
      st.on = !st.on; playBtn.textContent = st.on ? L('⏸ إيقاف', '⏸ Pause') : L('▶ تشغيل', '▶ Play');
    }, 'pri');
    var bpm = el('input'); bpm.type = 'range'; bpm.min = '40'; bpm.max = '140'; bpm.value = '72';
    bpm.setAttribute('aria-label', L('نبض القلب في الدقيقة', 'Heart rate bpm'));
    var bpmVal = el('span', 'small', '72 bpm');
    bpm.oninput = function () { st.bpm = Number(bpm.value); bpmVal.textContent = bpm.value + ' bpm'; };
    var row = el('div', 'an-act');
    row.append(playBtn,
      btn(L('🎯 تتبع قطرة', '🎯 Follow a drop'), function () { st.follow = !st.follow; }),
      btn(L('⏮ محطة سابقة', '⏮ Prev station'), function () { stepStation(-1); }),
      btn(L('⏭ محطة تالية', '⏭ Next station'), function () { stepStation(1); }),
      btn(L('❤️ القلب الحقيقي 3D', '❤️ Real heart 3D'), function () {
        var A = window.__anatomy; if (!A) return;
        A.openSystem('cardiovascular', 'heart');
        var n = 0, iv = setInterval(function () {
          var cur = window.__anatomy;
          var p = cur && cur.parts.find(function (x) { return /wall of.*ventricle/i.test(x.en || ''); });
          if (p) { cur.choose(p.i, true); clearInterval(iv); }
          if (++n > 24) clearInterval(iv);
        }, 350);
      }));
    function stepStation(d) {
      var idx = 0;
      STATIONS.forEach(function (s, i) { if (st.t >= s[0]) idx = i; });
      idx = (idx + d + STATIONS.length) % STATIONS.length;
      st.t = STATIONS[idx][0] + 0.001; st.on = false;
      playBtn.textContent = L('▶ تشغيل', '▶ Play');
    }
    var compRow = el('div', 'an-act');
    [['rbc', '🔴 كريات حمراء 45%', '🔴 RBC 45%'], ['wbc', '⚪ كريات بيضاء <1%', '⚪ WBC <1%'],
     ['plt', '🟡 صفائح <1%', '🟡 Platelets <1%'], ['plasma', '🟠 بلازما 55%', '🟠 Plasma 55%']
    ].forEach(function (c) {
      var b = btn(L(c[1], c[2]), function () {
        st.show[c[0]] = !st.show[c[0]];
        b.setAttribute('aria-pressed', String(st.show[c[0]]));
        b.style.opacity = st.show[c[0]] ? '1' : '.45';
      });
      b.setAttribute('aria-pressed', 'true'); compRow.append(b);
    });
    var legend = el('p', 'small', L(
      'المكونات: كريات حمراء تحمل الأكسجين بالهيموغلوبين · بيضاء للمناعة · صفائح للتجلط · بلازما ماء وبروتينات وأملاح وهرمونات. القطرة الذهبية هي المتتبعة.',
      'Components: RBC carry O₂ via haemoglobin · WBC immunity · platelets clotting · plasma water/proteins/salts/hormones. The gold drop is tracked.'));
    body.append(cv, status, scrub, row,
      el('label', 'small', L('النبض', 'Heart rate')), bpm, bpmVal, compRow, legend);

    // every system function
    body.append(el('h3', null, L('وظيفة كل جهاز', 'Function of every system')));
    var grid = el('div', 'apex237-grid');
    var detail = el('div', 'apex235-body');
    SYSTEMS_FN.forEach(function (s) {
      grid.append(btn(L(s[1], s[2]), function () {
        detail.textContent = '';
        var stageEls = [];
        if (window.ApexDeviceFn && ApexDeviceFn.systemStage) {
          try {
            stageEls = [0, 1, 2].map(function (i) {
              var r = ApexDeviceFn.systemStage(s[0], i, {});
              if (!r) return el('p', 'small', '');
              var line = r.outputs.map(function (o) { return o.label + ' ' + o.value + ' ' + o.unit; }).join(' · ');
              return el('p', 'small', '🔢 ' + r.en + ': ' + line);
            });
          } catch (e) { stageEls = []; }
        }
        detail.append(el('h3', null, L(s[1], s[2])), livingCanvas(s[0]));
        stageEls.forEach(function (x) { detail.append(x); });
        detail.append(
          el('p', null, L(s[3], s[4])),
          el('p', 'small', '🔢 ' + s[5]),
          el('p', 'apex235-trap', '⚠ ' + L(s[6], s[7])),
          btn(L('🧍 افتحه في المجسم', '🧍 Open in the model'), function () {
            var A = window.__anatomy; if (A) A.openSystem(s[0], s[8]);
          }, 'pri'));
        detail.scrollIntoView({ block: 'nearest' });
      }));
    });
    body.append(grid, detail);
    sheet.append(head, body); root.append(sheet); sync();

    var g = cv.getContext('2d'), last = performance.now(), beat = 0;
    var wasConnected = false;
    function draw(now) {
      if (!sheet.isConnected) { if (!wasConnected) raf = requestAnimationFrame(draw); return; }
      wasConnected = true;
      now = (typeof now === 'number' && isFinite(now)) ? now : performance.now();
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      if (st.on) { st.t = (st.t + dt * st.bpm / 60 / 6) % 1; beat = (beat + dt * st.bpm / 60) % 1; }
      scrub.value = String(Math.round(st.t * 1000));
      var W = cv.width, H = cv.height;
      g.clearRect(0, 0, W, H);
      if (st.show.plasma) {
        var grad = g.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, 'rgba(239,143,60,.20)'); grad.addColorStop(1, 'rgba(105,72,204,.16)');
        g.fillStyle = grad; g.fillRect(0, 0, W, H);
      }
      // circuit
      g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(120,160,255,.35)'; g.beginPath();
      PATH.slice(0, 7).forEach(function (p, i) { i ? g.lineTo(p[0] * W, p[1] * H) : g.moveTo(p[0] * W, p[1] * H); });
      g.stroke();
      g.strokeStyle = 'rgba(255,90,90,.45)'; g.beginPath();
      PATH.slice(6).forEach(function (p, i) { i ? g.lineTo(p[0] * W, p[1] * H) : g.moveTo(p[0] * W, p[1] * H); });
      g.stroke();
      // chambers (abstract pump boxes; real anatomy is the 3D model)
      var systole = beat < 0.35, squeeze = systole ? Math.sin(beat / 0.35 * Math.PI) : 0;
      [['RA', 0.38, 0.44], ['RV', 0.38, 0.66], ['LA', 0.57, 0.44], ['LV', 0.57, 0.66]].forEach(function (c) {
        var w = 92 * (1 - 0.16 * squeeze), h = 78 * (1 - 0.12 * squeeze);
        g.fillStyle = c[0][1] === 'A' ? 'rgba(255,180,120,.9)' : 'rgba(255,110,110,.95)';
        g.beginPath(); g.roundRect(c[1] * W - w / 2, c[2] * H - h / 2, w, h, 16); g.fill();
        g.fillStyle = '#1a1030'; g.font = '800 24px system-ui'; g.textAlign = 'center';
        g.fillText(c[0], c[1] * W, c[2] * H + 8);
      });
      g.fillStyle = '#dfe6ff'; g.font = '700 21px system-ui'; g.textAlign = 'center';
      g.fillText(L('🫁 الرئتان', '🫁 Lungs'), 0.16 * W, 0.12 * H);
      g.fillText(L('🧍 الجسم', '🧍 Body'), 0.88 * W, 0.12 * H);
      g.fillText(systole ? L('انقباض — الصمامات الشريانية مفتوحة', 'Systole — arterial valves open')
        : L('انبساط — الامتلاء والصمامات الأذينية مفتوحة', 'Diastole — filling, AV valves open'), W / 2, 0.97 * H);
      // components flowing
      parts.forEach(function (p, i) {
        if (!st.show[p.type]) return;
        var t = (p.t + st.t) % 1, xy = pathPoint(t);
        var x = xy[0] * W + p.off * W, y = xy[1] * H + p.off * H * 0.6;
        g.beginPath(); g.arc(x, y, p.r, 0, 7);
        g.fillStyle = p.type === 'rbc' ? '#e53935' : p.type === 'wbc' ? '#f5f5f5' : '#ffca28';
        g.fill();
        if (p.type === 'rbc') { g.beginPath(); g.arc(x, y, p.r * 0.45, 0, 7); g.fillStyle = '#b71c1c'; g.fill(); }
        if (p.type === 'wbc') { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fillStyle = '#7e57c2'; g.fill(); }
      });
      // tracked drop
      if (st.follow) {
        var xy2 = pathPoint(st.t);
        g.beginPath(); g.arc(xy2[0] * W, xy2[1] * H, 15 + 3 * squeeze, 0, 7);
        g.strokeStyle = '#ffd54f'; g.lineWidth = 5; g.stroke();
        g.beginPath(); g.arc(xy2[0] * W, xy2[1] * H, 7, 0, 7); g.fillStyle = '#ffd54f'; g.fill();
      }
      // ECG trace
      g.strokeStyle = '#69f0ae'; g.lineWidth = 3; g.beginPath();
      for (var x = 0; x <= W; x += 4) {
        var ph = ((x / W) + beat) % 1;
        var y = 0.06 * H - (ph < 0.08 ? Math.sin(ph / 0.08 * Math.PI) * 8 :
          ph < 0.12 ? -26 * Math.sin((ph - 0.08) / 0.04 * Math.PI) :
          ph < 0.3 ? 10 * Math.sin((ph - 0.12) / 0.18 * Math.PI) : 0);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      var s = stationAt(st.t);
      var statusText = s[2] + ' · ' + st.bpm + ' bpm · ' +
        L('نتاج القلب ≈', 'Cardiac output ≈') + (st.bpm * 0.07).toFixed(1) + L(' لتر/دقيقة', ' L/min');
      if (status.textContent !== statusText) status.textContent = statusText;
      raf = requestAnimationFrame(draw);
    }
    draw(performance.now()); // first frame now
    return sheet;
  }

  function ensureHeartChip() {
    var tools = document.querySelector('.an-root .an-oldtools .apex235-tools');
    if (!tools || tools.dataset.apex238heart) return;
    tools.dataset.apex238heart = '1';
    var chip = btn(L('❤️ قلب يضخ ووظائف', '❤️ Beating heart & functions'), openHeart);
    chip.classList.add('apex237-chip');
    var collapse = tools.querySelector('.apex235-collapse');
    tools.insertBefore(chip, collapse || null);
  }
  var mo2 = new MutationObserver(function () {
    if (document.body.classList.contains('anatomy-route')) ensureHeartChip();
  });
  function boot2() {
    ensureHeartChip();
    mo2.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot2); else boot2();
  window.__apexHeart238 = { open: openHeart, systems: SYSTEMS_FN.length, stations: STATIONS.length, living: Object.keys(LIVING).length };
})();
