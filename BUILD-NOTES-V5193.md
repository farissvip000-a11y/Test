# APEX v5.193 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.193 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(maximised/maximising/maximisation)، أعداد عربية (مئة وواحد
وعشرون/ألفان وأربعة وعشرون/ثلاثة ارباع)، أسرار session_id
ورمز تسجيل الدخول وكلمة المرور الجديدة في quality وtransport،
وحقول email/fullName/medicalRecord في redactDeep، بحث
باحثون/فائزون/والدون، placeholders click to edit/N/A/لا يوجد
عنوان، أنواع lock/env/dockerfile، إحالة annotation/window/
screen، أسباب مريض/قلة نوم/traffic، وثقة almost certainly/
احتمال ضعيف. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا يُحجب البريء
‏(session 2024/session_id expired/رمز تسجيل الدخول منتهي/
كلمة المرور الجديدة مطلوبة تبقى، وlatitude/accountId/deviceId/
passportExpiry تبقى في التصدير بقرار v5.190)، وألا تُرفض
placeholders بريئة (click to edit the chart/edit title of the
book/add subtitle to the video/لا يوجد عنوان واضح/N/A means
not applicable تبقى)، وألا تجد كتب الكاتب، وأن يبقى bak/tmp/zip
unknown بقرار سابق، وأن يبقى النوع الصريح للمصدر غالبًا، وأن
تبقى guessing إلا knowledge وmaybe/احتمال كبير إلا mid (تصميم
مقصود)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا
‏(ضُغطت مسافات function/if وتعليقات في وحدتي الإقلاع لتعويض
الإضافات). نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية: maximised/characterised/emphasised/
  prioritised/standardised وmaximising/minimising/utilising/
  hospitalising/recognising/organising وmaximisation/
  emphasisation/minimisation/utilisation كانت ≠ US؛ صارت تُطوى
  ‏(15/15).
- إجابة قصيرة عربية: مئة وواحد وعشرون/اثنان وعشرون/خمسة
  وعشرون/مئتان وواحد وعشرون/ألفان وأربعة وعشرون/ثلاثة ارباع/
  أربعة اخماس كانت خاطئة؛ صارت 121/122/125/221/2024/0.75/0.8.
  ومئة وواحد تبقى 101 (كشفها فحص أثناء التنفيذ: تعليق ابتلع
  بقية سطر القواعد فأُصلح ونُقلت القاعدة قبل تحويل ألفان).
- أسرار: 6 صيغ متسربة (session_id/session بقيمة أبجدية رقمية،
  رمز تسجيل الدخول، كلمة المرور الجديدة/الحالية، رمز الدخول
  المؤقت — الصفة كانت تُحجب والقيمة تبقى) في quality
  وtransport؛ صارت محجوبة 6/6 في الاثنين، والبريء
  ‏(session 2024/session_id expired/رمز تسجيل الدخول منتهي/
  كلمة المرور الجديدة مطلوبة) محفوظ.
- redactDeep: ‏9 حقول (email/username/fullName/medicalRecord/
  nationalNumber/occupation/employer/schoolName/universityId)
  نجت من التصدير ← محذوفة، وlatitude/longitude/accountId/
  deviceId/passportExpiry/bankName محفوظة بقرار سابق.
- بحث باحثون/لاعبون/فاعلون/واصلون/فائزون/بائعون/لاجئون غائبة
  في studio (حرف الجذر ب/ف/ل/و كان يُبتلع كبادئة، ومفاتيح
  الهمزة لا تطابق التطبيع) ووالدون غائبة في الثلاثة ← كاملة
  في hybrid/studio/wb، وكتب لا تجد الكاتب.
- placeholders: ‏6 صيغ (click to edit/tap to edit/edit title/
  add subtitle/لا يوجد عنوان/N/A عارية) مرّت نهائية ← تُرفض
  في studio وbridge معًا، وبريئة (click to edit the chart/
  edit title of the book/add subtitle to the video/لا يوجد
  عنوان واضح للمقال/N/A means not applicable) محفوظة.
- normalizeSource: ‏lock/env/gitignore/dockerfile/makefile/
  license/readme كانت unknown-defaulted ← نص مستنتج
  kind_inferred (وDockerfile/Makefile/LICENSE/README بلا
  امتداد أيضًا)، والصريح يغلب، وbak/tmp/zip/wasm/exe تبقى
  unknown بقرار سابق.
- citeLabel: ‏3 مفاتيح (annotation/window/screen) فارغة ←
  مسماة، وannotation:0 فارغ.
- normalizeCause: مريض/صداع شديد/ضغط نفسي/اكتئاب/قلة نوم/
  لم أنم/إرهاق ذهني/مشاكل عائلية/ظروف صعبة/انشغلت/تأخرت/
  زحمة مرور/نمت زيادة/جوع شديد/ألم شديد/حمى شديدة/sleepless/
  insomnia/migraine/fever/traffic/overslept كلها knowledge ←
  rush. guessing تبقى knowledge عمدًا.
- normalizeConfidence: almost certainly/شبه مؤكد/مؤكد تقريبا/
  أظن بقوة صارت high، واحتمال ضعيف/probably not صارتا low.
  maybe واحتمال كبير تبقيان mid عمدًا.
- الإقلاع (studio+decisive): خام 299,966B ← 299,391B
  ‏(<300,000)، ومضغوط gzipSync ‏88,401B (<300,000).

## البنود (20)
1. إجابة قصيرة: maximised/characterised/emphasised/
   prioritised/standardised ≠ US؛ تُطوى.
2. إجابة قصيرة: maximising/characterising/emphasising/
   prioritising/standardising/minimising/utilising/
   hospitalising/recognising/organising ≠ US؛ تُطوى.
3. إجابة قصيرة: maximisation/emphasisation/minimisation/
   utilisation ≠ US؛ تُطوى.
4. إجابة قصيرة: مئة وواحد وعشرون/اثنان وعشرون/خمسة وعشرون/
   مئتان وواحد وعشرون ≠ أعدادها؛ تُحسب، ومئة وواحد تبقى 101.
5. إجابة قصيرة: ألفان وأربعة وعشرون ≠ 2024 (ألفان كانت تتحول
   قبل المركّب)؛ تُحسب.
6. إجابة قصيرة: ثلاثة ارباع/أربعة اخماس بلا همزة ≠ كسريهما؛
   تُحسبان.
7. redactSecrets: session_id/session بقيمة أبجدية رقمية
   تسرّبتا في quality وtransport؛ تُحجبان ببوابة حرف+رقم،
   وsession 2024/expired بريئتان.
8. redactSecrets: رمز تسجيل الدخول تسرّب في الاثنين؛ يُحجب،
   ومنتهي بريء.
9. redactSecrets: كلمة المرور الجديدة/الحالية ورمز الدخول
   المؤقت تسرّبت قيمها (الصفة تُحجب والقيمة تبقى) في
   الاثنين؛ تُحجب القيمة، ومطلوبة بريئة.
10. redactDeep: email/username/fullName/medicalRecord/
    nationalNumber/occupation/employer/schoolName/
    universityId نجت من التصدير؛ تُحذف، وlatitude/accountId/
    deviceId/passportExpiry بريئة بقرار v5.190.
11. بحث studio: باحثون/لاعبون/فاعلون/واصلون غائبة (الجذر
    يُبتلع كبادئة)؛ كاملة في الثلاثة.
12. بحث studio: فائزون/بائعون/لاجئون غائبة (مفتاح همزة لا
    يطابق التطبيع)؛ كاملة في الثلاثة.
13. بحث hybrid/studio/wb: والدون غائبة في الثلاثة؛ كاملة،
    وكتب لا تجد الكاتب.
14. placeholders: click to edit/tap to edit/edit title/add
    subtitle عارية مرّت نهائية في studio وbridge؛ تُرفض،
    وبمفعول بريئة.
15. placeholders: لا يوجد عنوان/N/A عاريتان مرّتا؛ تُرفضان،
    ولا يوجد عنوان واضح وN/A means بريئتان.
16. normalizeSource: lock/env/gitignore كانت
    unknown-defaulted؛ صارت نصًا مستنتجًا، وbak/tmp يبقى
    unknown بقرار سابق، والصريح يغلب.
17. normalizeSource: dockerfile/makefile/license/readme
    بامتداد وDockerfile/Makefile/LICENSE/README بلا امتداد
    كانت unknown؛ صارت نصًا مستنتجًا.
18. citeLabel: annotation/window/screen فارغة؛ تُسمّى.
19. normalizeCause: مريض/قلة نوم/traffic وأخواتها (22)
    knowledge؛ صارت rush.
20. normalizeConfidence: almost certainly/شبه مؤكد/احتمال
    ضعيف/probably not وأخواتها كانت mid افتراضيًا؛ صارت
    درجاتها.
    + نسخة/كاش 5.193 ومسافات إقلاع مضغوطة.

## النسخة
5.193 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.193)؛ روابط
?v=5.193 للوحدات الست المعدّلة (quality/studio/decisive/
transport/bridge/wb-anatomy). تأكيدات النسخة القديمة في
الاختبارات حُدّثت (48 ملفًا، بما فيها الصيغ المهربة 5\.192 في
regex). الإقلاع (studio+decisive) خام 299,391B ومضغوط
88,401B، كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5193.test.mjs: ‏11 اختبارًا: 11/11.
- Regression كامل: 686 اختبارًا؛ 685 ناجحة وإخفاق واحد:
  backup-full (توازٍ معروف، نجح منفردًا 3/3). لا إخفاقات
  متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL بنص
  عربي ونسخة decisive/zolai ‏5.193 بصفر استثناءات وأخطاء
  كونسول؛ log شبكة واحد (جلب سكربت SW تحت الاعتراض) سابق
  وموجود في v5.192 أيضًا. نُظّفت بروفايل Chrome من /tmp.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
