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
       onPlayAction: () => { ...open «الحركة المتناسقة» with this muscle (atlas motion closed 2026-12-30)... } });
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
    [/tensor fasciae latae/i, 'عضلة موترة للفافة العريضة',
      'عضلة تشد السبيل الحرقفي الظنبوبي فتثبت الحوض والركبة وتساعد ثني الورك وتبعيده.',
      'A muscle tensing the iliotibial tract, stabilising pelvis and knee and assisting hip flexion and abduction.',
      'إجهادها أو السبيل الحرقفي الظنبوبي سبب شائع لألم الركبة الوحشي عند العدائين.',
      'Its or the iliotibial tract overuse is a common cause of lateral knee pain in runners.'],
    [/papillary muscle/i, 'عضلة حليمية',
      'عضلة داخل بطين القلب تشد الحبال الوترية فتمنع انقلاب شرفات الصمام الأذيني البطيني أثناء انقباض البطين.',
      'A muscle inside a heart ventricle pulling the chordae tendineae, preventing atrioventricular valve leaflet prolapse during ventricular contraction.',
      'ضعفها أو تمزقها يسبب قلسًا صماميًا حادًا، خاصة الصمام التاجي بعد احتشاء عضلة القلب.',
      'Its dysfunction or rupture causes acute valvular regurgitation, especially mitral after myocardial infarction.'],
    [/leaflet|valve/i, 'صمام/شرفة صمام',
      'تركيب يوجّه جريان الدم في اتجاه واحد ويمنع رجوعه.',
      'A structure directing blood flow one way and preventing backflow.',
      'يُقيَّم سريريًا بالنفخات القلبية وتخطيط صدى القلب؛ اضطرابه تضيق أو قلس.',
      'Assessed clinically by murmurs and echocardiography; its disorders are stenosis or regurgitation.'],
    [/atrium/i, 'أذين',
      'حجرة قلبية تستقبل الدم الوارد وتدفعه إلى البطين.',
      'A heart chamber receiving incoming blood and passing it to the ventricle.',
      'اضطراب نظمه أو تمدده يظهر بتخطيط القلب والصدى، وخثار الأذين مصدر للصمات.',
      'Its rhythm disorder or dilatation shows on ECG and echo; atrial thrombus is a source of emboli.'],
    [/ventricle/i, 'بطين',
      'حجرة قلبية تضخ الدم إلى الدورة الرئوية أو الجهازية، أو تجويف دماغي مملوء بالسائل الدماغي الشوكي بحسب الجهاز.',
      'A heart chamber pumping blood to the pulmonary or systemic circulation, or a cerebrospinal-fluid brain cavity, according to system.',
      'يُقيَّم قلبيًا بالصدى وكسر القذف، ودماغيًا بالتصوير عند الشك باستسقاء الرأس.',
      'Assessed cardiacally by echo and ejection fraction, and cerebrally by imaging when hydrocephalus is suspected.'],
    [/aorta|aortic/i, 'أبهر',
      'الشريان الرئيسي الخارج من البطين الأيسر موزعًا الدم المؤكسج على الجسم.',
      'The main artery leaving the left ventricle, distributing oxygenated blood to the body.',
      'تمدد الأبهر أو تسلخه حالة خطيرة تُقيَّم بالتصوير المقطعي الوعائي.',
      'Aortic aneurysm or dissection is a serious condition assessed by CT angiography.'],
    [/pulmonary (artery|trunk)/i, 'شريان رئوي',
      'ينقل الدم غير المؤكسج من البطين الأيمن إلى الرئتين لتبادل الغازات.',
      'Carries deoxygenated blood from the right ventricle to the lungs for gas exchange.',
      'ارتفاع ضغطه أو صمته يجهد البطين الأيمن ويسبب ضيق نفس ونقص أكسجة.',
      'Its hypertension or embolism strains the right ventricle, causing breathlessness and hypoxia.'],
    [/pulmonary vein/i, 'وريد رئوي',
      'ينقل الدم المؤكسج من الرئتين إلى الأذين الأيسر.',
      'Carries oxygenated blood from the lungs to the left atrium.',
      'احتقانه يسبب وذمة رئوية وضيق نفس خاصة عند الاستلقاء.',
      'Its congestion causes pulmonary oedema and breathlessness, especially lying flat.'],
    [/portal vein/i, 'وريد بابي',
      'ينقل الدم الوريدي من الأمعاء والطحال إلى الكبد لمعالجته قبل دخوله الدورة الجهازية.',
      'Carries venous blood from gut and spleen to the liver for processing before the systemic circulation.',
      'ارتفاع ضغطه يسبب دوالي مريء واستسقاء وتضخم طحال.',
      'Its hypertension causes oesophageal varices, ascites and splenomegaly.'],
    [/coronary/i, 'وعاء تاجي',
      'يغذي عضلة القلب نفسها بالدم أو يصرّف دمها الوريدي.',
      'Supplies the heart muscle itself with blood, or drains its venous blood.',
      'انسداده سبب رئيسي للذبحة واحتشاء عضلة القلب.',
      'Its occlusion is a leading cause of angina and myocardial infarction.'],
    [/bronchus|bronchi/i, 'قصبة هوائية فرعية',
      'مجرى هوائي يوزع الهواء داخل الرئة نحو القطع القصبية الرئوية.',
      'An airway distributing air within the lung toward the bronchopulmonary segments.',
      'انسداده بجسم غريب أو ورم يسبب انخماص ما يغذيه من رئة.',
      'Obstruction by foreign body or tumour collapses the lung it supplies.'],
    [/segment/i, 'قطعة تشريحية',
      'وحدة تشريحية محددة بإمدادها الوعائي أو القصبي، أساس الاستئصال الجراحي المحافظ.',
      'An anatomical unit defined by its vascular or bronchial supply, the basis of conservative surgical resection.',
      'تحديد القطعة المصابة يوجه التصوير والجراحة مع الحفاظ على بقية العضو.',
      'Localising the affected segment guides imaging and surgery while preserving the rest of the organ.'],
    [/lobe/i, 'فص',
      'قسم كبير من عضو مفصول بشقوق أو حواجز نسيجية.',
      'A large division of an organ separated by fissures or tissue septa.',
      'التهاب الفص أو انخماصه نمط معروف في تصوير الصدر والأعضاء.',
      'Lobar inflammation or collapse is a recognised pattern in chest and organ imaging.'],
    [/duct/i, 'قناة',
      'مجرى ينقل إفراز غدة أو سائلًا إلى وجهته.',
      'A channel carrying a gland secretion or fluid to its destination.',
      'انسداد القناة يسبب احتباس الإفراز والتهاب الغدة أو العضو خلفها.',
      'Duct obstruction retains secretion and inflames the gland or organ behind it.'],
    [/colon|caecum|rectum|anus|duodenum|jejunum|ileum|intestine/i, 'أمعاء',
      'جزء من القناة الهضمية لهضم الطعام وامتصاص المغذيات والماء وتكوين البراز.',
      'Part of the gut digesting food, absorbing nutrients and water, and forming stool.',
      'انسداده أو التهابه يظهر بألم بطني وتغير عادات التبرز ونزف هضمي.',
      'Its obstruction or inflammation shows with abdominal pain, altered bowel habit and GI bleeding.'],
    [/omentum|mesentery|mesocolon|peritoneum/i, 'صفاق/مساريق',
      'طية صفاقية تربط الأحشاء البطنية وتحمل أوعيتها وأعصابها وتسمح بحركتها.',
      'A peritoneal fold linking abdominal viscera, carrying their vessels and nerves and allowing movement.',
      'التهاب الصفاق حالة جراحية حادة، والتصاقاته سبب لانسداد الأمعاء.',
      'Peritonitis is an acute surgical condition; adhesions cause bowel obstruction.'],
    [/oesophagus|esophagus/i, 'مريء',
      'مجرى عضلي ينقل الطعام من البلعوم إلى المعدة بالتمعج.',
      'A muscular channel carrying food from pharynx to stomach by peristalsis.',
      'عسر البلع أو ارتجاع الحمض أو دوالي المريء أهم اضطراباته سريريًا.',
      'Dysphagia, acid reflux and oesophageal varices are its key clinical disorders.'],
    [/trachea|larynx|pharynx|epiglottis|pleura/i, 'مجرى/تركيب تنفسي علوي',
      'جزء من مجرى الهواء أو غلاف الرئة يؤمّن مرور الهواء وحماية مدخل الحنجرة أو انزلاق الرئة.',
      'Part of the airway or lung covering, ensuring air passage, laryngeal protection or lung gliding.',
      'انسداده أو تورمه يهدد مجرى الهواء؛ وانصباب الجنبة يضغط الرئة.',
      'Its obstruction or swelling threatens the airway; pleural effusion compresses the lung.'],
    [/kidney|renal/i, 'كلية/تركيب كلوي',
      'يرشّح الدم ويضبط الماء والأملاح والحموضة ويكوّن البول.',
      'Filters blood, regulates water, salts and acidity, and forms urine.',
      'قصوره يظهر بارتفاع الكرياتينين واضطراب الأملاح واحتباس السوائل.',
      'Its failure shows with raised creatinine, electrolyte disorder and fluid retention.'],
    [/ureter|urethra|bladder/i, 'مجرى بولي',
      'ينقل البول أو يخزنه من الكلية حتى طرحه خارج الجسم.',
      'Carries or stores urine from kidney to excretion.',
      'انسداده بحصاة أو تضخم بروستات يسبب احتباس بول والتهاب مسالك.',
      'Obstruction by stone or prostatic enlargement causes retention and urinary infection.'],
    [/prostate|testis|epididymis|ovary|uterus|vagina|penis|scrotum|vulva/i, 'عضو تناسلي',
      'عضو في الجهاز التناسلي لإنتاج الأمشاج أو الهرمونات أو الجماع والحمل بحسب العضو.',
      'A reproductive organ for gamete or hormone production, intercourse or pregnancy, according to the organ.',
      'يُقيَّم بالفحص والتصوير والهرمونات؛ أورامه والتهاباته شائعة سريريًا.',
      'Assessed by examination, imaging and hormones; its tumours and infections are clinically common.'],
    [/thyroid|parathyroid|pineal|adenohypophysis|neurohypophysis/i, 'غدة صماء',
      'غدة تفرز هرمونًا في الدم ينظم الأيض أو الكالسيوم أو النوم أو غددًا أخرى بحسب الغدة.',
      'A gland secreting a hormone into blood regulating metabolism, calcium, sleep or other glands, according to the gland.',
      'فرط إفرازها أو قصوره يظهر بأعراض جهازية وتحاليل هرمونية مميزة.',
      'Its over- or under-secretion shows with systemic symptoms and characteristic hormone tests.'],
    [/pancreas/i, 'بنكرياس',
      'غدة مزدوجة: إفراز خارجي لهضم الطعام وهرمونات داخلية لضبط سكر الدم.',
      'A dual gland: exocrine secretion for digestion and endocrine hormones controlling blood glucose.',
      'التهابه حاد خطير، وقصور إفرازه الداخلي يسبب السكري.',
      'Its acute inflammation is serious; endocrine failure causes diabetes.'],
    [/liver|hepatic|gallbladder/i, 'كبد/مرارة',
      'الكبد يعالج المغذيات ويصنع العصارة الصفراوية ويزيل السموم؛ المرارة تخزن العصارة وتركزها.',
      'The liver processes nutrients, makes bile and detoxifies; the gallbladder stores and concentrates bile.',
      'يرقان أو ألم مراري أو ارتفاع إنزيمات الكبد علامات موجهة سريريًا.',
      'Jaundice, biliary pain or raised liver enzymes are directing clinical signs.'],
    [/spleen|splenic|thymus|tonsil/i, 'عضو لمفي',
      'عضو مناعي يرشّح الدم أو اللمف أو ينضج الخلايا اللمفية.',
      'An immune organ filtering blood or lymph, or maturing lymphocytes.',
      'تضخمه علامة لعدوى أو مرض دموي، وتمزق الطحال نزف داخلي خطير.',
      'Enlargement signals infection or blood disease; splenic rupture is serious internal bleeding.'],
    [/retina|cornea|iris|lens|ciliary|conjunctiva|sclera|eyeball|eyelid|lacrimal|pupil/i, 'تركيب عيني',
      'جزء من العين أو ملحقاتها لاستقبال الضوء وتركيزه وحماية المقلة وترطيبها.',
      'Part of the eye or its adnexa receiving and focusing light, protecting and lubricating the globe.',
      'فحصه بمنظار العين والمصباح الشقي يكشف أمراضًا موضعية وجهازية كالسكري والضغط.',
      'Its examination by ophthalmoscope and slit lamp reveals local and systemic disease such as diabetes and hypertension.'],
    [/cochlea|malleus|incus|stapes|auricle|tympanic|vestibular/i, 'تركيب أذني',
      'جزء من الأذن لنقل الصوت وتضخيمه أو لحفظ التوازن.',
      'Part of the ear transmitting and amplifying sound, or maintaining balance.',
      'اضطرابه يسبب نقص سمع أو دوارًا يُقيَّم بقياس السمع وفحص التوازن.',
      'Its disorder causes hearing loss or vertigo, assessed by audiometry and balance testing.'],
    [/gyrus|sulcus|cortex|nucleus|tract|commissure|aqueduct|thalamus|hypothalamus|hippocampus|amygdala|insula|caudate|putamen|pallidus|corpus callosum|cerebellum|cerebrum|brainstem|pons|medulla oblongata|spinal cord|cauda equina/i, 'تركيب دماغي/عصبي مركزي',
      'جزء من الجهاز العصبي المركزي يعالج الإشارات الحسية والحركية والمعرفية والذاتية.',
      'Part of the central nervous system processing sensory, motor, cognitive and autonomic signals.',
      'إصابته تُحدَّد موضعيًا بالفحص العصبي والتصوير بالرنين.',
      'Its lesion is localised by neurological examination and MRI.'],
    [/root of|branch of|trunk of|division of/i, 'فرع/جذر/قسم عصبي أو وعائي',
      'جزء متفرع من تركيب أمّ يحمل إشاراته أو دمه إلى منطقة محددة.',
      'A branch part of a parent structure carrying its signals or blood to a defined territory.',
      'إصابته تعطي عجزًا أضيق من إصابة التركيب الأمّ، ما يساعد على التحديد الموضعي.',
      'Its lesion gives a narrower deficit than the parent structure, aiding localisation.'],
    [/vertebra/i, 'فقرة',
      'عظمة من العمود الفقري تحمي الحبل الشوكي وتحمل وزن الجذع وتسمح بحركته.',
      'A spinal bone protecting the spinal cord, bearing trunk weight and allowing its movement.',
      'كسرها أو انزلاق قرصها قد يضغط الحبل الشوكي أو جذور الأعصاب.',
      'Its fracture or disc prolapse may compress cord or nerve roots.'],
    [/\brib\b|\bcosta\b/i, 'ضلع',
      'عظمة قفص صدري تحمي القلب والرئتين وتساعد عضلات التنفس.',
      'A thoracic cage bone protecting heart and lungs and assisting breathing muscles.',
      'كسره مؤلم ويحدّ التنفس، وقد يرافق استرواح صدر أو كدمة رئة.',
      'Its fracture is painful, limits breathing, and may accompany pneumothorax or lung contusion.'],
    [/tooth|canine|incisor|molar|premolar|gingiva/i, 'سن/لثة',
      'تركيب فموي لمضغ الطعام وتقطيعه، تحيط به اللثة وتثبته في الفك.',
      'An oral structure for chewing and cutting food, surrounded by gum and fixed in the jaw.',
      'تسوسه أو التهاب لثته مصدر ألم وعدوى فموية شائع.',
      'Its decay or gum inflammation is a common source of oral pain and infection.'],
    [/capsule/i, 'محفظة',
      'غلاف ليفي يحيط بمفصل أو عضو ويثبّته ويحتوي سائله.',
      'A fibrous envelope enclosing a joint or organ, stabilising it and containing its fluid.',
      'تمزق محفظة المفصل يسبب عدم ثبات، والتهابها يحدّ الحركة.',
      'Joint capsule rupture causes instability; its inflammation limits movement.'],
    [/labrum/i, 'شفة مفصلية',
      'حافة غضروفية تعمّق تجويف المفصل وتزيد ثباته.',
      'A cartilaginous rim deepening the joint socket and increasing stability.',
      'تمزقها سبب لخلع متكرر وألم مفصلي عميق.',
      'Its tear causes recurrent dislocation and deep joint pain.'],
    [/disc/i, 'قرص',
      'وسادة غضروفية بين عظمتين تمتص الصدمات وتوزع الحمل وتسمح بحركة محدودة.',
      'A cartilaginous pad between bones absorbing shock, distributing load and allowing limited movement.',
      'انزلاق القرص الفقري قد يضغط جذر عصب فيسبب ألمًا جذريًا.',
      'Vertebral disc prolapse may compress a nerve root causing radicular pain.'],
    [/synovial/i, 'غشاء/غمد زليلي',
      'بطانة تفرز السائل الزليلي المزلّق للمفصل أو وتره.',
      'A lining secreting synovial fluid lubricating a joint or tendon.',
      'التهابها يسبب تورمًا وألمًا وتيبسًا مفصليًا.',
      'Its inflammation causes joint swelling, pain and stiffness.'],
    [/tendon sheath/i, 'غمد وتر',
      'غمد زليلي يحيط بالوتر فيقلل احتكاكه أثناء انزلاقه.',
      'A synovial sheath around a tendon reducing friction as it glides.',
      'التهاب الغمد يسبب ألمًا على مسار الوتر وطقطقة عند الحركة.',
      'Sheath inflammation causes pain along the tendon and crepitus on movement.'],
    [/dermatome|region of skin|skin region/i, 'منطقة جلد',
      'مساحة جلد سطحية تُستخدم معلمًا تشريحيًا، وقد تقابل توزيع عصب جلدي بحسب موضعها.',
      'A surface skin area used as an anatomical landmark, possibly matching a cutaneous nerve territory by site.',
      'خريطة إحساس الجلد تساعد على تحديد مستوى إصابة العصب أو الجذر.',
      'Skin sensation mapping helps localise nerve or root lesion level.'],
    [/trochlea|tarsus|linea alba|fat pad/i, 'تركيب داعم',
      'تركيب ليفي أو غضروفي يوجّه وترًا أو يدعم جفنًا أو يربط عضلات البطن أو يوسّد مفصلًا بحسب موضعه.',
      'A fibrous or cartilaginous structure guiding a tendon, supporting an eyelid, linking abdominal muscles or cushioning a joint, by site.',
      'التهابه أو إصابته يسبب ألمًا موضعيًا عند الحركة.',
      'Its inflammation or injury causes local pain on movement.'],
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
    if (part && (part.system === 'muscles' || part.layer === 'muscles') &&
        !/fascia|aponeurosis|tendon|septum|membrane|retinaculum/i.test(en || '')) {
      for (var m = 0; m < TYPE_INFO.length; m++)
        if (TYPE_INFO[m][1] === 'عضلة') return TYPE_INFO[m];
    }
    /* الاسم أولًا: نوع البيانات قد يكون عامًا (أذين موسوم شريانًا) */
    for (var i = 0; i < TYPE_INFO.length; i++)
      if (TYPE_INFO[i][0].test(en)) return TYPE_INFO[i];
    for (var j = 0; j < TYPE_INFO.length; j++)
      if (TYPE_INFO[j][1] === s(part.type)) return TYPE_INFO[j];
    return null;
  }
  function isTrueMuscleName(name) {
    var n = s(name);
    if (/tensor fasciae latae/i.test(n)) return true;
    return !/tendon|tendinous|aponeurosis|fascia|retinaculum|membrane|septum|tract|ligament|capsule|bursa|cartilage|sheath|linea alba|arch of|iliopectineal arch|tarsus|trochlea/i.test(n);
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
    /* جراب/لفافة/غمد وتر لا يأخذ منشأ عضلة مجاورة لمجرد ذكر اسمها */
    if (!isTrueMuscleName(part.en || part.concept || part.name)) return null;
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
    [part.en, part.concept].concat(part.aliases_en || [])
      .forEach(function (n) { var k = normEn(n); if (k) want[k] = 1; });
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


  /* معلومات من الاسم نفسه (بيانات موجودة + معاني قياسية موسومة):
     موضع، منطقة، أصل «X of Y»، معنى اسم العضلة. لا تُقدَّم كحقيقة
     خارج الاسم؛ تُوسم «من الاسم» في البطاقة. */
  var POSITION_AR = { anterior: 'أمامي', posterior: 'خلفي', superior: 'علوي',
    inferior: 'سفلي', medial: 'إنسي', lateral: 'وحشي', proximal: 'قريب',
    distal: 'بعيد', superficial: 'سطحي', deep: 'عميق', internal: 'داخلي',
    external: 'خارجي', dorsal: 'ظهري', ventral: 'بطني', cranial: 'قحفي',
    caudal: 'ذيلي', upper: 'علوي', lower: 'سفلي', middle: 'أوسط',
    central: 'مركزي', transverse: 'مستعرض', oblique: 'مائل',
    longitudinal: 'طولي', ascending: 'صاعد', descending: 'هابط',
    recurrent: 'راجع', communicating: 'موصّل', perforating: 'ثاقب',
    nutrient: 'مغذٍّ', collateral: 'رديف', circumflex: 'منعطف',
    annular: 'حلقي', cruciate: 'صليبي', right: 'أيمن', left: 'أيسر',
    intermediate: 'متوسط', common: 'مشترك', proper: 'خاص',
    accessory: 'إضافي', principal: 'رئيسي' };
  var REGION_AR2 = { brachial: 'العضد', antebrachial: 'الساعد',
    carpal: 'الرسغ', palmar: 'راحة اليد', digital: 'الأصابع',
    femoral: 'الفخذ', crural: 'الساق', tarsal: 'رسغ القدم',
    plantar: 'أخمص القدم', cervical: 'العنق', thoracic: 'الصدر',
    lumbar: 'القطن', sacral: 'العجز', pelvic: 'الحوض', abdominal: 'البطن',
    facial: 'الوجه', temporal: 'الصدغ', frontal: 'الجبهة',
    parietal: 'الجداري', occipital: 'القذال', nasal: 'الأنف',
    oral: 'الفم', ocular: 'العين', optic: 'البصر', auditory: 'السمع',
    olfactory: 'الشم', hepatic: 'الكبد', renal: 'الكلية',
    pulmonary: 'الرئة', cardiac: 'القلب', gastric: 'المعدة',
    splenic: 'الطحال', pancreatic: 'البنكرياس', ovarian: 'المبيض',
    uterine: 'الرحم', vaginal: 'المهبل', vesical: 'المثانة',
    rectal: 'المستقيم', anal: 'الشرج', axillary: 'الإبط',
    inguinal: 'الأربية', popliteal: 'المأبض', cubital: 'المرفق',
    gluteal: 'الألوية', clavicular: 'الترقوة', scapular: 'لوح الكتف',
    humeral: 'العضد', ulnar: 'الزند', radial: 'الكعبرة',
    tibial: 'الظنبوب', fibular: 'الشظية', vertebral: 'العمود الفقري',
    costal: 'الأضلاع', sternal: 'القص', maxillary: 'الفك العلوي',
    mandibular: 'الفك السفلي', phalangeal: 'السلاميات',
    metacarpal: 'السنع', metatarsal: 'مشط القدم', cranial: 'القحف',
    spinal: 'العمود الفقري', meningeal: 'السحايا', coronary: 'القلب التاجي',
    bronchial: 'القصبات', tracheal: 'الرغامى', laryngeal: 'الحنجرة',
    pharyngeal: 'البلعوم', tonsillar: 'اللوزة', orbital: 'الحجاج',
    lacrimal: 'الدمع', palatine: 'الحنك', lingual: 'اللسان',
    buccal: 'الخد', mental: 'الذقن', genital: 'الأعضاء التناسلية',
    pubic: 'العانة', iliac: 'الحرقفة', ischial: 'الإسك',
    coccygeal: 'العصعص', perineal: 'العجان', umbilical: 'السرة',
    epigastric: 'الشرسوف', hypogastric: 'أسفل البطن', mammary: 'الثدي',
    intercostal: 'بين الأضلاع', subclavian: 'تحت الترقوة',
    subscapular: 'تحت لوح الكتف', suprascapular: 'فوق لوح الكتف',
    infraspinous: 'تحت شوكة لوح الكتف', supraspinous: 'فوق شوكة لوح الكتف' };
  var ACTION_AR = { flexor: 'مثنية', extensor: 'باسطة', abductor: 'مبعدة',
    adductor: 'مقربة', levator: 'رافعة', depressor: 'خافضة',
    opponens: 'مقابلة', pronator: 'كابّة', supinator: 'مستلقية',
    rotator: 'مدوّرة', tensor: 'موترة', sphincter: 'عاصرة',
    dilator: 'موسعة', constrictor: 'مضيّقة', corrugator: 'مجعّدة',
    orbicularis: 'دائرية', rectus: 'مستقيمة', obliquus: 'مائلة',
    transversus: 'مستعرضة', longus: 'طويلة', brevis: 'قصيرة',
    major: 'كبرى', minor: 'صغرى', maximus: 'عظمى', medius: 'وسطى',
    minimus: 'صغرى', latissimus: 'عريضة', gracilis: 'رشيقة',
    sartorius: 'خياطية', piriformis: 'كمثرية', deltoid: 'دالية',
    trapezius: 'شبه منحرفة', rhomboid: 'معينية', serratus: 'منشارية',
    pectoralis: 'صدرية', gluteus: 'ألوية', vastus: 'واسعة',
    biceps: 'ذات رأسين', triceps: 'ذات ثلاث رؤوس',
    quadriceps: 'ذات أربع رؤوس', semitendinosus: 'نصف وترية',
    semimembranosus: 'نصف غشائية', gastrocnemius: 'بطنية الساق',
    soleus: 'نعلية', plantaris: 'أخمصية', popliteus: 'مأبضية',
    anconeus: 'مرفقية', brachioradialis: 'عضدية كعبرية',
    lumbrical: 'دودية', interossei: 'بين عظمية', masseter: 'ماضغة',
    temporalis: 'صدغية', pterygoid: 'جناحية', digastric: 'ذات بطنين',
    mylohyoid: 'ضرسي لامية', platysma: 'سطحية العنق',
    sternocleidomastoid: 'قصية ترقوية خشائية', scalenus: 'أخمعية',
    splenius: 'طحالية الشكل', iliocostalis: 'حرقفية ضلعية',
    longissimus: 'طولى', spinalis: 'شوكية', semispinalis: 'نصف شوكية',
    multifidus: 'متعددة الفلوح', rotatores: 'مدوّرات',
    quadratus: 'مربعة', obturator: 'سدادية', gemellus: 'توأمية',
    coccygeus: 'عصعصية', genioglossus: 'ذقنية لسانية',
    hyoglossus: 'لامية لسانية', bucinator: 'مبوّقة', buccinator: 'مبوّقة',
    risorius: 'ضاحكة', mentalis: 'ذقنية', nasalis: 'أنفية',
    procerus: 'هرمية الأنف', frontalis: 'جبهية', occipitalis: 'قذالية',
    zygomaticus: 'وجنية', pyramidalis: 'هرمية', subclavius: 'تحت ترقوية',
    subscapularis: 'تحت لوحية', supraspinatus: 'فوق شوكية',
    infraspinatus: 'تحت شوكية', teres: 'مدوّرة', brachialis: 'عضدية',
    coracobrachialis: 'غرابية عضدية', fibularis: 'شظوية',
    tibialis: 'ظنبوبية', iliacus: 'حرقفية', psoas: 'قطنية',
    diaphragm: 'حجاب حاجز', arytenoid: 'طرجهالية' };
  var PACK_AR = { 'muscles-arm': 'عضلات الطرف العلوي',
    'muscles-head': 'عضلات الرأس والرقبة', 'muscles-leg': 'عضلات الطرف السفلي',
    'muscles-trunk': 'عضلات الجذع', 'skeleton-lower': 'هيكل الطرف السفلي',
    'skeleton-skull': 'هيكل الجمجمة', 'skeleton-spine': 'هيكل العمود الفقري',
    'skeleton-thorax': 'هيكل الصدر', 'skeleton-upper': 'هيكل الطرف العلوي',
    'cardio-heart': 'القلب', 'cardio-vessels': 'الأوعية الدموية',
    'lower-exact': 'الطرف السفلي الدقيق', sensory: 'أعضاء الحس',
    digestive: 'الجهاز الهضمي', endocrine: 'الغدد الصماء', joints: 'المفاصل',
    lymphatic: 'الجهاز اللمفي', nervous: 'الجهاز العصبي',
    respiratory: 'الجهاز التنفسي', skin: 'الجلد', urinary: 'الجهاز البولي' };
  function nameInfo(part, en) {
    var words = en.toLowerCase().replace(/[()]/g, ' ').split(/[^a-z-]+/)
      .filter(Boolean);
    var position = [], regions = [], actions = [];
    var positionEn = [], regionsEn = [], actionsEn = [];
    words.forEach(function (w) {
      if (POSITION_AR[w] && position.indexOf(POSITION_AR[w]) < 0) {
        position.push(POSITION_AR[w]); positionEn.push(w);
      }
      if (REGION_AR2[w] && regions.indexOf(REGION_AR2[w]) < 0) {
        regions.push(REGION_AR2[w]); regionsEn.push(w);
      }
      if (ACTION_AR[w] && actions.indexOf(ACTION_AR[w]) < 0) {
        actions.push(ACTION_AR[w]); actionsEn.push(w);
      }
    });
    var parent = null;
    var m = en.match(/^(.+?)\s+of\s+(.+)$/i);
    if (m) {
      var relWord = m[1].toLowerCase();
      var relAr = /branch/.test(relWord) ? 'فرع من'
        : /part/.test(relWord) ? 'جزء من'
        : /head/.test(relWord) ? 'رأس من'
        : /lobe/.test(relWord) ? 'فص من'
        : /segment/.test(relWord) ? 'قطعة من'
        : /region/.test(relWord) ? 'منطقة من'
        : /surface/.test(relWord) ? 'سطح من'
        : /root/.test(relWord) ? 'جذر من'
        : /trunk/.test(relWord) ? 'جذع من'
        : /division/.test(relWord) ? 'قسم من'
        : /belly/.test(relWord) ? 'بطن من' : 'من';
      parent = { relationAr: relAr, parentEn: s(m[2]).replace(/[()]/g, '').trim() };
    } else {
      var mt = en.match(/^nerve\s+to\s+(.+)$/i);
      if (mt) parent = { relationAr: 'عصب إلى',
        parentEn: s(mt[1]).replace(/[()]/g, '').trim() };
    }
    return { positionAr: position, regionsAr: regions, actionsAr: actions,
      positionEn: positionEn, regionsEn: regionsEn, actionsEn: actionsEn,
      parent: parent, packAr: PACK_AR[s(part.pack)] || '',
      packEn: s(part.pack) };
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
    var trueMuscle = isTrueMuscleName(en);
    var isMuscle = part.system === 'muscles' && trueMuscle;
    var nonMuscleInMuscles = part.system === 'muscles' && !trueMuscle;
    var ni = nameInfo(part, en);
    var tiEarly = typeInfo(part, en);
    var oi = isMuscle ? oiFor(part, opts.oiData) : null;
    var latin = (global.ApexAnatomyLatin && en)
      ? global.ApexAnatomyLatin.forPart(part) : null;
    var neighbours = (opts.neighbours || []).filter(function (n) { return n && (s(n.en) || s(n.ar)); }).slice(0, 6);

    var linesAr = [], linesEn = [], sources = [];
    if (ar || en) {
      linesAr.push((ar || en) + (en && ar ? ' (' + en + ')' : '') +
        (side ? ' — جهة ال' + side[0] : '') + '.');
      linesEn.push((en || ar) + (side ? ' — ' + side[1] + ' side' : '') + '.');
    }
    if (latin) {
      linesAr.push(latin.textAr + ' ' + latin.noteAr);
      linesEn.push('Latin (TA): ' + latin.latin + '.');
    }
    if (typeAr || sys[0]) {
      linesAr.push('النوع: ' + (typeAr || '—') +
        (tiEarly && tiEarly[1] !== typeAr ? ' · تصنيف الاسم: ' + tiEarly[1] : '') +
        ' · الجهاز: ' + (sys[0] || '—') +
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

    if (ni.positionAr.length || ni.regionsAr.length || ni.packAr) {
      linesAr.push('من الاسم والبيانات: ' +
        [ni.positionAr.length ? 'موضعه ' + ni.positionAr.join('، ') : '',
         ni.regionsAr.length ? 'منطقته ' + ni.regionsAr.join('، ') : '',
         ni.packAr ? 'حزمته في المجسم ' + ni.packAr : '']
          .filter(Boolean).join('؛ ') + '.');
      linesEn.push('From name/data: position ' +
        (ni.positionEn.join(', ') || '—') + '; region ' +
        (ni.regionsEn.join(', ') || ni.packEn || '—') + '.');
    }
    if (ni.parent) {
      linesAr.push('علاقته من اسمه: ' + ni.parent.relationAr + ' «' +
        ni.parent.parentEn + '».');
      linesEn.push('Relation from its name: ' + ni.parent.relationAr +
        ' ' + ni.parent.parentEn + '.');
    }
    if (isMuscle && ni.actionsAr.length) {
      linesAr.push('معنى اسم العضلة: ' + ni.actionsAr.join('، ') +
        ' (معنى قياسي من الاسم، لا يغني عن فعلها الموثق).');
      linesEn.push('Muscle name meaning (standard, from the name): ' +
        ni.actionsEn.join(', ') + ' — ' + ni.actionsAr.join(', ') + '.');
    }
    if (nonMuscleInMuscles) {
      linesAr.push('جزء غير عضلي ضمن طبقة العضلات في المجسم — لا منشأ ولا مغرز عضلي له، ولا يُقشَّر مع العضلات.');
      linesEn.push('A non-muscle part in the muscle layer — it has no muscular origin/insertion and is not peeled with muscles.');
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
    var ti = tiEarly;
    var si = SYSTEM_INFO[part.system] || null;
    var specificBitsAr = [], specificBitsEn = [];
    if (ni.parent) {
      specificBitsAr.push('هو ' + ni.parent.relationAr + ' «' + ni.parent.parentEn + '»');
      specificBitsEn.push('it is related to ' + ni.parent.parentEn + ' by its name');
    }
    if (ni.positionAr.length) {
      specificBitsAr.push('موضعه من اسمه ' + ni.positionAr.join('، '));
      specificBitsEn.push('its named position is ' + ni.positionEn.join(', '));
    }
    if (ni.regionsAr.length) {
      specificBitsAr.push('منطقته ' + ni.regionsAr.join('، '));
      specificBitsEn.push('its region is ' + ni.regionsEn.join(', '));
    }
    if (isMuscle && ni.actionsAr.length) {
      specificBitsAr.push('معنى اسمه ' + ni.actionsAr.join('، '));
      specificBitsEn.push('its name contains ' + ni.actionsEn.join(', '));
    }
    var fnSec, clinSec;
    if (oiOut) {
      fnSec = { basis: 'specific',
        ar: 'وظيفتها فعلها الموثق: ' + (oiOut.action.ar || oiOut.action.en) +
          '، من منشئها «' + (oiOut.origin.ar || oiOut.origin.en) +
          '» إلى مغرزها «' + (oiOut.insertion.ar || oiOut.insertion.en) + '».',
        en: 'Its function is its documented action: ' + oiOut.action.en +
          ', from its origin "' + oiOut.origin.en +
          '" to its insertion "' + oiOut.insertion.en + '".' };
    } else if (ti && specificBitsAr.length) {
      fnSec = { basis: 'mixed',
        ar: 'خاص به: ' + specificBitsAr.join('؛ ') + '. وعام لنوعه (' + ti[1] + '): ' + ti[2],
        en: 'Specific: ' + specificBitsEn.join('; ') + '. General for its type: ' + ti[3] };
    } else if (ti) {
      fnSec = { basis: 'type', ar: ti[2], en: ti[3] };
    } else if (si && specificBitsAr.length) {
      fnSec = { basis: 'mixed',
        ar: 'خاص به: ' + specificBitsAr.join('؛ ') + '. وعام لجهازه: ' + si[0],
        en: 'Specific: ' + specificBitsEn.join('; ') + '. General for its system: ' + si[1] };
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
    } else if (oiOut) {
      clinSec = { basis: 'specific',
        ar: 'تُختبر سريريًا بطلب فعلها الموثق ضد مقاومة: ' +
          (oiOut.action.ar || oiOut.action.en) +
          '؛ ضعفها يوجه لموضع الإصابة العصبية أو العضلية.',
        en: 'Tested clinically by asking for its documented action against resistance: ' +
          oiOut.action.en + '; weakness localises nerve or muscle lesions.' };
    } else if (ti && specificBitsAr.length) {
      clinSec = { basis: 'mixed',
        ar: 'خاص به: ' + specificBitsAr.join('؛ ') + '. وعام لنوعه (' + ti[1] + '): ' + ti[4],
        en: 'Specific: ' + specificBitsEn.join('; ') + '. General for its type: ' + ti[5] };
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
    if (ni.parent) {
      relBitsAr.push(ni.parent.relationAr + ' «' + ni.parent.parentEn + '» (من اسمه)');
      relBitsEn.push('related to ' + ni.parent.parentEn + ' (from its name)');
    }
    if (ni.positionAr.length) {
      relBitsAr.push('موضعه ' + ni.positionAr.join('، '));
      relBitsEn.push('position ' + ni.positionEn.join(', '));
    }
    if (ni.regionsAr.length) {
      relBitsAr.push('في منطقة ' + ni.regionsAr.join('، '));
      relBitsEn.push('in the region of ' + ni.regionsEn.join(', '));
    }
    if (ni.packAr) {
      relBitsAr.push('حزمته في المجسم ' + ni.packAr);
      relBitsEn.push('model pack: ' + ni.packEn);
    }
    if (oiOut) {
      relBitsAr.push('يمتد من «' + (oiOut.origin.ar || oiOut.origin.en) +
        '» إلى «' + (oiOut.insertion.ar || oiOut.insertion.en) + '»');
      relBitsEn.push('extends from "' + oiOut.origin.en + '" to "' +
        oiOut.insertion.en + '"');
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
    var BASIS_AR = { specific: 'خاص بهذا التركيب', mixed: 'خاص به + عام موسوم', type: 'عام لنوع التركيب', system: 'عام للجهاز', none: 'غير متوفر' };
    var BASIS_EN = { specific: 'specific to this structure', mixed: 'specific + labelled general', type: 'general for its type', system: 'general for its system', none: 'not available' };
    var sections = { function: fnSec, relations: relSec, clinical: clinSec };
    linesAr.push('الوظيفة (' + BASIS_AR[fnSec.basis] + '): ' + fnSec.ar);
    linesAr.push('العلاقات (' + BASIS_AR[relSec.basis] + '): ' + relSec.ar);
    linesAr.push('الأهمية السريرية (' + BASIS_AR[clinSec.basis] + '): ' + clinSec.ar);
    linesEn.push('Function (' + BASIS_EN[fnSec.basis] + '): ' + fnSec.en);
    linesEn.push('Relations (' + BASIS_EN[relSec.basis] + '): ' + relSec.en);
    linesEn.push('Clinical importance (' + BASIS_EN[clinSec.basis] + '): ' + clinSec.en);
    if (fnSec.basis !== 'specific' || clinSec.basis !== 'specific')
      sources.push('الوظيفة/الأهمية العامة من حقائق نوع التركيب وجهازه القياسية، موسومة بمستواها، لا من بيانات خاصة بهذا التركيب.');
    if (specificBitsAr.length)
      sources.push('الموضع والمنطقة والأصل من اسم التركيب نفسه ومعانيه القياسية، موسومة «من الاسم».');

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
    if (ni.parent) {
      questionsAr.push('ما علاقة «' + (ar || en) + '» بـ«' + ni.parent.parentEn + '»؟');
      questionsEn.push('How does "' + (en || ar) + '" relate to "' + ni.parent.parentEn + '"?');
    }
    if (ni.positionAr.length) {
      questionsAr.push('أين يقع «' + (ar || en) + '» بالنسبة لما حوله؟');
      questionsEn.push('Where does "' + (en || ar) + '" lie relative to its surroundings?');
    }
    if (term && term.defAr) {
      questionsAr.push('عرّف «' + (ar || en) + '» بجملة واحدة من ذاكرتك.');
      questionsEn.push('Define "' + (en || ar) + '" in one sentence from memory.');
    }

    return {
      version: VERSION, en: en, ar: ar, system: s(part.system),
      systemAr: sys[0], systemEn: sys[1], typeAr: typeAr,
      side: s(part.side), fma: s(part.fma), isMuscle: isMuscle,
      isTrueMuscle: trueMuscle, subtypeAr: tiEarly ? tiEarly[1] : '',
      nameInfo: ni, pack: s(part.pack),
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
      var BASIS = { specific: 'خاص بهذا التركيب', mixed: 'خاص به + عام موسوم', type: 'عام لنوع التركيب', system: 'عام للجهاز', none: 'غير متوفر' };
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
        btn('play-action', 'افتحها في الحركة المتناسقة', true) +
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
    var all = parts || [];
    var inMuscles = all.filter(function (p) {
      return p && (p.system === 'muscles' || s(p.type) === 'عضلة');
    });
    var trueMuscles = inMuscles.filter(function (p) {
      return isTrueMuscleName(p.en || p.concept || p.name);
    });
    var unmatched = trueMuscles.filter(function (p) { return !oiFor(p, D); });
    var basis = { function: {}, relations: {}, clinical: {} };
    var termMatched = 0, latinDerived = 0, latinComplete = 0, latinPartial = 0;
    all.forEach(function (p) {
      var d = describe(p, { oiData: D });
      ['function', 'relations', 'clinical'].forEach(function (k) {
        var b = d.sections[k].basis;
        basis[k][b] = (basis[k][b] || 0) + 1;
      });
      if (d.term) termMatched++;
      if (d.latin) {
        if (d.latin.derived) latinDerived++;
        if (d.latin.complete) latinComplete++; else latinPartial++;
      }
    });
    return {
      parts: all.length, muscles: inMuscles.length,
      trueMuscles: trueMuscles.length,
      nonMuscleInMuscles: inMuscles.length - trueMuscles.length,
      musclesMatched: trueMuscles.length - unmatched.length,
      oiEntries: Object.keys(D).length,
      unmatchedSample: unmatched.slice(0, 20).map(function (p) {
        return s(p.en || p.concept); }),
      termMatched: termMatched, latinDerived: latinDerived,
      latinComplete: latinComplete, latinPartial: latinPartial,
      sectionBasis: basis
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
    renderHTML: renderHTML, nameInfo: nameInfo,
    isTrueMuscleName: isTrueMuscleName,
    coverage: coverage, mount: mount, limits: LIMITS.slice()
  };
})(typeof window !== 'undefined' ? window : globalThis);
