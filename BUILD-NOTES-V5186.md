# APEX v5.186 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.186 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(favourite/flavour/-ise/-isation/-rrhoea/tyre/kerb/storey)، أعداد
عربية (ملياران/ثلاث مئة…تسع مئة/مئتا ألف/ثلاثمئة ألف/ألف وواحد)،
أسرار auth code وjwt secret وprivate token وproduct/network/serial/
cd key وtemporary/app/master password وone time password ورمز
المرور، بريء رمز الاسترداد قصير والرقم السري مكون، جموع أضلع/أقفاص/
أحواض/أجساد/أرواح/أنفس/أكبد/أطحال/أرؤس ومثنى ضلعان/غدتان/خليتان…،
placeholders ‏insert text/title وenter name وto be specified وأدخل
النص وعنوان/اسم هنا وقيد التحديث، أنواع jxl/emf/dwg/step/usdz،
إحالة row/column/word/file/document/version/citation/source/
attachment/supplement، أسباب spelling/typo/grammar/sign error
وanxiety/fatigue/إرهاق/صداع، وثقة really confident/quite certain
وnot very confident، وكيانات &Mu;/&mu; و&lArr; التي فقدت حالتها.
لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(favouritex/discus لا تساوي، ثلاث مئة لا تساوي أربع مئة، أضلع لا
تجد الكبد)، وألا يُحجب البريء (auth code length/product key
policy/رمز الاسترداد قصير/رمز المرور قصير/الرقم السري مكون من أربعة
أرقام/كلمة المرور قصيرة/not specified in the study/sample answer
key/غير محدد السبب)، وألا تُرفض placeholders بريئة محتملة (add
title/your name/click here/غير محدد/not specified/sample answer
استُبعدت عمدًا)، وألا تُعامل minute/second كدقيقة/ثانية (تصميم
مقصود: طابع زمني «عند») ولا audio كصوت (مقطع صوتي مقصودة)، وألا
تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا، وأن يبقى النوع الصريح
للمصدر غالبًا، وأن تبقى الكيانات الصغيرة صغيرة (&mu; تبقى μ و&larr;
تبقى ←)، وأن يُحدّث توقّع قديم في bundle-v5179 كان يثبّت الخطأ
‏(µ) إلى μ. نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية: جولة أولى 42/59 وجولة ثانية 31/126 ←
  ‏59/59 و125/126 (المتبقي argueing صيغة نادرة، arguing هي
  القياسية في البريطانية أيضًا).
- إجابة قصيرة عربية 14 صيغة (ملياران/ثلاث مئة…/مئتا ألف/ثلاثمئة
  ألف/ألف وواحد): 0/14 ← 14/14 (+مليار/ثلاثمئة/ألف محفوظة).
- أسرار 12 صيغة: quality ‏0/12 وtransport ‏6/12 ← 12/12 في
  الاثنين؛ والبريء محفوظ بما فيه رمز الاسترداد قصير والرقم السري
  مكون اللذان كانا يُحجبان في الاثنين قبل الدورة.
- بحث جموع/مثنى 32 زوجًا: hybrid ‏14/32 وstudio ‏6/32 وwb ‏7/32
  ‏(+أضلع غائبة في studio/wb) ← 32/32 في الثلاثة، وأضلع لا تجد الكبد.
- placeholders ‏15 صيغة: 0/15 ← 15/15 في studio وbridge، والبريء
  محفوظ.
- normalizeSource: ‏jxl/emf/wmf/ora/kra/xcf/cdr/skp/dwg/dxf/step/
  stp/iges/igs/usd/usdz/max/c4d/nifti/mrc/jp2/j2k/jpf/jpx/jpm/mj2/
  apng/flif/bpg/pcx/sgi/sun/ras/xwd/cin/dpx/fits/fit/fts كانت
  unknown-defaulted ‏(9/48) ← kind_inferred صورة 48/48، والصريح يغلب.
- citeLabel: ‏row/column/word/file/document/version/citation/
  source/attachment/supplement فارغة (0/10) ← 10/10.
- normalizeCause: ‏spelling/typo/grammar/sign error وanxiety/
  fatigue/sleepy وإرهاق/تعب/نعاس/جوع/صداع كلها knowledge ← rush.
- normalizeConfidence: ‏really/super/highly/strongly confident
  وquite/very/almost/nearly certain وواثق للغاية كلها mid ← high،
  وnot very confident/a bit unsure/somewhat unsure/غير واثق إطلاقا
  ‏← low.
- كيانات: &Mu; و&mu; كانتا تُفكّان µ (علامة الميكرو) ← Μ وμ،
  و&lArr;/&uArr;/&rArr;/&dArr;/&hArr; فُكّت أسهمًا مفردة ← مزدوجة،
  والصغيرة تبقى صغيرة. توقّع قديم في bundle-v5179 كان يثبّت الخطأ
  ‏(µ) وحُدّث إلى μ.
- الإقلاع (studio+decisive): خام 299,322B ← 299,165B
  ‏(<300,000)، ومضغوط gzip ‏87,572B ← 87,547B (قُلّمت تعليقات
  تاريخية طويلة في الوحدتين؛ التاريخ في BUILD-NOTES/git).

## البنود (20)
1. إجابة قصيرة: favourite/flavour/humour/armour/harbour/endeavour/
   clamour/glamour ≠ US؛ تُطوى.
2. إجابة قصيرة: calibre/lustre/sombre/spectre/tyre/kerb/storey/
   pyjamas/draught/disc ≠ US؛ تُطوى.
3. إجابة قصيرة: prioritise/summarise/memorise/emphasise/criticise/
   apologise/characterise/stabilise/normalise/standardise/
   centralise/generalise/localise/finalise/visualise/symbolise/
   sympathise/customise/optimise/randomise/synchronise/authorise/
   immunise/sterilise/vaporise/pressurise ≠ US؛ تُطوى.
4. إجابة قصيرة: organisation/hospitalisation/specialisation/
   utilisation/prioritisation/summarisation وparalyse/catalyse/
   dialyse/hydrolyse/analyse وpretence ≠ US؛ تُطوى.
5. إجابة قصيرة: pyorrhoea/galactorrhoea/rhinorrhoea/otorrhoea/
   steatorrhoea/leucorrhoea/seborrhoea/menorrhoea/
   oligomenorrhoea/polymenorrhoea/hypermenorrhoea/
   hypomenorrhoea/metrorrhoea/bronchorrhoea/sialorrhoea/
   dacryorrhoea/haemoperitoneum ≠ US؛ تُطوى.
6. إجابة قصيرة: neighbourhood/favourable/colourful/rigour/vigour/
   savour/valour/splendour/smoulder/waggon/syphon/yoghurt/
   moustache/cosy/likeable/sizeable/unshakeable/acknowledgement/
   whisky/doughnut/axe/sulphite/sulphide/sulphonamide/
   oesophageal/haematocrit/haemorrhoid/haemostatic/
   leucocytosis/leucotriene/oestradiol/oestriol ≠ US؛ تُطوى.
7. إجابة قصيرة: ملياران/ثلاث مئة…تسع مئة ≠ 2000000000/300…900؛
   تُحسب (ملياران قبل مليار حتى لا تُقطع).
8. إجابة قصيرة: مئتا/مائتا ألف وثلاثمئة/ثلاث مئة ألف وألف وواحد
   ‏≠ 200000/300000/1001؛ تُحسب.
9. redactSecrets: ‏auth code/jwt secret/private token/one time
   password/temporary/app/master password/network/product/serial/
   cd key ورمز المرور تسرّبت.
10. transport redact: ‏auth code/network/product/serial/cd key
    ورمز المرور تسرّبت؛ تُحجب.
11. بريء محجوب: رمز الاسترداد قصير/جديد والرقم السري مكون من أربعة
    أرقام كانا يُحجبان في quality وtransport؛ يبقيان مقروءين.
12. بحث hybrid/studio/wb: أضلع/أقفاص/أحواض/أجساد/أرواح/أنفس/
    أكبد/أطحال/أرؤس غائبة جزئيًا؛ كاملة في الثلاثة.
13. بحث hybrid/studio/wb: مثنى ضلعان/شريانان/وريدان/عصبان/غدتان/
    خليتان/نسيجان/عظمان/صمامان/قصبتان/حويصلتان/كبيبتان وصيغ
    ‏«ين» غائبة جزئيًا؛ كاملة في الثلاثة.
14. placeholders: ‏insert text/title وenter name وtype your answer
    وto be specified وأدخل النص وعنوان/اسم هنا وسيتم تحديثه/تحديثها
    وقيد التحديث ولم يحدد بعد ويحدد لاحقا وصورة توضيحية هنا ونموذج
    إجابة هنا مرّت نهائية في studio وbridge؛ تُرفض، والبريء محفوظ.
15. normalizeSource: ‏jxl/emf/wmf/ora/kra/xcf/cdr/skp/dwg/dxf/
    step/stp/iges/igs/usd/usdz/max/c4d/nifti/mrc/jp2/j2k/jpf/jpx/
    jpm/mj2/apng/flif/bpg/pcx/sgi/sun/ras/xwd/cin/dpx/fits/fit/fts
    كانت unknown-defaulted؛ صارت kind_inferred صورة، والصريح يغلب.
16. citeLabel: ‏row/column/word/file/document/version/citation/
    source/attachment/supplement فارغة؛ تُسمّى صف/عمود/كلمة/ملف/
    مستند/إصدار/استشهاد/مصدر/مرفق/ملحق.
17. normalizeCause: ‏spelling error/spelling/typo/grammar error/
    punctuation/sign error/negative sign/transposed digits/copied
    wrong/transcription error ونسخ خاطئ/إشارة سالبة/خطأ إملائي/
    خطأ نحوي كلها knowledge؛ صارت rush.
18. normalizeCause: ‏anxiety/fatigue/sleepy وإرهاق/تعب/نعاس/جوع/
    صداع كلها knowledge؛ صارت rush.
19. normalizeConfidence: ‏really/super/highly/strongly confident
    وquite/very/almost/nearly certain وواثق للغاية كلها mid؛ صارت
    high. وnot very confident/a bit unsure/somewhat unsure/غير واثق
    إطلاقا صارت low.
20. stripHtml: ‏&Mu;/&mu; فُكّتا µ و&lArr;/&uArr;/&rArr;/&dArr;/
    &hArr; فُكّت أسهمًا مفردة؛ فُكّت بحالتها. + نسخة/كاش 5.186
    وتقليم تعليقات إقلاع تاريخية.

## النسخة
5.186 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.186)؛ روابط
?v=5.186 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت
‏(بما فيها الصيغ المهربة 5\.185 في regex).
الإقلاع (studio+decisive) خام 299,165B ومضغوط 87,547B،
كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5186.test.mjs: ‏10 اختبارات: 10/10.
- Regression كامل: 606 اختبارات؛ 605 ناجحة وإخفاق واحد
  ‏(backup-full) نجح منفردًا 3/3 — إخفاق توازٍ معروف من دورات
  سابقة؛ نُظّفت البروفايلات من /tmp. لا إخفاقات متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL
  ‏(dir=rtl, lang=ar، تنقّل 5، bridge+zolai+studio+decisive) بصفر
  أخطاء كونسول وصفر استثناءات وصفر أخطاء Log/CSP. نُظّفت بروفايلات
  Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
