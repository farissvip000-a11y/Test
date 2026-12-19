# APEX v5.185 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.185 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(organised/honour/travelled/cheque/catalogue)، أعداد عربية مؤنثة
‏(ثلاث عشرة…تسع عشرة/مليار/مليونان)، أسرار license key وactivation
code وverification/reset token وreset code، بريء رمز التحقق قصير،
جموع بديلة (أذرع/أشرطة/أياد/أعين/أذيال/أجفان/أنوية/أشفار/أصداغ/
أكواع/أرساغ/أكواحل/أوراك)، placeholders ‏details pending/الاسم
هنا/write here، أنواع xd/blend/fbx/raw/dng/ktx2، إحالة topic/
verse/step/phase/stage/level/grade وصفحة A-1 وجزء II وفصل 3A
ووحدة IV ووحدة تعليمية A، أسباب unit/decimal error وconfidence
‏extremely sure/no clue، وكيانات &Tau;/&OElig; التي فقدت حالتها.
لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(organisedx/checker لا تساوي، خمس عشرة لا تساوي ست عشرة، أذرع لا
تجد الكبد)، وألا يُحجب البريء (license key policy/activation code
length/reset code length/رمز التحقق قصير/قيد المراجعة/pending
diagnosis/table of contents/under review by doctor)، وألا تُعامل
‏programme كـprogram (مستبعدة عمدًا لاختلاف المعنى)، وألا تُضاف
ألسن/ألسنة للجموع (جذعها يصادم السن/سنة)، وألا تتجاوز وحدتا
الإقلاع 300KB خامًا ومضغوطًا، وأن يبقى النوع الصريح للمصدر غالبًا،
وألا يبتلع تعليقٌ كودًا في نفس السطر (وقع فعلًا في مئة ألف وterm
أثناء الدورة، كشفه regression وأُصلح)، وأن تبقى الكيانات الصغيرة
صغيرة (&tau; تبقى τ). نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية 21 صيغة: 0/21 ← 21/21.
- إجابة قصيرة عربية 9 صيغ (ثلاث عشرة…مليونان): 0/9 ← 9/9
  ‏(+مليون محفوظة: 10/10).
- أسرار 5 صيغ: quality ‏0/5 وtransport ‏2/5 ← 5/5 في الاثنين؛
  والبريء محفوظ بما فيه رمز التحقق قصير/جديد الذي كان يُحجب في
  الاثنين قبل الدورة.
- بحث 13 زوجًا: hybrid ‏2/13 وstudio ‏0/13 وwb ‏0/13 ← 13/13 في
  الثلاثة، وأذرع لا تجد الكبد.
- placeholders ‏details pending/الاسم هنا…: ‏0/25 ← 25/25 في
  studio وbridge، والبريء محفوظ (قيد المراجعة مستبعدة لأنها بريئة
  في اختبارات سابقة).
- normalizeSource: ‏xd/blend/fbx/dae/3ds/hdr/exr/raw/cr2/nef/dng/
  tga/ppm/pgm/pbm/pnm/xbm/xpm/dds/ktx/ktx2 كانت unknown-defaulted
  ← kind_inferred صورة، والصريح يغلب.
- citeLabel: ‏topic/verse/step/phase/stage/level/grade وصفحة A-1
  وجزء II وفصل 3A ووحدة IV ووحدة تعليمية A: ‏0/12 ← 12/12.
- normalizeCause: ‏unit error/decimal error/miscalculation/
  conversion error/حساب خاطئ كلها knowledge ← rush.
- normalizeConfidence: ‏extremely sure/totally confident/
  completely confident/absolutely certain/100% confident كلها mid
  ← high، وno clue/لا أدري/very doubtful ← low.
- كيانات 12: ‏&Tau;/&Rho;/&Nu;/&Kappa;/&Iota;/&Eta;/&Zeta;/
  &Epsilon;/&Chi;/&OElig;/&Scaron;/&Yuml; كانت تُفكّ بحالة صغيرة
  خاطئة ← بحالتها الصحيحة، والصغيرة تبقى صغيرة. توقّع قديم في
  bundle-v5182 كان يثبّت الخطأ (ÿ) وحُدّث إلى Ÿ.
- الإقلاع (studio+decisive): خام 298,891B ← 299,322B
  ‏(<300,000)، ومضغوط gzip ‏88,620B ← 87,572B (قُلّمت تعليقات
  تاريخية في studio؛ التاريخ في BUILD-NOTES/git).

## البنود (20)
1. إجابة قصيرة: organised/recognised/hospitalised/specialised/
   utilised/analysed/paralysed/centred ≠ US؛ تُطوى.
2. إجابة قصيرة: honour/vapour/rumour/laboured/travelled/modelled/
   labelled/cancelled/fuelled ≠ US؛ تُطوى.
3. إجابة قصيرة: cheque/catalogue/dialogue/analogue ≠ US؛ تُطوى
   ‏(programme مستبعدة لاختلاف المعنى).
4. إجابة قصيرة: ثلاث عشرة…تسع عشرة ≠ 13…19؛ تُحسب.
5. إجابة قصيرة: مليار/مليونان ≠ 1000000000/2000000؛ تُحسب قبل
   مليون حتى لا تُقطع.
6. redactSecrets: ‏license key/activation code/verification token/
   reset token/reset code تسرّبت.
7. transport redact: ‏license key/activation code/reset code
   تسرّبت؛ تُحجب.
8. بريء محجوب: رمز التحقق قصير/جديد كان يُحجب في quality وtransport؛
   يبقى مقروءًا.
9. بحث hybrid: أذرع/أشرطة/أياد/أعين/أذيال/أجفان/أنوية/أشفار/
   أصداغ/أكواع/أرساغ/أكواحل/أوراك غائبة جزئيًا؛ كاملة.
10. بحث studio: نفسها؛ 0/13 ← كاملة.
11. بحث wb: نفسها؛ 0/13 ← كاملة.
12. placeholders: ‏details/information pending وto be inserted و
    insert content وadd content here وwrite/type here وenter text
    here وanswer/name/date/title/description/summary here وضع النص
    هنا والاسم/التاريخ/العنوان/ملخص/وصف هنا وإجابتك هنا وأضف
    المحتوى وسيتم الإعلان لاحقا ولم يتوفر بعد مرّت نهائية في
    studio؛ تُرفض، والبريء محفوظ.
13. placeholders: نفسها في bridge validateGeminiOutput؛ تُرفض.
14. normalizeSource: ‏xd/blend/fbx/dae/3ds/hdr/exr/raw/cr2/nef/
    dng/tga/ppm/pgm/pbm/pnm/xbm/xpm/dds/ktx/ktx2 كانت
    unknown-defaulted؛ صارت kind_inferred صورة، والصريح يغلب.
15. citeLabel: ‏topic/verse/step/phase/stage/level/grade فارغة؛
    تُسمّى موضوع/آية/خطوة/طور/مرحلة/مستوى/صف.
16. citeLabel: صفحة A-1 وجزء II وفصل 3A ووحدة IV ووحدة تعليمية A
    فارغة؛ تُسمّى كلها.
17. normalizeCause: ‏unit/decimal/conversion error وmiscalculation
    وحساب خاطئ كلها knowledge؛ صارت rush.
18. normalizeConfidence: ‏extremely sure/totally/completely
    confident/absolutely certain/100% confident كلها mid؛ صارت
    high. وno clue/لا أدري/very doubtful صارت low.
19. stripHtml: ‏&Tau;/&Rho;/&Nu;/&Kappa;/&Iota;/&Eta;/&Zeta;/
    &Epsilon;/&Chi;/&OElig;/&Scaron;/&Yuml; فُكّت بحالة صغيرة
    خاطئة؛ فُكّت بحالتها.
20. نسخة/كاش 5.185 وتقليم تعليقات إقلاع تاريخية في studio.

## النسخة
5.185 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.185)؛ روابط
?v=5.185 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت
‏(بما فيها الصيغ المهربة 5\.184 في regex).
الإقلاع (studio+decisive) خام 299,322B ومضغوط 87,572B،
كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5185.test.mjs: ‏10 اختبارات: 10/10.
- Regression كامل: 596 اختبارًا؛ 595 ناجحة وإخفاق واحد
  ‏(backup-full) نجح منفردًا 2/2 وفي HEAD — إخفاق توازٍ معروف من
  دورات سابقة؛ نُظّفت البروفايلات من /tmp. لا إخفاقات متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL
  ‏(dir=rtl, lang=ar، تنقّل 5، bridge+zolai) بصفر أخطاء كونسول
  وصفر أخطاء Log/CSP. نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
