# APEX v5.180 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.180 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني تنفسي/هضمي
‏(dyspnoea/haemoptysis/coeliac/caesarean…)، كسور/أعداد عربية
‏(ثلث/ثلاثة أرباع/أحد عشر/عشرون/ناقص خمسة) وجهات تشريحية
‏(ذكر/يمين/أمامي…) ووحدات ملليغرام/ملم زئبق، أسرار
‏verification code is/رمز التأكيد/الأمان/card number/IBAN/
‏access+refresh token/client secret، جمع تكسير
محاليل/صفائح/تجاويف/قنوات/جدران/حواف/زوايا…، placeholders
عارية XXX/TBD/‏<placeholder>، أنواع htm/xml/odp/pages/djvu،
إحالة ملحق/مدى شريحة/شكل 2a/فصل 3.2، أسباب/ثقة مكتوبة،
كيانات &euro;/&Prime;، وfmtMB بالـTB. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(banana لا تساوي dyspnea، أنثى لا تساوي male)، وألا يُحجب البريء
‏(passcode length/card number concept/iban format/todo list/
الرمز الجيني تبقى مقروءة؛ XXX/TBD بالأحرف الكبيرة فقط)، وألا
تتجاوز وحدتا الإقلاع 300KB (ضُغطت تعليقات تاريخية قديمة في
studio/decisive؛ تاريخها في git وملاحظات البناء)، وأن يبقى النوع
الصريح للمصدر غالبًا. نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- بحث 51 زوجًا (أوردة…أخاديد): hybrid ‏31/51 وstudio ‏26/51
  وwb ‏27/51 ← 51/51 في الثلاثة، وحواف لا تجد الكبد.
- إجابة قصيرة بريطانية 17 صيغة: 0/17 ← 17/17.
- إجابة قصيرة عربية (ثلث/ثلاثة أرباع/1⁄2/أحد عشر/عشرون/مائة/
  ناقص خمسة/ذكر/أنثى/يمين/يسار/أمامي/خلفي/علوي/سفلي/
  ملليغرام/ملم زئبق): 0/17 ← 17/17، وbanana/أنثى≠male تبقى خطأ.
- أسرار 11 صيغة: quality وtransport تسرّبت فيهما ← 11/11
  في الاثنين؛ وtransport كان يحجب «passcode length» فأُصلح.
- placeholders عارية XXX/TBD/‏<placeholder>: bridge قبلها
  نهائية ← تُرفض، وtodo list بريئة.
- normalizeSource: ‏htm/xml/yaml/odp/key/ods/pages/djvu/mobi/
  azw3/oga كانت unknown-defaulted ← kind_inferred بأنواعها.
- الإقلاع (studio+decisive): 297,431B < 300,000 بضغط تعليقات
  تاريخية قديمة في studio/decisive.

## البنود (20)
1. إجابة قصيرة: dyspnoea/tachypnoea/apnoea/orthopnoea ≠ US؛ تُطوى.
2. إجابة قصيرة: haemoptysis/melaena/coeliac/caesarean/manoeuvre/
   aluminium/sulphur/haematuria/leucopenia/ischaemic/haemostasis/
   caecum/anaesthesia ≠ US؛ تُطوى.
3. إجابة قصيرة: ثلث/ثلاثة أرباع/1⁄2 ≠ 1/3/0.75/1/2؛ تُطوى.
4. إجابة قصيرة: أحد عشر/عشرون/مائة/ناقص خمسة ≠ 11/20/100/-5.
5. إجابة قصيرة: ذكر/أنثى/يمين/يسار/أمامي/خلفي/علوي/سفلي ≠
   male/female/right/left/anterior/posterior/upper/lower.
6. إجابة قصيرة: ٥ ملليغرام/120 ملم زئبق ≠ mg/mmHg؛ تُطوى.
7. redactSecrets: ‏verification code is/كود التأكيد/رمز التأكيد
   هو/رمز الأمان تسرّبت.
8. redactSecrets: ‏card number/رقم البطاقة/IBAN/refresh token
   تسرّبت (بشرط وجود رقم حتى لا يُحجب card number concept).
9. redactDeep: ‏verificationCode/securityCode/cardNumber/iban/
   passwordHint صُدّرت؛ tokenCount/secretary تبقى.
10. transport redact: نفس الصيغ + access token:/client secret:
    تسرّبا، و«passcode length is 4» حُجب خطأ؛ أُصلحا.
11. بحث hybrid: محاليل/صفائح/تجاويف/قنوات/جدران/حواف/زوايا/
    فروع/جذور/سيقان/رؤوس/ذيول/أجنحة/قرون/حبال/جيوب/ثقوب/
    شقوق/أخاديد غائبة؛ 31/51 ← 51/51.
12. بحث studio: نفسها + فتحات/أسطح/أعناق/أجسام/شرائط/أكياس؛
    26/51 ← 51/51.
13. بحث wb: نفسها؛ 27/51 ← 51/51.
14. validateGeminiOutput: ‏XXX/TBD العارية و<placeholder> مرّت
    نهائية (studio يحظرها)؛ تُرفض وtodo list بريئة.
15. normalizeSource: ‏htm→web وxml/yaml/ods/djvu/mobi/azw3→text
    وodp/key→pptx وpages→docx وoga→audio؛ والصريح يغلب.
16. citeLabel: ملحق عنوانه فارغ؛ يُسمّى. ومدى شريحة 3–5 كان
    يُختصر لبدايته.
17. citeLabel: شكل 2a فارغ وفصل 3.2 يُقرَّب لـ3؛ يُحفظان.
18. normalizeCause: ‏mixed up/did not read/ما شفت السؤال/قراءة
    سريعة كلها knowledge؛ تُصنّف understanding/interpretation/rush.
19. normalizeConfidence: ‏hesitant/very sure/almost sure/ما متأكد/
    not sure/confident/ثقة متوسطة كلها mid؛ تُصنّف.
20. stripHtml: ‏&euro;/&pound;/&yen;/&cent; بقيت مشفرة و&Prime;
    فُكّت ′؛ صارت €£¥¢ و″. وfmtMB: ‏1TB ظهرت 1024GB؛ صارت 1TB.
    ونسخة/كاش 5.180.

## النسخة
5.180 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.180)؛ روابط
?v=5.180 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت.
الإقلاع (studio+decisive) 297,431B < 300,000 بضغط تعليقات تاريخية
قديمة في studio/decisive (تاريخها في git وملاحظات البناء السابقة).

## الاختبارات
- tests/bundle-v5180.test.mjs: ‏10 اختبارات: 10/10.
- Regression كامل: 541/541 (531 سابقة + 10 جديدة؛ ملف متصفح
  backup-full أخفق مرة تحت التوازي ونجح 3/3 منفردًا).
- فحص headless (load-current، بلا صور): أقلع RTL بصفر أخطاء كونسول.
  نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
