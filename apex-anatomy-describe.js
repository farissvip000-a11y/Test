/* APEX 27 v10 — anatomy description card (Arabic/English), deep
   function/relations/clinical sections, NO pronunciation (Fariss order
   2026-12-28: «النطق ما تعمله» — no speech button, no written
   pronunciation anywhere in this module),
   improved Origin/Insertion/Action display. NEW standalone module; it does
   not touch or replace any existing file. Integration (coordinator):
     <script defer src="apex-muscle-oi-data.js?v=10"></script>  (existing)
     <script defer src="apex-anatomy-describe.js?v=10"></script> (after it)
   then, where a part card is built (apex-vt.js card / studio):
     ApexAnatomyDescribe.mount(hostEl, part, {
       neighbours: nearParts,                 // optional [{en, ar}]
       onShowOI:  () => { ...existing oiEndpoints/oiShow toggle... },
       onPlayAction: () => { ...existing startMuscleMotion/oiContract... } });
   Pure API (Node-testable): describe(part, opts), oiFor(part, oiData?),
   renderHTML(desc, opts), coverage(parts, oiData?).
   Deep sections (function / relations / clinical importance) carry an
   explicit basis: 'specific' = from this structure's own data (OI
   action, term-lens clinical note, part-of chain, neighbours),
   'type' = general truth about its tissue/structure type, 'system' =
   general truth about its system. Type/system lines are labelled as
   general in the card and never presented as structure-specific facts.
   HONESTY / SOURCE LIMITS (Fariss rule: never invent, never distort):
   - Every fact below comes from data already in APEX: part fields from
     anatomy/names.json (BodyParts3D 4.0, CC BY 4.0 — names, system, type,
     side, FMA, part-of chain with its provenance, IS-A classes, aliases),
     window.APEX_MUSCLE_OI (Origin/Insertion/Action, Snell's Clinical
     Anatomy as reference standard, APEX own wording, confident entries
     only), and window.ApexTermChunks when loaded (offline term lens:
     Arabic definition + optional clinical association, exact term match
     only). Nothing else is asserted: no function, innervation, blood
     supply or clinical claim is generated for a part whose data lacks it.
   - A muscle with no OI entry says so explicitly instead of guessing.
   - The two drawn Origin/Insertion points stay DERIVED from the muscle
     geometry (existing oiEndpoints) and are labelled approximate here;
     they are not measured attachment sites.
   - No pronunciation at all (Fariss order): no speech, no phonetic
     spelling. No network call is made by this module. */
(function (global) {
  'use strict';

  var VERSION = '10-describe-2';
  var SYSTEM_LABEL = {
    muscles: ['الجهاز العضلي', 'Muscular system'],
    skeleton: ['الجهاز الهيكلي', 'Skeletal system'],
    'lower-exact': ['الطرف السفلي (دقيق)', 'Lower limb (exact)'],
    cardiovascular: ['الجهاز القلبي الوعائي', 'Cardiovascular system'],
    respiratory: ['الجهاز التنفسي', 'Respiratory system'],
    nervous: ['الجهاز العصبي', 'Nervous system'],
    digestive: ['الجهاز الهضمي', 'Digestive system'],
    sensory: ['أعضاء الحس', 'Sensory organs'],
    joints: ['المفاصل والأربطة', 'Joints & ligaments'],
    urinary: ['الجهاز البولي', 'Urinary system'],
    endocrine: ['الغدد الصماء', 'Endocrine system'],
    lymphatic: ['الجهاز اللمفي', 'Lymphatic system'],
    skin: ['الجلد', 'Skin']
  };
  var SIDE_LABEL = { right: ['يمين', 'right'], left: ['يسار', 'left'] };
  var PROV_LABEL = {
    official_partof: ['رسمي من Z-Anatomy', 'official Z-Anatomy part-of'],
    derived_transitive: ['مشتق بالعبور من علاقات رسمية', 'derived transitively from official relations'],
    browsing_derived: ['تجميع تصفحي للعرض، ليس علاقة رسمية', 'browsing grouping for display, not an official relation']
  };
  var LIMITS = [
    'الوصف مركّب فقط من بيانات موجودة في APEX (أسماء وعلاقات Z-Anatomy، وبيانات المنشأ/المغرز/الفعل، وعدسة المصطلحات عند تحميلها) — لا وظيفة ولا تعصيب ولا إمداد دموي يُخترع لجزء لا توجد له بيانات.',
    'نقطتا المنشأ والمغرز المرسومتان على المجسم مشتقتان تقريبيتان من هندسة العضلة نفسها، وليستا موقعي ارتكاز مقاسين.',
    'أقسام الوظيفة والأهمية السريرية موسومة بمستواها: خاصة بهذا التركيب من بياناته، أو عامة لنوعه أو جهازه — العامة ليست حقيقة خاصة بهذا التركيب بعينه.'
  ];

  /* General function + clinical relevance by structure type. These are
     textbook-level general truths about the TYPE, labelled 'type' in
     the card; wording is hedged where exceptions exist (e.g. pulmonary
     artery, portal vein) so nothing false is asserted. */
  var TYPE_INFO = [
    [/artery|arteria|arterial/i, 'شريان',
      'وعاء ينقل الدم بعيدًا عن القلب ضمن الدورة الدموية إلى الأنسجة أو إلى الرئتين.',
      'A vessel carrying blood away from the heart within the circulation, to the tissues or to the lungs.',
      'يُقيَّم سريريًا بالنبض وعلامات نقص التروية؛ إصابته أو انسداده يهدد تروية ما يغذيه.',
      'Assessed clinically by pulse and signs of ischaemia; injury or occlusion threatens perfusion of what it supplies.'],
    [/vein|vena|venous/i, 'وريد',
      'وعاء ينقل الدم في الجهاز الوريدي عائدًا به باتجاه القلب أو عبر الكبد في الدورة البابية.',
      'A vessel carrying blood in the venous system, returning it toward the heart (or through the liver in the portal circulation).',
      'يُقيَّم سريريًا بالاحتقان والوذمة وعلامات الخثار الوريدي؛ وهو موقع شائع لسحب الدم وإعطاء السوائل.',
      'Assessed clinically for congestion, oedema and signs of venous thrombosis; a common site for blood sampling and IV access.'],
    [/ganglion/i, 'عقدة عصبية',
      'تجمع لأجسام خلايا عصبية خارج الجهاز العصبي المركزي، محطة ترحيل للإشارات.',
      'A cluster of nerve cell bodies outside the central nervous system, a relay station for signals.',
      'إصابته أو التهابه يغيّر الإشارات المارة عبره بحسب موضعه.',
      'Injury or inflammation alters the signals passing through it, according to its site.'],
    [/plexus/i, 'ضفيرة عصبية',
      'شبكة تتقاطع فيها ألياف عصبية وتعيد توزيعها إلى فروع طرفية.',
      'A network where nerve fibres intermix and redistribute into peripheral branches.',
      'إصابة الضفيرة تسبب عجزًا حسيًا وحركيًا أوسع من إصابة عصب طرفي واحد.',
      'Plexus injury causes wider sensory and motor loss than a single peripheral nerve lesion.'],
    [/nerve|nervus/i, 'عصب',
      'حزمة ألياف تنقل الإشارات العصبية بين الجهاز العصبي المركزي والأنسجة.',
      'A bundle of fibres conducting nerve impulses between the central nervous system and the tissues.',
      'إصابته تظهر بعجز حسي أو حركي في منطقة توزيعه، وفحصه جزء أساسي من الفحص العصبي.',
      'Injury shows as sensory or motor deficit in its distribution; testing it is a core part of the neurological examination.'],
    [/lymph node|nodus lymph/i, 'عقدة لمفية',
      'محطة ترشيح للسائل اللمفي ومركز لاستجابة مناعية ضد ما يحمله اللمف.',
      'A filter station for lymph and a centre of immune response to what the lymph carries.',
      'تضخمها علامة سريرية مهمة توجه البحث عن التهاب أو ورم في منطقة تصريفها.',
      'Enlargement is an important clinical sign directing the search for infection or tumour in its drainage area.'],
    [/lymphatic|lymph/i, 'وعاء لمفي',
      'قناة تصرّف السائل اللمفي من الأنسجة نحو العقد اللمفية ثم إلى الدم.',
      'A channel draining lymph from the tissues toward lymph nodes and then into the blood.',
      'انسداده أو استئصاله يسبب وذمة لمفية في منطقة تصريفه.',
      'Obstruction or removal causes lymphoedema in its drainage area.'],
    [/ligament/i, 'رباط',
      'نسيج ليفي يربط عظمًا بعظم ويثبّت المفصل ويحدّ حركته الزائدة.',
      'Fibrous tissue connecting bone to bone, stabilising the joint and limiting excess movement.',
      'تمزقه يسبب عدم ثبات المفصل، ويُختبر سريريًا بمناورات الثبات.',
      'Rupture causes joint instability and is tested clinically with stability manoeuvres.'],
    [/meniscus|cartilage/i, 'غضروف',
      'نسيج يغطي أسطح المفصل أو يبطّنه، يقلل الاحتكاك ويمتص الصدمات ويوزع الحمل.',
      'Tissue covering or lining joint surfaces, reducing friction, absorbing shock and distributing load.',
      'تآكله أو تمزقه مصدر شائع لألم المفصل وتيبّسه.',
      'Wear or tearing is a common source of joint pain and stiffness.'],
    [/bursa/i, 'جراب',
      'كيس مملوء بسائل يقلل الاحتكاك بين الأوتار والعظام والجلد عند الحركة.',
      'A fluid-filled sac reducing friction between tendons, bones and skin during movement.',
      'التهابه (التهاب الجراب) يسبب ألمًا وتورمًا موضعيًا عند الحركة.',
      'Its inflammation (bursitis) causes local pain and swelling on movement.'],
    [/fascia|aponeurosis|retinaculum|septum/i, 'لفافة',
      'صفيحة نسيج ضام تغلّف العضلات أو تربطها وتفصل الحجرات وتوجّه قوى الشد.',
      'A sheet of connective tissue enclosing or linking muscles, separating compartments and directing tensile forces.',
      'ازدياد الضغط داخل حجرة مغلقة بها حالة طارئة (متلازمة الحيز) تهدد العضلة والعصب.',
      'Rising pressure inside a closed fascial compartment is an emergency (compartment syndrome) threatening muscle and nerve.'],
    [/tendon/i, 'وتر',
      'نسيج ليفي ينقل قوة انقباض العضلة إلى العظم فيحرّك المفصل.',
      'Fibrous tissue transmitting muscle contraction force to bone, moving the joint.',
      'تمزقه يفقد الحركة التي تخدمها عضلته، ويُفحص باختبار وظيفة العضلة.',
      'Rupture loses the movement its muscle serves and is examined by testing that muscle.'],
    [/muscle|musculus/i, 'عضلة',
      'نسيج قابل للانقباض يولّد الحركة ويحافظ على الوضعية ويثبّت المفاصل.',
      'Contractile tissue generating movement, maintaining posture and stabilising joints.',
      'تُقيَّم سريريًا بقوة الانقباض ضد مقاومة، وضعفها يوجه لموضع الإصابة العصبية أو العضلية.',
      'Assessed clinically by contraction strength against resistance; weakness localises nerve or muscle lesions.'],
    [/joint|articulatio/i, 'مفصل',
      'موضع التقاء عظمين أو أكثر يسمح بالحركة بدرجات تختلف بحسب نوع المفصل.',
      'Where two or more bones meet, allowing movement to a degree that varies with joint type.',
      'يُفحص سريريًا بمدى الحركة والثبات والألم، وهو موضع شائع للالتهاب والخشونة.',
      'Examined clinically by range of movement, stability and pain; a common site of inflammation and osteoarthritis.'],
    [/bone|os |ossa/i, 'عظم',
      'يدعم الجسم ويحمي الأعضاء ويعمل رافعة للعضلات، ويخزن الكالسيوم ويحتوي نخاع العظم.',
      'Supports the body, protects organs, acts as a lever for muscles, stores calcium and contains bone marrow.',
      'كسوره من أهم إصابات الجهاز الحركي، ويُقيَّم بالألم والتشوه وفقد الوظيفة والتصوير.',
      'Fractures are among the most important musculoskeletal injuries, assessed by pain, deformity, loss of function and imaging.'],
    [/skin|cutis|dermis|epidermis/i, 'جلد',
      'حاجز الجسم الأول ضد البيئة، وعضو للإحساس وتنظيم الحرارة.',
      "The body's first barrier against the environment, and an organ of sensation and temperature regulation.",
      'فحصه يكشف الجروح والطفح وعلامات أمراض جهازية، ومناطق إحساسه ترسم خريطة الأعصاب الجلدية.',
      'Its examination reveals wounds, rashes and signs of systemic disease; its sensory areas map the cutaneous nerves.'],
    [/gland|glandula/i, 'غدة',
      'نسيج يفرز مواد فعالة؛ الغدد الصماء تفرز هرموناتها مباشرة في الدم.',
      'Tissue secreting active substances; endocrine glands release their hormones directly into the blood.',
      'اضطراب إفرازها يظهر بأعراض جهازية واسعة تُقيَّم بالفحص والتحاليل الهرمونية.',
      'Disordered secretion shows with wide systemic symptoms, assessed by examination and hormone tests.']
  ];
  var SYSTEM_INFO = {
    muscles: ['يولّد الحركة ويحافظ على الوضعية ويثبّت المفاصل.', 'Generates movement, maintains posture and stabilises joints.',
      'ضعف العضلات أو ألمها يوجه الفحص العصبي العضلي.', 'Muscle weakness or pain directs the neuromuscular examination.'],
    skeleton: ['يدعم الجسم ويحمي الأعضاء الداخلية ويعمل رافعة للحركة.', 'Supports the body, protects internal organs and acts as levers for movement.',
      'الكسور وتشوهات العظام تُقيَّم سريريًا وبالتصوير.', 'Fractures and bone deformities are assessed clinically and by imaging.'],
    joints: ['يربط العظام ويسمح بالحركة مع الثبات.', 'Links bones and allows movement with stability.',
      'ألم المفصل وتيبّسه وعدم ثباته علامات سريرية أساسية.', 'Joint pain, stiffness and instability are key clinical signs.'],
    cardiovascular: ['يضخ الدم ويوزعه على أنسجة الجسم.', 'Pumps and distributes blood to the body tissues.',
      'اضطرابه يظهر بعلامات قلبية ووعائية تُفحص بالنبض والضغط والسماعة.', 'Its disorders show with cardiovascular signs examined by pulse, blood pressure and auscultation.'],
    nervous: ['ينقل الإشارات ويعالجها للتحكم في الحركة والإحساس والوظائف الذاتية.', 'Conducts and processes signals controlling movement, sensation and autonomic functions.',
      'إصاباته تُحدَّد موضعيًا بالفحص العصبي الحسي والحركي.', 'Its lesions are localised by sensory and motor neurological examination.'],
    respiratory: ['يؤمّن تبادل الغازات بين الهواء والدم.', 'Ensures gas exchange between air and blood.',
      'اضطرابه يظهر بضيق النفس وعلامات فحص الصدر.', 'Its disorders show with breathlessness and chest examination signs.'],
    digestive: ['يهضم الطعام ويمتص المغذيات ويطرح الفضلات.', 'Digests food, absorbs nutrients and eliminates waste.',
      'أعراضه تُقيَّم بفحص البطن وتاريخ الألم والهضم.', 'Its symptoms are assessed by abdominal examination and pain/digestion history.'],
    urinary: ['يرشّح الدم ويكوّن البول ويطرحه.', 'Filters blood, forms urine and excretes it.',
      'اضطرابه يظهر بتغير البول وعلامات احتباس السوائل.', 'Its disorders show with urine changes and fluid-retention signs.'],
    endocrine: ['ينظم وظائف الجسم بهرمونات تُفرز في الدم.', 'Regulates body functions by hormones released into the blood.',
      'اضطراباته جهازية واسعة وتُقيَّم بالتحاليل الهرمونية.', 'Its disorders are wide and systemic, assessed by hormone tests.'],
    lymphatic: ['يصرّف السائل اللمفي ويشارك في المناعة.', 'Drains lymph and takes part in immunity.',
      'تضخم العقد أو الوذمة اللمفية علامتان سريريتان موجهتان.', 'Node enlargement or lymphoedema are directing clinical signs.'],
    sensory: ['يستقبل المنبهات الحسية ويحوّلها إشارات عصبية.', 'Receives sensory stimuli and converts them into nerve signals.',
      'فحص الحواس جزء من الفحص العصبي والسريري العام.', 'Sensory testing is part of neurological and general clinical examination.'],
    skin: ['يحمي الجسم وينظم الحرارة ويستقبل الإحساس.', 'Protects the body, regulates temperature and receives sensation.',
      'فحص الجلد يكشف علامات موضعية وجهازية.', 'Skin examination reveals local and systemic signs.'],
    'lower-exact': ['جزء من الطرف السفلي الدقيق: دعم وحركة ومشي.', 'Part of the exact lower limb: support, movement and gait.',
      'إصاباته تؤثر في المشي وتحمل الوزن.', 'Its injuries affect gait and weight bearing.']
  };
  function typeInfo(part, en) {
    var hay = en + ' ' + s(part.type);
    for (var i = 0; i < TYPE_INFO.length; i++)
      if (TYPE_INFO[i][0].test(hay) || TYPE_INFO[i][1] === s(part.type)) return TYPE_INFO[i];
    return null;
  }

  function s(v) { return v == null ? '' : String(v).trim(); }
  function esc(v) {
    return s(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* Normalize an English anatomical name for matching: lowercase, drop
     side words/parentheticals and punctuation. Word-boundary matching in
     oiFor prevents false hits like "teres" inside another word. */
  function normEn(t) {
    return s(t).toLowerCase()
      .replace(/\((right|left)\)/g, ' ')
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\b(right|left)\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function candidates(part) {
    var out = [], seen = {};
    [part && part.en, part && part.concept, part && part.name]
      .concat((part && part.aliases_en) || [])
      .forEach(function (n) { var k = normEn(n); if (k && !seen[k]) { seen[k] = 1; out.push(k); } });
    return out;
  }

  /* Longest OI key that equals, or appears as whole words inside, one of
     the part's names (a parent entry covers its heads/parts, per the data
     file's contract). Returns {key, data, match:'exact'|'contained'}|null. */
  function oiFor(part, oiData) {
    var D = oiData || global.APEX_MUSCLE_OI;
    if (!D || !part) return null;
    var names = candidates(part), best = null;
    Object.keys(D).forEach(function (k) {
      var key = normEn(k); if (!key) return;
      names.forEach(function (n) {
        var exact = n === key;
        if (exact || (' ' + n + ' ').indexOf(' ' + key + ' ') >= 0) {
          if (!best || key.length > best.key.length ||
              (key.length === best.key.length && exact && best.match !== 'exact'))
            best = { key: k, data: D[k], match: exact ? 'exact' : 'contained' };
        }
      });
    });
    return best;
  }

  /* Exact-match term-lens lookup only (en/concept, side stripped). A
     contained/fuzzy hit could attach another structure's definition, so
     it is deliberately not done. Returns {term, ar, defAr, clinicalAr}. */
  function termFor(part, termsOpt) {
    var chunks = termsOpt || global.ApexTermChunks;
    if (!chunks || !part) return null;
    var want = {};
    [part.en, part.concept].forEach(function (n) { var k = normEn(n); if (k) want[k] = 1; });
    var maps = Array.isArray(chunks) ? chunks.map(function (c) { return c && c.terms; }) : [chunks];
    for (var i = 0; i < maps.length; i++) {
      var m = maps[i]; if (!m) continue;
      for (var t in m) {
        if (Object.prototype.hasOwnProperty.call(m, t) && want[normEn(t)]) {
          var v = m[t] || [];
          return { term: t, ar: s(v[0]), defAr: s(v[1]), clinicalAr: s(v[2]) };
        }
      }
    }
    return null;
  }

  function describe(part, opts) {
    opts = opts || {};
    part = part || {};
    var en = s(part.en || part.name || part.concept);
    var ar = s(part.ar || part.concept_ar);
    var sys = SYSTEM_LABEL[part.system] || [s(part.system), s(part.system)];
    var side = SIDE_LABEL[part.side] || null;
    var typeAr = s(part.type);
    var chain = (Array.isArray(part.chain) ? part.chain : [])
      .filter(function (c) { return c && s(c.en) && normEn(c.en) !== 'human body'; }).slice(0, 3);
    if (!chain.length && part.parent && s(part.parent.en)) chain = [part.parent];
    var classes = (Array.isArray(part.classes) ? part.classes : [])
      .filter(function (c) { return c && s(c.en) && normEn(c.en) !== normEn(en); }).slice(0, 3);
    var aliasesEn = (part.aliases_en || []).filter(function (a) { return normEn(a) && normEn(a) !== normEn(en); }).slice(0, 4);
    var aliasesAr = (part.aliases_ar || []).filter(Boolean).slice(0, 4);
    var term = termFor(part, opts.terms);
    var isMuscle = part.system === 'muscles' || typeAr === 'عضلة';
    var oi = isMuscle ? oiFor(part, opts.oiData) : null;
    var latin = (global.ApexAnatomyLatin && en)
      ? global.ApexAnatomyLatin.forPart(part) : null;
    var neighbours = (opts.neighbours || []).filter(function (n) { return n && (s(n.en) || s(n.ar)); }).slice(0, 6);

    var linesAr = [], linesEn = [], sources = [];
    if (latin) {
      linesAr.push(latin.textAr + ' ' + latin.noteAr);
      linesEn.push('Latin (TA): ' + latin.latin + '.');
    }
    if (ar || en) {
      linesAr.push((ar || en) + (en && ar ? ' (' + en + ')' : '') +
        (side ? ' — جهة ال' + side[0] : '') + '.');
      linesEn.push((en || ar) + (side ? ' — ' + side[1] + ' side' : '') + '.');
    }
    if (typeAr || sys[0]) {
      linesAr.push('النوع: ' + (typeAr || '—') + ' · الجهاز: ' + (sys[0] || '—') +
        (part.fma ? ' · ' + part.fma : '') + '.');
      linesEn.push('System: ' + (sys[1] || '—') + (part.fma ? ' · ' + part.fma : '') + '.');
    }
    if (chain.length) {
      linesAr.push('جزء من: ' + chain.map(function (c) {
        return (s(c.ar) || s(c.en)) + ' (' + ((PROV_LABEL[c.provenance] || [])[0] || 'مصدر العلاقة غير مذكور') + ')';
      }).join(' ← ') + '.');
      linesEn.push('Part of: ' + chain.map(function (c) {
        return s(c.en) + ' (' + ((PROV_LABEL[c.provenance] || [])[1] || 'relation source not stated') + ')';
      }).join(' ← ') + '.');
      sources.push('علاقات «جزء من» من Z-Anatomy (CC BY-SA 4.0) مع إعلان مصدر كل علاقة.');
    }
    if (classes.length) {
      linesAr.push('تصنيف (IS-A، ليس علاقة جزء): ' +
        classes.map(function (c) { return s(c.ar) || s(c.en); }).join(' · ') + '.');
      linesEn.push('Class (IS-A, not part-of): ' +
        classes.map(function (c) { return s(c.en); }).join(' · ') + '.');
    }
    if (aliasesEn.length || aliasesAr.length) {
      linesAr.push('أسماء أخرى مذكورة في البيانات: ' +
        aliasesAr.concat(aliasesEn).join(' · ') + '.');
      linesEn.push('Other names in the data: ' + aliasesEn.concat(aliasesAr).join(' · ') + '.');
    }
    if (term && term.defAr) {
      linesAr.push('تعريف عدسة المصطلحات (أوفلاين): ' + term.defAr);
      linesEn.push('Term-lens definition is stored in Arabic: ' + term.defAr);
      sources.push('تعريف المصطلح من عدسة مصطلحات APEX الأوفلاين (مطابقة تامة للاسم).');
      if (term.clinicalAr) {
        linesAr.push('ارتباط سريري مذكور في عدسة المصطلحات: ' + term.clinicalAr + '.');
        linesEn.push('Clinical association noted in the term lens (Arabic): ' + term.clinicalAr + '.');
      }
    }
    if (neighbours.length) {
      linesAr.push('جيران تشريحيون (قرب مكاني في المجسم): ' +
        neighbours.map(function (n) { return s(n.ar) || s(n.en); }).join(' · ') + '.');
      linesEn.push('Anatomical neighbours (spatial proximity in the model): ' +
        neighbours.map(function (n) { return s(n.en) || s(n.ar); }).join(' · ') + '.');
    }

    if (isMuscle && global.ApexAnatomyPeel) {
      var tier = global.ApexAnatomyPeel.tierOf(en);
      if (tier > 0) {
        linesAr.push('طبقة العمق للتقشير: ' + global.ApexAnatomyPeel.TIER_AR[tier] +
          ' (طبقة ' + tier + ' من 4 — تصنيف تشريحي قياسي).');
        linesEn.push('Peel depth layer: ' + tier + ' of 4.');
      }
    }
    var oiOut = null;
    if (isMuscle && oi) {
      var d = oi.data;
      oiOut = {
        key: oi.key, match: oi.match, move: d.move || null,
        origin: { en: s(d.o), ar: s(d.oAr) },
        insertion: { en: s(d.i), ar: s(d.iAr) },
        action: { en: s(d.a), ar: s(d.aAr) },
        reference: "Snell's Clinical Anatomy (reference standard; APEX own wording, no copied text)",
        referenceAr: 'مرجع Snell للتشريح السريري — بصياغة APEX، دون نسخ حرفي',
        drawnPoints: 'derived-approximate',
        drawnPointsAr: 'النقطتان المرسومتان على المجسم مشتقتان تقريبيتان من هندسة العضلة نفسها، وليستا موقعي ارتكاز مقاسين.'
      };
      linesAr.push('المنشأ (Origin): ' + (oiOut.origin.ar || oiOut.origin.en) + '.');
      linesAr.push('المغرز (Insertion): ' + (oiOut.insertion.ar || oiOut.insertion.en) + '.');
      linesAr.push('الفعل (Action): ' + (oiOut.action.ar || oiOut.action.en) + '.');
      linesEn.push('Origin: ' + oiOut.origin.en + '.');
      linesEn.push('Insertion: ' + oiOut.insertion.en + '.');
      linesEn.push('Action: ' + oiOut.action.en + '.');
      sources.push(oiOut.referenceAr + '.');
    } else if (isMuscle) {
      linesAr.push('لا توجد في APEX بعد بيانات موثقة للمنشأ والمغرز والفعل لهذه العضلة — لا تُعرض معلومة مخترعة.');
      linesEn.push('APEX has no verified Origin/Insertion/Action data for this muscle yet — nothing is invented.');
    }

    /* Deep sections: function / relations / clinical importance, each
       with an explicit basis so general type/system truth is never
       passed off as a fact about this exact structure. */
    var ti = typeInfo(part, en);
    var si = SYSTEM_INFO[part.system] || null;
    var fnSec, clinSec;
    if (oiOut) {
      fnSec = { basis: 'specific',
        ar: 'وظيفتها فعلها الموثق: ' + (oiOut.action.ar || oiOut.action.en) + '.',
        en: 'Its function is its documented action: ' + oiOut.action.en + '.' };
    } else if (ti) {
      fnSec = { basis: 'type', ar: ti[2], en: ti[3] };
    } else if (si) {
      fnSec = { basis: 'system', ar: si[0], en: si[1] };
    } else {
      fnSec = { basis: 'none',
        ar: 'لا توجد في APEX بيانات وظيفة موثقة لهذا التركيب بعد.',
        en: 'APEX has no verified function data for this structure yet.' };
    }
    if (term && term.clinicalAr) {
      clinSec = { basis: 'specific',
        ar: term.clinicalAr + '.',
        en: 'Clinical association noted in the term lens (Arabic): ' + term.clinicalAr + '.' };
    } else if (ti) {
      clinSec = { basis: 'type', ar: ti[4], en: ti[5] };
    } else if (si) {
      clinSec = { basis: 'system', ar: si[2], en: si[3] };
    } else {
      clinSec = { basis: 'none',
        ar: 'لا توجد في APEX أهمية سريرية موثقة لهذا التركيب بعد.',
        en: 'APEX has no verified clinical-importance data for this structure yet.' };
    }
    var relBitsAr = [], relBitsEn = [];
    if (chain.length) {
      relBitsAr.push('جزء من ' + chain.map(function (c) { return s(c.ar) || s(c.en); }).join(' ← '));
      relBitsEn.push('part of ' + chain.map(function (c) { return s(c.en); }).join(' ← '));
    }
    if (classes.length) {
      relBitsAr.push('يُصنَّف ضمن ' + classes.map(function (c) { return s(c.ar) || s(c.en); }).join(' · '));
      relBitsEn.push('classified as ' + classes.map(function (c) { return s(c.en); }).join(' · '));
    }
    if (neighbours.length) {
      relBitsAr.push('يجاوره في المجسم ' + neighbours.map(function (n) { return s(n.ar) || s(n.en); }).join(' · '));
      relBitsEn.push('neighbours in the model: ' + neighbours.map(function (n) { return s(n.en) || s(n.ar); }).join(' · '));
    }
    if (side) {
      relBitsAr.push('يظهر في المجسم بجهة ال' + side[0]);
      relBitsEn.push('shown on the ' + side[1] + ' side of the model');
    }
    var relSec = relBitsAr.length
      ? { basis: 'specific', ar: relBitsAr.join('؛ ') + '.', en: relBitsEn.join('; ') + '.' }
      : { basis: 'none',
          ar: 'لا توجد في APEX علاقات موثقة لهذا التركيب بعد — افتح الطبقات حوله في المجسم لرؤية جيرانه.',
          en: 'APEX has no verified relations for this structure yet — open the layers around it in the model to see its neighbours.' };
    var BASIS_AR = { specific: 'خاص بهذا التركيب', type: 'عام لنوع التركيب', system: 'عام للجهاز', none: 'غير متوفر' };
    var BASIS_EN = { specific: 'specific to this structure', type: 'general for its type', system: 'general for its system', none: 'not available' };
    var sections = { function: fnSec, relations: relSec, clinical: clinSec };
    linesAr.push('الوظيفة (' + BASIS_AR[fnSec.basis] + '): ' + fnSec.ar);
    linesAr.push('العلاقات (' + BASIS_AR[relSec.basis] + '): ' + relSec.ar);
    linesAr.push('الأهمية السريرية (' + BASIS_AR[clinSec.basis] + '): ' + clinSec.ar);
    linesEn.push('Function (' + BASIS_EN[fnSec.basis] + '): ' + fnSec.en);
    linesEn.push('Relations (' + BASIS_EN[relSec.basis] + '): ' + relSec.en);
    linesEn.push('Clinical importance (' + BASIS_EN[clinSec.basis] + '): ' + clinSec.en);
    if (fnSec.basis !== 'specific' || clinSec.basis !== 'specific')
      sources.push('الوظيفة/الأهمية العامة من حقائق نوع التركيب وجهازه القياسية، موسومة بمستواها، لا من بيانات خاصة بهذا التركيب.');

    /* Study prompts derived only from fields above (questions, not facts). */
    var questionsAr = [], questionsEn = [];
    if (chain.length) {
      questionsAr.push('جزء من ماذا يُعدّ «' + (ar || en) + '»؟');
      questionsEn.push('What is "' + (en || ar) + '" part of?');
    }
    if (oiOut) {
      questionsAr.push('ما منشأ «' + (ar || en) + '»؟ وما مغرزه؟ وما فعله؟');
      questionsEn.push('What are the origin, insertion and action of "' + (en || ar) + '"?');
    }
    if (term && term.defAr) {
      questionsAr.push('عرّف «' + (ar || en) + '» بجملة واحدة من ذاكرتك.');
      questionsEn.push('Define "' + (en || ar) + '" in one sentence from memory.');
    }

    return {
      version: VERSION, en: en, ar: ar, system: s(part.system),
      systemAr: sys[0], systemEn: sys[1], typeAr: typeAr,
      side: s(part.side), fma: s(part.fma), isMuscle: isMuscle,
      chain: chain, classes: classes, term: term, oi: oiOut, latin: latin,
      sections: sections,
      linesAr: linesAr, linesEn: linesEn,
      textAr: linesAr.join(' '), textEn: linesEn.join(' '),
      questionsAr: questionsAr, questionsEn: questionsEn,
      sources: sources, limits: LIMITS.slice()
    };
  }

  function oiRow(label, v) {
    return '<div style="margin:4px 0"><b>' + esc(label) + ':</b> ' +
      '<span dir="ltr" lang="en">' + esc(v.en) + '</span>' +
      (v.ar ? '<br><span dir="rtl" lang="ar">' + esc(v.ar) + '</span>' : '') + '</div>';
  }

  /* Bilingual card HTML. Buttons carry data-apex-desc only (no inline
     handlers, CSP-safe); mount() wires them. Calm colours, no neon. */
  function renderHTML(desc, opts) {
    opts = opts || {};
    var btn = function (act, label, pri) {
      return '<button type="button" data-apex-desc="' + act + '"' +
        (pri ? ' class="pri"' : '') + '>' + esc(label) + '</button>';
    };
    var h = '<div class="apex-desc" dir="rtl" lang="ar">';
    h += '<div style="font-weight:700">' + esc(desc.ar || desc.en) +
      (desc.en && desc.ar ? ' <span dir="ltr" lang="en" style="font-weight:400">(' + esc(desc.en) + ')</span>' : '') + '</div>';
    desc.linesAr.slice(1).forEach(function (l) {
      if (desc.oi && /^(المنشأ|المغرز|الفعل) /.test(l)) return; /* OI block below */
      if (/^(الوظيفة|العلاقات|الأهمية السريرية) \(/.test(l)) return; /* sections below */
      h += '<div class="small" style="margin:3px 0">' + esc(l) + '</div>';
    });
    if (desc.sections) {
      var BASIS = { specific: 'خاص بهذا التركيب', type: 'عام لنوع التركيب', system: 'عام للجهاز', none: 'غير متوفر' };
      [['function', 'الوظيفة · Function'], ['relations', 'العلاقات · Relations'],
       ['clinical', 'الأهمية السريرية · Clinical importance']].forEach(function (pair) {
        var sec = desc.sections[pair[0]]; if (!sec) return;
        h += '<div class="small" data-section="' + pair[0] + '" style="margin:6px 0">' +
          '<b>' + esc(pair[1]) + '</b> <span class="muted">(' + esc(BASIS[sec.basis] || sec.basis) + ')</span><br>' +
          esc(sec.ar) + '<br><span dir="ltr" lang="en">' + esc(sec.en) + '</span></div>';
      });
    }
    if (desc.oi && !opts.hideOI) { /* card already shows OI+play at its top (v10) */
      h += '<div class="small" data-oi="' + esc(desc.oi.key) + '" style="margin-top:6px">' +
        oiRow('🟢 Origin · المنشأ', desc.oi.origin) +
        oiRow('🔴 Insertion · المغرز', desc.oi.insertion) +
        oiRow('💪 Action · الفعل', desc.oi.action) +
        '<div class="muted">' + esc(desc.oi.referenceAr) + '. ' + esc(desc.oi.drawnPointsAr) + '</div>' +
        '<div class="an-act">' +
        btn('show-oi', '🎯 أظهر المنشأ والمغرز على المجسم', true) +
        btn('play-action', '▶ شغّل الفعل — العضلة تتحرك', true) +
        '</div></div>';
    }
    if (desc.questionsAr.length)
      h += '<div class="small muted" style="margin-top:6px">اسأل نفسك: ' +
        desc.questionsAr.map(esc).join(' ') + '</div>';
    h += '<div class="an-act">' + btn('copy', 'نسخ الوصف') + '</div>';
    h += '<div class="small muted" style="margin-top:4px">' +
      desc.limits.map(esc).join(' ') + '</div>';
    return h + '</div>';
  }

  /* Honest coverage report for the coordinator/Fariss: how many loaded
     muscle parts actually have verified OI data, and which do not. */
  function coverage(parts, oiData) {
    var D = oiData || global.APEX_MUSCLE_OI || {};
    var muscles = (parts || []).filter(function (p) {
      return p && (p.system === 'muscles' || s(p.type) === 'عضلة');
    });
    var unmatched = muscles.filter(function (p) { return !oiFor(p, D); });
    return {
      parts: (parts || []).length, muscles: muscles.length,
      musclesMatched: muscles.length - unmatched.length,
      oiEntries: Object.keys(D).length,
      unmatchedSample: unmatched.slice(0, 20).map(function (p) { return s(p.en || p.concept); })
    };
  }

  /* Render into el and wire buttons. Show/play fire only on click.
     opts: describe opts + {onShowOI(desc), onPlayAction(desc)}.
     Returns the description. No pronunciation anywhere (Fariss order). */
  function mount(el, part, opts) {
    opts = opts || {};
    var desc = describe(part, opts);
    if (!el) return desc;
    el.innerHTML = renderHTML(desc, opts);
    var buttons = el.querySelectorAll ? el.querySelectorAll('[data-apex-desc]') : [];
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute ? b.getAttribute('data-apex-desc')
          : (b.dataset && b.dataset.apexDesc);
        if (act === 'show-oi' && typeof opts.onShowOI === 'function') opts.onShowOI(desc);
        else if (act === 'play-action' && typeof opts.onPlayAction === 'function') opts.onPlayAction(desc);
        else if (act === 'copy') {
          try {
            if (global.navigator && global.navigator.clipboard)
              global.navigator.clipboard.writeText(desc.textAr + '\n' + desc.textEn);
          } catch (e) { /* clipboard is best-effort */ }
        }
      });
    });
    return desc;
  }

  global.ApexAnatomyDescribe = {
    version: VERSION, describe: describe, oiFor: oiFor, termFor: termFor,
    renderHTML: renderHTML,
    coverage: coverage, mount: mount, limits: LIMITS.slice()
  };
})(typeof window !== 'undefined' ? window : globalThis);
