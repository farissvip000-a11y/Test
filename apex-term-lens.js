/* APEX v10 — Term Lens (Fariss 2026-12-28: «اضيفها بدون نطق واضيف
   ميزة تظلل كلمة وتضغط تشريح تظهر ليك صورتها من ملف التشريح»).
   1) Tap an English term in the PDF/PPT/text reader -> card above the
      page: Arabic translation, two-line explanation, clinical example
      when known, «اعمل بطاقة» and «تشريح» buttons. NO pronunciation
      anywhere, by Fariss's explicit order.
      Known terms resolve offline from the local dictionary below or the
      user's saved cache; a new term is asked from Zolai (Muse relay) or
      Gemini per the user's saved provider choice, then cached locally.
      Closing never navigates: reader scroll position is restored.
   2) Highlight/select a word -> small bar: «عدسة المصطلح» + «🦴 تشريح».
      Anatomy search uses the existing anatomy overlay index
      (ApexAnatomyOverlay.resolveWord) and summons the linked model with
      its English name. Absent structures are never invented: if the
      word is not in the anatomy file the bar/card says so plainly.
   Tap interception is narrow on purpose: only dictionary/cache phrases
   (longest phrase around the tapped word) or clearly medical-suffix
   words open the lens, so normal reading taps and the existing
   anatomy-word summon keep working for everything else. Any other
   word reaches the lens through selection. Zero network unless the
   user presses ask for a new term. */
(function () {
  'use strict';
  if (window.__apexTermLens) return; window.__apexTermLens = true;

  /* ---------- local offline dictionary: term -> [ar, explain, clinical] ---------- */
  var DICT = {
    'surgical neck': ['العنق الجراحي لعظمة العضد', 'الجزء الضيق أسفل رأس العضد مباشرة، وأضعف نقطة في أعلى العظمة.', 'كسره قد يصيب العصب الإبطي والشريان المنعطف الخلفي.'],
    'anatomical neck': ['العنق التشريحي', 'أخدود مائل يفصل رأس العضد عن الحدبتين الكبيرة والصغيرة.', 'ترتبط به كبسولة مفصل الكتف.'],
    'greater tubercle': ['الحدبة الكبيرة', 'بروز جانبي أعلى العضد ترتبط به عضلات الكفة المدورة.', 'كسورها تضعف إبعاد الذراع وتدويرها.'],
    'lesser tubercle': ['الحدبة الصغيرة', 'بروز أمامي أعلى العضد ترتبط به العضلة تحت الكتف.', ''],
    'bicipital groove': ['الأخدود ذو الرأسين', 'أخدود بين الحدبتين يمر فيه وتر الرأس الطويل للعضلة ذات الرأسين.', 'التهاب الوتر فيه سبب شائع لألم مقدمة الكتف.'],
    'spiral groove': ['الأخدود الحلزوني', 'أخدود خلف جسم العضد يمر فيه العصب الكعبري.', 'كسر جسم العضد قد يسبب سقوط الرسغ.'],
    'deltoid tuberosity': ['حدبة العضلة الدالية', 'بروز جانبي في منتصف العضد ترتبط به العضلة الدالية.', ''],
    'medial epicondyle': ['اللقيمة الإنسية', 'بروز إنسي أسفل العضد تنشأ منه عضلات ثني الساعد.', 'يمر خلفها العصب الزندي؛ صدمتها تسبب وخزًا في الإصبع الصغير.'],
    'lateral epicondyle': ['اللقيمة الوحشية', 'بروز وحشي أسفل العضد تنشأ منه عضلات بسط الساعد.', 'التهابها هو «مرفق لاعب التنس».'],
    'olecranon': ['النتوء المرفقي', 'النتوء العظمي خلف المرفق من أعلى عظمة الزند.', 'كسوره شائعة عند السقوط على المرفق.'],
    'coronoid process': ['النتوء التاجي', 'نتوء أمامي أعلى الزند يستقر في حفرة العضد عند الثني.', ''],
    'trochlea': ['البكرة', 'سطح مفصلي بكري الشكل أسفل العضد يتمفصل مع الزند.', ''],
    'capitulum': ['الرؤيس', 'سطح مفصلي كروي وحشي أسفل العضد يتمفصل مع رأس الكعبرة.', ''],
    'styloid process': ['النتوء الإبري', 'نتوء مدبب أسفل الكعبرة أو الزند عند الرسغ.', ''],
    'colles fracture': ['كسر كوليس', 'كسر أسفل الكعبرة مع إزاحة خلفية بعد سقوط على يد ممدودة.', 'يعطي تشوه «شوكة الطعام».'],
    'carpal tunnel': ['النفق الرسغي', 'ممر ضيق في الرسغ يمر فيه العصب المتوسط وأوتار الثني.', 'ضغط العصب فيه يسبب خدرًا ليليًا في الإبهام والسبابة والوسطى.'],
    'anatomical snuffbox': ['علبة السعوط التشريحية', 'انخفاض وحشي الرسغ بين أوتار الإبهام يظهر عند بسطه.', 'ألمها بعد سقوط يشير لكسر العظم القاربي.'],
    'scaphoid': ['العظم القاربي', 'أكبر عظام الصف القريب من عظام الرسغ في الجهة الوحشية.', 'كسوره قد تسبب نخرًا لقلة ترويته الدموية.'],
    'rotator cuff': ['الكفة المدورة', 'أربع عضلات تثبت رأس العضد في تجويف الكتف وتحركه.', 'تمزقها سبب شائع لضعف رفع الذراع.'],
    'brachial plexus': ['الضفيرة العضدية', 'شبكة أعصاب من الجذور الرقبية الخامس إلى الصدري الأول تغذي الطرف العلوي.', 'إصابتها تسبب ضعفًا أو شللًا في الذراع.'],
    'axillary nerve': ['العصب الإبطي', 'عصب يغذي العضلة الدالية وجلد أعلى الذراع الوحشي.', 'يصاب في خلع الكتف وكسر العنق الجراحي.'],
    'radial nerve': ['العصب الكعبري', 'عصب بسط المرفق والرسغ والأصابع في الطرف العلوي.', 'إصابته تسبب سقوط الرسغ.'],
    'ulnar nerve': ['العصب الزندي', 'عصب عضلات اليد الدقيقة وجلد الإصبع الصغير ونصف البنصر.', 'إصابته تسبب يدًا مخلبية.'],
    'median nerve': ['العصب المتوسط', 'عصب ثني الساعد ومعظم عضلات الإبهام وحس راحة اليد الوحشية.', 'إصابته تمنع مقابلة الإبهام.'],
    'clavicle': ['الترقوة', 'عظمة طويلة منحنية تصل عظمة القص بلوح الكتف.', 'من أكثر العظام كسرًا عند السقوط على الكتف.'],
    'scapula': ['لوح الكتف', 'عظمة مثلثة مسطحة خلف القفص الصدري تحمل تجويف الكتف.', ''],
    'acromion': ['الأخرم', 'امتداد وحشي لشوكة لوح الكتف فوق مفصل الكتف.', ''],
    'coracoid process': ['النتوء الغرابي', 'نتوء خطافي أمام لوح الكتف ترتبط به عضلات وأربطة.', ''],
    'glenoid cavity': ['التجويف الحقاني', 'تجويف ضحل في لوح الكتف يستقبل رأس العضد.', 'ضحاله سبب سهولة خلع الكتف.'],
    'femur': ['عظم الفخذ', 'أطول وأقوى عظمة في الجسم، بين الورك والركبة.', 'كسر عنقه خطير عند كبار السن.'],
    'greater trochanter': ['المدور الكبير', 'بروز وحشي أعلى الفخذ ترتبط به عضلات الورك المبعدة.', ''],
    'linea aspera': ['الخط الخشن', 'حافة خشنة خلف جسم الفخذ ترتبط بها عضلات الفخذ.', ''],
    'patella': ['الرضفة', 'عظمة سمسمية داخل وتر العضلة رباعية الرؤوس أمام الركبة.', 'تزيد قوة بسط الركبة وتحميها.'],
    'tibia': ['عظم الساق (الظنبوب)', 'العظمة الإنسية الكبيرة في الساق تحمل معظم وزن الجسم.', ''],
    'fibula': ['الشظية', 'العظمة الوحشية الرفيعة في الساق لا تحمل وزنًا يذكر.', 'يمر حول عنقها العصب الشظوي المشترك.'],
    'calcaneus': ['عظم العقب', 'أكبر عظام القدم ويشكل الكعب ويرتبط به وتر أخيل.', 'كسوره تحدث عند السقوط من ارتفاع.'],
    'talus': ['عظم الكاحل (القعب)', 'عظمة تنقل وزن الجسم من الساق إلى القدم.', ''],
    'meniscus': ['الغضروف الهلالي', 'غضروف هلالي داخل الركبة يوزع الحمل ويمتص الصدمات.', 'تمزقه يسبب ألمًا وعلقًا في الركبة.'],
    'cruciate ligament': ['الرباط الصليبي', 'رباطان متقاطعان داخل الركبة يثبتانها أماميًا وخلفيًا.', 'تمزق الأمامي شائع في إصابات الرياضة.'],
    'fracture': ['كسر', 'انقطاع في استمرارية العظمة بسبب قوة خارجية أو مرض.', ''],
    'dislocation': ['خلع', 'خروج طرفي المفصل من مكانهما الطبيعي خروجًا كاملًا.', ''],
    'sprain': ['التواء (تمزق رباط)', 'إصابة رباط بالتمدد أو التمزق دون خلع المفصل.', ''],
    'tendon': ['وتر', 'نسيج ليفي يصل العضلة بالعظمة وينقل قوة الانقباض.', ''],
    'ligament': ['رباط', 'نسيج ليفي يصل عظمة بعظمة ويثبت المفصل.', ''],
    'cartilage': ['غضروف', 'نسيج مرن يغطي أطراف العظام ويقلل الاحتكاك في المفاصل.', ''],
    'synovial joint': ['مفصل زليلي', 'مفصل حر الحركة فيه سائل زليلي يزلق السطوح المفصلية.', ''],
    'ossification': ['التعظم', 'عملية تكون العظم من نسيج غضروفي أو ليفي.', ''],
    'epiphysis': ['المشاشة', 'طرف العظمة الطويلة النامي، يفصله عن الجسم صفيحة النمو.', 'إصابتها عند الأطفال قد توقف النمو.'],
    'diaphysis': ['جسم العظمة', 'الجزء الأسطواني الأوسط من العظمة الطويلة.', ''],
    'periosteum': ['السمحاق', 'غشاء يغطي سطح العظمة الخارجي ويساعد في نموها والتئامها.', ''],
    'osteoporosis': ['هشاشة العظام', 'نقص كثافة العظم وقوته فيصبح سهل الكسر.', 'شائعة بعد انقطاع الطمث وعند كبار السن.'],
    'arthritis': ['التهاب المفصل', 'التهاب في مفصل يسبب ألمًا وتورمًا وتيبسًا.', ''],
    'bursitis': ['التهاب الجراب', 'التهاب الكيس الزليلي الذي يقلل الاحتكاك حول المفصل.', ''],
    'myalgia': ['ألم عضلي', 'ألم في عضلة أو مجموعة عضلات.', ''],
    'atrophy': ['ضمور', 'نقص حجم نسيج أو عضلة لقلة الاستعمال أو فقد التعصيب.', ''],
    'hypertrophy': ['تضخم', 'زيادة حجم خلايا نسيج ما، كتضخم العضلة بالتمرين.', ''],
    'edema': ['وذمة', 'تجمع سائل زائد في أنسجة الجسم يسبب تورمًا.', ''],
    'ischemia': ['نقص التروية', 'نقص وصول الدم إلى نسيج ما.', 'استمراره يؤدي لموت النسيج.'],
    'necrosis': ['نخر', 'موت خلايا أو نسيج في الجسم الحي.', ''],
    'inflammation': ['التهاب', 'استجابة الجسم للإصابة أو العدوى: احمرار وحرارة وتورم وألم.', ''],
    'anterior': ['أمامي', 'باتجاه مقدمة الجسم.', ''],
    'posterior': ['خلفي', 'باتجاه مؤخرة الجسم.', ''],
    'medial': ['إنسي', 'أقرب إلى خط منتصف الجسم.', ''],
    'lateral': ['وحشي', 'أبعد عن خط منتصف الجسم.', ''],
    'proximal': ['قريب (داني)', 'أقرب إلى أصل الطرف أو جذع الجسم.', ''],
    'distal': ['بعيد (قاصي)', 'أبعد عن أصل الطرف أو جذع الجسم.', ''],
    'superficial': ['سطحي', 'قريب من سطح الجسم.', ''],
    'deep': ['عميق', 'بعيد عن سطح الجسم.', ''],
    'flexion': ['الثني', 'تقليل زاوية المفصل بين جزأين.', ''],
    'extension': ['البسط', 'زيادة زاوية المفصل حتى الاستقامة.', ''],
    'abduction': ['الإبعاد', 'تحريك الطرف بعيدًا عن خط المنتصف.', ''],
    'adduction': ['التقريب', 'تحريك الطرف نحو خط المنتصف.', ''],
    'pronation': ['الكب', 'تدوير الساعد حتى تواجه راحة اليد الأسفل.', ''],
    'supination': ['الاستلقاء (البطح)', 'تدوير الساعد حتى تواجه راحة اليد الأعلى.', ''],
    'dorsiflexion': ['الثني الظهري', 'رفع مقدمة القدم نحو الساق.', ''],
    'plantarflexion': ['الثني الأخمصي', 'إنزال مقدمة القدم للأسفل كالوقوف على الأصابع.', ''],
    'humerus': ['عظمة العضد', 'عظمة الذراع الطويلة بين الكتف والمرفق.', ''],
    'radius': ['عظمة الكعبرة', 'العظمة الوحشية في الساعد جهة الإبهام.', ''],
    'ulna': ['عظمة الزند', 'العظمة الإنسية في الساعد جهة الإصبع الصغير.', ''],
    'sternum': ['عظمة القص', 'عظمة مسطحة في منتصف مقدمة الصدر تتصل بها الأضلاع.', ''],
    'vertebra': ['فقرة', 'إحدى عظام العمود الفقري تحمي الحبل الشوكي.', ''],
    'rib': ['ضلع', 'عظمة منحنية تشكل القفص الصدري وتحمي القلب والرئتين.', ''],
    'pelvis': ['الحوض', 'حلقة عظمية تصل العمود الفقري بالطرفين السفليين.', ''],
    'sacrum': ['العجز', 'عظمة مثلثة من خمس فقرات ملتحمة أسفل العمود الفقري.', '']
  };
  /* Fariss 2026-12-31 screenshot: «during» said «مصطلح جديد ما في القاموس»
     although it existed in the lazy general chunk — the chunk had not
     arrived on Zain, so every functional word was unknown. Root fix:
     ALL functional words (prepositions/conjunctions/pronouns/auxiliaries/
     determiners/question words/common adverbs) are embedded here in the
     critical lens file itself, so they resolve instantly offline with the
     light shell update, no chunk download needed. long/lung confusable
     pair is explicit: long (o) = طويل, lung (u) = رئة. */
  var FUNCTIONAL = {
    "the": ["الـ (أداة تعريف)", "تسبق الاسم المعروف أو المحدد", ""],
    "a": ["واحد / أيّ", "أداة نكرة قبل صوت ساكن", ""],
    "an": ["واحد / أيّ", "أداة نكرة قبل صوت متحرك", ""],
    "and": ["و", "تربط بين كلمتين أو جملتين", ""],
    "or": ["أو", "للتخيير بين بدائل", ""],
    "but": ["لكن", "للمقابلة أو الاستدراك", ""],
    "if": ["إذا / لو", "لأداة الشرط", ""],
    "then": ["عندها / ثم", "نتيجة الشرط أو الترتيب الزمني", ""],
    "else": ["وإلا / غير ذلك", "ما عدا ذلك", ""],
    "because": ["لأن", "تذكر السبب", ""],
    "since": ["منذ / بما أن", "للزمن أو السبب حسب السياق", ""],
    "as": ["كـ / عندما / بما أن", "للمقارنة أو الزمن أو السبب", ""],
    "so": ["لذلك / جداً", "نتيجة أو درجة", ""],
    "than": ["من (للمقارنة)", "بعد صفة المقارنة مثل bigger than", ""],
    "that": ["أنّ / الذي / ذلك", "رابط أو اسم موصول أو إشارة", ""],
    "this": ["هذا / هذه", "للقريب المفرد", ""],
    "these": ["هؤلاء / هذه", "للقريب الجمع", ""],
    "those": ["أولئك / تلك", "للبعيد الجمع", ""],
    "there": ["هناك / يوجد", "للمكان أو بداية جملة الوجود", ""],
    "here": ["هنا", "للمكان القريب", ""],
    "where": ["أين / حيث", "للسؤال عن المكان أو ربطه", ""],
    "when": ["متى / عندما", "للسؤال عن الزمن أو ربطه", ""],
    "why": ["لماذا", "للسؤال عن السبب", ""],
    "how": ["كيف / كم", "للسؤال عن الطريقة أو المقدار", ""],
    "what": ["ما / ماذا", "للسؤال عن شيء", ""],
    "which": ["أيّ / الذي", "للسؤال أو الوصل لغير العاقل", ""],
    "who": ["من / الذي", "للعاقل", ""],
    "whom": ["من (مفعول به)", "صيغة رسمية للمفعول", ""],
    "whose": ["لمن / الذي يملك", "للسؤال عن الملكية", ""],
    "whoever": ["من كان / أيّاً كان", "أي شخص مهما كان", ""],
    "whatever": ["مهما كان / أي شيء", "لأي شيء دون تحديد", ""],
    "whenever": ["كلما / متى ما", "في أي وقت", ""],
    "wherever": ["حيثما / أينما", "في أي مكان", ""],
    "however": ["ومع ذلك / كيفما", "للمقابلة أو الطريقة", ""],
    "therefore": ["لذلك / بالتالي", "تستنتج نتيجة", ""],
    "thus": ["وهكذا / بالتالي", "نتيجة أو طريقة", ""],
    "hence": ["ومن هنا / لذلك", "نتيجة منطقية", ""],
    "consequently": ["وبالتالي / نتيجة لذلك", "تربط النتيجة بسببها", ""],
    "nevertheless": ["ومع ذلك / رغم ذلك", "مقابلة رغم ما سبق", ""],
    "nonetheless": ["ومع ذلك", "رغم ما سبق", ""],
    "moreover": ["علاوة على ذلك", "إضافة معلومة مؤكدة", ""],
    "furthermore": ["وفضلاً عن ذلك", "إضافة معلومة أخرى", ""],
    "besides": ["إلى جانب ذلك / عدا", "إضافة أو استثناء", ""],
    "instead": ["بدلاً من ذلك", "لالاستبدال", ""],
    "otherwise": ["وإلا / بخلاف ذلك", "إن لم يحدث السابق", ""],
    "meanwhile": ["في أثناء ذلك", "حدث متزامن مع آخر", ""],
    "although": ["رغم أن / مع أن", "للمقابلة والتنازل", ""],
    "though": ["رغم أن / مع ذلك", "للمقابلة", ""],
    "unless": ["ما لم / إلا إذا", "شرط منفي", ""],
    "until": ["حتى / إلى أن", "نهاية فترة زمنية", ""],
    "while": ["بينما / أثناء", "زمن متزامن أو مقابلة", ""],
    "whereas": ["بينما / في حين أن", "مقارنة بين حالتين", ""],
    "whether": ["ما إذا / سواء", "اختيار بين احتمالين", ""],
    "either": ["إما / أيّ منهما", "أحد بديلين", ""],
    "neither": ["لا هذا ولا ذاك", "نفي البديلين", ""],
    "both": ["كلاهما / كلا", "الاثنان معاً", ""],
    "nor": ["ولا", "نفي إضافي", ""],
    "not": ["ليس / لا", "أداة نفي", ""],
    "no": ["لا / ليس", "للنفي أو الرفض", ""],
    "yes": ["نعم", "موافقة", ""],
    "very": ["جداً", "لتقوية الصفة أو الحال", ""],
    "too": ["أيضاً / جداً", "إضافة أو درجة زائدة", ""],
    "also": ["أيضاً", "إضافة", ""],
    "only": ["فقط", "للحصر", ""],
    "even": ["حتى / بل", "للتأكيد على المفاجأة", ""],
    "just": ["للتو / فقط / عادل", "قرب الزمن أو الحصر أو العدل", ""],
    "still": ["ما زال / لا يزال", "استمرار رغم التوقع", ""],
    "already": ["بالفعل / من قبل", "حدث قبل الآن", ""],
    "yet": ["بعد / حتى الآن / ومع ذلك", "في النفي والسؤال أو للمقابلة", ""],
    "ever": ["أبداً / يوماً ما", "في أي وقت، وتأتي في السؤال والنفي غالباً", ""],
    "never": ["أبداً / قط", "نفي في كل الأوقات", ""],
    "always": ["دائماً", "في كل مرة", ""],
    "often": ["غالباً / كثيراً ما", "تكرار عالٍ", ""],
    "sometimes": ["أحياناً", "في بعض الأوقات", ""],
    "rarely": ["نادراً", "قليل الحدوث", ""],
    "usually": ["عادةً", "في الغالب", ""],
    "now": ["الآن", "في الوقت الحاضر", ""],
    "today": ["اليوم", "هذا اليوم", ""],
    "yesterday": ["أمس", "اليوم السابق", ""],
    "tomorrow": ["غداً", "اليوم التالي", ""],
    "soon": ["قريباً / عما قريب", "بعد وقت قصير", ""],
    "later": ["لاحقاً / أتأخر", "بعد غيره زمنياً", ""],
    "early": ["مبكراً / مبكر", "قبل الوقت المعتاد", ""],
    "late": ["متأخراً / متأخر / الراحل", "بعد الوقت أو متوفى", ""],
    "again": ["مجدداً / مرة أخرى", "تكرار", ""],
    "once": ["مرة واحدة / ذات مرة", "تكرار واحد أو ماضٍ", ""],
    "twice": ["مرتين", "تكرار اثنين", ""],
    "together": ["معاً", "مجتمعين", ""],
    "alone": ["وحيداً / منفرداً", "بدون غيره", ""],
    "apart": ["منفصلاً / بعيداً", "على مسافة أو منفصل", ""],
    "aside": ["جانباً / على حدة", "بعيداً عن الطريق", ""],
    "away": ["بعيداً", "في مكان آخر أو مبتعداً", ""],
    "ahead": ["أمام / إلى الأمام", "في المقدمة أو مستقبلاً", ""],
    "forth": ["إلى الأمام / خارجاً", "باتجاه الخارج", ""],
    "i": ["أنا", "ضمير المتكلم المفرد", ""],
    "you": ["أنت / أنتم", "ضمير المخاطب", ""],
    "he": ["هو", "ضمير الغائب المذكر", ""],
    "she": ["هي", "ضمير الغائبة", ""],
    "it": ["هو / هي لغير العاقل", "ضمير لشيء أو حيوان أو حالة", ""],
    "we": ["نحن", "ضمير المتكلمين", ""],
    "they": ["هم / هن", "ضمير الغائبين", ""],
    "me": ["إياي / لي", "مفعول به للمتكلم", ""],
    "him": ["إياه / له", "مفعول به للمذكر", ""],
    "her": ["إياها / لها / خاصتها", "مفعول أو ملكية للمؤنث", ""],
    "us": ["إيانا / لنا", "مفعول به للمتكلمين", ""],
    "them": ["إياهم / لهم", "مفعول به للغائبين", ""],
    "my": ["خاصتي / لي", "صفة ملكية للمتكلم", ""],
    "your": ["خاصتك / لك", "صفة ملكية للمخاطب", ""],
    "his": ["خاصته / له", "ملكية المذكر", ""],
    "its": ["خاصته لغير العاقل", "ملكية شيء", ""],
    "our": ["خاصتنا / لنا", "ملكية المتكلمين", ""],
    "their": ["خاصتهم / لهم", "ملكية الغائبين", ""],
    "mine": ["ملكي / خاصتي", "ضمير ملكية للمتكلم", ""],
    "yours": ["ملكك / خاصتك", "ضمير ملكية للمخاطب", ""],
    "hers": ["ملكها / خاصتها", "ضمير ملكية للمؤنث", ""],
    "ours": ["ملكنا / خاصتنا", "ضمير ملكية للمتكلمين", ""],
    "theirs": ["ملكهم / خاصتهم", "ضمير ملكية للغائبين", ""],
    "myself": ["نفسي / بنفسي", "ضمير انعكاسي للمتكلم", ""],
    "yourself": ["نفسك / بنفسك", "ضمير انعكاسي للمخاطب المفرد", ""],
    "himself": ["نفسه / بنفسه", "ضمير انعكاسي للمذكر", ""],
    "herself": ["نفسها / بنفسها", "ضمير انعكاسي للمؤنث", ""],
    "itself": ["نفسه لغير العاقل", "ضمير انعكاسي لشيء", ""],
    "ourselves": ["أنفسنا / بأنفسنا", "ضمير انعكاسي للمتكلمين", ""],
    "yourselves": ["أنفسكم / بأنفسكم", "ضمير انعكاسي للمخاطبين", ""],
    "themselves": ["أنفسهم / بأنفسهم", "ضمير انعكاسي للغائبين", ""],
    "someone": ["شخص ما", "شخص غير محدد", ""],
    "somebody": ["شخص ما", "شخص غير محدد", ""],
    "something": ["شيء ما", "شيء غير محدد", ""],
    "anyone": ["أي شخص", "في السؤال والنفي غالباً", ""],
    "anybody": ["أي شخص", "في السؤال والنفي غالباً", ""],
    "anything": ["أي شيء", "في السؤال والنفي غالباً", ""],
    "everyone": ["الجميع / كل شخص", "كل الناس", ""],
    "everybody": ["الجميع", "كل الناس", ""],
    "everything": ["كل شيء", "جميع الأشياء", ""],
    "nobody": ["لا أحد", "نفي وجود شخص", ""],
    "nothing": ["لا شيء", "نفي وجود شيء", ""],
    "each": ["كل واحد", "يوزع الحكم على الأفراد", ""],
    "every": ["كل", "يشمل جميع الأفراد", ""],
    "all": ["الكل / جميع", "الشمول الكامل", ""],
    "any": ["أيّ", "في النفي والسؤال غالباً", ""],
    "some": ["بعض", "كمية أو عدد غير محدد", ""],
    "none": ["لا شيء / لا أحد", "نفي كامل", ""],
    "many": ["كثير (للمعدود)", "عدد كبير", ""],
    "much": ["كثير (لغير المعدود)", "كمية كبيرة", ""],
    "few": ["قليل / بضعة", "عدد صغير", ""],
    "little": ["صغير / قليل", "حجم أو كمية قليلة", ""],
    "several": ["عدة", "عدد أكثر من اثنين", ""],
    "other": ["آخر / غير", "مختلف أو إضافي", ""],
    "another": ["آخر / إضافي", "واحد آخر", ""],
    "same": ["نفس / ذات", "غير مختلف", ""],
    "such": ["مثل هذا / كهذا", "نوع مذكور", ""],
    "own": ["خاص / يمتلك", "ملكية شخصية أو فعل التملك", ""],
    "per": ["لكل / في كل", "معدل لكل وحدة", ""],
    "via": ["عبر / بواسطة", "طريق أو وسيلة", ""],
    "in": ["في / داخل", "احتواء أو مدة", ""],
    "on": ["على / في يوم", "سطح أو يوم أو حالة تشغيل", ""],
    "at": ["في / عند", "مكان أو وقت محدد", ""],
    "to": ["إلى / لـ", "اتجاه أو هدف", ""],
    "from": ["من", "مصدر أو بداية", ""],
    "by": ["بواسطة / قرب / بحلول", "وسيلة أو فاعل أو موعد نهائي", ""],
    "with": ["مع / بـ", "مصاحبة أو أداة", ""],
    "for": ["لأجل / لمدة / مقابل", "هدف أو مدة أو بدل", ""],
    "of": ["من / خاص بـ", "ملكية أو جزء أو نوع", ""],
    "into": ["إلى داخل / إلى", "دخول أو تحول", ""],
    "onto": ["على سطح / إلى فوق", "حركة نحو سطح", ""],
    "upon": ["على / عند", "رسمية بمعنى on", ""],
    "within": ["داخل / خلال", "داخل حد أو مدة", ""],
    "without": ["بدون / دون", "غياب شيء", ""],
    "between": ["بين", "بين اثنين غالباً", ""],
    "among": ["بين / وسط", "وسط جماعة", ""],
    "amongst": ["بين / وسط", "صيغة بريطانية رسمية", ""],
    "against": ["ضد / مقابل", "معارضة أو ملاصقة", ""],
    "along": ["على طول / معاً", "بامتداد طريق أو مصاحبة", ""],
    "across": ["عبر / في الجانب الآخر", "عبور من جهة لأخرى", ""],
    "through": ["خلال / عبر / بواسطة", "مرور داخل أو وسيلة", ""],
    "throughout": ["طوال / في كل أنحاء", "شمول الزمن أو المكان", ""],
    "during": ["أثناء / خلال", "في مدة حدث: during fetal development = أثناء تطور الجنين", ""],
    "before": ["قبل", "تقدم في الزمن أو المكان", ""],
    "after": ["بعد", "تأخر في الزمن", ""],
    "above": ["فوق / أعلى من", "موضع أو مستوى أعلى", ""],
    "below": ["تحت / أدنى من", "موضع أو مستوى أقل", ""],
    "under": ["تحت / دون", "أسفل شيء أو أقل من حد", ""],
    "over": ["فوق / أكثر من / انتهى", "علو أو تجاوز أو انتهاء", ""],
    "behind": ["خلف / وراء", "في الخلف أو متأخر", ""],
    "beyond": ["ما وراء / أبعد من", "تجاوز حد", ""],
    "beside": ["بجانب", "قرباً من جانب", ""],
    "near": ["قرب / قريب", "مسافة قصيرة", ""],
    "far": ["بعيد / كثيراً", "مسافة أو درجة كبيرة", ""],
    "around": ["حول / تقريباً", "محيط أو تقدير", ""],
    "about": ["عن / حوالي", "موضوع أو تقريب", ""],
    "off": ["عن / مطفأ / منفصل", "ابتعاد أو إيقاف تشغيل", ""],
    "out": ["خارج", "خروج", ""],
    "up": ["أعلى / إلى فوق", "اتجاه علوي", ""],
    "down": ["أسفل / إلى تحت", "اتجاه سفلي", ""],
    "inside": ["داخل / في الداخل", "ضمن حدود شيء", ""],
    "outside": ["خارج / في الخارج", "خارج حدود شيء", ""],
    "toward": ["نحو / إلى", "باتجاه شيء", ""],
    "towards": ["نحو / إلى", "باتجاه شيء", ""],
    "amid": ["وسط / بين", "محاطاً بشيء", ""],
    "amidst": ["وسط / بين", "محاطاً بشيء", ""],
    "beneath": ["تحت / أسفل", "في موضع أدنى", ""],
    "concerning": ["فيما يتعلق بـ", "بخصوص موضوع", ""],
    "despite": ["رغم / على الرغم من", "يتبعها اسم أو فعل بـ ing", ""],
    "regarding": ["بخصوص", "فيما يتعلق بـ", ""],
    "according": ["وفقاً / حسب", "تأتي غالباً according to", ""],
    "owing": ["بسبب", "تأتي غالباً owing to", ""],
    "prior": ["سابق / قبل", "متقدم زمنياً", ""],
    "subsequent": ["لاحق", "تالٍ زمنياً", ""],
    "following": ["التالي / الآتي", "يأتي بعد", ""],
    "preceding": ["السابق", "الذي يأتي قبل", ""],
    "like": ["مثل / يحب", "تشبيه أو إعجاب", ""],
    "unlike": ["بخلاف / على عكس", "اختلاف عن شيء", ""],
    "except": ["باستثناء / ما عدا", "استثناء من حكم", ""],
    "plus": ["زائد / إضافة إلى", "جمع أو إضافة", ""],
    "minus": ["ناقص / بدون", "طرح أو غياب", ""],
    "is": ["يكون / هي / هو", "صيغة be للمفرد الغائب", ""],
    "are": ["يكونون / أنت / نحن", "صيغة be للجمع والمخاطب", ""],
    "am": ["أكون", "صيغة be مع I في الحاضر", ""],
    "was": ["كان", "ماضي be للمفرد", ""],
    "were": ["كانوا / كنتَ", "ماضي be للجمع والمخاطب", ""],
    "be": ["يكون", "فعل الكينونة الأساسي", ""],
    "been": ["كان / قد كان", "تصريف be الثالث", ""],
    "being": ["كونه / كائن", "صيغة be مع ing", ""],
    "has": ["يملك / لديه", "صيغة have للمفرد الغائب", ""],
    "have": ["يملك / لديه / قد", "للتملك أو فعل مساعد للماضي التام", ""],
    "had": ["كان لديه / قد كان", "ماضي have", ""],
    "having": ["امتلاك / أثناء", "صيغة have مع ing", ""],
    "do": ["يفعل / يقوم بـ", "فعل رئيسي أو مساعد للسؤال والنفي", ""],
    "does": ["يفعل", "صيغة do للمفرد الغائب", ""],
    "did": ["فعلَ", "ماضي do", ""],
    "done": ["منجز / قد فعل", "تصريف do الثالث", ""],
    "will": ["سوف / إرادة", "مستقبل أو عزم", ""],
    "would": ["سوف كان / يود", "شرط أو طلب مهذب أو عادة ماضية", ""],
    "can": ["يستطيع / يمكن", "قدرة أو إمكان أو إذن", ""],
    "could": ["استطاع / يمكن أن", "ماضي can أو طلب مهذب واحتمال", ""],
    "shall": ["سوف / هل", "مستقبل رسمي أو عرض", ""],
    "should": ["ينبغي / يجب أن", "نصيحة أو توقع", ""],
    "may": ["قد / يجوز", "احتمال أو إذن رسمي", ""],
    "might": ["قد / ربما", "احتمال أضعف", ""],
    "must": ["يجب / لا بد", "إلزام أو استنتاج مؤكد", ""],
    "ought": ["ينبغي", "يأتي مع to بمعنى should", ""],
    "need": ["يحتاج / حاجة", "فعل أو اسم للاحتياج", ""],
    "one": ["واحد / المرء", "عدد أو ضمير عام", ""],
    "two": ["اثنان", "العدد 2", ""],
    "three": ["ثلاثة", "العدد 3", ""],
    "four": ["أربعة", "العدد 4", ""],
    "five": ["خمسة", "العدد 5", ""],
    "six": ["ستة", "العدد 6", ""],
    "seven": ["سبعة", "العدد 7", ""],
    "eight": ["ثمانية", "العدد 8", ""],
    "nine": ["تسعة", "العدد 9", ""],
    "ten": ["عشرة", "العدد 10", ""],
    "first": ["الأول", "الترتيب 1", ""],
    "second": ["ثانية / الثاني", "وحدة زمن أو ترتيب", ""],
    "third": ["الثالث", "الترتيب 3", ""],
    "next": ["التالي / القادم", "يلي الحالي", ""],
    "last": ["الأخير / الماضي / يدوم", "نهاية ترتيب أو زمن سابق", ""],
    "previous": ["السابق", "قبل الحالي", ""],
    "former": ["سابق", "قبل الحالي", ""],
    "latter": ["الأخير من اثنين", "الثاني المذكور", ""],
    "more": ["أكثر", "مقدار أكبر", ""],
    "most": ["الأكثر / معظم", "أكبر مقدار أو غالبية", ""],
    "less": ["أقل", "مقدار أصغر", ""],
    "least": ["الأقل", "أصغر مقدار", ""],
    "fewer": ["أقل عدداً", "عدد أصغر للمعدود", ""],
    "better": ["أفضل / أحسن", "مقارنة good", ""],
    "best": ["الأفضل", "أعلى درجة من good", ""],
    "worse": ["أسوأ", "مقارنة bad", ""],
    "worst": ["الأسوأ", "أدنى درجة من bad", ""],
    "greater": ["أكبر", "مقارنة في الحجم أو القدر", ""],
    "greatest": ["الأكبر", "أعلى قدر", ""],
    "smaller": ["أصغر", "مقارنة حجم", ""],
    "smallest": ["الأصغر", "أدنى حجم", ""],
    "quite": ["تماماً / إلى حد كبير", "درجة ملحوظة", ""],
    "rather": ["بل / بالأحرى / نوعاً ما", "تصحيح أو تفضيل أو درجة", ""],
    "fairly": ["إلى حد ما / بعدل", "درجة متوسطة أو إنصاف", ""],
    "really": ["حقاً / جداً", "تأكيد أو دهشة", ""],
    "actually": ["في الواقع / فعلياً", "تصحيح انطباع", ""],
    "probably": ["على الأرجح / غالباً", "احتمال عالٍ", ""],
    "possibly": ["ربما / من الممكن", "احتمال ممكن", ""],
    "perhaps": ["ربما / لعل", "احتمال غير مؤكد", ""],
    "certainly": ["بالتأكيد / قطعاً", "يقين", ""],
    "definitely": ["بالتأكيد / حتماً", "يقين قوي", ""],
    "maybe": ["ربما", "احتمال", ""],
    "almost": ["تقريباً / كاد", "قرب حدوث أو اكتمال", ""],
    "nearly": ["تقريباً / على وشك", "قرب الاكتمال", ""],
    "mainly": ["أساساً / غالباً", "الجزء الأكبر", ""],
    "mostly": ["في الغالب / معظماً", "أكثره", ""],
    "especially": ["خاصة / لا سيما", "تمييز بارز", ""],
    "particularly": ["خصوصاً / بشكل خاص", "تمييز عن غيره", ""],
    "generally": ["عموماً", "في معظم الحالات", ""],
    "normally": ["عادة / طبيعياً", "في الظروف المعتادة", ""],
    "specifically": ["تحديداً / خصوصاً", "تعيين دقيق", ""],
    "namely": ["أي / وهو", "لتحديد المقصود بالاسم", ""],
    "etc": ["إلى آخره", "اختصار etcetera", ""],
    "long": ["طويل / لمدة طويلة", "صفة بحرف o: long = طويل، وليست رئة. مثال: a long bone = عظمة طويلة", "تنبيه: lung بحرف u هي الرئة، أما long بحرف o فهي طويل."],
    "lung": ["رئة", "اسم بحرف u: lung = رئة، عضو التنفس وتبادل الغازات، وليست طويل", "تنبيه: long بحرف o هي طويل، أما lung بحرف u فهي الرئة."],
    "belong": ["ينتمي / يخص", "انتماء أو ملكية", ""],
    "spite": ["رغم", "تأتي in spite of = رغم", ""],
    "due": ["مستحق / متوقع وصوله", "واجب دفع أو وصول", ""],
    "front": ["مقدمة / أمام", "الجهة الأمامية", ""],
    "order": ["ترتيب / أمر / طلب", "تنظيم أو توجيه أو شراء", ""],
    "example": ["مثال", "نموذج يوضح قاعدة", ""],
    "fact": ["حقيقة / واقع", "معلومة ثابتة", ""],
    "course": ["مقرر / دورة / مسار", "سلسلة دروس أو اتجاه", ""],
    "in spite of": ["رغم / على الرغم من", "يتبعها اسم", ""],
    "according to": ["وفقاً لـ / حسب", "نقل عن مصدر", ""],
    "owing to": ["بسبب / نظراً لـ", "رسمية لذكر السبب", ""],
    "due to": ["بسبب / نتيجة لـ", "يذكر سبباً", ""],
    "as soon as": ["بمجرد أن / حالما", "فور حدوث شيء", ""],
    "as long as": ["طالما / ما دام", "شرط الاستمرار", ""],
    "in front of": ["أمام", "في المقدمة", ""],
    "out of": ["من / خارج / نفد منه", "مصدر أو خروج أو نفاد", ""],
    "up to": ["حتى / يصل إلى", "حد أقصى أو مسؤولية", ""],
    "at least": ["على الأقل", "الحد الأدنى", ""],
    "at most": ["على الأكثر", "الحد الأقصى", ""],
    "in order to": ["من أجل أن / لكي", "يذكر الهدف", ""],
    "so that": ["حتى / لكي", "هدف أو نتيجة", ""],
    "such as": ["مثل / كـ", "تقديم أمثلة", ""],
    "for example": ["على سبيل المثال", "تقديم مثال", ""],
    "in fact": ["في الواقع / بل", "تأكيد أو توضيح", ""],
    "of course": ["بالطبع", "أمر بديهي", ""],
    "belong to": ["ينتمي إلى / يخص", "ملكية أو انتماء", ""]
  };
  Object.keys(FUNCTIONAL).forEach(function (k) { if (!DICT[k]) DICT[k] = FUNCTIONAL[k]; });
  var MED_SUFFIX = /(itis|osis|ectomy|otomy|ostomy|algia|pathy|megaly|penia|cytosis|emia|aemia|uria|plegia|paresis|trophy|plasia|oma|gram|graphy|scopy|centesis)$/i;
  var GENERIC = { the:1, and:1, with:1, from:1, this:1, that:1, which:1, into:1, upon:1, each:1, other:1, more:1, most:1, such:1, than:1, then:1, when:1, where:1, while:1, about:1, between:1, through:1, during:1, before:1, after:1, above:1, below:1, under:1, over:1, figure:1, table:1, page:1, chapter:1, unit:1, lesson:1, note:1, notes:1, example:1, function:1, structure:1, system:1, part:1, parts:1, type:1, types:1, name:1, called:1, known:1, used:1, using:1, form:1, forms:1, formed:1, make:1, makes:1 };

  var CACHE_KEY = 'apex-term-lens-v1';
  function cacheAll() { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function cacheGet(k) { var c = cacheAll(); return c[k] || null; }
  function cachePut(k, v) { try { var c = cacheAll(); c[k] = v; localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (e) {} }
  var norm = function (s) { return String(s || '').toLowerCase()
    .replace(/[ً-ٰٟ]/g, '').replace(/ـ/g, '')
    .replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[^a-z0-9\u0600-\u06FF\s-]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var normArKey = function (s) { return norm(s).replace(/^ال/, ''); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* ---------- accuracy engine (Fariss 2027-01-01 «بأعلى دقة», ChatGPT
     meeting prompt P0+P1): exact always wins and is never replaced;
     phrases longest-match before single words; irregular morphology;
     context senses (patient=مريض in medical text, bank account vs river
     bank, long≠lung); negation/question/during-while-for grammar;
     adjective-after-noun Arabic order; fuzzy typo = suggestion only.
     Unknown words are marked, never invented. No pronunciation. */
  var PHRASES = {
    'in spite of':'رغم', 'despite':'رغم', 'due to':'بسبب', 'because of':'بسبب',
    'in addition to':'بالإضافة إلى', 'in addition':'بالإضافة إلى ذلك',
    'as well as':'وكذلك', 'as well':'أيضاً', 'instead of':'بدلاً من',
    'according to':'وفقاً لـ', 'such as':'مثل', 'for example':'على سبيل المثال',
    'in fact':'في الواقع', 'of course':'بالطبع', 'in order to':'من أجل أن',
    'so that':'حتى', 'as soon as':'بمجرد أن', 'as long as':'طالما',
    'give up':'يستسلم / يتخلى عن', 'look after':'يعتني بـ', 'look for':'يبحث عن',
    'look at':'ينظر إلى', 'look up':'يبحث في مرجع', 'take care of':'يعتني بـ',
    'carry out':'ينفّذ / يجري', 'lead to':'يؤدي إلى', 'result in':'يؤدي إلى',
    'result from':'ينتج عن', 'consist of':'يتكون من', 'depend on':'يعتمد على',
    'suffer from':'يعاني من', 'complain of':'يشكو من', 'associated with':'مرتبط بـ',
    'related to':'مرتبط بـ', 'caused by':'ناتج عن', 'known as':'يُعرف بـ',
    'called':'يُسمى', 'made up of':'مكوّن من', 'divided into':'ينقسم إلى',
    'bank account':'حساب مصرفي', 'river bank':'ضفة النهر',
    'blood pressure':'ضغط الدم', 'heart rate':'معدل ضربات القلب',
    'side effect':'أثر جانبي', 'side effects':'آثار جانبية',
    'at least':'على الأقل', 'at most':'على الأكثر', 'in general':'عموماً',
    'in particular':'بشكل خاص', 'on the other hand':'من ناحية أخرى',
    'in contrast':'في المقابل', 'as a result':'نتيجة لذلك',
    'take place':'يحدث', 'find out':'يكتشف', 'point out':'يشير إلى',
    'make sure':'يتأكد', 'go on':'يستمر', 'come from':'يأتي من',
    'belong to':'ينتمي إلى', 'refer to':'يشير إلى', 'deal with':'يتعامل مع',
    'based on':'بناءً على', 'rather than':'بدلاً من', 'more than':'أكثر من',
    'less than':'أقل من', 'a lot of':'كثير من', 'lots of':'كثير من',
    'each other':'بعضهم بعضاً', 'in front of':'أمام', 'next to':'بجوار',
    'in charge of':'مسؤول عن', 'in terms of':'من حيث', 'with regard to':'فيما يتعلق بـ'
  };
  /* Sentence-context senses: dictionary first sense is often the general
     one; in APEX sheets the medical sense is the right default. */
  var CONTEXT = { patient:'مريض', patients:'مرضى', smoke:'يدخّن', rest:'يستريح',
    account:'حساب', discharge:'إفرازات / خروج من المستشفى', tender:'مؤلم عند اللمس',
    culture:'مزرعة ميكروبية', medium:'وسط / وسيط', cell:'خلية', cells:'خلايا',
    tissue:'نسيج', organ:'عضو', joint:'مفصل', acute:'حاد', severe:'شديد',
    chronic:'مزمن', positive:'إيجابي / موجب', negative:'سلبي / سالب',
    sensitive:'حسّاس', present:'حاضر / موجود', subject:'موضوع',
    degree:'درجة', scale:'مقياس', lead:'يؤدي / يقود', close:'يغلق / قريب',
    healthy:'سليم / صحي', student:'طالب', book:'كتاب', damaged:'تالف',
    injured:'مصاب', broken:'مكسور', affected:'متأثر', involved:'مصاب / متورط' };
  var IRREGULAR = { went:'go', gone:'go', better:'good', best:'good',
    worse:'bad', worst:'bad', children:'child', men:'man', women:'woman',
    teeth:'tooth', feet:'foot', mice:'mouse', geese:'goose', people:'person',
    was:'be', were:'be', been:'be', has:'have', had:'have', did:'do', done:'do',
    said:'say', took:'take', taken:'take', gave:'give', given:'give',
    saw:'see', seen:'see', came:'come', made:'make', found:'find',
    thought:'think', brought:'bring', began:'begin', begun:'begin',
    wrote:'write', written:'write', spoke:'speak', spoken:'speak',
    broke:'break', broken:'break', chose:'choose', chosen:'choose',
    drove:'drive', driven:'drive', ate:'eat', eaten:'eat', fell:'fall',
    felt:'feel', kept:'keep', left:'leave', met:'meet', paid:'pay',
    ran:'run', sat:'sit', stood:'stand', told:'tell', understood:'understand',
    grew:'grow', grown:'grow', knew:'know', known:'know', threw:'throw',
    wore:'wear', won:'win', lost:'lose', sent:'send', built:'build',
    became:'become', held:'hold', heard:'hear', slept:'sleep', spent:'spend',
    taught:'teach', caught:'catch', bought:'buy', drank:'drink', sang:'sing',
    swam:'swim', drew:'draw', forgot:'forget', forgotten:'forget',
    hid:'hide', hidden:'hide', rode:'ride', rose:'rise', shook:'shake',
    stole:'steal', woke:'wake', lives:'life', wives:'wife', knives:'knife',
    leaves:'leaf', wolves:'wolf', halves:'half', data:'datum', criteria:'criterion',
    phenomena:'phenomenon', bacteria:'bacterium', diagnoses:'diagnosis',
    analyses:'analysis', crises:'crisis', indices:'index', matrices:'matrix',
    vertebrae:'vertebra', bronchi:'bronchus', alveoli:'alveolus',
    nuclei:'nucleus', fungi:'fungus', stimuli:'stimulus', thrombi:'thrombus',
    emboli:'embolus', ganglia:'ganglion', foramina:'foramen', septa:'septum',
    ova:'ovum', spermatozoa:'spermatozoon', villi:'villus', gyri:'gyrus',
    sulci:'sulcus', foci:'focus', radii:'radius', humeri:'humerus',
    femora:'femur', tibiae:'tibia', fibulae:'fibula', scapulae:'scapula',
    clavicles:'clavicle', patellae:'patella', phalanges:'phalanx',
    metacarpi:'metacarpus', carpals:'carpal', tarsals:'tarsal' };
  var ADJECTIVES = { severe:1, acute:1, chronic:1, long:1, short:1, large:1,
    small:1, great:1, major:1, minor:1, upper:1, lower:1, anterior:1,
    posterior:1, medial:1, lateral:1, superficial:1, deep:1, proximal:1,
    distal:1, internal:1, external:1, healthy:1, normal:1, abnormal:1,
    common:1, rare:1, important:1, main:1, primary:1, secondary:1,
    first:1, second:1, third:1, last:1, new:1, old:1, young:1, high:1,
    low:1, strong:1, weak:1, hard:1, soft:1, thin:1, thick:1, wide:1,
    narrow:1, round:1, flat:1, smooth:1, rough:1, right:1, left:1,
    central:1, peripheral:1, total:1, partial:1, complete:1, sudden:1,
    gradual:1, mild:1, moderate:1, serious:1, dangerous:1, painful:1 };
  function firstSense(ar) {
    return String(ar || '').split('/')[0].split(',')[0].split('،')[0]
      .replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  }
  function wordAr(w) {
    if (CONTEXT[w]) return firstSense(CONTEXT[w]);
    if (DICT[w]) return firstSense(DICT[w][0]);
    var h = lookup(w);
    return h ? firstSense(h.ar) : null;
  }
  function translateSentence(raw) {
    var text = String(raw || '').trim();
    if (!text) return null;
    var known = 0, total = 0, map = [], unknown = [];
    var AUX = { the:'', a:'', an:'', is:'', are:'', am:'', be:'', been:'قد', being:'',
      was:'كان', were:'كانوا', will:'سوف', would:'سوف', can:'يستطيع أن', could:'يستطيع أن',
      must:'يجب أن', should:'ينبغي أن', may:'قد', might:'قد', shall:'سوف',
      not:'لا', never:'أبداً لا', no:'لا', do:'', does:'', did:'',
      has:'قد', have:'قد', had:'كان قد', having:'', to:'أن', of:'من', by:'بواسطة',
      during:'أثناء', while:'بينما', for:'لأجل' };
    var QUESTION_AUX = { do:1, does:1, did:1, is:1, are:1, was:1, were:1, can:1, could:1, will:1, would:1, has:1, have:1, should:1, must:1 };
    var NEG = { did:'لم', does:'لا', do:'لا', will:'لن', would:'لن', can:'لا يستطيع أن',
      could:'لا يستطيع أن', must:'يجب ألا', should:'ينبغي ألا', is:'ليس', are:'ليس',
      was:'لم يكن', were:'لم يكونوا', has:'لم', have:'لم', had:'لم يكن قد' };
    var DURATION = { hour:1, hours:1, day:1, days:1, week:1, weeks:1, month:1,
      months:1, year:1, years:1, minute:1, minutes:1, second:1, seconds:1, long:1 };
    var sentences = text.match(/[^.!?؟]+[.!?؟]?/g) || [text];
    var outSentences = sentences.map(function (sent) {
      var isQ = /\?\s*$/.test(sent);
      var words = norm(sent).split(' ').filter(Boolean)
        .map(function (w) { return w.replace(/n't$/, ' not').replace(/'s$/, ''); })
        .join(' ').split(' ').filter(Boolean);
      var out = []; /* {ar, en, adj} tokens for Arabic reordering */
      var pendingThe = false;
      var i = 0;
      while (i < words.length) {
        var w = words[i];
        /* longest phrase match first (give up, due to, bank account...) */
        var matched = null;
        for (var len = Math.min(4, words.length - i); len >= 2; len--) {
          var ph = words.slice(i, i + len).join(' ');
          if (PHRASES[ph]) { matched = { ph: ph, ar: PHRASES[ph], len: len }; break; }
          if (DICT[ph]) { matched = { ph: ph, ar: firstSense(DICT[ph][0]), len: len }; break; }
        }
        if (matched) {
          total += matched.len; known += matched.len;
          out.push({ ar: matched.ar, en: matched.ph });
          map.push(matched.ph + ' = ' + matched.ar); i += matched.len; continue;
        }
        /* I was + -ing = كنت + أفعل (While I was studying = بينما كنت أدرس) */
        if (w === 'i' && words[i + 1] === 'was') {
          total += 2; known += 2;
          out.push({ ar: 'كنت', en: 'i was' }); map.push('I was = كنت'); i += 2; continue;
        }
        total++;
        if (i === 0 && isQ && QUESTION_AUX[w]) { known++; map.push(w + ' = هل'); out.push({ ar: 'هل', en: w }); i++; continue; }
        /* negation: did not = لم, will not = لن, is not = ليس ... */
        if (NEG[w] && words[i + 1] === 'not') {
          total++; known += 2;
          out.push({ ar: NEG[w], en: w + ' not' }); map.push(w + ' not = ' + NEG[w]);
          i += 2; continue;
        }
        if (w === 'cannot' || (w === 'can' && words[i + 1] === 'not')) {
          if (w === 'can') total++;
          known += (w === 'can' ? 2 : 1);
          out.push({ ar: 'لا يستطيع أن', en: 'cannot' }); map.push('cannot = لا يستطيع أن');
          i += (w === 'can' ? 2 : 1); continue;
        }
        /* for + duration = لمدة (for two hours), else لأجل */
        if (w === 'for' && (DURATION[words[i + 1]] || DURATION[words[i + 2]])) {
          known++; out.push({ ar: 'لمدة', en: w }); map.push('for = لمدة'); i++; continue;
        }
        /* while + was/were + -ing = بينما كنت/كان + فعل مضارع */
        if ((w === 'was' || w === 'were') && /ing$/.test(words[i + 1] || '')) {
          known++; out.push({ ar: w === 'was' ? 'كان' : 'كانوا', en: w }); map.push(w + ' = كان'); i++; continue;
        }
        if (w in AUX) {
          known++;
          if (w === 'the') pendingThe = true;
          if (AUX[w]) { out.push({ ar: AUX[w], en: w }); map.push(w + ' = ' + AUX[w]); }
          else map.push(w + ' = (تُحذف عربياً)');
          i++; continue;
        }
        var ar = wordAr(w);
        if (ar && out.length && out[out.length - 1].ar === 'كنت' && /ing$/.test(w))
          ar = 'أ' + ar.replace(/^ي/, '');
        if (ar) {
          known++;
          /* definite article: the student = الطالب (not before verbs) */
          if (pendingThe && !ADJECTIVES[w] && !/^(ي|ت|أ|ن)/.test(ar) && ar.indexOf('ال') !== 0)
            ar = 'ال' + ar;
          pendingThe = false;
          out.push({ ar: ar, en: w, adj: !!ADJECTIVES[w] }); map.push(w + ' = ' + ar);
        }
        else { unknown.push(w); out.push({ ar: w + '؟', en: w }); map.push(w + ' = ؟'); }
        i++;
      }
      /* Arabic verbal sentence: subject + present verb -> verb + subject
         (The student reads = يقرأ الطالب). Conservative: only first two
         tokens, verb Arabic starting ي/ت, no negation/question first. */
      if (out.length >= 2 && out[0].en && out[1].en &&
          !/^(هل|لا|لم|لن|ليس|بينما|أثناء)/.test(out[0].ar) &&
          /^[يت]/.test(out[1].ar) && !/^[يت]/.test(out[0].ar) &&
          /(s|es)$/.test(out[1].en)) {
        var sv = out[0]; out[0] = out[1]; out[1] = sv;
      }
      /* Arabic order: adjective after its noun (severe pain = ألم شديد,
         long road = طريق طويل); never swap into a verb/auxiliary. */
      for (var j = 0; j + 1 < out.length; j++) {
        if (out[j].adj && out[j + 1].ar && !out[j + 1].adj &&
            !/^(هل|لا|لم|لن|ليس|سوف|كان|قد|يجب|ينبغي|يستطيع)/.test(out[j + 1].ar) &&
            out[j + 1].en && !(out[j + 1].en in AUX)) {
          var tmp = out[j]; out[j] = out[j + 1]; out[j + 1] = tmp; j++;
        }
      }
      return out.map(function (t) { return t.ar; }).join(' ') + (isQ ? '؟' : '.');
    });
    var confidence = unknown.length === 0 ? 'عالية' : (known >= total * 0.8 ? 'متوسطة' : 'منخفضة');
    return { term: norm(text), ar: outSentences.join(' '),
      explain: 'ترجمة جملة أوفلاين (عبارات وسياق وقواعد نفي/سؤال): ' + map.join('، ') +
        '. الثقة: ' + confidence + (unknown.length ? ' — كلمات غير معروفة: ' + unknown.join('، ') : '') + '.',
      clinical: '', source: 'قاموس محلي — ترجمة جملة' + (unknown.length ? ' تقريبية' : '') + '، بدون نت',
      known: known, total: total, unknown: unknown, confidence: confidence };
  }
  /* Bounded Levenshtein for typo suggestions only. */
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i; var rowMin = cur[0];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      var t = prev; prev = cur; cur = t;
    }
    return prev[b.length];
  }
  function suggest(prefix, limit) {
    var p = norm(prefix); if (!p || p.indexOf(' ') >= 0) return [];
    var out = [];
    Object.keys(DICT).forEach(function (en) {
      if (en.indexOf(p) === 0 && en !== p) out.push(en);
    });
    var shard = GH[p.charAt(0)] || (window.ApexTermGh && window.ApexTermGh[p.charAt(0)]);
    if (shard) Object.keys(shard).forEach(function (en) {
      if (en.indexOf(p) === 0 && en !== p && out.indexOf(en) < 0) out.push(en);
    });
    return out.sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); }).slice(0, limit || 5);
  }
  /* Arabic -> English reverse index («كلية» finds kidney), rebuilt
     only when the dictionary grows (chunk merge). Single-word senses
     go to arIndex, multi-word senses («الضفيرة العضدية») to
     arPhraseIndex for longest-match sentence fallback. First entry
     wins, exactly as the original reverse lookup behaved. */
  var arIndex = null, arPhraseIndex = null, arIndexSize = -1;
  function buildArIndex() {
    var size = Object.keys(DICT).length;
    if (arIndex && arIndexSize === size) return;
    arIndex = {}; arPhraseIndex = {}; arIndexSize = size;
    Object.keys(DICT).forEach(function (en) {
      String(DICT[en][0] || '').split(/[\/,،]/).forEach(function (sense) {
        var clean = sense.replace(/\([^)]*\)/g, '');
        var ak = normArKey(clean);
        if (!ak) return;
        if (ak.indexOf(' ') < 0) { if (!arIndex[ak]) arIndex[ak] = en; }
        else {
          var pk = ak.split(' ').map(normArKey).join(' ');
          if (pk && !arPhraseIndex[pk]) arPhraseIndex[pk] = en;
        }
      });
    });
    /* Preferred reverse senses where first-wins picks the wrong
       twin (أثناء is during, not while; مريض the patient, not ill).
       Applied only when the English entry really exists. */
    var PREF = { 'اثناء': 'during', 'خلال': 'during', 'بينما': 'while',
      'مريض': 'patient', 'شديد': 'severe', 'حركه': 'movement', 'الم': 'pain' };
    Object.keys(PREF).forEach(function (ak) {
      if (DICT[PREF[ak]]) arIndex[ak] = PREF[ak];
    });
  }
  /* Arabic word variants: والكلية / الكلية / كلية all reach «كلية».
     Exact form is tried first; stripping و/ال is only a fallback. */
  function arWordEn(w) {
    buildArIndex();
    var tries = [w, normArKey(w)];
    if (/^وال/.test(w)) tries.push(w.slice(3));
    if (/^و/.test(w) && w.length > 2) tries.push(normArKey(w.slice(1)));
    for (var i = 0; i < tries.length; i++)
      if (tries[i] && arIndex[tries[i]]) return arIndex[tries[i]];
    return null;
  }
  /* AR->EN dictionary fallback (pre-download / model-failure path,
     always labeled approximate): longest Arabic phrase first, then
     word by word from the same local dictionary, unknowns marked
     never invented. The Mozilla ar-en model, once downloaded, is
     the real sentence translator and runs before this. Base is
     الفصحى; Sudanese dialect core-vs-addon is Fariss's open call. */
  function translateArSentence(raw) {
    var text = String(raw || '').trim();
    if (!text) return null;
    buildArIndex();
    var isQ = /[؟?]\s*$/.test(text);
    var words = norm(text).split(' ').filter(Boolean);
    if (!words.length) return null;
    var known = 0, total = 0, map = [], unknown = [], out = [];
    var i = 0;
    while (i < words.length) {
      var matched = null;
      for (var len = Math.min(3, words.length - i); len >= 2; len--) {
        var pk = words.slice(i, i + len).map(normArKey).join(' ');
        if (arPhraseIndex[pk]) { matched = { en: arPhraseIndex[pk], len: len }; break; }
      }
      if (matched) {
        total += matched.len; known += matched.len;
        out.push(matched.en);
        map.push(words.slice(i, i + matched.len).join(' ') + ' = ' + matched.en);
        i += matched.len; continue;
      }
      total++;
      var en = arWordEn(words[i]);
      if (en) { known++; out.push(en); map.push(words[i] + ' = ' + en); }
      else { unknown.push(words[i]); out.push(words[i] + '؟'); map.push(words[i] + ' = ؟'); }
      i++;
    }
    var confidence = unknown.length === 0 ? 'عالية' : (known >= total * 0.8 ? 'متوسطة' : 'منخفضة');
    return { term: norm(text), ar: out.join(' ') + (isQ ? '?' : ''), dir: 'ar-en',
      explain: 'ترجمة جملة عربي→إنجليزي أوفلاين من القاموس المحلي (عبارات أولاً ثم كلمات): ' +
        map.join('، ') + '. الثقة: ' + confidence +
        (unknown.length ? ' — كلمات غير معروفة: ' + unknown.join('، ') : '') + '.',
      clinical: '', source: 'قاموس محلي — ترجمة جملة عربي→إنجليزي' + (unknown.length ? ' تقريبية' : '') + '، بدون نت',
      known: known, total: total, unknown: unknown, confidence: confidence };
  }
  function lookup(term) {
    var k = norm(term);
    if (DICT[k]) return { term: k, ar: DICT[k][0], explain: DICT[k][1], clinical: DICT[k][2] || '', source: 'قاموس محلي — بدون نت' };
    if (PHRASES[k]) return { term: k, ar: PHRASES[k], explain: 'عبارة مركبة تُترجم كوحدة واحدة، لا كلمة كلمة.', clinical: '', source: 'قاموس محلي — عبارة، بدون نت' };
    var c = cacheGet(k);
    if (c) return { term: k, ar: c.ar || '', explain: c.explain || '', clinical: c.clinical || '', source: 'محفوظ عندك' + (c.by ? ' — من ' + c.by : '') };
    var gh = ghLookup(k);
    if (gh) return gh;
    /* Arabic -> English reverse lookup («كليــة» finds kidney);
       an Arabic phrase/sentence goes to the labeled dictionary
       sentence fallback (the downloaded Mozilla ar-en model runs
       before lookup entirely, in openLens). */
    if (/[\u0600-\u06FF]/.test(k)) {
      if (k.indexOf(' ') >= 0) {
        var ast = translateArSentence(term);
        if (ast && ast.known >= Math.ceil(ast.total / 2)) return ast;
        return null;
      }
      var hitEn = arWordEn(k);
      if (hitEn) return { term: hitEn, ar: DICT[hitEn][0], explain: DICT[hitEn][1],
        clinical: DICT[hitEn][2] || '', source: 'قاموس محلي — بحث بالعربية، بدون نت' };
      return null;
    }
    /* Irregular forms (went->go, better->good, vertebrae->vertebra):
       exact entry above already won; this only fires when absent. */
    if (IRREGULAR[k] && k.indexOf(' ') < 0) {
      var ib = IRREGULAR[k];
      if (DICT[ib]) return { term: k, ar: DICT[ib][0], explain: DICT[ib][1],
        clinical: DICT[ib][2] || '',
        source: 'قاموس محلي — صيغة شاذة من «' + ib + '»، بدون نت' };
      var igh = ghLookup(ib);
      if (igh) { igh.term = k; igh.explain += ' — صيغة شاذة من «' + ib + '»'; return igh; }
    }
    /* Inflected forms of a known word (muscles, arteries, attached,
       attaching, larger, quickly) resolve to the base entry, labeled. */
    if (k.indexOf(' ') < 0 && k.length >= 4) {
      var bases = [];
      var addB = function (b) { if (b && b.length >= 3 && bases.indexOf(b) < 0) bases.push(b); };
      if (/ies$/.test(k)) addB(k.slice(0, -3) + 'y');
      if (/ves$/.test(k)) { addB(k.slice(0, -3) + 'f'); addB(k.slice(0, -3) + 'fe'); }
      if (/(s|x|z|ch|sh)es$/.test(k)) addB(k.slice(0, -2));
      if (/s$/.test(k) && !/ss$/.test(k)) addB(k.slice(0, -1));
      if (/ied$/.test(k)) addB(k.slice(0, -3) + 'y');
      if (/ing$/.test(k)) { var st = k.slice(0, -3); addB(st); addB(st + 'e'); if (/(.)\1$/.test(st)) addB(st.slice(0, -1)); }
      if (/ed$/.test(k)) { var st2 = k.slice(0, -2); addB(st2); addB(st2 + 'e'); if (/(.)\1$/.test(st2)) addB(st2.slice(0, -1)); }
      if (/iest$/.test(k)) addB(k.slice(0, -4) + 'y');
      if (/ier$/.test(k)) addB(k.slice(0, -3) + 'y');
      if (/est$/.test(k)) { addB(k.slice(0, -3)); addB(k.slice(0, -3) + 'e'); }
      if (/er$/.test(k)) { addB(k.slice(0, -2)); addB(k.slice(0, -2) + 'e'); }
      if (/ily$/.test(k)) addB(k.slice(0, -3) + 'y');
      if (/ly$/.test(k)) addB(k.slice(0, -2));
      if (/ally$/.test(k)) addB(k.slice(0, -4) + 'al');
      if (/ness$/.test(k)) addB(k.slice(0, -4));
      if (/ment$/.test(k)) addB(k.slice(0, -4));
      if (/ity$/.test(k)) addB(k.slice(0, -3) + 'e');
      for (var bi = 0; bi < bases.length; bi++) {
        if (DICT[bases[bi]]) return { term: k, ar: DICT[bases[bi]][0], explain: DICT[bases[bi]][1],
          clinical: DICT[bases[bi]][2] || '',
          source: 'قاموس محلي — صيغة من «' + bases[bi] + '»، بدون نت' };
        var ghb = ghLookup(bases[bi]);
        if (ghb) { ghb.term = k; ghb.explain += ' — صيغة من «' + bases[bi] + '»'; return ghb; }
      }
    }
    /* Any phrase/sentence: offline sentence translation (below). */
    if (k.indexOf(' ') >= 0) {
      var st = translateSentence(term);
      if (st && st.known >= Math.ceil(st.total / 2)) return st;
    }
    /* Typo suggestion (lunng -> lung, kidny -> kidney) by bounded edit
       distance over the local dictionary + loaded GitHub shard. Exact
       entries returned above are NEVER replaced; this is labeled
       «هل تقصد؟» and the typed term stays visible in the card. */
    if (k.length >= 4 && k.indexOf(' ') < 0 && /^[a-z-]+$/.test(k)) {
      var maxD = k.length >= 8 ? 2 : 1;
      var best = null, bestD = maxD + 1;
      var consider = function (en) {
        if (en.indexOf(' ') >= 0 || en === k) return;
        var d = editDistance(k, en, maxD);
        if (d < bestD || (d === bestD && best && en.length < best.length)) { bestD = d; best = en; }
      };
      Object.keys(DICT).forEach(consider);
      var shard = GH[k.charAt(0)] || (window.ApexTermGh && window.ApexTermGh[k.charAt(0)]);
      if (shard) Object.keys(shard).forEach(consider);
      if (best && bestD <= maxD) {
        var bh = DICT[best] ? { ar: DICT[best][0], explain: DICT[best][1], clinical: DICT[best][2] || '' }
          : ghLookup(best);
        if (bh) return { term: best, ar: bh.ar, explain: bh.explain, clinical: bh.clinical || '',
          source: 'هل تقصد «' + best + '»؟ كتبت «' + k + '» — ده أقرب مصطلح في القاموس، تحقق منه.' };
      }
    }
    return null;
  }

  /* ---------- comprehensive dictionary: lazy chunks, loaded on first
     reader interaction only (data-conscious), merged into DICT ---------- */
  var CHUNKS = ['apex-terms-anatomy.js', 'apex-terms-structures.js', 'apex-terms-physio.js', 'apex-terms-pharm.js',
    'apex-terms-path.js', 'apex-terms-clinical.js', 'apex-terms-medical2.js', 'apex-terms-misc.js', 'apex-terms-general.js'];
  var AFFIX = { prefix: {}, root: {}, suffix: {} };
  /* Fixed merge priority = CHUNKS file order. Chunks load async and push
     in completion order, which varies per device/network; without this
     sort the winner of a cross-chunk conflict (512 terms exist in 2+
     chunks) would be whichever file happened to arrive first. The
     built-in DICT above is merged first and always wins («الأصلية تكسب»);
     among chunks, earlier in this list wins; unknown cats go last A-Z. */
  var CHUNK_ORDER = ['anatomy', 'structures', 'physio-biochem', 'pharm', 'path-micro', 'clinical', 'medical2', 'misc', 'general'];
  function mergeChunks(chunks, dict, affix) {
    dict = dict || DICT; affix = affix || AFFIX;
    var rank = function (ch) {
      var i = CHUNK_ORDER.indexOf(ch && ch.cat);
      return i >= 0 ? i : CHUNK_ORDER.length;
    };
    (chunks || []).slice().sort(function (a, b) {
      return rank(a) - rank(b) || String(a && a.cat || '').localeCompare(String(b && b.cat || ''));
    }).forEach(function (ch) {
      var t = (ch && ch.terms) || {};
      Object.keys(t).sort().forEach(function (k) { if (!dict[k]) dict[k] = t[k]; });
      if (ch && ch.affixes) ['prefix', 'root', 'suffix'].forEach(function (kind) {
        var src = ch.affixes[kind] || {};
        Object.keys(src).sort().forEach(function (k) { if (!affix[kind][k]) affix[kind][k] = src[k]; });
      });
    });
    return dict;
  }
  var BUILD_V = (function () { try { var cs = document.currentScript; var m = cs && cs.src && cs.src.match(/[?&]v=([0-9.]+)/); return m ? m[1] : '10'; } catch (e) { return '10'; } })();
  var dataP = null, dataLoaded = false, dataComplete = false;
  function ensureData() {
    if (dataP) return dataP;
    var failed = 0;
    dataP = Promise.all(CHUNKS.map(function (f) {
      return new Promise(function (res) {
        var sc = document.createElement('script');
        sc.src = f + '?v=' + BUILD_V; sc.async = true;
        sc.onload = function () { res(); };
        sc.onerror = function () { failed++; res(); };
        document.head.appendChild(sc);
      });
    })).then(function () {
      mergeChunks(window.ApexTermChunks || []);
      dataLoaded = true; dataComplete = failed === 0;
      if (!dataComplete) dataP = null; // honest failure: next explicit tap retries, never claim 'not in dictionary'
      if (window.ApexTermLens) { window.ApexTermLens.dictSize = Object.keys(DICT).length; window.ApexTermLens.dataComplete = dataComplete; }
    });
    return dataP;
  }

  /* ---------- GitHub ready dictionary (Fariss 2026-12-31 «فتش GitHub
     بتلقاهن جاهزات»): 54,108 English->Arabic entries merged from
     stkhat/langle @langle/en-ar + DanielGregorini/koreader-dicts en-ar
     (both CC BY-SA 4.0; Wiktionary/kaikki + Arabic WordNet + Princeton
     WordNet), Arabic senses + part of speech only, pronunciation stripped.
     Sharded by first letter (apex-terms-gh-<letter>.js, ~1-100KB gz each):
     only the needed letter downloads on first lookup, then it is cached
     offline in the stable optional store. Existing APEX dictionary always
     wins; GitHub entries are the fallback for any verb/word/anything. */
  var GH = {};            // letter -> { term: [ar, pos] }
  var ghPromises = {}, ghFailed = {};
  var POS_AR = { noun: 'اسم', verb: 'فعل', adjective: 'صفة', adverb: 'ظرف',
    preposition: 'حرف جر', conjunction: 'حرف عطف/ربط', pronoun: 'ضمير',
    determiner: 'أداة تحديد', interjection: 'أداة تعجب', numeral: 'عدد',
    'proper noun': 'اسم علم', proverb: 'مثل', article: 'أداة تعريف',
    particle: 'أداة', prefix: 'بادئة', suffix: 'لاحقة', phrase: 'عبارة' };
  function ghHit(term, entry, base) {
    return { term: term, ar: entry[0],
      explain: 'نوع الكلمة: ' + (POS_AR[entry[1]] || entry[1] || '—') +
        (base ? ' — صيغة من «' + base + '»' : ''),
      clinical: '',
      source: 'قاموس GitHub الجاهز (langle + koreader-dicts، CC BY-SA) — بدون نت بعد أول تحميل لحرفها' };
  }
  function ghLookup(k) {
    var letter = k.charAt(0);
    var shard = GH[letter] || (window.ApexTermGh && window.ApexTermGh[letter]);
    if (!shard) return null;
    GH[letter] = shard;
    if (shard[k]) return ghHit(k, shard[k], null);
    return null;
  }
  function ensureShard(letter) {
    if (!/^[a-z]$/.test(letter)) return Promise.resolve(true);
    if (GH[letter] || (window.ApexTermGh && window.ApexTermGh[letter])) {
      GH[letter] = GH[letter] || window.ApexTermGh[letter];
      return Promise.resolve(true);
    }
    if (ghPromises[letter]) return ghPromises[letter];
    ghPromises[letter] = new Promise(function (res) {
      var sc = document.createElement('script');
      sc.src = 'apex-terms-gh-' + letter + '.js?v=' + BUILD_V; sc.async = true;
      sc.onload = function () {
        if (window.ApexTermGh && window.ApexTermGh[letter]) { GH[letter] = window.ApexTermGh[letter]; delete ghFailed[letter]; res(true); }
        else { ghFailed[letter] = 1; ghPromises[letter] = null; res(false); }
      };
      sc.onerror = function () { ghFailed[letter] = 1; ghPromises[letter] = null; res(false); };
      document.head.appendChild(sc);
    });
    return ghPromises[letter];
  }
  function ensureShardsFor(text) {
    var letters = {};
    norm(text).split(' ').forEach(function (w) { if (/^[a-z]/.test(w)) letters[w.charAt(0)] = 1; });
    return Promise.all(Object.keys(letters).map(ensureShard));
  }
  function ghIncompleteFor(text) {
    return norm(text).split(' ').some(function (w) { return ghFailed[w.charAt(0)]; });
  }

  /* Decode a compound term ONLY when known parts cover the whole word
     (optional prefix + root(s) + optional suffix, linking vowels and a
     final inflection disclosed, nothing unexplained). A root merely
     occurring inside a longer word (cardi- in "cardinal") is not a
     decomposition: return null and let the unknown-term path ask,
     instead of inventing a meaning. Deterministic: fewest parts, then
     longest first part, then alphabetical part sequence. */
  function decompose(termRaw, affix) {
    affix = affix || AFFIX;
    var raw = norm(termRaw);
    if (!raw || raw.indexOf(' ') >= 0) return null; // phrases are not decomposed
    var w = raw.replace(/-/g, '');
    if (w.length < 5) return null;
    var LINK = { o: 1, i: 1, e: 1 };
    var INFLECT = ['um', 'us', 'is', 'on', 'a', 'e'];
    var byLenAlpha = function (a, b) { return b.length - a.length || (a < b ? -1 : a > b ? 1 : 0); };
    var preKeys = Object.keys(affix.prefix).sort(byLenAlpha);
    var rootKeys = Object.keys(affix.root).sort(byLenAlpha);
    var sufKeys = Object.keys(affix.suffix).sort(byLenAlpha);
    /* state: pos, phase 0=may prefix,1=need root,2=may root/suffix/end.
       Returns best [{kind,key}] covering w[pos:] exactly, or null. */
    var memo = {};
    function best(pos, phase, roots) {
      var mk = pos + '|' + phase + '|' + Math.min(roots, 2);
      if (mk in memo) return memo[mk];
      var cands = [];
      var consider = function (kind, key, nextPos, nextPhase, nextRoots) {
        var rest = best(nextPos, nextPhase, nextRoots);
        if (rest) cands.push([{ kind: kind, key: key }].concat(rest));
      };
      if (pos === w.length) {
        memo[mk] = (phase === 2 && roots >= 1) ? [] : null;
        return memo[mk];
      }
      if (phase === 0) preKeys.forEach(function (k) {
        if (w.indexOf(k, pos) === pos && w.length - pos > k.length + 2) consider('prefix', k, pos + k.length, 1, roots);
      });
      rootKeys.forEach(function (k) {
        if (w.indexOf(k, pos) !== pos) return;
        /* A root that is also a prefix (an- = without vs an- = anus) is
           ambiguous at word start: "anemia" is an-+emia, not anus+blood.
           Refuse that reading; the dictionary/ask path handles it. */
        if (pos === 0 && phase === 0 && affix.prefix[k]) return;
        var np = pos + k.length;
        consider('root', k, np, 2, roots + 1);
        if (np < w.length && LINK[w[np]]) consider('root', k, np + 1, 2, roots + 1); // linking vowel, disclosed below
      });
      if (phase === 2 && roots >= 1) {
        sufKeys.forEach(function (k) {
          if (w.indexOf(k, pos) === pos && pos + k.length === w.length) cands.push([{ kind: 'suffix', key: k }]);
        });
        INFLECT.forEach(function (k) {
          if (w.slice(pos) === k) cands.push([{ kind: 'inflection', key: k }]);
        });
      }
      /* no meaningful-count filter here: a lone inflection remainder
         (tachy+cardi+a) is valid once a root precedes it; the top-level
         check below enforces >=2 meaningful parts overall. */
      cands.sort(function (a, b) {
        var ma = a.filter(function (x) { return x.kind !== 'inflection'; }).length;
        var mb = b.filter(function (x) { return x.kind !== 'inflection'; }).length;
        if (ma !== mb) return ma - mb; // fewest meaningful parts
        if (a[0].key.length !== b[0].key.length) return b[0].key.length - a[0].key.length;
        var ja = a.map(function (x) { return x.kind + ':' + x.key; }).join('|');
        var jb = b.map(function (x) { return x.kind + ':' + x.key; }).join('|');
        return ja < jb ? -1 : ja > jb ? 1 : 0;
      });
      memo[mk] = cands.length ? cands[0] : null;
      return memo[mk];
    }
    var seg = best(0, 0, 0);
    if (!seg) return null;
    var meaningful = seg.filter(function (x) { return x.kind !== 'inflection'; });
    var roots = seg.filter(function (x) { return x.kind === 'root'; }).length;
    if (!roots || meaningful.length < 2) return null; // one root alone is not a decomposition
    var label = function (x) {
      if (x.kind === 'prefix') return x.key + '-';
      if (x.kind === 'suffix') return '-' + x.key;
      if (x.kind === 'inflection') return '-' + x.key + ' (نهاية صرفية)';
      return x.key;
    };
    var meaning = function (x) {
      if (x.kind === 'inflection') return ['نهاية صرفية بلا معنى مستقل', ''];
      return affix[x.kind][x.key] || ['', ''];
    };
    return {
      term: raw,
      ar: meaningful.map(function (x) { return meaning(x)[0]; }).join(' + '),
      explain: 'فكّ تركيب تقريبي — الأجزاء المعروفة دي بتغطي الكلمة كاملة: ' +
        seg.map(function (x) { var m = meaning(x); return label(x) + ' = ' + m[0] + (m[1] ? ' (' + m[1] + ')' : ''); }).join('، ') +
        '. ده استنتاج من الأجزاء، ما تعريف مؤكد.',
      clinical: '',
      source: 'فكّ تركيب من البادئات والجذور واللواحق — تحقق بالسؤال عند الشك',
      parts: seg.map(function (x) { return x.kind + ':' + x.key; })
    };
  }

  /* ---------- styles (compact, fills nothing, no wasted space) ---------- */
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var st = document.createElement('style'); st.id = 'apex-term-lens-css';
    st.textContent = [
      '.atl-card{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;max-width:560px;margin:0 auto;background:var(--surface,#fff);color:var(--text,#172b3a);border:1px solid var(--border,#e9e6de);border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.28);padding:12px 14px;font-size:14px;line-height:1.65}',
      '.atl-card h3{margin:0;font-size:17px;direction:ltr;text-align:left}',
      '.atl-ar{font-size:16px;font-weight:700;margin-top:2px}',
      '.atl-src{font-size:11px;opacity:.65}',
      '.atl-clin{margin-top:6px;padding:7px 9px;border-radius:9px;background:rgba(182,154,104,.16)}',
      '.atl-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}',
      '.atl-btn{flex:1;min-height:44px;border-radius:10px;border:1px solid var(--border,#e9e6de);background:var(--surface,#fff);color:inherit;font:inherit;font-weight:700;cursor:pointer;padding:6px 10px}',
      '.atl-btn.primary{background:var(--accent,#172b3a);color:var(--on-accent,#fff);border-color:transparent}',
      '.atl-btn[disabled]{opacity:.55;cursor:default}',
      '.atl-x{position:absolute;top:6px;inset-inline-end:8px;width:44px;height:44px;border:0;background:transparent;color:inherit;font-size:17px;cursor:pointer}',
      '.atl-msg{margin-top:8px;font-size:13px}',
      '.atl-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147483001;display:flex;gap:6px;justify-content:center;width:max-content;max-width:calc(100% - 16px);background:var(--surface,#fff);color:var(--text,#172b3a);border:1px solid var(--border,#e9e6de);border-radius:11px;box-shadow:0 8px 26px rgba(0,0,0,.26);padding:5px;font-size:13px}',
      '.atl-bar button{min-height:44px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer;padding:4px 10px;white-space:nowrap}',
      '.atl-bar .atl-note{align-self:center;padding:0 8px;font-weight:700}',
      /* Fariss 2026-12-29: highlighting in players showed no translation.
         Root cause: body/.textLayer/.ppt-stage all user-select:none, so a
         long-press selection was empty and the bar never appeared. Reader
         text must be selectable; chrome/buttons stay unselectable. */
      '.pdf-viewer .textLayer,.pdf-viewer .textLayer span,.ppt-viewer .ppt-slide,.ppt-viewer .ppt-notes,.doc-body{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- card ---------- */
  var cardEl = null, savedScroll = null;
  function snapshotScroll() {
    var sc = document.querySelector('.pdf-viewer .pdf-body, .ppt-viewer .ppt-body, .pdf-viewer, .ppt-viewer');
    savedScroll = sc ? { el: sc, top: sc.scrollTop, left: sc.scrollLeft, winY: window.scrollY } : { winY: window.scrollY };
  }
  function restoreScroll() {
    if (!savedScroll) return;
    try {
      if (savedScroll.el && savedScroll.el.isConnected) { savedScroll.el.scrollTop = savedScroll.top; savedScroll.el.scrollLeft = savedScroll.left; }
      if (Math.abs(window.scrollY - savedScroll.winY) > 2) window.scrollTo(window.scrollX, savedScroll.winY);
    } catch (e) {}
    savedScroll = null;
  }
  function closeCard() { if (cardEl) { cardEl.remove(); cardEl = null; } restoreScroll(); }
  function showCard(html) {
    css(); closeCard(); snapshotScroll();
    cardEl = document.createElement('div');
    cardEl.className = 'atl-card'; cardEl.setAttribute('role', 'dialog');
    cardEl.setAttribute('aria-label', 'عدسة المصطلح');
    cardEl.innerHTML = '<button type="button" class="atl-x" aria-label="إغلاق">✕</button>' + html;
    cardEl.querySelector('.atl-x').addEventListener('click', closeCard);
    document.body.appendChild(cardEl);
    return cardEl;
  }
  function providerChoice() {
    try {
      var f = JSON.parse(localStorage.getItem('apex_feature_provider_v1') || '{}');
      if (f['term-lens'] === 'muse' || f['term-lens'] === 'gemini') return f['term-lens'];
    } catch (e) {}
    return localStorage.getItem('fariss_ai_provider2') === 'muse' ? 'muse' : 'gemini';
  }
  function setProviderChoice(p) {
    try {
      var f = JSON.parse(localStorage.getItem('apex_feature_provider_v1') || '{}');
      f['term-lens'] = p; localStorage.setItem('apex_feature_provider_v1', JSON.stringify(f));
    } catch (e) {}
  }
  function museName() {
    try { return (window.ApexMuseRelay && window.ApexMuseRelay.museName && window.ApexMuseRelay.museName()) || 'Muse'; } catch (e) { return 'Muse'; }
  }

  /* Fariss 2027-01-01: after downloading the Mozilla model it must
     translate instantly itself, not the local dictionary. So when the
     model for the text's direction is on the device, the text goes
     to the model FIRST and automatically (English -> en-ar model,
     Arabic -> ar-en model, direction detected from the text); the
     dictionary is only the honest fallback if the model fails, and
     the pre-download path. The model receives the RAW text: norm()
     rewrites ة->ه and ى->ي, which would degrade Arabic input. */
  function detectDir(text) {
    if (window.ApexBergamot && window.ApexBergamot.detectDir)
      return window.ApexBergamot.detectDir(text);
    var s = String(text || '');
    var ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
    var la = (s.match(/[a-z]/gi) || []).length;
    return ar > 0 && ar >= la ? 'ar-en' : 'en-ar';
  }
  function modelReady(term) {
    return !!(window.ApexBergamot && window.ApexBergamot.isDone(detectDir(term)));
  }
  function termHead(term) {
    return /[\u0600-\u06FF]/.test(term) && detectDir(term) === 'ar-en'
      ? '<h3 style="direction:rtl;text-align:right">' + esc(term) + '</h3>'
      : '<h3>' + esc(term) + '</h3>';
  }
  function openLens(termRaw) {
    var term = norm(termRaw);
    if (!term) return;
    if (modelReady(termRaw)) { renderModel(term, termRaw); return; }
    var hit = lookup(term);
    if (hit) { renderHit(hit, termRaw); return; }
    if (!dataLoaded || !dataComplete || ghIncompleteFor(term) ||
        norm(term).split(' ').some(function (w) { return /^[a-z]/.test(w) && !GH[w.charAt(0)] && !(window.ApexTermGh && window.ApexTermGh[w.charAt(0)]); })) {
      showCard(termHead(term) + '<div>جاري تحميل القاموس الشامل…</div>');
      Promise.all([ensureData(), ensureShardsFor(term)]).then(function () {
        var h2 = lookup(term) || decompose(term);
        if (h2) { renderHit(h2, termRaw); return; }
        /* Honest failure (root of the «during» screenshot): a chunk/shard
           that never arrived on Zain must NEVER be reported as «not in
           the dictionary». Say it is still downloading and offer retry. */
        if (!dataComplete || ghIncompleteFor(term)) renderIncomplete(term, termRaw);
        else renderUnknown(term, termRaw);
      });
      return;
    }
    var dec = decompose(term);
    if (dec) { renderHit(dec, termRaw); return; }
    renderUnknown(term, termRaw);
  }
  /* Sentence cards mount the Mozilla block for the text's direction
     (download offer pre-download, auto-run if downloaded). A single
     unknown word mounts too when forced (renderUnknown), so an
     Arabic word missing from the dictionary can still reach the
     ar-en model download; known single words stay uncluttered. */
  function mountBergamot(el, text, force) {
    if (window.ApexBergamot && (force || String(text).indexOf(' ') > -1))
      window.ApexBergamot.mount(el, text, function () { openLens(text); });
  }
  /* Model-first card: translation starts the moment the card opens.
     Dictionary explain/clinical for a single word supplement below
     (labeled), never as the translation. Model failure falls back
     to the dictionary path with the failure stated honestly. */
  function renderModel(term, raw) {
    var dir = detectDir(raw || term);
    var el = showCard(
      termHead(raw || term) +
      '<div class="atl-ar">جاري الترجمة بنموذج Mozilla فوراً على جهازك…</div>' +
      '<div class="atl-src">Mozilla Bergamot — ترجمة عصبية أوفلاين، بدون نت وبدون قاموس محلي' +
      (dir === 'ar-en' ? ' (عربي فصيح→إنجليزي)' : '') + '</div>' +
      '<div class="atl-row">' +
      '<button type="button" class="atl-btn primary" data-act="card" disabled>🗂️ اعمل بطاقة</button>' +
      '<button type="button" class="atl-btn" data-act="anatomy">🦴 تشريح</button>' +
      '</div><div class="atl-msg" hidden></div>'
    );
    var msg = el.querySelector('.atl-msg');
    var hit = null;
    window.ApexBergamot.translate(raw || term, dir).then(function (out) {
      if (!el.isConnected) return;
      var supplement = term.indexOf(' ') < 0 ? lookup(term) : null;
      /* Flashcard shape stays English front / Arabic back either way. */
      hit = dir === 'ar-en'
        ? { term: out, ar: raw || term, dir: dir,
            explain: supplement ? supplement.explain : '',
            clinical: supplement ? supplement.clinical : '',
            source: 'Mozilla Bergamot — ترجمة عصبية أوفلاين على جهازك، بدون نت' }
        : { term: term, ar: out, dir: dir,
            explain: supplement ? supplement.explain : '',
            clinical: supplement ? supplement.clinical : '',
            source: 'Mozilla Bergamot — ترجمة عصبية أوفلاين على جهازك، بدون نت' };
      var outEl = el.querySelector('.atl-ar');
      outEl.textContent = out;
      if (dir === 'ar-en') { outEl.style.direction = 'ltr'; outEl.style.textAlign = 'left'; }
      if (hit.explain) {
        var ex = document.createElement('div');
        ex.textContent = hit.explain;
        el.querySelector('.atl-src').before(ex);
      }
      if (hit.clinical) {
        var cl = document.createElement('div');
        cl.className = 'atl-clin'; cl.textContent = '🩺 ' + hit.clinical;
        el.querySelector('.atl-src').before(cl);
      }
      el.querySelector('[data-act="card"]').disabled = false;
    }).catch(function (err) {
      if (!el.isConnected) return;
      var h2 = lookup(term) || decompose(term);
      if (h2) {
        h2.source = 'تعذّرت ترجمة نموذج Mozilla (' + (err && err.message || err) + ') — دي ترجمة القاموس المحلي احتياطياً. ' + h2.source;
        renderHit(h2, raw);
      } else renderUnknown(term, raw);
    });
    el.querySelector('[data-act="card"]').addEventListener('click', function (e) {
      if (!hit) return;
      var btn = e.currentTarget; btn.disabled = true;
      makeCard(hit).then(function (r) {
        msg.hidden = false;
        msg.textContent = r === 'exists' ? 'البطاقة موجودة أصلًا في «عدسة المصطلحات» ولم تُكرَّر.' : 'اتعملت بطاقة في مجموعة «عدسة المصطلحات» 🗂️';
      }).catch(function () { btn.disabled = false; msg.hidden = false; msg.textContent = 'تعذّر حفظ البطاقة على الجهاز — أعد المحاولة.'; });
    });
    el.querySelector('[data-act="anatomy"]').addEventListener('click', function () {
      /* Anatomy summon always uses the English side. */
      var enTerm = dir === 'ar-en' ? (hit ? hit.term : term) : term;
      summonAnatomy(enTerm, function (state) {
        if (state === 'found' || state === 'ambiguous') closeCard();
        else { msg.hidden = false; msg.textContent = anatomyMsg(enTerm, state); }
      });
    });
  }
  function renderIncomplete(term, raw) {
    var el = showCard(
      termHead(raw || term) +
      '<div>القاموس الشامل لسه ما اكتمل تحميله على جهازك (النت بطيء)، فما بقدر أجزم إن الكلمة موجودة أو لا. الكلمات الوظيفية الأساسية شغالة فوراً بدون تحميل.</div>' +
      '<div class="atl-row"><button type="button" class="atl-btn primary" data-act="retry">إعادة تحميل القاموس</button></div>'
    );
    mountBergamot(el, raw || term);
    el.querySelector('[data-act="retry"]').addEventListener('click', function () { openLens(raw || term); });
  }
  function renderHit(hit, raw) {
    var el = showCard(
      termHead(hit.term) +
      '<div class="atl-ar"' + (hit.dir === 'ar-en' ? ' style="direction:ltr;text-align:left"' : '') + '>' + esc(hit.ar) + '</div>' +
      '<div>' + esc(hit.explain) + '</div>' +
      (hit.clinical ? '<div class="atl-clin">🩺 ' + esc(hit.clinical) + '</div>' : '') +
      '<div class="atl-src">' + esc(hit.source) + '</div>' +
      '<div class="atl-row">' +
      '<button type="button" class="atl-btn primary" data-act="card">🗂️ اعمل بطاقة</button>' +
      '<button type="button" class="atl-btn" data-act="anatomy">🦴 تشريح</button>' +
      '</div><div class="atl-msg" hidden></div>'
    );
    var msg = el.querySelector('.atl-msg');
    mountBergamot(el, raw || hit.term);
    el.querySelector('[data-act="card"]').addEventListener('click', function (e) {
      var btn = e.currentTarget; btn.disabled = true;
      makeCard(hit).then(function (r) {
        msg.hidden = false;
        msg.textContent = r === 'exists' ? 'البطاقة موجودة أصلًا في «عدسة المصطلحات» ولم تُكرَّر.' : 'اتعملت بطاقة في مجموعة «عدسة المصطلحات» 🗂️';
      }).catch(function () { btn.disabled = false; msg.hidden = false; msg.textContent = 'تعذّر حفظ البطاقة على الجهاز — أعد المحاولة.'; });
    });
    el.querySelector('[data-act="anatomy"]').addEventListener('click', function () {
      var enTerm = hit.dir === 'ar-en' ? hit.ar : hit.term;
      summonAnatomy(enTerm, function (state) {
        if (state === 'found' || state === 'ambiguous') closeCard();
        else { msg.hidden = false; msg.textContent = anatomyMsg(enTerm, state); }
      });
    });
  }
  function renderUnknown(term, raw) {
    var prov = providerChoice();
    var el = showCard(
      termHead(raw || term) +
      '<div>مصطلح جديد ما في القاموس المحلي. اسأل عنه ويتحفظ عندك للمرات الجاية:</div>' +
      '<div class="atl-row">' +
      '<button type="button" class="atl-btn' + (prov === 'muse' ? ' primary' : '') + '" data-prov="muse">اسأل ' + esc(museName()) + '</button>' +
      '<button type="button" class="atl-btn' + (prov === 'gemini' ? ' primary' : '') + '" data-prov="gemini">اسأل جيمني</button>' +
      '</div>' +
      '<div class="atl-row"><button type="button" class="atl-btn" data-act="anatomy">🦴 تشريح</button></div>' +
      '<div class="atl-msg" hidden></div>'
    );
    var msg = el.querySelector('.atl-msg');
    /* Unknown Arabic word/sentence: offer the ar-en model download
       here too (force), not only on sentence cards. */
    mountBergamot(el, raw || term, detectDir(raw || term) === 'ar-en');
    el.querySelectorAll('[data-prov]').forEach(function (b) {
      b.addEventListener('click', function () {
        setProviderChoice(b.dataset.prov);
        el.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        msg.hidden = false; msg.textContent = 'جاري السؤال…';
        askProvider(term, b.dataset.prov).then(function (ans) {
          cachePut(term, { ar: ans.ar, explain: ans.explain, clinical: ans.clinical, by: b.dataset.prov === 'muse' ? museName() : 'جيمني', at: Date.now() });
          renderHit(lookup(term));
        }).catch(function (err) {
          el.querySelectorAll('button').forEach(function (x) { x.disabled = false; });
          msg.textContent = (err && err.message) || 'تعذّر الوصول — تأكد من النت وحاول تاني.';
        });
      });
    });
    el.querySelector('[data-act="anatomy"]').addEventListener('click', function () {
      summonAnatomy(term, function (state) {
        if (state === 'found' || state === 'ambiguous') closeCard();
        else { msg.hidden = false; msg.textContent = anatomyMsg(term, state); }
      });
    });
  }

  /* ---------- ask Zolai / Gemini (only on explicit press) ---------- */
  function askPrompt(term) {
    if (detectDir(term) === 'ar-en')
      return 'ترجم النص العربي "' + term + '" إلى الإنجليزية لطالب طب واشرحه بالعربية. أعد JSON فقط بلا أي نص آخر: {"ar":"الترجمة الإنجليزية","explain":"شرح بالعربية في سطرين بحد أقصى","clinical":"مثال أو أهمية سريرية في سطر واحد أو فارغ"}';
    return 'اشرح المصطلح الطبي الإنجليزي "' + term + '" لطالب طب بالعربية. أعد JSON فقط بلا أي نص آخر: {"ar":"الترجمة العربية","explain":"شرح في سطرين بحد أقصى","clinical":"مثال أو أهمية سريرية في سطر واحد أو فارغ"}';
  }
  function parseAns(text) {
    var m = String(text || '').match(/\{[\s\S]*\}/);
    if (!m) throw new Error('وصل رد غير مفهوم — أعد المحاولة.');
    var d = JSON.parse(m[0]);
    if (!d.ar && !d.explain) throw new Error('وصل رد ناقص — أعد المحاولة.');
    return { ar: String(d.ar || ''), explain: String(d.explain || ''), clinical: String(d.clinical || '') };
  }
  function askProvider(term, prov) {
    if (prov === 'muse') {
      if (!window.ApexMuseRelay || !window.ApexMuseRelay.ask) return Promise.reject(new Error('اربط ' + museName() + ' أولًا من زره داخل APEX، أو اختر جيمني.'));
      return window.ApexMuseRelay.ask(askPrompt(term), {}).then(function (r) { return parseAns(r && r.text); });
    }
    var key = '';
    try { key = (window.ApexKeyPolicy && window.ApexKeyPolicy.getGeminiKey()) || ''; } catch (e) {}
    if (!key) return Promise.reject(new Error('جيمني يحتاج مفتاحك المحفوظ في APEX — أضفه من إعدادات الذكاء، أو اختر ' + museName() + '.'));
    var model = localStorage.getItem('fariss_ai_model_gemini') || 'gemini-2.5-flash';
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: askPrompt(term) }] }], generationConfig: { maxOutputTokens: 512, responseMimeType: 'application/json' } })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status === 429
        ? 'جيمني وصل حد الطلبات مؤقتًا (429) — استنى لحظة وجرّب تاني، أو اسأل ' + museName() + '.'
        : (r.status === 400 || r.status === 401 || r.status === 403)
          ? 'جيمني رفض الطلب (' + r.status + ') — غالبًا المفتاح أو النموذج في الإعدادات يحتاج مراجعة، أو اسأل ' + museName() + '.'
          : 'جيمني ما رد حاليًا (' + r.status + ') — جرّب تاني بعد لحظة.');
      return r.json();
    }).then(function (j) {
      var parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
      return parseAns(parts.map(function (p) { return p.text || ''; }).join(''));
    });
  }

  /* ---------- flashcard into deck «عدسة المصطلحات» (existing stores) ---------- */
  var dbP = null;
  function openDb() {
    return dbP || (dbP = new Promise(function (res, rej) {
      var rq = indexedDB.open('fariss-uni');
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    }));
  }
  function idb(store, mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(store, mode), out = fn(t.objectStore(store));
        t.oncomplete = function () { res(out && out._v); };
        t.onerror = function () { rej(t.error); };
        if (out && out.onsuccess !== undefined) out.onsuccess = function () { out._v = out.result; };
      });
    });
  }
  function makeCard(hit) {
    var guid = 'term-lens-' + hit.term.replace(/\s+/g, '-');
    return idb('cards', 'readonly', function (o) { return o.getAll(); }).then(function (cards) {
      if ((cards || []).some(function (c) { return c.guid === guid; })) return 'exists';
      return idb('decks', 'readonly', function (o) { return o.getAll(); }).then(function (decks) {
        var deck = (decks || []).find(function (d) { return d.name === 'عدسة المصطلحات' && !d.parentId; });
        var deckP = deck ? Promise.resolve(deck) : (function () {
          var now = Date.now();
          var nd = { id: 'deck_term_lens', name: 'عدسة المصطلحات', parentId: null, created: now, updated: now };
          return idb('decks', 'readwrite', function (o) { return o.put(nd); }).then(function () { return nd; });
        })();
        return deckP.then(function (dk) {
          var now = Date.now();
          var back = '<b>' + esc(hit.ar) + '</b><br>' + esc(hit.explain) + (hit.clinical ? '<br>🩺 ' + esc(hit.clinical) : '');
          var card = {
            id: 'card_' + guid, deckId: dk.id, noteId: 'note_' + guid, guid: guid, ord: 0, type: 'basic',
            fields: { front: '<b>' + esc(hit.term) + '</b>', back: back },
            tags: ['term-lens'], created: now, updated: now,
            state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0
          };
          return idb('cards', 'readwrite', function (o) { return o.put(card); }).then(function () { return 'made'; });
        });
      });
    });
  }

  /* ---------- anatomy: existing overlay index, never invent ---------- */
  /* Tri-state, honestly: 'found' | 'absent' (index loaded, word truly not
     in the anatomy file) | 'unavailable' (overlay/index not loaded or
     failed — absence must never be claimed from a load failure). */
  function summonAnatomy(text, done) {
    var ov = window.ApexAnatomyOverlay;
    if (!ov || !ov.resolveWord) { done('unavailable'); return; }
    ov.resolveWord(text).then(function (hit) {
      if (hit && hit.item) { ov.open({ wordHit: hit, word: String(text).trim(), explicit: true, page: (window.APEX_CURSOR || {}).page || null }); done(hit.ambiguous ? 'ambiguous' : 'found'); }
      else done('absent');
    }).catch(function () { done('unavailable'); });
  }
  function anatomyMsg(term, state) {
    return state === 'ambiguous'
      ? '«' + term + '» ملتبسة الجهة/الجزء — اختر من الخيارات، ما بنخمّن.'
      : state === 'absent'
      ? '«' + term + '» غير موجودة في ملف التشريح، فما في صورة/مجسم مرتبط بها.'
      : 'محرك/فهرس التشريح ما اتحمّل لسه أو تعذّر تحميله، فما بقدر أجزم إن «' + term + '» موجودة أو لا — افتح التشريح مرة واحدة ثم جرّب تاني.';
  }

  /* ---------- selection bar: highlight a word -> عدسة / تشريح ---------- */
  var barEl = null, barTimer = 0;
  function hideBar() { if (barEl) { barEl.remove(); barEl = null; } }
  function selectionInfo() {
    var s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) return null;
    var text = String(s.toString() || '').replace(/\s+/g, ' ').trim();
    if (!text || text.length > 600 || text.split(' ').length > 80) return null;
    var node = s.anchorNode, el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el || !el.closest('.pdf-viewer, .ppt-viewer, .textLayer, .ppt-slide, .ppt-notes, .doc-body, article, .atl-allow')) return null;
    if (el.closest('input, textarea, select, .atl-card, .atl-bar')) return null;
    var rect = s.getRangeAt(0).getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) return null;
    return { text: text, rect: rect };
  }
  function showBar() {
    var info = selectionInfo();
    if (!info) { hideBar(); return; }
    css(); hideBar();
    var isSentence = info.text.indexOf(' ') > -1;
    barEl = document.createElement('div');
    barEl.className = 'atl-bar';
    barEl.innerHTML = isSentence
      ? '<button type="button" data-act="lens">🔍 ترجمة الجملة</button>' +
        '<button type="button" data-act="mozilla">🌐 Mozilla</button>' +
        '<button type="button" data-act="x" aria-label="إغلاق">✕</button>'
      : '<button type="button" data-act="lens">🔍 عدسة المصطلح</button>' +
        '<button type="button" data-act="anatomy">🦴 تشريح</button>' +
        '<button type="button" data-act="x" aria-label="إغلاق">✕</button>';
    document.body.appendChild(barEl);
    barEl.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    barEl.querySelector('[data-act="x"]').addEventListener('click', hideBar);
    barEl.querySelector('[data-act="lens"]').addEventListener('click', function () { hideBar(); openLens(info.text); });
    var moz = barEl.querySelector('[data-act="mozilla"]');
    if (moz) moz.addEventListener('click', function () { hideBar(); openLens(info.text); });
    var anat = barEl.querySelector('[data-act="anatomy"]');
    if (anat) anat.addEventListener('click', function () {
      summonAnatomy(info.text, function (state) {
        if (state === 'found' || state === 'ambiguous') { hideBar(); return; }
        if (barEl) barEl.innerHTML = '<span class="atl-note">' + esc(anatomyMsg(info.text, state)) + '</span><button type="button" data-act="x2" aria-label="إغلاق">✕</button>';
        var x2 = barEl && barEl.querySelector('[data-act="x2"]');
        if (x2) x2.addEventListener('click', hideBar);
        setTimeout(hideBar, 3500);
      });
    });
  }
  document.addEventListener('selectionchange', function () {
    clearTimeout(barTimer);
    barTimer = setTimeout(showBar, 350);
  });

  /* ---------- tap a term in the reader ---------- */
  function wordAt(x, y) {
    var node = null, off = 0;
    if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } }
    else if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset; } }
    if (!node || node.nodeType !== 3 || !node.parentElement) return null;
    if (!node.parentElement.closest('.textLayer, .ppt-slide, .ppt-notes, .doc-body, .ocr-layer, article, .atl-allow')) return null;
    var text = node.textContent || '';
    /* Latin tokens as before; Arabic tokens likewise, so tapping an
       Arabic word in the reader opens the lens ar-en (single tap =
       word, double tap = sentence) with the same gesture as English.
       Whichever script's token contains the tap wins. */
    var scan = function (re, lower) {
      var m, toks = [], tap = -1;
      while ((m = re.exec(text))) {
        if (off >= m.index && off <= m.index + m[0].length) tap = toks.length;
        toks.push(lower ? m[0].toLowerCase() : m[0]);
      }
      return tap >= 0 ? { toks: toks, tap: tap } : null;
    };
    var hit = scan(/[A-Za-z][A-Za-z'-]*/g, true) || scan(/[\u0600-\u06FF]+/g, false);
    if (!hit) return null;
    return { toks: hit.toks, tap: hit.tap, node: node, off: off };
  }
  var down = null, lastTap = null;
  function sentenceAt(ctx) {
    try {
      var host = ctx.node.parentElement.closest('.textLayer, .ppt-slide, .ppt-notes, .doc-body, .ocr-layer, article, .atl-allow');
      if (!host) return ctx.toks.join(' ');
      var walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
      var full = '', pos = -1, n;
      while ((n = walker.nextNode())) {
        if (n === ctx.node) pos = full.length + ctx.off;
        full += (full && !/\s$/.test(full) ? ' ' : '') + (n.textContent || '');
      }
      if (pos < 0) return ctx.toks.join(' ');
      var a = Math.max(full.lastIndexOf('.', pos - 1), full.lastIndexOf('!', pos - 1), full.lastIndexOf('?', pos - 1), full.lastIndexOf('؟', pos - 1), full.lastIndexOf('\n', pos - 1)) + 1;
      var ends = [full.indexOf('.', pos), full.indexOf('!', pos), full.indexOf('?', pos), full.indexOf('؟', pos)].filter(function (x) { return x >= 0; });
      var b = ends.length ? Math.min.apply(null, ends) + 1 : full.length;
      var sent = full.slice(a, b).replace(/\s+/g, ' ').trim();
      return sent.length >= 3 ? sent.slice(0, 600) : ctx.toks.join(' ');
    } catch (e) { return ctx.toks.join(' '); }
  }
  document.addEventListener('pointerdown', function (e) {
    if (e.isPrimary === false) return;
    down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
  }, true);
  document.addEventListener('pointerup', function (e) {
    if (!down || e.pointerId !== down.id) return;
    var d = down; down = null;
    if (Date.now() - d.t > 450 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    var s = window.getSelection();
    if (s && !s.isCollapsed) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea, .atl-card, .atl-bar, .axo-root, .pdf-hlbar')) return;
    if (!e.target || !e.target.closest || !e.target.closest('.pdf-viewer, .ppt-viewer, .doc-body, article, .atl-allow')) return;
    var ctx = wordAt(e.clientX, e.clientY);
    if (!ctx) return;
    var w = ctx.toks[ctx.tap];
    if (!w || w.length < 2) return;
    e.preventDefault(); e.stopPropagation();
    var now = Date.now();
    var isDouble = lastTap && now - lastTap.t < 450 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40;
    lastTap = { t: now, x: e.clientX, y: e.clientY };
    /* Fariss 2027-01-01: press a word -> its translation only;
       press twice on the sentence -> whole sentence (+ Mozilla). */
    if (isDouble) { lastTap = null; openLens(sentenceAt(ctx)); return; }
    openLens(w);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeCard(); hideBar(); }
  });

  css(); // selectable-reader rules must exist BEFORE first highlight, not after first card
  window.ApexTermLens = { open: openLens, lookup: lookup, translateSentence: translateSentence, translateArSentence: translateArSentence, detectDir: detectDir, close: closeCard, ensureData: ensureData, ensureShard: ensureShard, ensureShardsFor: ensureShardsFor, ghLookup: ghLookup, suggest: suggest, editDistance: editDistance, decompose: decompose, mergeChunks: mergeChunks, summonAnatomy: summonAnatomy, functionalSize: Object.keys(FUNCTIONAL).length, dictSize: Object.keys(DICT).length, entries: function () { var out = Object.keys(DICT).map(function (k) { return { en: k, ar: DICT[k][0] || '' }; }); var c = cacheAll(); Object.keys(c).forEach(function (k) { if (!DICT[k]) out.push({ en: k, ar: (c[k] && c[k].ar) || '' }); }); return out; } };
})();
