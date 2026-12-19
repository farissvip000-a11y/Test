# APEX v5.181 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.181 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(gonorrhoea/bacteraemia/faeces/grey…)، أعداد عربية
‏(اثنا عشر/ثلاثون/مئتان/ألفان/واحد ونصف) وجهات تشريحية
‏(إنسي/وحشي/قريب/بعيد/سطحي/عميق…) ووحدات
ملليلتر/سنتيمتر/نبضة بالدقيقة، أسرار pin code/recovery/
session id/seed phrase/account number/wifi/كلمة سر الواي فاي،
جمع تكسير نوى/شفاه/خدود/جفون/رموش…، placeholders
coming soon/قيد الإنشاء/أدخل هنا، أنواع fb2/cbz/chm/xps،
إحالة معادلة/درس/دقيقة/طابع زمني نصي/مديات، أسباب/ثقة
مكتوبة، كيانات &laquo;/&phi;/&harr;، وfmtMB للصفر.
لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(banana لا تساوي gonorrhea، وحشي لا يساوي medial، 13 لا
تساوي اثنا عشر)، وألا يُحجب البريء (pin code length/recovery
code concept/seed phrase explained/كلمة السر مهمة/رقم الحساب
مهم/bearer token format تبقى مقروءة)، وألا تتجاوز وحدتا
الإقلاع 300KB (ضُغطت تعليقات تاريخية قديمة v5.16x/v5.17x في
studio/decisive؛ تاريخها في git وملاحظات البناء)، وأن يبقى
النوع الصريح للمصدر غالبًا، وألا يُخطف «سنة» (year) لصالح
ألسنة/لسان فتُركت ألسنة عمدًا. نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- بحث 49 زوجًا (خلايا…إنزيمات): hybrid ‏29/49 وstudio ‏23/49
  وwb ‏23/49 ← 48/49 في الثلاثة (ألسنة متروكة عمدًا: سنة=year)،
  وخدود لا تجد الكبد.
- إجابة قصيرة بريطانية 38 صيغة: 19/38 ← 38/38.
- إجابة قصيرة عربية 32 صيغة (اثنا عشر…نبضة بالدقيقة):
  ‏8/32 ← 30/32 (خمس/ضعف غامضتان متروكتان)، ووحشي≠medial خطأ.
- أسرار 15 صيغة: quality وtransport تسرّبت فيهما ← 15/15
  في الاثنين؛ و«كلمة السر مهمة/قوية» و«bearer token format»
  كانت تُحجب خطأ فأُصلحت.
- placeholders ‏coming soon/قيد الإنشاء/أدخل هنا…: studio وbridge
  قبلاها نهائية ← تُرفض، وtodo list بريئة.
- normalizeSource: ‏fb2/azw/tex/ipynb/cbz/cbr/psd/eps/chm/xps/
  ps/mid/aiff/amr كانت unknown-defaulted ← kind_inferred بأنواعها.
- الإقلاع (studio+decisive): 295,122B < 300,000 بضغط تعليقات
  تاريخية قديمة في studio/decisive.

## البنود (20)
1. إجابة قصيرة: gonorrhoea/amenorrhoea/dysmenorrhoea ≠ US؛ تُطوى.
2. إجابة قصيرة: bacteraemia/septicaemia/hyperglycaemia/
   hypokalaemia/hyperkalaemia/hypocalcaemia/hyponatraemia/
   dyslipidaemia ≠ US؛ تُطوى.
3. إجابة قصيرة: faeces/foetal/grey/haemothorax/ischaemia/
   anaesthetic/paediatrics ≠ US؛ تُطوى (foetal بالاتجاهين).
4. إجابة قصيرة: اثنا عشر/ثلاثة عشر…تسعة عشر ≠ 12…19؛ تُطوى.
5. إجابة قصيرة: ثلاثون…تسعون/مئتان/ألفان/واحد ونصف ≠
   ‏30…90/200/2000/1.5.
6. إجابة قصيرة: إنسي/وحشي/قريب/بعيد/سطحي/عميق/ظهري/بطني/
   رأسي/ذيلي ≠ medial/lateral/proximal/distal/superficial/
   deep/dorsal/ventral/cranial/caudal.
7. إجابة قصيرة: ٥٠٠ ملليلتر/١٠ سنتيمتر/٥ مليمتر/٦٠ نبضة
   بالدقيقة ≠ ml/cm/mm/bpm؛ تُطوى.
8. redactSecrets: ‏pin code/recovery code/backup code تسرّبت.
9. redactSecrets: ‏session id/authorization/api key is/مفتاح API
   تسرّبت (بشرط رقم حتى لا يُحجب authorization concept).
10. redactSecrets: ‏seed phrase/account number/رقم الحساب/wifi
    password/كلمة سر الواي فاي/bearer token القصير تسرّبت،
    و«كلمة السر مهمة» حُجبت خطأ؛ أُصلحا.
11. redactDeep: ‏recoveryCode/backupCode/seedPhrase/
    accountNumber/mnemonic صُدّرت؛ pinCount/author تبقى.
12. transport redact: نفس الصيغ + wi-fi password: تسرّب،
    و«bearer token format» حُجب خطأ؛ أُصلحا.
13. بحث hybrid: نوى/شفاه/خدود/جفون/رموش/حواجب/كواحل/معاصم/
    صدور/بطون/ظهور/رقاب/وجوه/جباه/أنوف/حناجر/أطحلة/مبايض/
    أثداء غائبة؛ ضمن 29/49 ← 48/49.
14. بحث studio: نفسها + أطراف/أصابع/أظافر/أكتاف/أقدام/أرحام؛
    ‏23/49 ← 48/49.
15. بحث wb: نفسها؛ 23/49 ← 48/49.
16. placeholders: ‏coming soon/under construction/قيد الإنشاء/
    سيتم إضافته لاحقا/to be added/insert here/أدخل هنا/اكتب هنا/
    placeholder text/نص تجريبي مرّت نهائية في studio وbridge؛
    تُرفض وtodo list بريئة.
17. normalizeSource: ‏fb2/azw/tex/ipynb→text وcbz/cbr/psd/eps→image
    وchm→web وxps/ps→pdf وmid/aiff/amr→audio؛ والصريح يغلب.
18. citeLabel: معادلة/درس/سؤال/وحدة/جزء/دقيقة/طابع «01:30»
    فارغة، ومديات شكل/جدول/فصل تُختصر لبدايتها، وصفحة/شريحة
    «3-5» فارغة؛ تُسمّى كلها.
19. normalizeCause: ‏time pressure/ran out of time/خلص الوقت/
    slip/ضغطت غلط/tired/distracted/calculation كلها knowledge؛
    تُصنّف rush/understanding/interpretation. وnormalizeConfidence:
    ‏متأكد تماما/definitely/ثقة كاملة/maybe/ربما/quite sure/
    not confident/بدون ثقة/guessing كلها mid؛ تُصنّف.
20. stripHtml: ‏&laquo;/&raquo;/&phi;/&Phi;/&harr;/&minus;/&cong;
    و&ensp;/&zwnj; بقيت مشفرة؛ فُكّت. وfmtMB: ‏0 ظهرت 0MB؛
    صارت 0B (متسقة مع 512B؛ حُدّث تأكيدان قديمان). ونسخة/كاش 5.181.

## النسخة
5.181 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.181)؛ روابط
?v=5.181 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت.
الإقلاع (studio+decisive) 295,122B < 300,000 بضغط تعليقات تاريخية
قديمة v5.16x/v5.17x في studio/decisive (تاريخها في git وملاحظات
البناء السابقة).

## الاختبارات
- tests/bundle-v5181.test.mjs: ‏10 اختبارات: 10/10.
- Regression كامل: 551 اختبارًا؛ 548 ناجحة في التشغيل المتوازي
  و3 إخفاقات: تأكيدا fmtMB القديمـان (0MB) حُدّثا لـ0B ونجحا،
  وملف backup-full أخفق تحت التوازي ونجح منفردًا (44/44 مع
  bundle-v5170/v5175). لا إخفاقات متبقية معروفة.
- فحص headless (load-current، بلا صور): أقلع RTL بصفر أخطاء كونسول.
  نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
