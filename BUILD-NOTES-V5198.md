# APEX v5.198 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.198 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): أعداد عربية بصيغة المثنى المنصوب/
المجرور (مئتين/مائتين/مئتي ألف/مائتي ألف/مئتي مليون/ألفين
وخمسمئة/ألف ومئتين/ألفين وعشرين/مليونين وخمسمئة/مليارين
وخمسمئة) بتطبيع عام إلى صيغة الرفع قبل القواعد القائمة، أسرار
root/admin _key وreset/invite _code في quality وtransport، وحقول
healthData/passwordHash/cookies في redactDeep، بحث أشعة/سكريات/
أفواه/مواد/جزيئات، placeholders قريبًا/سيتم إضافته/محتوى قادم/
قيد العمل/جار العمل/in progress/fill in/fill me/edit me/change me/
replace me/xxx، أنواع hs/ml/clj/ex/erl/dart/svelte/bash/nb، إحالة
view/clip/scene/episode/season، أسباب tiredness/gaming/tv/wifi/
debt/job/injury/surgery/hospital/wedding/funeral/holiday/vacation/
sleep/oversleeping/queue/waiting/زواج/عطلة/تأخر/انتظار، وثقة
not too sure/hardly sure/غير متأكد تماما/حائر/محتار. لا صور،
لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا يُحجب البريء (public_key/
promo_code يبقيان، وroot_key rotated/admin_key expired/
reset_code expired/invite_code required تبقى، وhealth/cookieCount/
hash/deviceId تبقى في التصدير)، وألا تُرفض placeholders بريئة
(in progress report/edit me please/محتوى قادم عن القلب/قيد العمل
على الدرس تبقى؛ لذا كلها قائمة بذاتها، وxxx لا تمسك ذيل سلسلة x
طويلة — كشفه regression في v5.184 فأُضيف حارس lookbehind)، وألا
تكسر خريطة بحثٍ مفردًا قائمًا (ألسن←لسان اصطدمت بسنّ الأسنان
«السن» فكشفها regression في v5.176 وحُذفت واستُبدلت بمواد/جزيئات)،
وأن يبقى zip/wasm/exe/torrent unknown وألا يكسر نوع جديد رابط
يوتيوب وأن يبقى النوع الصريح للمصدر غالبًا، وأن تبقى guessing/
نسيت knowledge وmaybe/احتمال كبير/fairly sure mid وخمس العارية≠5
(قرارات سابقة)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا
(قُلّصت مسافة بادئة واحدة من 900 سطر عميق في studio لتعويض
الإضافات)، وألا يكسر تطبيع المثنى مئتا ألف وملياران ونصف.
نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة عربية: مئتين/مائتين/مئتين وواحد كانت خاطئة؛ صارت
  200/200/201 بتطبيع المثنى المنصوب إلى الرفع، ومئتان/مائتان
  تبقى صحيحة.
- إجابة قصيرة عربية: مئتي ألف/مائتي ألف/مئتي مليون كانت خاطئة؛
  صارت 200000/200000/200000000، ومئتا ألف/مئتان ألف تبقى صحيحة.
- إجابة قصيرة عربية: ألفين وخمسمئة/ألفين وخمسمائة/ألف ومئتين/
  ألفين وعشرين/ألفين ومئتين/مليونين وخمسمئة/مليارين وخمسمئة
  كانت خاطئة؛ صارت 2500/2500/1200/2020/2200/2000500/
  2000000500، وملياران ونصف تبقى صحيحة وخمس العارية ≠5.
- أسرار: root_key/admin_key/reset_code/invite_code (وroot-key/
  admin-key/reset-code) بقيمة كانت متسربة في quality وtransport؛
  صارت محجوبة في الاثنين، والبريء (public_key/promo_code بقيمة،
  root_key rotated، admin_key/reset_code expired، invite_code
  required) محفوظ.
- redactDeep: ‏3 حقول حساسة (healthData/passwordHash/cookies)
  نجت من التصدير ← محذوفة، وhealth/cookieCount/hash/deviceId/
  location محفوظة.
- بحث أشعة/سكريات/أفواه/مواد/جزيئات غائبة في الثلاثة ← كاملة
  5/5 في hybrid وstudio وwb، وأسنان تجد السن وحكماء الحكيم،
  وكتب لا تجد الكاتب.
- placeholders: ‏قريبًا (بالتنوين، بينما قريبا كانت تُرفض)/سيتم
  إضافته/سيتم اضافته/محتوى قادم/قيد العمل/جار العمل/جارٍ العمل/
  جاري العمل مرّت نهائية في studio وbridge ← تُرفض في الاثنين
  (كلها قائمة بذاتها)، وبريئة (محتوى قادم عن القلب، قيد العمل
  على الدرس) محفوظة.
- placeholders: ‏in progress/fill in/fill me/edit me/change me/
  replace me مرّت نهائية في الاثنين وxxx في bridge فقط ← تُرفض
  في الاثنين، وبريئة (in progress report، edit me please،
  pending diagnosis + سلسلة x طويلة) محفوظة.
- normalizeSource: ‏hs/ml/clj/ex/erl/dart/svelte/bash/nb كانت
  unknown-defaulted ← نص مستنتج kind_inferred، والصريح يغلب،
  وyoutu.be/abc يبقى video، وzip/wasm/exe/torrent تبقى
  unknown-defaulted.
- citeLabel: ‏view/clip/scene/episode/season فارغة ← عرض/مقطع/
  مشهد/حلقة/موسم مسماة، وview:0/clip:0 فارغان.
- normalizeCause: ‏tiredness/gaming/tv/wifi/debt/job/injury/
  surgery/hospital/wedding/funeral/holiday/vacation/sleep/
  oversleeping/queue/waiting كلها knowledge ← rush.
- normalizeCause عربي: زواج/عطلة/تأخر/انتظار كلها knowledge ←
  rush (تأخير كانت rush أصلًا)، وguessing/نسيت تبقى knowledge
  عمدًا وreading تبقى interpretation.
- normalizeConfidence: ‏not too sure/hardly sure/غير متأكد
  تماما/غير متأكد تمامًا/حائر/محتار كانت mid ← low. maybe
  واحتمال كبير وfairly sure تبقى mid عمدًا.
- الإقلاع (studio+decisive): خام 299,475B ← 299,311B
  ‏(<300,000)، ومضغوط gzipSync ‏89,893B ← 90,101B (<300,000).

## البنود (20)
1. إجابة قصيرة عربية: مئتين/مائتين خاطئة؛ صارت 200.
2. إجابة قصيرة عربية: مئتين وواحد خاطئة؛ صارت 201.
3. إجابة قصيرة عربية: مئتي ألف/مائتي ألف خاطئة؛ صارت 200000.
4. إجابة قصيرة عربية: مئتي مليون خاطئة؛ صارت 200000000.
5. إجابة قصيرة عربية: ألفين وخمسمئة/خمسمائة خاطئة؛ صارت 2500.
6. إجابة قصيرة عربية: ألف ومئتين/ألفين وعشرين/ألفين ومئتين
   خاطئة؛ صارت 1200/2020/2200.
7. إجابة قصيرة عربية: مليونين وخمسمئة/مليارين وخمسمئة خاطئة؛
   صارت 2000500/2000000500.
8. أسرار: root_key/admin_key بقيمة متسربة في quality
   وtransport؛ محجوبة، وrotated/expired/public_key بريء محفوظ.
9. أسرار: reset_code/invite_code بقيمة متسربة في quality
   وtransport؛ محجوبة، وexpired/required/promo_code بريء محفوظ.
10. redactDeep: ‏healthData/passwordHash نجت من التصدير؛
    محذوفة، وhealth/hash محفوظة.
11. redactDeep: ‏cookies نجت من التصدير؛ محذوفة، وcookieCount/
    deviceId محفوظة.
12. بحث أشعة/سكريات غائبة في hybrid/studio/wb؛ كاملة في الثلاثة.
13. بحث أفواه/مواد/جزيئات غائبة في الثلاثة؛ كاملة، وأسنان
    تجد السن (ألسن رُفضت لاصطدامها بالسن).
14. placeholders: ‏قريبًا/سيتم إضافته/سيتم اضافته مرّت نهائية؛
    تُرفض في studio وbridge.
15. placeholders: ‏محتوى قادم/قيد العمل/جار العمل/جارٍ العمل/
    جاري العمل مرّت نهائية؛ تُرفض في الاثنين، ومحتوى قادم عن
    القلب بريء.
16. placeholders: ‏in progress/fill in/fill me مرّت نهائية؛
    تُرفض في الاثنين، وin progress report بريء.
17. placeholders: ‏edit me/change me/replace me مرّت في
    الاثنين وxxx في bridge؛ تُرفض في الاثنين، وedit me please
    وسلسلة x الطويلة بريئة.
18. normalizeSource: ‏hs/ml/clj/ex/erl/dart/svelte/bash/nb
    unknown-defaulted؛ نص مستنتج، وyoutu.be/abc يبقى video.
19. citeLabel: ‏view/clip/scene/episode/season فارغة؛ مسماة.
20. أسباب tiredness/gaming/tv/wifi/debt/job/injury/wedding/
    sleep/queue/زواج/عطلة/تأخر/انتظار كانت knowledge؛ صارت
    rush، وثقة not too sure/hardly sure/غير متأكد تماما/حائر/
    محتار كانت mid؛ صارت low.

## التحقق
- tests/bundle-v5198.test.mjs: ‏14/14.
- regression: 749/751 في تشغيل كامل (concurrency=4)؛ الفشلان
  full backup round-trip وdesign slice 2 (المعروفان تحت الحمل)،
  وكلاهما ينجح وحده (backup 3/3، design-slice 3/3). تشغيل أول
  كشف xxx تمسك ذيل سلسلة x (v5.184) وألسن تصطدم بالسن (v5.176)
  فأُصلحا قبل التشغيل النهائي، ونسخًا مهربّة 5\.197 في اختبارات
  قديمة فحُدّثت.
- headless: load-current: ZERO console errors on load،
  والعنوان APEX 27 وselfTest function.
- نسخة 5.198 وكسر كاش المعدلة (?v=5.198 في index للوحدات
  الست، وservice-worker apex-27-v5.198).
- لا commit/push (بأمر الدورة).
