# APEX v5.189 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.189 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(speciality/cauterise/anaesthetise/woollen/focussed)، أعداد عربية
‏(صفر/سالب خمسة/زائد خمسة/ثلثان/خمسان/واحد وثلاثة أرباع/عشرة
ونصف/أحد عشر ألف)، أسرار كود سري/كلمه السر/الكلمة السرية/مفتاح
الدخول/بطاقة ائتمان/secret word/سر abc123 في quality وtransport
وحقول routingNumber/ssn/fingerprint في redactDeep، بحث
فصول/عناوين/أسابيع/مراكز، placeholders headline here/عنوان
مؤقت/عنوان الشريحة/dolor sit amet، أنواع sql/ts/css/sam/gff،
إحالة fig/journal/spleen/femur، أسباب conceptual/wording/
arithmetic/وقت، وثقة يقين/doubt، وكيانات
‏&shy;/&sun;/&aries;/&warning;. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(specialityx/أحد عشر مليونا/خمس≠0.2 وعشر≠0.1 ملتبستان فلا
تُطويان، وmom≠mum كلمتان مختلفتان)، وألا يُحجب البريء (رمز الدخول
مطلوب/رقم الهوية مطلوب/passport number is on page 2/بطاقة ائتمان
منتهية/السر مهم/secret word concept/swiftCode بقرار سابق كشفه
regression فأُعيد بريئًا)، وألا تُرفض placeholders بريئة
‏(headline here is bold/lorem ipsum is Latin/tba is an
abbreviation/عنوان الشريحة واضح/الوصف هنا دقيق/add heading)،
وألا تجد كتب الكاتب، وأن يبقى zip/wasm/exe/tar/gz unknown بقرار
سابق، وألا تُعامل guessing إلا knowledge ولا maybe/pretty sure
إلا mid (تصميم مقصود)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا
ومضغوطًا، وأن يبقى النوع الصريح للمصدر غالبًا، وأن تبقى الكيانات
الصغيرة صغيرة (&mu; تبقى μ و&larr; تبقى ←)، وألا يُكسر
‏&lt;tag&gt; (تعليقان قطعا سلسلة answerNorm وخريطة الأعداد
كشفهما القياس فأُصلحا). نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية (speciality/cauterise/anaesthetise/
  woollen/focussed): 69/73 ← 72/73 (mom/mum مختلفتان عمدًا).
- إجابة قصيرة عربية 49 صيغة: 35/49 ← 42/49؛ الباقي ملتبس أو
  تقريبي عمدًا (ثلث≠0.333، نصف واحد، 25%≠ربع، خمس/عشر
  ملتبستان، خمسان=0.4 لا 0.2).
- أسرار: 8 صيغ متسربة (كود سري/كلمه السر/الكلمة السرية/مفتاح
  الدخول/بطاقة ائتمان/secret word/magic word/سر abc123) في
  quality وtransport ‏27/35 محجوبة ← 35/35 في الاثنين؛ والبريء
  المحجوب (رمز الدخول مطلوب/رقم الهوية مطلوب/passport number is
  on page 2) ‏9/12 محفوظًا ← 12/12.
- redactDeep: ‏11 حقلًا (routingNumber/sortCode/taxId/ssn/
  socialSecurity/driversLicense/biometric/fingerprint/faceId/
  voicePrint) نجت من التصدير ← محذوفة، وtokenCount/secretary/
  keyboard/fingerprintCount/taxRate/swiftCode محفوظة.
- بحث فصول/أبواب/عناوين/وحدات/أسابيع/شهور/ليالي/مرات/أخطاء/
  خصائص/طرق/وسائل/أدوات/مراكز/أنابيب/فصوص: 69/86 كاملة في
  hybrid/studio/wb معًا ← 85/86 (أسرة/السرير ملتبسة مع العائلة
  فتُركت)، وكتب لا تجد الكاتب.
- placeholders: ‏24 صيغة (headline/caption/label/note/example
  here وheading/caption/label goes here وyour headline here و
  insert heading here وdolor sit amet وtba وعنوان/محتوى/نص/صورة
  مؤقتة وعنوان/نص الشريحة وضع وصفا هنا وشرح/ملاحظة هنا) مرّت
  نهائية ← تُرفض في studio وbridge معًا، و9 بريئة محفوظة.
- normalizeSource: ‏26 امتدادًا (sql/ts/css/sh/r/jl/graphql/ass/
  lrc/sam/gff/bed/wig/bigwig/cram/tbi/orc/proto/x3d/vrml/cdf/
  nc/grib/he5/root/crai) كانت unknown-defaulted ← kind_inferred
  ‏(.r بطول 1 لم يطابق regex الامتداد أصلًا فوسّع إلى {1,10})،
  والصريح يغلب، وzip/wasm/exe/tar/gz تبقى unknown بقرار سابق.
- citeLabel: ‏82 مفتاحًا (fig/picture/illustration/journal/
  article/paper/study/trial/guideline/protocol/age/weight/
  height/bmi/temperature/pulse/pressure/rate/score/attempt/
  explanation/tissue/protein/gene/enzyme/hormone/receptor/
  channel/pump/vessel/capillary/lymph/node + أعضاء spleen/
  liver/kidney/heart/lung/brain/skin/eye/ear/tooth/rib/
  vertebra/skull/pelvis/femur/tibia/humerus/radius/ulna/carpal/
  tarsal/phalanx/metacarpal/metatarsal/clavicle/scapula/
  sternum/sacrum/coccyx/patella/fibula/mandible/maxilla/
  zygomatic/temporal/parietal/frontal/occipital/sphenoid/
  ethmoid/lacrimal/nasal/vomer/palatine/turbinate/hyoid/
  malleus/incus/stapes) فارغة (0/82) ← 82/82، وfemur:0 فارغ.
- normalizeCause: conceptual/مفهوم كلها knowledge ←
  understanding، وقرأت/فهمت السؤال غلط وwording/صياغة/english ←
  interpretation، وبدون تركيز/arithmetic/جمع/ضرب/قسمة/unit
  conversion/اخترت بالغلط/clicked wrong/stress/وقت ← rush.
  ‏guessing تبقى knowledge عمدًا.
- normalizeConfidence: يقين/متيقن mid ← high، ومتشكك/doubt ←
  low. maybe/pretty sure تبقى mid عمدًا.
- كيانات: 46 كيانًا (&shy;/&sun;/&cloud;/&umbrella;/&snowman;/
  &comet;/&thunderstorm;/&aries;…&pisces;/&spadesuit;/
  &warning;/&radioactive;/&biohazard;/&peace;/&yinyang;/
  &wheelchair;/&anchor;/&swords;/&scales;/&alembic;/&gear;/
  &atom;/&fleur;/&caduceus;/&pencil;/&scissors;/&airplane;/
  &envelope;/&eighthnote;…) كانت تبقى مشفّرة ← تُفكّ، والصغيرة
  تبقى صغيرة.
- الإقلاع (studio+decisive): خام 299,030B ← 299,636B
  ‏(<300,000)، ومضغوط gzip ‏85,109B ← 85,045B (قُلّمت تعليقات
  أقسام تاريخية في الوحدتين؛ التاريخ في BUILD-NOTES/git).

## البنود (20)
1. إجابة قصيرة: speciality/specialities ≠ specialty؛ تُطوى.
2. إجابة قصيرة: cauterise/cauterised/cauterising/cauterisation
   وanaesthetise/anaesthetised/anaesthetising/anaesthetisation
   وwoollen/focussed/focussing ≠ US؛ تُطوى.
3. إجابة قصيرة: صفر/سالب خمسة/زائد خمسة ≠ أعدادها؛ تُحسب.
4. إجابة قصيرة: ثلثان/خمسان/واحد وثلاثة أرباع/عشرة ونصف/خمسة
   ونصف/سبعة وربع ≠ أعدادها؛ تُحسب (وثلاثة أرباع وحدها 0.75
   بقيت، والتعليق القاطع للسلسلة أُصلح).
5. إجابة قصيرة: أحد عشر ألف/اثني عشر ألف/خمسة عشر ألف/تسعة عشر
   ألف (بلا ألفا) ≠ أعدادها؛ تُحسب.
6. redactSecrets: كود سري/كلمه السر/الكلمة السرية/مفتاح الدخول
   تسرّبت؛ تُحجب. والبريء المحجوب: رمز الدخول مطلوب/رقم الهوية
   مطلوب كانا يُحجبان؛ يبقيان.
7. redactSecrets: بطاقة ائتمان 4111…/secret word/magic word/
   سر abc123 تسرّبت؛ تُحجب، وبطاقة ائتمان منتهية/السر مهم/
   secret word concept/passport number is on page 2 بريئة.
8. transport redact: نفس الصيغ الثماني تسرّبت؛ تُحجب (secret
   word كانت تُحجب كلمتها الأولى فقط)، والبريء محفوظ.
9. redactDeep: routingNumber/sortCode/taxId/ssn/socialSecurity/
   driversLicense/biometric/fingerprint/faceId/voicePrint نجت
   من التصدير؛ تُحذف، وswiftCode بريء بقرار سابق.
10. بحث hybrid/studio/wb: فصول/أبواب/عناوين/وحدات/أسابيع/شهور/
    ليالي/مرات/أخطاء/خصائص/طرق/وسائل/أدوات/مراكز/أنابيب/فصوص
    غائبة أو ناقصة في بعضها؛ كاملة في الثلاثة.
11. placeholders: headline/caption/label/note/notes/example/
    sample here وheading/caption/label goes here وyour headline
    here وinsert heading here مرّت نهائية في studio وbridge؛
    تُرفض، وheadline here is bold بريء.
12. placeholders: dolor sit amet/tba/عنوان مؤقت/محتوى مؤقت/نص
    مؤقت/صورة مؤقتة/عنوان الشريحة/نص الشريحة/ضع وصفا هنا/شرح
    هنا/ملاحظة هنا مرّت؛ تُرفض، وlorem ipsum is Latin وtba is an
    abbreviation وعنوان الشريحة واضح والوصف هنا دقيق بريئة.
13. normalizeSource: sql/ts/css/sh/jl/graphql/ass/lrc كانت
    unknown-defaulted؛ صارت نصًا مستنتجًا.
14. normalizeSource: sam/gff/bed/wig/bigwig/cram/tbi/orc/proto/
    x3d/vrml/cdf/nc/grib/he5/root/crai و.r (حرف واحد) كانت
    unknown-defaulted؛ صارت نصًا مستنتجًا، وzip/wasm/exe يبقى
    unknown بقرار سابق، والصريح يغلب.
15. citeLabel: fig/picture/illustration/journal/article/paper/
    study/trial/guideline/protocol/age/weight/height/bmi/
    temperature/pulse/pressure/rate/score/attempt/explanation/
    tissue/protein/gene/enzyme/hormone/receptor/channel/pump/
    vessel/capillary/lymph/node فارغة؛ تُسمّى.
16. citeLabel: مفاتيح الأعضاء والعظام spleen/liver/kidney/heart/
    lung/brain/skin/eye/ear/tooth/rib/vertebra/skull/pelvis/
    femur/tibia/humerus/radius/ulna/carpal/tarsal/phalanx/
    metacarpal/metatarsal/clavicle/scapula/sternum/sacrum/
    coccyx/patella/fibula/mandible/maxilla/zygomatic/temporal/
    parietal/frontal/occipital/sphenoid/ethmoid/lacrimal/nasal/
    vomer/palatine/turbinate/hyoid/malleus/incus/stapes فارغة؛
    تُسمّى.
17. normalizeCause: conceptual/مفهوم كلها knowledge؛ صارت
    understanding، وقرأت السؤال غلط/فهمت السؤال غلط/wording/
    صياغة/english صارت interpretation.
18. normalizeCause: بدون تركيز/arithmetic/جمع/ضرب/قسمة/unit
    conversion/اخترت بالغلط/clicked wrong/stress/وقت كلها
    knowledge؛ صارت rush.
19. normalizeConfidence: يقين/متيقن mid؛ صارت high، ومتشكك/
    doubt صارت low.
20. stripHtml: كيانات الطقس والأبراج والرموز (&shy;/&sun;/
    &cloud;/&aries;…&pisces;/&spadesuit;/&warning;/&atom;/
    &pencil;/&eighthnote;) بقيت مشفّرة؛ تُفكّ.
    + نسخة/كاش 5.189 وتقليم تعليقات إقلاع تاريخية.

## النسخة
5.189 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.189)؛ روابط
?v=5.189 للوحدات الست المعدّلة (quality/studio/decisive/
transport/bridge/wb-anatomy). تأكيدات النسخة القديمة في
الاختبارات حُدّثت (44 ملفًا، بما فيها الصيغ المهربة 5\.188 في
regex). الإقلاع (studio+decisive) خام 299,636B ومضغوط
85,045B، كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5189.test.mjs: ‏12 اختبارًا: 12/12.
- Regression كامل: 640 اختبارًا؛ 638 ناجحة وإخفاقا توازٍ
  معروفان (backup-full وpoller) نجحا منفردين 15/15 ثلاث مرات.
  كشف regression قرارَ swiftCode البريء السابق فأُعيد، وقياسُ
  الأعداد كشف تعليقين قطعا سلسلة answerNorm وخريطة الأعداد
  فأُصلحا. لا إخفاقات متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL
  ‏(dir=rtl, lang=ar، تنقّل 5، bridge+zolai+studio+decisive،
  ver=5.189) بصفر أخطاء كونسول واستثناءات وLog/CSP. نُظّفت
  بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
