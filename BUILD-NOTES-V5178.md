# APEX v5.178 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.178 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): وحدات عربية/درجة/روماني/ترتيبي في
الإجابة القصيرة، أسرار «api key/verification code/session/cookie/
pass/كلمة سر/رمز الدخول»، جمع تكسير فحوصات/تحاليل/كسور/جروح/حروق/
بكتيريا/أورام/مناعة، placeholders ‏[your name]/[الاسم]/{0}/%1$s/[date]،
أنواع avif/dcm/nii/wmv/flv، ألوان مسماة موسعة، أسباب/ثقة مكتوبة،
طوابع بوحدات عربية/1.5m/t=90، إحالة فصل/قسم/وقت، كيانات HTML
و&Delta; بحرف كبير. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
(37°F لا تساوي 37°C، private key cryptography وpass the exam
والرمز الجيني وtoken count تبقى مقروءة، [heart]/banana/99:99 تبقى
كما هي)، وألا تتجاوز وحدتا الإقلاع 300KB (ضُغطت تعليقات قديمة في
studio/decisive؛ تاريخها في git وملاحظات البناء)، وأن يبقى النوع
الصريح للمصدر غالبًا. نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- بحث 51 زوجًا (عظام/عضلات/فحوصات/تحاليل/كسور/جروح/حروق/بكتيريا/
  أورام/مناعة…): hybrid ‏45/51 وstudio ‏42/51 وwb ‏42/51 ← 51/51 في
  الثلاثة.
- إجابة قصيرة (٥ ملغ/٥ مل/37 degrees/٣٧ درجة/minus 5/+5/type II/
  stage III/1st/غلط/increased): ‏0/11 ← 11/11، و37°F تبقى خطأ.
- أسرار 15 صيغة: quality ‏0/15 وtransport ‏0/15 ← 15/15 في الاثنين؛
  وtransport كان يحجب «الرمز الجيني» و«secret key is» فأُصلح.
- placeholders ‏13 صيغة: 0/13 ← 13/13 (studio + bridge).
- contrast crimson/darkblue/lightgrey/rebeccapurple: null ←
  4.99/15.3/1.5/8.41. أنواع avif/ico/dcm/nii/wmv/flv: كلها text ←
  image/video.
- gradeOne ‏×10k: ‏~234ms بعد (صيغة عربية كاملة).
- الإقلاع (studio+decisive): 299,907B < 300,000 بضغط تعليقات قديمة.

## البنود (20)
1. إجابة قصيرة: ٥ ملغ/٥ مل/كجم/سم/ملم ≠ mg/ml/kg/cm/mm؛ تُطوى.
2. إجابة قصيرة: 37 degrees/٣٧ درجة ≠ 37°C؛ تُطوى (37°F تبقى خطأ).
3. إجابة قصيرة: minus 5/+5 ≠ -5/5؛ تُطوى.
4. إجابة قصيرة: type II/stage III ≠ type 2/stage 3؛ روماني يُرقّم.
5. إجابة قصيرة: 1st/2nd ≠ first/second؛ ترتيبي يُسمّى.
6. إجابة قصيرة: غلط/yeah/nope وincreased/decreased؛ مرادفات/صيغ فعل.
7. redactSecrets: api key:/private key:/secret key abc123 تسرّبت.
8. redactSecrets: verification/login/2FA/one-time code تسرّبت.
9. redactSecrets: session=/cookie:/pass:/pwd:/passwd abc تسرّبت.
10. redactSecrets: كلمة سر:/السر:/رمز الدخول تسرّبت.
11. redactDeep: sessionId/cookie/bearer/secretKey/كلمة_المرور صُدّرت.
12. transport redact: نفس الصيغ + sk- قصير تسرّب، و«الرمز الجيني»/
    «secret key is» حُجبا خطأ؛ أُصلحا.
13. بحث hybrid/studio/wb: فحوصات/تحاليل/فطريات/كسور/جروح/حروق/
    بكتيريا/أورام/مناعة غائبة من الخرائط؛ 42-45/51 ← 51/51.
14. hasPlaceholder: ‏[your name]/[الاسم]/<الاسم>/{0}/%1$s/[date]/
    [التاريخ]/ادخل الاسم مرّت نهائية؛ تُحظر.
15. validateGeminiOutput: نفس الصيغ مرّت؛ تُرفض و[heart] بريء.
16. normalizeSource: avif/ico/dcm/nii صارت text وwmv/flv/mpeg كذلك؛
    image/video تُستنتج والصريح يغلب.
17. contrastRatio: crimson/darkblue/lightgrey/rebeccapurple كانت
    null فمرّت بلا حكم؛ ألوان مسماة موسعة.
18. normalizeCause: تشتت/حساب غلط/ضغط الوقت/توتر/تشابه/قلة مذاكرة
    كلها knowledge؛ تُصنّف rush/understanding/knowledge.
19. normalizeConfidence: confidence:'عالية'/'high' و'٧/١٠' و«ثقة
    عالية» كلها mid؛ تُقرأ 90/high و70/mid.
20. parseTimestamp: 90 ثانية/2 دقيقة/1.5m/t=90/@90 رُفضت؛ تُقرأ
    وbanana/99:99 يبقيان null. وciteLabel: فصل/قسم/timestamp/
    sourceTitle عنوانها فارغ أو متجاهل؛ تُسمّى. وstripHtml:
    ‏&Delta; فُكّت δ خطأ و&rsquo;/&rarr;/&sup2;/&sigma; بقيت
    مشفرة؛ تُفك بحالتها. ونسخة/كاش 5.178.

## النسخة
5.178 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.178)؛ روابط
?v=5.178 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت.
الإقلاع (studio+decisive) 299,907B < 300,000 بضغط تعليقات قديمة
في studio/decisive (تاريخها في git وملاحظات البناء السابقة).

## الاختبارات
- tests/bundle-v5178.test.mjs: ‏11 اختبارًا: 11/11.
- Regression غير المتصفح: 481/481 (470 سابقة + 11 جديدة).
- Regression كامل: 520/520 (481 غير متصفح + 39 متصفح في 12 ملفًا
  شُغّلت متسلسلة).
- فحص headless (load-current، بلا صور): أقلع RTL بصفر أخطاء كونسول.
  نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
