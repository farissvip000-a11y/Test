# APEX v5.199 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.199 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): أعداد عربية مؤنثة المثنى
(اثنتان/اثنتين/اثنتي عشرة) ومجاميع معكوسة الترتيب (مئتان وألفان/
مئتين وألفين/خمسمئة وألفان/عشرون وألفان/مئتان وألف)، أسرار
service/refresh _key وauth/access/private/secret _code في quality
وtransport مع بريء policy، وحقول medicalRecords/diagnosisHistory/
labResults/prescriptions/chatHistory في redactDeep، بحث مناطق/
حدود/ضفائر/كهوف/تلاليف/أمشاط/ألواح/أقواس/أقنية/تراقي،
placeholders قيد التحضير/قيد التجهيز/تحت الإعداد/سيتم الرفع/
نعمل عليه/stay tuned/not ready yet/under preparation/coming up،
أنواع groovy/kts/m/mm/el/lisp/fs/nim/zig/sol/nix/elm/lean/sv/glsl،
أسباب commuting/childcare/rent/divorce/grief/طلاق/حزن/كسر/حمل،
وثقة not fully sure/somewhat doubtful/don't know/unknown/ثقتي صفر.
لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا يُحجب البريء (public_key/
promo_code يبقيان، وservice_key rotated/auth_code required/
access_code policy/private_code policy تبقى — أُضيف policy/format/
management لحارس البريء)، وألا تُرفض placeholders بريئة بسياق
(قيد التحضير للامتحان/سيتم الرفع غدًا/coming up next/stay tuned
for results تبقى؛ لذا كلها قائمة بذاتها، وقيد المراجعة حالة بريئة
قائمة كشفها regression في v5.183–v5.185 فحُذفت من القائمة)، وألا
تكسر خريطة بحثٍ مفردًا قائمًا (أسنان تجد السن وكتب لا تجد الكاتب)،
وأن يبقى zip/wasm/exe/torrent unknown وألا يكسر نوع جديد رابط
يوتيوب وأن يبقى النوع الصريح للمصدر غالبًا، وأن تبقى guessing/
نسيت knowledge وmaybe/احتمال كبير/fairly sure mid وخمس العارية≠5
(قرارات سابقة)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا
(قُلّصت مسافة بادئة واحدة من 1419 سطرًا عميقًا في studio وdecisive
لتعويض الإضافات)، وألا تكسر المجاميع المعكوسة الترتيب الطبيعي
(ألفين وخمسمئة/مئتين تبقى صحيحة). نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة عربية: اثنتان/اثنتين كانتا خاطئتين؛ صارتا 2،
  واثنتي عشرة خاطئة ← 12، واثنتا عشرة تبقى صحيحة وخمس العارية ≠5.
- إجابة قصيرة عربية: مئتان وألفان/مئتين وألفين/مائتان وألفان
  كانت خاطئة؛ صارت 2200، وخمسمئة وألفان 2500، وعشرون وألفان
  2020، ومئتان وألف 1200، والترتيب الطبيعي ألفين وخمسمئة يبقى.
- أسرار: service_key/refresh_key/auth_code/access_code/
  private_code/secret_code بقيمة كانت متسربة في quality
  وtransport؛ صارت محجوبة في الاثنين، والبريء (public_key/
  promo_code بقيمة، service_key rotated، auth_code required،
  access_code/private_code/secret_code policy) محفوظ.
- redactDeep: ‏5 حقول حساسة (medicalRecords/diagnosisHistory/
  labResults/prescriptions/chatHistory) نجت من التصدير ← محذوفة،
  وmedicalRecordsCount/labResult/history/chat محفوظة.
- بحث مناطق/حدود/ضفائر/كهوف/تلاليف غائبة في الثلاثة ← كاملة
  5/5 في hybrid وstudio وwb، وأمشاط/ألواح/أقواس/أقنية كانت
  hybrid فقط وتراقي غائبة ← كاملة 5/5 في الثلاثة، وأسنان تجد
  السن وكتب لا تجد الكاتب.
- placeholders: قيد التحضير/قيد التجهيز/تحت الإعداد/جار الإعداد/
  جاري التحضير/سيتم الرفع/سيتم النشر/يرفع لاحقا/المحتوى غير
  جاهز/غير جاهز بعد/لم يجهز بعد/نعمل عليه/يتم إعداده مرّت
  نهائية في studio وbridge ← تُرفض في الاثنين (كلها قائمة
  بذاتها)، وبريئة بسياق (قيد التحضير للامتحان، سيتم الرفع غدًا،
  قيد المراجعة) محفوظة.
- placeholders: stay tuned/watch this space/more details soon/
  to be uploaded/will be uploaded/upload pending/not ready yet/
  not yet ready/under preparation/in preparation/being prepared/
  being written/coming up/content coming/more soon/available
  soon مرّت نهائية ← تُرفض في الاثنين، وبريئة (coming up next،
  stay tuned for results، not ready yet for discharge) محفوظة.
- normalizeSource: ‏groovy/kts/m/mm/pm/vim/el/lisp/cl/scm/rkt/
  fs/fsx/vb/pas/d/nim/zig/v/sol/move/cairo/nix/dhall/purs/elm/
  idr/agda/lean/vhd/vhdl/sv/svh/cu/cuh/metal/glsl/hlsl/wgsl/
  comp/vert/frag كانت unknown-defaulted ← نص مستنتج
  kind_inferred، والصريح يغلب، وyoutu.be/abc يبقى video،
  وzip/wasm/exe/torrent تبقى unknown-defaulted.
- normalizeCause: ‏commuting/childcare/eldercare/rent/bills/
  loan/mortgage/divorce/bereavement/grief/loneliness/bullying/
  equipment/flooding/earthquake/war/visa/passport/accident/
  fracture/pregnancy/breastfeeding كلها knowledge ← rush.
- normalizeCause عربي: طلاق/حزن/وحدة/تنمر/فقر/إدمان/تدخين/
  حادث/كسر/حمل/رضاعة كلها knowledge ← rush، وguessing/نسيت
  تبقى knowledge عمدًا وreading تبقى interpretation.
- normalizeConfidence: ‏not fully/entirely/completely sure و
  somewhat/rather/quite doubtful وdeeply/utterly unsure و
  completely/totally clueless وdon't know/dont know/do not know/
  unknown وغير متأكد كليا/كليًا/ثقتي صفر/تخمين عشوائي/إجابة
  عشوائية كانت mid ← low. maybe واحتمال كبير وfairly sure
  تبقى mid عمدًا.
- الإقلاع (studio+decisive): خام 299,311B ← 299,505B
  ‏(<300,000)، ومضغوط gzipSync ‏90,101B ← 90,510B (<300,000).

## البنود (20)
1. إجابة قصيرة عربية: اثنتان/اثنتين خاطئتان؛ صارتا 2.
2. إجابة قصيرة عربية: اثنتي عشرة خاطئة؛ صارت 12.
3. إجابة قصيرة عربية: مئتان وألفان/مئتين وألفين/مائتان وألفان
   خاطئة؛ صارت 2200.
4. إجابة قصيرة عربية: خمسمئة وألفان/عشرون وألفان/مئتان وألف
   خاطئة؛ صارت 2500/2020/1200.
5. أسرار: service_key/refresh_key بقيمة متسربة في quality
   وtransport؛ محجوبة، وrotated/expired/public_key بريء محفوظ.
6. أسرار: auth_code/access_code/private_code/secret_code بقيمة
   متسربة في الاثنين؛ محجوبة، وrequired/policy/promo_code بريء.
7. redactDeep: ‏medicalRecords/diagnosisHistory نجتا من
   التصدير؛ محذوفتان، وmedicalRecordsCount/history محفوظة.
8. redactDeep: ‏labResults/prescriptions/chatHistory نجت؛
   محذوفة، وlabResult/chat محفوظة.
9. بحث مناطق/حدود غائبة في hybrid/studio/wb؛ كاملة في الثلاثة.
10. بحث ضفائر/كهوف/تلاليف غائبة في الثلاثة؛ كاملة.
11. بحث أمشاط/ألواح/أقواس/أقنية hybrid فقط وتراقي غائبة؛
    كاملة في الثلاثة.
12. placeholders: قيد التحضير/قيد التجهيز/تحت الإعداد/جار
    الإعداد/جاري التحضير مرّت نهائية؛ تُرفض في studio وbridge.
13. placeholders: سيتم الرفع/سيتم النشر/يرفع لاحقا/المحتوى غير
    جاهز/غير جاهز بعد/لم يجهز بعد/نعمل عليه مرّت؛ تُرفض،
    وقيد المراجعة بريئة.
14. placeholders: stay tuned/watch this space/more details
    soon/to be uploaded/will be uploaded/upload pending مرّت؛
    تُرفض في الاثنين.
15. placeholders: not ready yet/not yet ready/under preparation/
    in preparation/being prepared/being written/coming up/
    content coming/more soon/available soon مرّت؛ تُرفض،
    وcoming up next بريء.
16. normalizeSource: ‏groovy/kts/m/mm/pm/vim/el/lisp/cl/scm/
    rkt unknown-defaulted؛ نص مستنتج.
17. normalizeSource: ‏fs/fsx/vb/pas/d/nim/zig/v/sol/move/cairo/
    nix/dhall/purs/elm/idr/agda/lean/vhd/vhdl/sv/svh/cu/cuh/
    metal/glsl/hlsl/wgsl/comp/vert/frag unknown-defaulted؛
    نص مستنتج، وyoutu.be/abc يبقى video.
18. أسباب commuting/childcare/eldercare/rent/bills/loan/
    mortgage/divorce/bereavement/grief/loneliness/bullying
    كانت knowledge؛ صارت rush.
19. أسباب equipment/flooding/earthquake/war/visa/passport/
    accident/fracture/pregnancy وطلاق/حزن/وحدة/تنمر/فقر/
    إدمان/تدخين/حادث/كسر/حمل/رضاعة كانت knowledge؛ صارت rush.
20. ثقة not fully sure/somewhat doubtful/don't know/unknown/
    غير متأكد كليا/ثقتي صفر/تخمين عشوائي كانت mid؛ صارت low.

## التحقق
- tests/bundle-v5199.test.mjs: ‏13/13.
- regression: 762/764 في تشغيل كامل (concurrency=4)؛ الفشلان
  full backup round-trip وlast content under nav (المعروفان تحت
  الحمل)، وكلاهما ينجح وحده (backup 3/3، quality-slice 12/12).
  تشغيل أول كشف قيد المراجعة بريئة قائمة (v5.183–v5.185)
  فحُذفت من placeholders قبل التشغيل النهائي، ونسخًا مهربّة
  5\.198 في اختبارات قديمة فحُدّثت.
- headless: load-current: ZERO console errors on load،
  والعنوان APEX 27 وselfTest function.
- نسخة 5.199 وكسر كاش المعدلة (?v=5.199 في index للوحدات
  الست، وservice-worker apex-27-v5.199).
- لا commit/push (بأمر الدورة).
