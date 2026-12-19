# APEX v5.172 — twenty-three-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.172 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات حدّية + قياسات): إحالات مخترعة، حقول أسرار، مختبر بيانات،
طوابع تفريغ، تدقيق ثقة، ضعف امتحانات، occlusion، مقدّم شرائح، تصحيح
وتحليل بنود، إعدادات، FSRS، مخطط/ترحيل مهام، WER، استوديو، جسر،
نقل. لا صور لفارس، لا commit/push في هذه الدورة.
النائب (مراجعة مستقلة): وافق بشرط ألا تتغير مخرجات wordErrorRate على
البيانات العادية (تطابق حرفي مع v5.171 على 300 تجربة عشوائية + حالة
كبيرة)، وألا تُرفض إحالة حقيقية أو بطاقة/سؤال صحيح، وألا تُحذف حقول
بريئة شبيهة بالأسرار (tokenCount/secretary)، وأن تبقى معرفات safeId
النظيفة والترقيمية كما هي. نُفّذت الشروط ومختبَرة أدناه.

## القياسات (قبل/بعد)
- wordErrorRate على تفريغ محاضرة 6000 كلمة بـ12 استبدالًا متفرقًا:
  ‏~466–619ms (مصفوفة كاملة 6001×6001 مصفوفات) ← ‏~13–20ms (قصّ
  بادئة/لاحقة مشتركة + DP مُحزّم Ukkonen يتسع عند الحاجة، ومسار
  مسطّح Uint32Array للحزم الواسعة). العدّات مطابقة حرفيًا لـv5.171
  على 300 تجربة عشوائية وحالة 1500 كلمة كلها مختلفة؛ الحالة
  العدائية كلها-مختلفة 6000 كلمة ~396ms (مماثلة للقديم، بلا انفجار
  ذاكرة المصفوفات).

## البنود (23)
1. validateCitation: مصدر '__proto__'/'constructor' المخترع مرّ
   valid:true (بحث موروث في registryMaps)؛ خرائط بلا بروتوتايب،
   وpage:true لم يعد يطابق صفحة 1.
2. أسرار camelCase: mailboxToken/githubToken/apiToken نجت من
   redactDeep وstripOpenSecrets إلى التصدير؛ لاحقة token/secret
   تُحذف وtokenCount/secretary تبقى، ومفتاح '__proto__' في
   redactDeep صار بيانات لا بروتوتايب.
3. dataLab: ‏1,200 انقسم [1,200]، ووقت 12:30 صار قيمتين، ومدى
   5-10 صار [5,-10] قلب الاتجاه، وتاريخ 19-12-2026 ثلاث قيم؛
   والسالب في قائمة (-5 -2) محفوظ.
4. parseTimestamp/parseTranscript: محاضرة 75 دقيقة بصيغة MM:SS
   ('75:30') رُفضت كلها كأخطاء (الدقائق محصورة <60)؛ الآن تُقبل
   و'99:99' و'1:75:30' تبقى مرفوضة.
5. retimeTranscript: مقطع null رمى TypeError وstartSec:true صار
   ثانية واحدة؛ الآن يُصفَّر بأمانة.
6. trustAudit: ‏lastExportAt بصيغة ISO جعل العمر null فذُكّر
   بتصدير جديد كذبًا؛ عمر حقيقي عبر timeMs وusage/quota junk
   (true/Infinity) صُفّرت.
7. examWeakness: طابع ISO جعل الفرز وlastTs ‏NaN، وإجابة true
   عُدّت خطأً مُجابًا، وlimit:true قصّ إلى 1.
8. normalizeRect: ‏x:true قفز القناع للحافة البعيدة (0.98) و
   w:Infinity صار عرضًا كاملًا؛ أرقام حقيقية/سلاسل رقمية (عربية
   أيضًا) فقط.
9. مقدّم الشرائح: delta:true تقدّم شريحة وcurrent:true فتح على
   الثانية وformatTimestamp(true)='00:01'.
10. scoreExam: سؤال id='constructor' قرأ العضو الموروث كإجابة
    الطالب (دالة في detail.answer)؛ hasOwnProperty.
11. itemAnalysis: صف detail ‏null رمى، وpoints:5/NaN سمّم pValue
    (>1/NaN)، وsnapshot غير مصفوفة رمى؛ قصّ 0..1 وتصفية صفوف.
12. أسئلة: correct:'صح' صُحّح لكن التحقق رفض الاستيراد، و
    correct:[true] تحقّق كفهرس 1 بينما التصحيح رفضه، ونوع
    'SHORT' الكبير صُحّح null، وجرعة '0.5 mg' طابقت '0 5 mg'
    (النقطة العشرية ذابت)؛ كلها أُصلحت باتساق.
13. sanitizeSettings: ‏leadMin:0 مستحيل (|| 10)، وreviewAt
    '25:99' مرّ، وأهداف بأرقام عربية ('١٢٠') وtextScale '1.15'
    أُعيدت للافتراضي، وtrue قُصّ للحد الأدنى.
14. fsrsIntervalLabel: ‏now بصيغة ISO أعطى وسم 'NaNy'.
15. مخطط/مهام: duration:true اخترع حدث دقيقة و'٦٠' سقط من
    التعارضات، ومهمة status:'منجز' بُعثت كمتأخرة، وcarryCount
    'x' صار 'x1' وtrue صار 2.
16. أداء wordErrorRate: انظر القياسات (~0.5s ← ~15ms واقعيًا).
17. timingStats: ‏start:'' عُدّ صفرًا وstart بأرقام عربية سقط.
18. استوديو: kind '__proto__'/'constructor' صار كائنًا/دالة في
    المخرجات (normalizeSource/linkProposal/buildStudioOutput/
    validateStudioOutput)، وعنصر null في validateStudioOutput
    رمى، وpage:'٧' سقط لموضع التسلسل وpage:true صار p.1 و
    formatTime(true)='0:01' وmaxChars/maxItems/limit ‏true
    قصّت لحدّها الأدنى.
19. deckVarietyAudit: تخطيط 'constructor' عُدّ دالة+1 و
    '__proto__' اختفى من distinctLayouts.
20. جسر: وسائط kind '__proto__' قُبلت بعنوان '[object Object]'
    و'constructor' بعنوان نص الدالة، وwant/block/want-labels
    موروثة قُبلت، وخطة بتاريخ 2026-02-30 المستحيل مرّت.
21. جسر: canTaskTransition('__proto__') رمى، ومفتاح dedupe
    'constructor'/'__proto__' كان مشغولًا دائمًا فلم يعمل
    الإجراء أبدًا، وshapeSnapshot(null) رمى، وfmtDuration(true).
22. نقل: safeId عربي خالص ('قلب'/'رئة') انهار إلى '' نفسه رغم
    تعليق v5.167 (فرع البصمة اشترط قاعدة غير فارغة) فتصادمت
    الردود؛ الآن بصمة مميزة والترقيم وحده يبقى ''، و
    planFileChunks(true,true) صار جزء بايت واحد.
23. نسخة/كاش: 5.172 في APP_VERSION وApexDecisive.VERSION وSW
    (apex-27-v5.172) وهوية bridge/policy وبوابة زولاي وtransport
    version، وروابط ?v=5.172 للوحدات الخمس المعدّلة كلها؛
    الثقيلة غير المعدّلة بقيت (pdfjs 5.163، wb-anatomy 5.164،
    audio 5.162).

## النسخة
5.172 في كل المواضع أعلاه؛ تأكيدات النسخة/الكاش القديمة في الاختبارات
حُدّثت (بما فيها صيغ regex المهربّة 5\\.171).

## الاختبارات
- tests/bundle-v5172.test.mjs: ‏23 اختبارًا: 23/23.
- Regression كامل (كل tests/*.test.mjs): ‏425/425 (386 غير متصفح +
  39 متصفح في 12 ملفًا شُغّلت متسلسلة).
- فحص headless (load-current، بلا صور): أقلع RTL بصفر أخطاء كونسول.
  نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
