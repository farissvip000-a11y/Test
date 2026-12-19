# APEX v5.179 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.179 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني طبي، أرقام/ترتيبي
عربي ونصف/ربع وروماني V/X، وحدات/وقت عربي، أسرار «OTP is/رمز
التحقق هو/CVV/api-key/auth token/كود الدخول/المفتاح السري»، جمع
تكسير التهابات/ألياف/مراحل/أسئلة/مراجع، placeholders
‏[topic]/[answer]/[your answer]/<insert name>، أنواع epub/csv/xlsx،
إحالة شكل/جدول/فقرة/سطر ومدى صفحة/وقت، أسباب/ثقة مكتوبة، كيانات
‏&mu;/لاتينية، دقة fmtMB. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
(37°F لا تساوي 37°C، six لا تساوي 5، banana لا تساوي edema،
الرمز الجيني/pass the exam/token count/السر مهم/secret key is
important تبقى مقروءة، [heart] بريء)، وألا تتجاوز وحدتا الإقلاع
300KB (ضُغطت تعليقات تاريخية قديمة في studio/decisive؛ تاريخها في
git وملاحظات البناء)، وأن يبقى النوع الصريح للمصدر غالبًا.
نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- بحث 51 زوجًا (أعراض/أمراض/التهابات/ألياف/مراحل/أسئلة/مراجع…):
  hybrid ‏40/51 وstudio ‏35/51 وwb ‏37/51 ← 51/51 في الثلاثة.
- إجابة قصيرة (oedema/الأول/خمسة/نصف/type V/٥ غرام/٣ أيام/ساعة/
  37.0/أيوه…): ‏0/26 ← 26/26، و37°F/six/banana تبقى خطأ.
- أسرار 9 صيغ: quality ‏0/9 وtransport ‏0/9 ← 9/9 في الاثنين؛
  وtransport كان يحجب «السر مهم جدا» فأُصلح (السر يحتاج نقطتين).
- placeholders ‏5 صيغ + <insert name>: 0/6 ← 6/6 (studio + bridge).
- normalizeSource: ‏epub/csv كانت ابتلعها تعليق في نفس السطر فصارت
  unknown-defaulted؛ الآن kind_inferred، وxlsx/srt/odt/rtf كذلك.
- gradeOne ‏×10k: ‏~135ms بعد (إملاء بريطاني كامل).
- الإقلاع (studio+decisive): 299,790B < 300,000 بضغط تعليقات
  تاريخية قديمة في studio/decisive.

## البنود (20)
1. إجابة قصيرة: oedema/haemoglobin/tumour/centre/fibre/anaemia/
   leucocyte/oestrogen/diarrhoea/paediatric/foetus/oesophagus/
   litre ≠ US؛ تُطوى.
2. إجابة قصيرة: الأول/الثاني/الثالث ≠ 1/first؛ ترتيبي عربي يُرقّم.
3. إجابة قصيرة: خمسة/عشرة/اثنان ونصف/ربع ≠ 5/10/2/half/0.25.
4. إجابة قصيرة: type V/stage X ≠ type 5/stage 10؛ روماني بسياق.
5. إجابة قصيرة: ٥ غرام/٥ جرام/٢ لتر ≠ g/L؛ تُطوى.
6. إجابة قصيرة: ٣ أيام/ساعة/ساعتين/أسبوعين/٣٠ دقيقة ≠ days/hour/
   weeks/minutes؛ و37.0 ≠ 37 وأيوه ≠ yes.
7. redactSecrets: ‏OTP is/CVV:/api-key abc123/my password abc123
   تسرّبت.
8. redactSecrets: رمز التحقق هو/كلمة المرور هي حُجب «هو/هي» وتسرّب
   الرمز نفسه؛ وكود الدخول تسرّب.
9. redactDeep: ‏cvv/otpCode/pinCode صُدّرت.
10. transport redact: نفس الصيغ + auth token:/المفتاح السري: تسرّبا،
    و«السر مهم جدا» حُجب خطأ؛ أُصلحا.
11. بحث hybrid: التهابات/ألياف/أجهزة/مراحل/مخاطر/عوامل/أسئلة/
    مراجع/مصادر/رسومات/جداول غائبة؛ 40/51 ← 51/51.
12. بحث studio: نفسها + لقاحات/بطينات/فقرات/أنواع/أشكال؛
    35/51 ← 51/51.
13. بحث wb: نفسها + أسباب؛ 37/51 ← 51/51.
14. hasPlaceholder: ‏[topic]/[answer]/[student name]/[organ]/
    [your answer] مرّت نهائية؛ تُحظر و[heart] بريء.
15. validateGeminiOutput: نفس الصيغ + <insert name> مرّت؛ تُرفض.
16. normalizeSource: ‏epub/csv/tsv ابتلعها تعليق v5.178 في نفس
    السطر؛ أُعيدت + xls/xlsx/odt/rtf/srt/vtt/json والصريح يغلب.
17. citeLabel: شكل/جدول/فقرة/سطر عنوانها فارغ؛ تُسمّى.
18. citeLabel: مدى صفحة 3–5 ووقت 01:30–02:00 كان يُختصر لبدايته.
19. normalizeCause: ‏confused/misunderstood/فهمت غلط كلها knowledge
    وعدم تركيز/عجلة كذلك؛ تُصنّف understanding/rush.
    وnormalizeConfidence: ‏sure/certain/unsure/uncertain كلها mid.
20. stripHtml: ‏&mu;/&eacute;/&ccedil;/&szlig;/&aelig; بقيت
    مشفرة؛ تُفك. وfmtMB: ‏1500B ظهرت 1KB؛ صارت 1.5KB.
    ونسخة/كاش 5.179.

## النسخة
5.179 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.179)؛ روابط
?v=5.179 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت.
الإقلاع (studio+decisive) 299,790B < 300,000 بضغط تعليقات تاريخية
قديمة في studio/decisive (تاريخها في git وملاحظات البناء السابقة).

## الاختبارات
- tests/bundle-v5179.test.mjs: ‏11 اختبارًا: 11/11.
- Regression غير المتصفح: 492/492 (481 سابقة + 11 جديدة).
- Regression كامل: 531/531 (492 غير متصفح + 39 متصفح في 12 ملفًا
  شُغّلت متسلسلة).
- فحص headless (load-current، بلا صور): أقلع RTL بصفر أخطاء كونسول.
  نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
