# APEX v5.192 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.192 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(apologised/memorised/immunised)، أعداد عربية (ثلاثة أنصاف/صفر
فاصلة خمسة/مئة وخمسة عشر)، أسرار access/confirmation code
وcookie وكلمة المرور المؤقتة/رقم التحقق/رمز التفعيل/رمز
الاستعادة في quality وtransport، وحقول height/age/phone/
address/insuranceId في redactDeep، بحث محامون/قضاة/وزراء/جنود،
placeholders untitled/FIXME/أضف عنوانا، أنواع cfg/mjs/cjs/
json5، إحالة subheading/map/symptom، أسباب كسول/نعسان/lazy،
وثقة يقين كامل/بالصدفة/coin flip. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(خمس تبقى خمسة لا خُمسًا، فلم تُضف ككسر)، وألا يُحجب البريء
‏(access code expired/cookie policy 2024/رمز التفعيل منتهي تبقى،
وlatitude/longitude/accountId/deviceId/passportExpiry تبقى في
التصدير بقرار v5.190 — كشفها regression فتُراجع عنها وحدها)،
وألا تُرفض placeholders بريئة (untitled analysis/عنوان جديد
مهم/اكتب النص كاملا/FIXME list تبقى، وadd heading/add title
بريئتان بقرار سابق فلم تُضفا)، وألا تجد كتب الكاتب، وأن يبقى
zip/wasm/exe/tar/gz/bin/dat unknown بقرار سابق، وأن يبقى النوع
الصريح للمصدر غالبًا، وأن تبقى guessing إلا knowledge وmaybe
إلا mid (تصميم مقصود)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا
ومضغوطًا (حُذفت أسطر فارغة وقُصّرت تعليقات في وحدتي الإقلاع
لتعويض الإضافات). نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية: apologised/memorised/immunised
  وapologising/memorising/immunising كانت ≠ US؛ صارت تُطوى
  ‏(6/6).
- إجابة قصيرة عربية: ثلاثة أنصاف/خمسة أنصاف/صفر فاصلة خمسة/
  مئة وخمسة عشر/مئة وثلاثة عشر/مئة وتسعة عشر كانت خاطئة؛
  صارت 1.5/2.5/0.5/115/113/119. وخمس تبقى 5 لا 0.2.
- أسرار: 7 صيغ متسربة (access code/confirmation code/cookie
  بقيمة أبجدية رقمية — access/confirmation كانتا أرقامًا فقط —
  وكلمة المرور المؤقتة/رقم التحقق/رمز التفعيل/رمز الاستعادة)
  في quality وtransport؛ صارت محجوبة 7/7 في الاثنين، والبريء
  ‏(access code expired/cookie policy 2024/رمز التفعيل منتهي)
  محفوظ.
- redactDeep: ‏42 حقلًا (height/weight/bmi/gender/age/birthDate/
  phone/mobile/address/city/country/zipCode/postalCode/
  bloodGroup/chronicDiseases/medications/surgeries/
  familyHistory/smokingStatus/alcoholUse/pregnancyStatus/
  insuranceId/memberId/userId/salaryBand/income/debt/
  loanAmount/bankBalance/cardLast4/motherName/fatherName/
  spouse/children/emergencyPhone/workAddress/licenseNumber/
  plateNumber/vin/deviceSerial/mac/uuid/fingerprintId) نجت من
  التصدير ← محذوفة، وlatitude/longitude/accountId/deviceId/
  passportExpiry/swiftCode/bankName محفوظة بقرار سابق.
- بحث محامون/قضاة/وزراء/رؤساء/ملوك/أمراء/جنود/ضباط/عمال/تجار
  ‏(10 أزواج) غائبة في الثلاثة وفلاحون غائبة في studio (حرف الفاء
  كان يُبتلع كبادئة) ← كاملة في hybrid/studio/wb، وكتب لا تجد
  الكاتب.
- placeholders: ‏19 صيغة (click here to add title/double click
  to edit/edit this text/FIXME/untitled/untitled slide/new
  slide/slide title/.../---/***/أضف عنوانا/أضف نصا/اكتب
  العنوان/اكتب النص/عنوان جديد/نص جديد/بدون عنوان/شريحة بدون
  عنوان) مرّت نهائية ← تُرفض في studio وbridge معًا، وبريئة
  ‏(untitled analysis/عنوان جديد مهم/اكتب النص كاملا/FIXME
  list/add heading/add title) محفوظة.
- normalizeSource: ‏cfg/mjs/cjs/json5 كانت unknown-defaulted ←
  نص مستنتج kind_inferred، والصريح يغلب، وzip/wasm/exe/tar/gz/
  bin/dat تبقى unknown بقرار سابق.
- citeLabel: ‏11 مفتاحًا (subheading/map/vital/finding/symptom/
  sign/diagnosis/treatment/mechanism/type/class) فارغة ←
  مسماة، وsubheading:0 فارغ.
- normalizeCause: كسول/كسل/نعسان/جعان/عطشان/مرهق/مصدع/دوخة/
  قلقان/مشتت/سرحان/بطيء/إشارة خاطئة/وحدة خاطئة/lazy/bored/
  hungry/thirsty/exhausted/dizzy/stressed/nervous/daydreaming/
  slow/too slow كلها knowledge ← rush، وفهم خاطئ ←
  understanding، وترجمة خاطئة ← interpretation. guessing تبقى
  knowledge عمدًا.
- normalizeConfidence: متأكد مرة/يقين كامل/متيقن تماما صارت
  high، وغير متأكد أبدا/ما عندي أي فكرة/تخمين كامل/بالصدفة/
  zero idea/total guess/pure luck/not really sure/barely sure
  صارت low، وcoin flip/غالبا/على الأرجح صارت mid صراحة.
  maybe تبقى mid عمدًا.
- الإقلاع (studio+decisive): خام 299,215B ← 299,966B
  ‏(<300,000)، ومضغوط gzipSync ‏88,174B (<300,000).

## البنود (20)
1. إجابة قصيرة: apologised/memorised/immunised ≠ US؛ تُطوى.
2. إجابة قصيرة: apologising/memorising/immunising ≠ US؛ تُطوى.
3. إجابة قصيرة: ثلاثة أنصاف/خمسة أنصاف/سبعة أنصاف ≠ أعدادها؛
   تُحسب (أنصاف غابت من مقامات الكسور).
4. إجابة قصيرة: صفر فاصلة خمسة/صفر فاصلة خمسة وعشرون ≠
   0.5/0.25؛ تُحسب (صفر غاب من الجزء الصحيح).
5. إجابة قصيرة: مئة وخمسة عشر/ثلاثة عشر/تسعة عشر ≠ أعدادها؛
   تُحسب، وخمس تبقى خمسة.
6. redactSecrets: access/confirmation code بقيمة أبجدية رقمية
   تسرّبت (أرقام فقط كانت تُحجب) في quality وtransport؛ تُحجب،
   وexpired/required بريئة.
7. redactSecrets: cookie عارية بقيمة أبجدية رقمية تسرّبت في
   الاثنين؛ تُحجب ببوابة رقم، وcookie policy/banner بريئة.
8. redactSecrets: كلمة المرور المؤقتة/رقم التحقق تسرّبتا في
   الاثنين؛ تُحجبان، ومطلوب بريء.
9. redactSecrets: رمز التفعيل/رمز الاستعادة تسرّبا في الاثنين؛
   يُحجبان، ومنتهي بريء.
10. redactDeep: height/weight/bmi/gender/age/birthDate/
    bloodGroup/chronicDiseases/medications/surgeries/
    familyHistory/smokingStatus/alcoholUse/pregnancyStatus نجت
    من التصدير؛ تُحذف.
11. redactDeep: phone/mobile/address/city/country/zipCode/
    postalCode/insuranceId/memberId/userId/salaryBand/income/
    debt/loanAmount/bankBalance/cardLast4/motherName/
    fatherName/spouse/children/emergencyPhone/workAddress/
    licenseNumber/plateNumber/vin/deviceSerial/mac/uuid/
    fingerprintId نجت؛ تُحذف، وlatitude/accountId/deviceId/
    passportExpiry بريئة بقرار v5.190.
12. بحث hybrid/studio/wb: محامون/قضاة/وزراء/رؤساء/ملوك/أمراء
    غائبة؛ كاملة في الثلاثة.
13. بحث hybrid/studio/wb: جنود/ضباط/عمال/تجار غائبة وفلاحون
    ناقصة في studio؛ كاملة في الثلاثة، وكتب لا تجد الكاتب.
14. placeholders: click here to add title/double click to
    edit/edit this text/FIXME مرّت نهائية في studio وbridge؛
    تُرفض، وFIXME list بريئة.
15. placeholders: untitled/untitled slide/new slide/slide
    title/.../---/*** عارية مرّت؛ تُرفض، وuntitled analysis
    و... ellipsis بريئتان.
16. placeholders: أضف عنوانا/أضف نصا/اكتب العنوان/اكتب النص/
    عنوان جديد/نص جديد/بدون عنوان/شريحة بدون عنوان مرّت؛
    تُرفض، وعنوان جديد مهم واكتب النص كاملا بريئتان، وadd
    heading/add title بريئتان بقرار سابق.
17. normalizeSource: cfg/mjs/cjs/json5 كانت unknown-defaulted؛
    صارت نصًا مستنتجًا، وzip/wasm/bin/dat يبقى unknown بقرار
    سابق، والصريح يغلب.
18. citeLabel: subheading/map/vital/finding/symptom/sign/
    diagnosis/treatment/mechanism/type/class فارغة؛ تُسمّى.
19. normalizeCause: كسول/نعسان/lazy وأخواتها (25) knowledge؛
    صارت rush، وفهم خاطئ understanding وترجمة خاطئة
    interpretation.
20. normalizeConfidence: يقين كامل/بالصدفة/coin flip وأخواتها
    كانت mid افتراضيًا؛ صارت درجاتها.
    + نسخة/كاش 5.192 وأسطر فارغة/تعليقات إقلاع مضغوطة.

## النسخة
5.192 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.192)؛ روابط
?v=5.192 للوحدات الست المعدّلة (quality/studio/decisive/
transport/bridge/wb-anatomy). تأكيدات النسخة القديمة في
الاختبارات حُدّثت (47 ملفًا، بما فيها الصيغ المهربة 5\.191 في
regex). الإقلاع (studio+decisive) خام 299,966B ومضغوط
88,174B، كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5192.test.mjs: ‏11 اختبارًا: 11/11.
- Regression كامل: 675 اختبارًا؛ 674 ناجحة وإخفاق واحد:
  backup-full (توازٍ معروف، نجح منفردًا 3/3). كشف regression
  أولًا تعارض latitude/accountId/deviceId/passportExpiry مع
  قرار v5.190 فتُراجع عنها (v5190+v5191+v5192 معًا 35/35 بعد
  الإصلاح). لا إخفاقات متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL بنص
  عربي ونسخة decisive/zolai ‏5.192 بصفر أخطاء كونسول. نُظّفت
  بروفايل Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
