# APEX v5.200 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.200 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): مجاميع معكوسة صغيرة (عشرة/خمسة/
واحد وألفان، خمسة عشر/خمسة وعشرون وألفان، مئتان/ثلاثمئة وعشرة
آلاف، خمسة وعشرة آلاف)، أسرار jwt/vault/serial _key وprivate/
secret _seed في quality وtransport، وحقول healthRecords/
patientHistory/bloodResults/financialRecords/bankAccounts/
creditCards/passwords/secrets/tokens/apiKeys/privateNotes/
personalData/emailHistory/paymentHistory/orderHistory/diagnoses/
treatments/vaccinations/insuranceInfo في redactDeep، بحث دهاليز/
أسناخ/فصيصات/محاور/مشابك/سرر/برابخ/جزر/أنفاق/أعشاب،
placeholders تحت التطوير/يتم التحضير/سيتم الإعداد/لا يوجد محتوى
بعد/انتظرونا/in development/no content yet/check back later/
under maintenance، أنواع exs/gleam/res/cr/ada/f90/asm/awk/tcl/
raku/thrift/pug/astro/coffee/re/sml/qml/plist/bazel/jsonnet/cue/
rego/policy، أسباب moving/renovation/caregiving/cancelled/
emergency/overtime/عرس/جنازة/جراحة/طوارئ، وثقة pretty unsure/
fairly doubtful/completely uncertain/zero certainty/random
guess/ثقتي ضعيفة/ما أعرف/حدس/ظن. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا يُحجب البريء (public_key/
promo_code يبقيان، وjwt_key rotated/serial_key policy/vault_key
expired/private_seed policy تبقى بحارس البريء القائم)، وألا تُرفض
placeholders بريئة بسياق (تحت التطوير المستمر/سيتم الإعداد غدًا/
لا يوجد محتوى بعد الجراحة/in development of the heart/will be
added tomorrow/under maintenance for surgery تبقى؛ لذا كلها قائمة
بذاتها، وقيد المراجعة حالة بريئة قائمة)، وألا تكسر خريطة بحثٍ
مفردًا قائمًا (أسنان تجد السن ومناطق تجد المنطقة وكتب لا تجد
الكاتب)، وأن يبقى zip/wasm/exe/torrent unknown وألا يكسر نوع
جديد رابط يوتيوب وأن يبقى النوع الصريح للمصدر غالبًا، وأن تبقى
guessing/نسيت knowledge وmaybe/احتمال كبير/fairly sure/أظن mid
وخمس العارية≠5 (قرارات سابقة؛ ظن وحدها low وأظن تبقى mid)، وألا
تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا (قُلّصت مسافة بادئة
واحدة من 2747 سطرًا عميقًا في studio وdecisive لتعويض
الإضافات)، وألا تكسر المجاميع المعكوسة الترتيب الطبيعي (ألفين
وخمسمئة/مئتان وألفان تبقى صحيحة، وعشرة وألف≠2010). نُفّذت
الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة عربية: عشرة/خمسة/واحد وألفان كانت خاطئة؛ صارت
  2010/2005/2001، وخمسة عشر/خمسة وعشرون وألفان خاطئة ←
  2015/2025، وعشرة/خمسة وألف ← 1010/1005، وعشرة ومليون ←
  1000010، والترتيب الطبيعي ألفين وخمسمئة يبقى وخمس العارية≠5.
- إجابة قصيرة عربية: مئتان/ثلاثمئة/خمسمئة وعشرة آلاف كانت
  خاطئة؛ صارت 10200/10300/10500، وعشرة وعشرة آلاف 10010،
  وخمسة وعشرة آلاف 10005.
- أسرار: jwt_key/vault_key/serial_key/private_seed/secret_seed
  بقيمة كانت متسربة في quality وtransport؛ صارت محجوبة في
  الاثنين، والبريء (public_key/promo_code بقيمة، jwt_key
  rotated، serial_key/private_seed policy، vault_key expired)
  محفوظ.
- redactDeep: ‏19 حقلًا حساسًا (healthRecords/patientHistory/
  bloodResults/financialRecords/bankAccounts/creditCards/
  passwords/secrets/tokens/apiKeys/privateNotes/personalData/
  emailHistory/paymentHistory/orderHistory/diagnoses/treatments/
  vaccinations/insuranceInfo) نجت من التصدير ← محذوفة،
  وhealthRecordsCount/tokenCount/treatment/history/chat محفوظة.
- بحث دهاليز/محاور/مشابك/سرر/برابخ/جزر غائبة في الثلاثة
  وأسناخ/فصيصات/أنفاق/أعشاب ناقصة في بعضها ← كاملة 10/10 في
  hybrid وstudio وwb، وأسنان تجد السن وكتب لا تجد الكاتب.
- placeholders: تحت التطوير/جار التطوير/جاري التطوير/يتم
  التحضير/يتم التجهيز/سيتم الإعداد/سيتم التحضير/لا يوجد محتوى
  بعد/لا محتوى بعد/فارغ حاليا/انتظرونا/ترقبوا مرّت نهائية في
  studio وbridge ← تُرفض في الاثنين (كلها قائمة بذاتها)،
  وبريئة بسياق (تحت التطوير المستمر، سيتم الإعداد غدًا، قيد
  المراجعة) محفوظة.
- placeholders: in development/being developed/being built/no
  content yet/awaiting upload/will be added/added soon/check
  back later/check back soon/coming shortly/arriving soon/
  launching soon/opening soon/under maintenance/maintenance
  mode/temporarily unavailable/service unavailable مرّت نهائية
  ← تُرفض في الاثنين، وبريئة (in development of the heart،
  will be added tomorrow، under maintenance for surgery)
  محفوظة.
- normalizeSource: ‏exs/hrl/gleam/res/cr/ada/f90/f95/for/cob/
  cbl/asm/s/awk/sed/tcl/raku/mk/thrift/pp/pug/njk/liquid/astro/
  cts/coffee/litcoffee/iced/re/rei/mli/sml/fun/sig/qml/ui/
  storyboard/xib/plist/strings/sum/mod/work/bazel/bzl/star/sky/
  jsonnet/libsonnet/cue/rego/sentinel/policy/hcl2 كانت
  unknown-defaulted ← نص مستنتج kind_inferred، والصريح يغلب،
  وyoutu.be/abc يبقى video، وzip/wasm/exe/torrent تبقى
  unknown-defaulted.
- normalizeCause: ‏moving/renovation/elderly/caregiving/
  housework/cooking/cleaning/shopping/cancelled/postponed/
  rescheduled/emergency/crisis/conflict/argument/nightshift/
  overtime/workload كلها knowledge ← rush.
- normalizeCause عربي: عرس/جنازة/نقل/انقطاع/رضيع/جراحة/
  مستشفى/طوارئ كلها knowledge ← rush، وguessing/نسيت تبقى
  knowledge عمدًا وreading تبقى interpretation.
- normalizeConfidence: ‏pretty unsure وfairly doubtful و
  completely/totally uncertain وhighly doubtful وunsure at all
  وzero/no certainty وguessing randomly/random guess وثقتي
  ضعيفة/ما أعرف/حدس/ظن كانت mid ← low. maybe واحتمال كبير و
  fairly sure وأظن تبقى mid عمدًا.
- الإقلاع (studio+decisive): خام 299,505B ← 298,229B
  ‏(<300,000)، ومضغوط gzipSync ‏90,510B ← 90,869B (<300,000).

## البنود (20)
1. إجابة قصيرة عربية: عشرة/خمسة/واحد وألفان خاطئة؛ صارت
   2010/2005/2001.
2. إجابة قصيرة عربية: خمسة عشر/خمسة وعشرون وألفان خاطئة؛
   صارت 2015/2025.
3. إجابة قصيرة عربية: مئتان/ثلاثمئة/خمسمئة وعشرة آلاف خاطئة؛
   صارت 10200/10300/10500.
4. إجابة قصيرة عربية: عشرة وعشرة آلاف/خمسة وعشرة آلاف/عشرة
   ومليون خاطئة؛ صارت 10010/10005/1000010.
5. أسرار: jwt_key/vault_key/serial_key بقيمة متسربة في quality
   وtransport؛ محجوبة، وrotated/policy/expired/public_key
   بريء محفوظ.
6. أسرار: private_seed/secret_seed بقيمة متسربة في الاثنين؛
   محجوبة، وpolicy/promo_code بريء.
7. redactDeep: ‏healthRecords/patientHistory/bloodResults نجت
   من التصدير؛ محذوفة، وhealthRecordsCount/history محفوظة.
8. redactDeep: ‏financialRecords/bankAccounts/creditCards/
   passwords/secrets/tokens/apiKeys نجت؛ محذوفة، وtokenCount
   محفوظ.
9. redactDeep: ‏privateNotes/personalData/emailHistory/
   paymentHistory/orderHistory/diagnoses/treatments/
   vaccinations/insuranceInfo نجت؛ محذوفة، وtreatment/chat
   محفوظة.
10. بحث دهاليز/أسناخ/فصيصات/محاور/مشابك ناقصة في
    hybrid/studio/wb؛ كاملة في الثلاثة.
11. بحث سرر/برابخ/جزر/أنفاق/أعشاب ناقصة؛ كاملة في الثلاثة.
12. placeholders: تحت التطوير/جار التطوير/جاري التطوير/يتم
    التحضير/يتم التجهيز مرّت نهائية؛ تُرفض في studio وbridge.
13. placeholders: سيتم الإعداد/سيتم التحضير/لا يوجد محتوى بعد/
    لا محتوى بعد/فارغ حاليا/انتظرونا/ترقبوا مرّت؛ تُرفض، وقيد
    المراجعة بريئة.
14. placeholders: in development/being developed/being built/no
    content yet/awaiting upload/will be added/added soon مرّت؛
    تُرفض في الاثنين.
15. placeholders: check back later/check back soon/coming
    shortly/arriving soon/launching soon/opening soon/under
    maintenance/maintenance mode/temporarily unavailable/
    service unavailable مرّت؛ تُرفض، وwill be added tomorrow
    بريء.
16. normalizeSource: ‏exs/hrl/gleam/res/cr/ada/f90/f95/for/cob/
    cbl/asm/s/awk/sed/tcl/raku unknown-defaulted؛ نص مستنتج.
17. normalizeSource: ‏mk/thrift/pp/pug/njk/liquid/astro/cts/
    coffee/litcoffee/iced/re/rei/mli/sml/fun/sig/qml/ui/
    storyboard/xib/plist/strings/sum/mod/work/bazel/bzl/star/
    sky/jsonnet/libsonnet/cue/rego/sentinel/policy/hcl2
    unknown-defaulted؛ نص مستنتج، وyoutu.be/abc يبقى video.
18. أسباب moving/renovation/elderly/caregiving/housework/
    cooking/cleaning/shopping كانت knowledge؛ صارت rush.
19. أسباب cancelled/postponed/rescheduled/emergency/crisis/
    conflict/argument/nightshift/overtime/workload وعرس/جنازة/
    نقل/انقطاع/رضيع/جراحة/مستشفى/طوارئ كانت knowledge؛ صارت
    rush.
20. ثقة pretty unsure/fairly doubtful/completely uncertain/
    zero certainty/random guess/ثقتي ضعيفة/ما أعرف/حدس/ظن كانت
    mid؛ صارت low، وأظن تبقى mid.

## التحقق
- tests/bundle-v5200.test.mjs: ‏13/13.
- regression: 773/777 في تشغيل كامل (concurrency=4)؛ فشلان
  عربيان من تعديل هذه الدورة (تسعة وتسعون ألفا التُقطت
  9+90,000 ومليون ومئتان وخمسون ألفا) أُصلحا بحذف بديل
  العشرات+ألفا من المجموع المعكوس، وإعادة bundle-v5200+
  v5188+v5197 ‏37/37. الفشلان الآخران معروفان تحت الحمل:
  design-slice ينجح وحده وbackup ‏3/3 وحده. (تشغيل أول علق
  لامتلاء /tmp بملفات كروم مؤقتة من دورات سابقة؛ نُظّفت.)
- headless: load-current: ZERO console errors on load،
  والعنوان APEX 27 وselfTest function.
- نسخة 5.200 وكسر كاش المعدلة (?v=5.200 في index للوحدات
  الست، وservice-worker apex-27-v5.200).
- لا commit/push (بأمر الدورة).
