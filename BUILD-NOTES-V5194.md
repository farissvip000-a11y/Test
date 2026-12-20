# APEX v5.194 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.194 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(centralised/finalised/centralising/specialising)، أعداد عربية
مركبة (مئتان واثنا عشر/ثلاثمئة وخمسة/ألف وخمسة/ألفان وعشرة)،
أسرار private_key ورمز الاحتياط في quality وtransport، ومفتاح
API مهم البريء كان يُحجب، وحقول
politicalView/sexualOrientation/healthCondition/disability في
redactDeep، بحث والدات/أمهات/آباء/أخوات، placeholders
أضف عنوان/أضف نص/سيتم الإضافة، أنواع
conf/config/patch/diff، إحالة pages/slides/start/doi، أسباب
ضغط/تردد/afraid/hurried، وثقة لست متأكدا/تردد كبير/slightly
confident. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا يُحجب البريء
‏(private_key required/رمز الاحتياط منتهي/مفتاح API مهم تبقى،
ومفتاح API بقيمة يبقى محجوبًا، وlatitude/location/gps/deviceName
تبقى في التصدير بقرار سابق)، وألا تُرفض placeholders بريئة
‏(add title/add heading بقرار سابق وأضف عنوان واضح
للمقال/سيتم الإضافة إلى القائمة تبقى)، وألا تجد كتب الكاتب،
وأن يبقى wasm/so/dll/jar/apk/bin/dat/bak/tmp unknown بقرار
سابق، وأن يبقى النوع الصريح للمصدر غالبًا، وأن تبقى
guessing/forgot/نسيت knowledge وmaybe/احتمال كبير mid (تصميم
مقصود)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا
‏(ضُغطت مسافة بادئة المستوى الأعلى في وحدتي الإقلاع لتعويض
الإضافات). نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية: centralised/finalised/customised/
  authorised/itemised/digitised/vandalised/internalised/
  rationalised/nationalised/privatised/modernised/urbanised/
  globalised/mechanised/colonised/civilised/hypnotised/
  magnetised/pulverised/epitomised/jeopardised كانت ≠ US؛
  صارت تُطوى (22/22).
- إجابة قصيرة بريطانية: centralising/finalising/customising/
  authorising/specialising/categorising/legalising/
  materialising/mobilising/sterilising/itemising/digitising/
  plagiarising/vandalising/marginalising/internalising/
  rationalising/nationalising/privatising/modernising/
  urbanising/globalising/mechanising/colonising/civilising/
  hypnotising/magnetising/pulverising/epitomising/
  jeopardising كانت ≠ US؛ صارت تُطوى (29/29).
- إجابة قصيرة عربية: مئتان واثنا عشر/مئتان وأحد عشر/مئتان
  وخمسة عشر/ثلاثمئة وخمسة/ثلاثمئة وعشرة/ثلاثمئة وعشرون/
  ثلاثمئة وخمسة وعشرون/أربعمئة وخمسون/خمسمئة وخمسة/ستمئة
  وخمسة/تسعمئة وخمسة/مئتان وخمسة/ألف وخمسة/ألف وعشرة/ألف
  وعشرون/ألفان وعشرة/ألفان وخمسة/ألف ومئتان/ألفان ومئة/
  ثلاثة آلاف وخمسة كانت خاطئة؛ صارت 212/211/215/305/310/
  320/325/450/505/605/905/205/1005/1010/1020/2010/2005/
  1200/2100/3005 بقاعدة مركبة عامة (قاعدة + و + ذيل)،
  ومئة وواحد/ألفان وأربعة وعشرون/مليون ونصف/ثلاثمئة ألف
  تبقى صحيحة. (كشف فحص أثناء التنفيذ أن استبدال احد بعد أحد
  يحوّل واحد إلى وواحد فيصير NaN؛ بُدّل الترتيب.)
- أسرار: private_key/private-key/رمز الاحتياط/رمز احتياطي
  بقيمة كانت متسربة في quality وtransport؛ صارت محجوبة في
  الاثنين، والبريء (private_key required/expired/رمز
  الاحتياط منتهي/مطلوب) محفوظ.
- مفتاح API مهم/قوية/منتهي/مطلوب كان يُحجب (حجب زائد) في
  quality وtransport؛ صار محفوظًا، ومفتاح API بقيمة (مع/بدون
  هو) يبقى محجوبًا.
- redactDeep: ‏4 حقول حساسة (politicalView/sexualOrientation/
  healthCondition/disability) نجت من التصدير ← محذوفة،
  وlatitude/longitude/location/gps/deviceName/accountId/
  deviceId/passportExpiry/bankName محفوظة بقرار سابق.
- بحث والدات/أمهات/آباء/أخوات غائبة في hybrid وstudio وwb
  ← كاملة في الثلاثة، وكتب لا تجد الكاتب.
- placeholders: ‏أضف عنوان/أضف نص/سيتم الإضافة مرّت نهائية
  (أضف عنوانا بالألف فقط كانت تُرفض) ← تُرفض في studio
  وbridge معًا، وبريئة (add title/add heading بقرار سابق،
  أضف عنوان واضح للمقال/سيتم الإضافة إلى القائمة) محفوظة.
  (كشف regression أن add title البريء قرار سابق في
  v5.187-v5.192؛ تُرك محفوظًا.)
- normalizeSource: ‏conf/config/properties/gradle/cmake/tf/
  tfvars/hcl/gql/prisma/patch/diff كانت unknown-defaulted ←
  نص مستنتج kind_inferred، والصريح يغلب، وwasm/so/dll/jar/
  apk/bin/dat/bak/tmp/zip/exe تبقى unknown بقرار سابق.
- citeLabel: ‏22 مفتاحًا (pages/slides/lines/start/end/notes/
  doc/url/link/track/cue/subtitle/frame/offset/position/
  index/quote/excerpt/publisher/isbn/doi/pmid/arxiv) فارغة
  ← مسماة، وpages:0/doi:0 فارغان.
- normalizeCause: ضغط/تردد/شك/حيرة/ارتباك/قيء/إسهال/سعال/
  زكام/afraid/pressured/hurried/hesitant/unsure/unfocused/
  busy/ill/feverish/nauseous/vomiting/diarrhea/cough/
  allergy/sloppy/procrastination/delay/late/fast/quick كلها
  knowledge ← rush. guessing/forgot/نسيت تبقى knowledge عمدًا.
- normalizeConfidence: لست متأكدا/لست واثقا/تردد كبير/حيرة
  كبيرة/quite uncertain/fairly unsure/somewhat uncertain/
  slightly confident/barely confident/hardly confident كانت
  mid ← low. maybe واحتمال كبير وsomewhat confident تبقى
  mid عمدًا.
- الإقلاع (studio+decisive): خام 299,391B ← 299,505B
  ‏(<300,000)، ومضغوط gzipSync ‏88,779B (<300,000).

## البنود (20)
1. إجابة قصيرة: centralised/finalised/customised/authorised
   ≠ US؛ تُطوى.
2. إجابة قصيرة: itemised/digitised/vandalised/internalised/
   rationalised/nationalised/privatised ≠ US؛ تُطوى.
3. إجابة قصيرة: modernised/urbanised/globalised/mechanised/
   colonised/civilised/hypnotised ≠ US؛ تُطوى.
4. إجابة قصيرة: magnetised/pulverised/epitomised/jeopardised
   ≠ US؛ تُطوى.
5. إجابة قصيرة: centralising/finalising/customising/
   authorising/specialising/categorising/legalising ≠ US؛
   تُطوى.
6. إجابة قصيرة: materialising/mobilising/sterilising/
   itemising/digitising/plagiarising/vandalising ≠ US؛ تُطوى.
7. إجابة قصيرة: marginalising/internalising/rationalising/
   nationalising/privatising/modernising/urbanising ≠ US؛
   تُطوى.
8. إجابة قصيرة: globalising/mechanising/colonising/
   civilising/hypnotising/magnetising/pulverising/
   epitomising/jeopardising ≠ US؛ تُطوى.
9. إجابة قصيرة عربية: مئتان واثنا عشر/مئتان وأحد عشر/مئتان
   وخمسة عشر/مئتان وخمسة خاطئة؛ صارت 212/211/215/205.
10. إجابة قصيرة عربية: ثلاثمئة وخمسة/عشرة/عشرون/خمسة
    وعشرون وأربعمئة وخمسون وخمسمئة/ستمئة/تسعمئة وخمسة
    خاطئة؛ صارت 305/310/320/325/450/505/605/905.
11. إجابة قصيرة عربية: ألف وخمسة/عشرة/عشرون وألفان
    وعشرة/خمسة وألف ومئتان وألفان ومئة وثلاثة آلاف وخمسة
    خاطئة؛ صارت 1005/1010/1020/2010/2005/1200/2100/3005.
12. أسرار: private_key/private-key بقيمة متسربة في quality
    وtransport؛ محجوبة، وrequired/expired بريء محفوظ.
13. أسرار: رمز الاحتياط/رمز احتياطي بقيمة متسرب في quality
    وtransport؛ محجوب، ومنتهي/مطلوب بريء محفوظ.
14. أسرار: مفتاح API مهم/قوية/منتهي/مطلوب كان يُحجب زائدًا
    في quality وtransport؛ محفوظ، والقيمة تبقى محجوبة.
15. redactDeep: ‏politicalView/sexualOrientation/
    healthCondition/disability نجت من التصدير؛ محذوفة.
16. بحث والدات/أمهات/آباء/أخوات غائبة في hybrid/studio/wb؛
    كاملة في الثلاثة.
17. placeholders: ‏أضف عنوان/أضف نص/سيتم الإضافة مرّت
    نهائية؛ تُرفض في studio وbridge، وadd title بريء بقرار
    سابق.
18. normalizeSource: ‏conf/config/properties/gradle/cmake/
    tf/tfvars/hcl/gql/prisma/patch/diff unknown-defaulted؛
    نص مستنتج.
19. citeLabel: ‏pages/slides/lines/start/end/notes/doc/url/
    link/track/cue/subtitle/frame/offset/position/index/
    quote/excerpt/publisher/isbn/doi/pmid/arxiv فارغة؛ مسماة.
20. أسباب ضغط/تردد/شك/حيرة/ارتباك/قيء/إسهال/سعال/زكام/
    afraid/pressured/hurried/hesitant/unsure/unfocused/busy/
    ill/feverish/nauseous/vomiting/diarrhea/cough/allergy/
    sloppy/procrastination/delay/late/fast/quick كانت
    knowledge؛ صارت rush، وثقة لست متأكدا/لست واثقا/تردد
    كبير/حيرة كبيرة/quite uncertain/fairly unsure/somewhat
    uncertain/slightly/barely/hardly confident كانت mid؛
    صارت low.

## التحقق
- tests/bundle-v5194.test.mjs: ‏13/13.
- regression: 698/699 في تشغيلين كاملين؛ الفشل الوحيد full backup round-trip (unfinished recording chunks تحت حمل التوازي) وينجح وحده 3/3. أول تشغيل 650/699 كان /tmp ممتلئًا بملفات متصفح الاختبارات (Internal error) + 5 placeholders كشفت قرار add title البريء فأُصلحت.
- headless: boot: app renders, bridge+zolai up, no page exceptions — ناجح، صفر أخطاء صفحة (بعد تنظيف /tmp).
- نسخة 5.194 وكسر كاش المعدلة (?v=5.194 في index للوحدات
  الست، وservice-worker apex-27-v5.194).
- لا commit/push (بأمر الدورة).
