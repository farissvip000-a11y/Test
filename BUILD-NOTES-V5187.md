# APEX v5.187 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.187 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(meagre/labelling/marvellous/traveller/jewellery/instal/wilful/
programme/foetid/pyjama/sceptre/sabre وhospitalise/realise وكل
‏-isation)، أعداد عربية (مئتا مليون/ثلاثة ملايين/مليارات/مليونا/
خمسمئة ألف/مئة مليون)، أسرار session/auth cookie والرمز السري/
رمز سري في quality وtransport وحقول sessionCookie/authCookie/
cookieValue في redactDeep، بحث رجلان/ألسنة، placeholders محتوى هنا
وعنوان المحاضرة هنا وinsert image وenter title، أنواع
cur/3g2/wv وأخواتها، إحالة heading/cell/sheet/bookmark، أسباب
عدم انتباه/misconception/concept gap، وثقة totally certain/
clueless/not sure at all، وكيانات &sol;/&Tab;/&NotEqual; وأخواتها.
لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(programmes/installationx لا تساوي، ثلاثة ملايين لا تساوي أربعة)،
وألا يُحجب البريء (الرمز السري قصير/session cookie policy/session
token invalid/cookie policy/tokenCount/secretary/clientId)، وألا
تُرفض placeholders بريئة (add title/your name/العنوان في الصفحة
الأولى/insert image of the heart استُبعدت عمدًا)، وألا تجد سنة
اللسان ولا رجلان الكبد، وألا يُكسر أسنان بمفتاح السن (حُذف بعد أن
كشفه regression)، وألا يُقطع مليونان بصيغة مليونا (حارس حدّ)،
وألا تُعامل guessing/نسيان إلا knowledge ولا somewhat confident/
fairly sure إلا mid (تصميم مقصود)، وألا تتجاوز وحدتا الإقلاع
300KB خامًا ومضغوطًا، وأن يبقى النوع الصريح للمصدر غالبًا، وأن
تبقى الكيانات الصغيرة صغيرة (&mu; تبقى μ و&larr; تبقى ←).
نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية: جولة أولى 59/79 وجولة -isation ‏13/38 ←
  ‏79/79 و38/38.
- إجابة قصيرة عربية 9 صيغ جديدة (مئتا مليون/ثلاثة ملايين/مليارا/
  مليارات/خمسمئة ألف/مئة مليون/مليونا): 0/9 ← 9/9
  ‏(+مليونان/ملياران/مليون محفوظة بعد حارس الحدّ).
- أسرار: quality ‏20/22 وtransport ‏21/22 ← 22/22 في الاثنين؛
  والبريء في transport كان 7/8 (session token invalid يُحجب)
  والرمز السري قصير كان يُحجب جزئيًا ← 8/8 وبريء كامل.
- redactDeep: ‏sessionCookie/authCookie/cookieValue تسرّبت في
  التصدير (0/3 محذوفة) ← محذوفة، وtokenCount/secretary/clientId
  محفوظة.
- بحث رجلان/ألسنة: hybrid/studio/wb كلها 36/38 ← 38/38، وسنة لا
  تجد اللسان ورجلان لا تجد الكبد. ألسنة كانت تُجرّد أل فتصير سن.
- placeholders: ‏19/23 ← 23/23 في studio، ونفس الصيغ مرفوضة في
  bridge (validateGeminiOutput)، والبريء محفوظ.
- normalizeSource: ‏38 امتدادًا (cur/ani/icns/pam/basis/astc/pvr/
  mng صورة، 3g2/f4v/rm/rmvb/asf/vob/mts/m2ts/ogv فيديو، awb/dvf/
  ra/voc/vox/cda/aa/aax/act/alac/ape/au/dss/gsm/mmf/mpc/mogg/
  rf64/shn/tta/wv صوت) كانت unknown-defaulted ← kind_inferred،
  والصريح يغلب.
- citeLabel: ‏heading/sheet/cell/tab/bookmark/highlight/comment/
  bibliography/block/item/entry/record/field/panel/box/list/
  point/bullet/caption/tag/category/group/set/series فارغة
  ‏(0/24) ← 24/24.
- normalizeCause: عدم انتباه/blanked/brain freeze/تجمدت كلها
  knowledge ← rush، وmisconception/concept gap/weak basics/مفهوم
  خاطئ/ضعف أساسيات ← understanding، وdid not read question ←
  interpretation. guessing/نسيان تبقى knowledge عمدًا.
- normalizeConfidence: ‏totally certain/utterly confident/dead
  certain/100 percent certain/متأكد مئة بالمئة/ثقة تامة/يقين تام
  كلها mid ← high، وclueless/not sure at all/rather unsure/
  totally unsure/completely lost/مش عارف/غير واثق أبدا ← low.
  somewhat confident/fairly sure تبقى mid عمدًا.
- كيانات: نحو 60 كيان HTML5 (&sol;/&colon;/&check;/&starf;/
  &female;/&nless;/&supset;/&Tab;/&NewLine;/&NotEqual;…) كانت
  تبقى مشفّرة ← تُفكّ، والصغيرة تبقى صغيرة.
- الإقلاع (studio+decisive): خام 299,165B ← 297,977B
  ‏(<300,000)، ومضغوط gzip ‏87,547B ← 84,878B (قُلّمت تعليقات
  تاريخية في الوحدتين؛ التاريخ في BUILD-NOTES/git).

## البنود (20)
1. إجابة قصيرة: meagre/labelling/marvellous/traveller/jewellery/
   instal/wilful/programme/foetid/pyjama/sceptre/sabre ≠ US؛ تُطوى.
2. إجابة قصيرة: hospitalise/realise/mineralise/ionise/pasteurise
   وكل -isation (characterisation…memorisation) ≠ US؛ تُطوى.
3. إجابة قصيرة: مئتا مليون/ثلاثة…عشرة ملايين/مليارا/ثلاثة…عشرة
   مليارات/مليونا/مئة مليون ≠ أعدادها؛ تُحسب (حارس حدّ يحفظ
   مليونان/ملياران).
4. إجابة قصيرة: خمسمئة/أربعمئة/تسعمئة ألف ≠ 500000/400000/
   900000؛ تُحسب.
5. redactSecrets: ‏session/auth cookie والرمز السري/رمز سري
   تسرّبت؛ تُحجب، وقصير بريء.
6. transport redact: نفس الصيغ تسرّبت؛ تُحجب. والبريء المحجوب:
   session token invalid والرمز السري قصير كانا يُحجبان؛ يبقيان.
7. redactDeep: ‏sessionCookie/authCookie/cookieValue نجت من
   التصدير؛ تُحذف، وtokenCount/secretary/clientId محفوظة.
8. بحث hybrid/studio/wb: رجلان/رجلين/ألسنة غائبة (ألسنة تُجرّد
   أل فتصير سن)؛ كاملة في الثلاثة، وسنة لا تجد اللسان.
9. placeholders: محتوى هنا/عنوان المحاضرة هنا/اسم الطالب هنا/
   وصف الحالة هنا مرّت نهائية في studio وbridge؛ تُرفض.
10. placeholders: ‏insert image (بلا here) وenter title مرّتا؛
    تُرفضان، وadd title/insert image of… بريئة محفوظة.
11. normalizeSource: ‏cur/ani/icns/pam/basis/astc/pvr/mng كانت
    unknown-defaulted؛ صارت صورة.
12. normalizeSource: ‏3g2/f4v/rm/rmvb/asf/vob/mts/m2ts/ogv كانت
    unknown-defaulted؛ صارت فيديو.
13. normalizeSource: ‏awb/dvf/ra/voc/vox/cda/aa/aax/act/alac/ape/
    au/dss/gsm/mmf/mpc/mogg/rf64/shn/tta/wv كانت
    unknown-defaulted؛ صارت صوتًا، والصريح يغلب.
14. citeLabel: ‏heading/sheet/cell/tab/bookmark/highlight/
    comment/bibliography/block/item/entry/record/field/panel/
    box/list/point/bullet/caption/tag/category/group/set/series
    فارغة؛ تُسمّى.
15. normalizeCause: عدم انتباه/blanked/brain freeze/تجمدت كلها
    knowledge؛ صارت rush، وdid not read question صارت
    interpretation.
16. normalizeCause: ‏misconception/concept gap/weak basics/مفهوم
    خاطئ/ضعف أساسيات كلها knowledge؛ صارت understanding.
17. normalizeConfidence: ‏totally certain/utterly confident/dead
    certain/100 percent certain/متأكد مئة بالمئة/ثقة تامة/يقين
    تام كلها mid؛ صارت high.
18. normalizeConfidence: ‏clueless/not sure at all/rather unsure/
    totally unsure/completely lost/مش عارف خالص/ما عارف/غير واثق
    أبدا كلها mid؛ صارت low.
19. stripHtml: كيانات الترقيم والرموز (&sol;/&colon;/&check;/
    &starf;/&female;/&flat;/&sharp;…) بقيت مشفّرة؛ تُفكّ.
20. stripHtml: كيانات رياضية وحالوية (&nless;/&ll;/&prec;/
    &supset;/&Tab;/&NewLine;/&NotEqual;/&LessEqual;/&Colon;)
    بقيت مشفّرة؛ تُفكّ بحالتها. + نسخة/كاش 5.187 وتقليم تعليقات
    إقلاع تاريخية.

## النسخة
5.187 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.187)؛ روابط
?v=5.187 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت
‏(42 ملفًا، بما فيها الصيغ المهربة 5\.186 في regex).
الإقلاع (studio+decisive) خام 297,977B ومضغوط 84,878B،
كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5187.test.mjs: ‏11 اختبارًا: 11/11.
- Regression كامل: 617 اختبارًا؛ 615 ناجحة وإخفاقا توازٍ معروفان
  ‏(backup-full وdesign-slice) نجحا منفردين 3/3 و3/3. كشف
  regression كسرَ أسنان بمفتاح السن فحُذف وأعيد الفحص. نُظّفت
  البروفايلات من /tmp. لا إخفاقات متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL
  ‏(dir=rtl, lang=ar، تنقّل 5، bridge+zolai+studio+decisive،
  ver=5.187) بصفر أخطاء كونسول واستثناءات وLog/CSP. نُظّفت
  بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
