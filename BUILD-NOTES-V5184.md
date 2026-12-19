# APEX v5.184 — twenty-four-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.184 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(neighbour/labour/theatre/sulphate/minimise/counselling)، أعداد
عربية (ستمئة…تسعمئة/ألف وخمسمئة/مئة وواحد/اثنتا عشرة)، اتجاه
‏(في نفس الجانب/في الجانب المقابل/أوسط)، وحدات (مليغرام/ديسيلتر/
سنتيلتر/هرتز/باسكال/سعرة)، أسرار consumer/api/app secret وgpg/
client key وdb password وid/csrf token وconfirmation/access code
وpasscode ومفتاح التشفير، جموع (أشواك/أنياب/جماجم/أيدي/مرافق…)،
placeholders ‏content to follow/جدول هنا/dummy content، أنواع
avro/fastq/qmd/toml/dicom، إحالة جلسة/محاضرة/مخطط/كتاب وصفحة
iv/A1، أسباب/ثقة مكتوبة، كيانات &upsih;/&ETH;/&iacute;، ووقت
مستحيل في ymdOf. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(ستمئة لا تساوي سبعمئة، labourer لا تساوي labor، جماجم لا تجد
الكبد)، وألا يُحجب البريء (api secret management/app secret
rotation/csrf token protection/gpg key format/مفتاح التشفير مهم/
pending diagnosis/table of contents/صورة القلب تبقى مقروءة)،
وألا تُعامل swift code كسرّ ولا zip كنص ولا قيد المراجعة/
نسخة تجريبية كplaceholder، وألا تتجاوز وحدتا الإقلاع 300KB خامًا
ومضغوطًا، وأن يبقى النوع الصريح للمصدر غالبًا، وألا يبتلع تعليقٌ
كودًا في نفس السطر. ألسنة استُبعدت من الجموع عمدًا: جذعها سنه
يتصادم مع سنة (عام) فكانت ستجد اللسان خطأً. نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية 20 صيغة: 0/20 ← 20/20.
- إجابة قصيرة عربية 10 صيغ (ستمئة…اثنتا عشرة): 2/10 ← 10/10
  ‏(+إحدى عشرة/ألف ومئة: 12/12).
- اتجاه/وحدات 11 صيغة: 0/11 ← 11/11 ‏(+سعرة حرارية/غرام/لتر: 14/14).
- أسرار 14 صيغة: quality ‏0/14 وtransport ‏9/14 ← 14/14 في
  الاثنين؛ والبريء محفوظ (بما فيه api secret management الذي
  كان transport يحجبه قبل الدورة).
- بحث 29 زوجًا (منها ألسنة المستبعدة): hybrid ‏8/29 وstudio
  ‏0/29 وwb ‏1/29 ← 28/28 في الثلاثة، وجماجم لا تجد الكبد.
- placeholders ‏content to follow/جدول هنا…: ‏0/40 ← 40/40 في
  studio وbridge، والبريء محفوظ.
- normalizeSource: ‏avro/fastq/qmd/toml/sqlite3/dicom/hdf5/bam/
  org/fig/vsdx/cba كانت unknown-defaulted ← kind_inferred
  بأنواعها (zip متروك عمدًا).
- citeLabel: جلسة/محاضرة/مخطط/رسم بياني/رسم توضيحي/إجابة/خيار/
  ملاحظة/كتاب/مؤلف وصفحة iv/A1 وشريحة A1: ‏0/13 ← 13/13.
- ymdOf: وقت مستحيل '2026-02-28T25:00:00' و'10:60' و'10:00:60'
  و' 25:00' كان يعيد التاريخ ← ''، والصحيح يبقى.
- كيانات 12: ‏0/12 ← 12/12 ‏(&upsih;/&ETH;/&eth;/&iacute;…).
- الإقلاع (studio+decisive): خام 299,359B ← 298,891B
  ‏(<300,000)، ومضغوط gzip ‏88,391B ← 88,620B (قُلّمت كتل
  تعليقات تاريخية في studio؛ التاريخ في BUILD-NOTES/git).

## البنود (24)
1. إجابة قصيرة: neighbour/labour/theatre ≠ US؛ تُطوى.
2. إجابة قصيرة: sulphate/minimise/maximise/counselling/
   travelling ≠ US؛ تُطوى.
3. إجابة قصيرة: practise/licence/offence/sceptic/mould/plough/
   enrol/fulfil/skilful/artefact/ageing/judgement ≠ US؛ تُطوى.
4. إجابة قصيرة: ستمئة/سبعمئة/ثمانمئة/تسعمئة ≠ 600/700/800/900؛
   تُحسب.
5. إجابة قصيرة: ألف وخمسمئة/مئة وواحد/مئة وعشرة/اثنتا عشرة/
   إحدى عشرة ≠ 1500/101/110/12/11؛ تُحسب.
6. إجابة قصيرة: في نفس الجانب/في الجانب المقابل/أوسط ≠
   ipsilateral/contralateral/middle؛ تُطوى.
7. إجابة قصيرة: مليغرام/ديسيلتر/سنتيلتر ≠ mg/dl/cl؛ تُطوى قبل
   غرام/لتر حتى لا تُقطع.
8. إجابة قصيرة: هرتز/كيلوهرتز/باسكال/كيلوباسكال/سعرة ≠ hz/khz/
   pa/kpa/cal؛ تُطوى (سعرة حرارية تبقى kcal).
9. redactSecrets: ‏consumer/signing/api/app secret تسرّبت.
10. redactSecrets: ‏gpg/client key وdb password وid/csrf/xsrf
    token تسرّبت.
11. redactSecrets: ‏confirmation/access code وpasscode عارٍ
    ومفتاح التشفير تسرّبت.
12. transport redact: ‏gpg/client key وconfirmation/access code
    ومفتاح التشفير تسرّبت؛ تُحجب.
13. transport redact: ‏api secret management وapp secret rotation
    وcsrf token protection كانت تُحجب خطأً؛ تبقى مقروءة.
14. بحث hybrid: أشواك/أنياب/أضراس/قواطع/أشعار/أظلاف/حوافر/
    مخالب/مناقير/قشور/زعانف/خياشيم/أيدي/أرجل/أفخاذ/كعوب/أكف/
    مرافق/إبطان/آباط/أحبال/جماجم/فكوك/وجنات/مناخر/رئات/قضبان/
    مهابل غائبة جزئيًا؛ ضمن 8/29 ← كاملة (28/28 بلا ألسنة).
15. بحث studio: نفسها؛ 0/29 ← كاملة.
16. بحث wb: نفسها؛ 1/29 ← كاملة.
17. placeholders: ‏content/details to follow وmore to come وwill
    be added/updated soon وsection/page incomplete وto be
    confirmed/decided/reviewed وpending/awaiting review/approval
    وimage/figure/diagram missing وchart/table/diagram/graph/
    video/audio/link here وdummy/sample content وexample/test
    text وصورة مفقودة/الشكل مفقود/جدول/رسم/مخطط/فيديو/رابط هنا/
    بانتظار المراجعة/الاعتماد/محتوى/قسم/صفحة ناقص مرّت نهائية في
    studio؛ تُرفض، والبريء محفوظ.
18. placeholders: نفسها في bridge validateGeminiOutput؛ تُرفض.
19. normalizeSource: ‏avro/fastq/qmd/toml/sqlite3/hdf5/bam/org
    كانت unknown-defaulted؛ صارت kind_inferred نصًا، وdicom/fig/
    vsdx/cba صورة، والصريح يغلب.
20. citeLabel: جلسة/محاضرة/مخطط/رسم بياني/رسم توضيحي/إجابة/
    خيار/ملاحظة/كتاب/مؤلف فارغة وصفحة iv/A1 وشريحة A1 فارغة؛
    تُسمّى كلها، وملحق B محفوظ.
21. normalizeCause: ‏misread stem/options وdid not read stem
    وdistractor/tricky wording/negation/except missed وenglish
    difficulty/صعوبة الإنجليزية كلها knowledge؛ صارت
    interpretation. وread too fast/rushed/in a hurry/silly/
    careless/math error وcalculation mistake وتسرعت/قرأت بسرعة
    صارت rush، وconfused two concepts صارت understanding.
22. normalizeConfidence: ‏extremely confident/totally sure/
    absolutely confident/100 percent sure كلها mid؛ صارت high.
    وvery uncertain/no confidence at all/zero percent/لا أعرف
    إطلاقا صارت low.
23. stripHtml: ‏&upsih;/&ETH;/&eth;/&iacute;/&iuml;/&oacute;/
    &otilde;/&uacute;/&macr;/&acute;/&cedil;/&sup1; بقيت مشفرة؛
    فُكّت بحالتها.
24. ymdOf: وقت مستحيل مع تاريخ صحيح اختُلق تاريخًا؛ صار '' مع
    بقاء الصحيح. ونسخة/كاش 5.184.

## النسخة
5.184 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.184)؛ روابط
?v=5.184 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت
‏(بما فيها الصيغ المهربة 5\.183 في regex).
الإقلاع (studio+decisive) خام 298,891B ومضغوط 88,620B،
كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5184.test.mjs: ‏11 اختبارًا: 11/11.
- Regression كامل: 586 اختبارًا؛ 585 ناجحة وإخفاق واحد
  ‏(backup-full) نجح منفردًا 3/3 — إخفاق توازٍ معروف من دورات
  سابقة؛ نُظّفت البروفايلات من /tmp. لا إخفاقات متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL
  ‏(dir=rtl, lang=ar) بصفر أخطاء كونسول وصفر CSP؛ خطأ Log واحد
  ‏«unknown error fetching the script» ظهر بنفسه في شجرة v5.183
  ‏(أثر harness لجلب سكربت SW، لا من هذه الدورة). نُظّفت
  بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
