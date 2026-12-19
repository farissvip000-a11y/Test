# APEX v5.183 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.183 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(colour/metre/recognise/haematology)، أعداد عربية
‏(مئة/مئة وخمسون/ألف ومئة/إحدى وعشرون/اثنتان وعشرون)،
اتجاهات (وسطي/جانبي/أيمن/أيسر/فوق/تحت/راحي/أخمصي/منقاري/
نفس الجانب/الجانب المقابل)، وحدات (مليلتر/بوصة/رطل/أونصة/
مليمتر زئبق/نانومول/ميكرومول + h/min/s)، أسرار session/api
token وotp code وmaster/signing/auth/access key وwebhook
secret وsecurity answer ومفتاح الوصول، مثنى (حاجبان/فكان/
وجنتين…)، placeholders ‏insert image here/صورة هنا/dummy text،
أنواع rst/adoc/fasta/cif/parquet/sqlite، إحالة طبعة/وحدة
تعليمية/فصل دراسي/عام/صورة/تمرين وصفحة 3b وفصل 3-4،
أسباب/ثقة مكتوبة، كيانات &sigmaf;/&oline;/&Aacute;، وتاريخ
ISO مستحيل بوقت أو بشرطة مائلة في ymdOf. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(مئة وستون لا تساوي 150، جانبي لا يساوي medial، حاجبان لا
تجد الكبد)، وألا يُحجب البريء (master key concept/security
answer format/مفتاح الوصول مهم/otp code length/image of the
heart/صورة القلب/dummy variable تبقى مقروءة)، وألا تُعامل
swift code كسرّ (معرّف بنكي علني) ولا zip كنص ولا قيد
المراجعة/نسخة تجريبية كplaceholder (حالة مشروعة)، وألا
تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا، وأن يبقى النوع
الصريح للمصدر غالبًا، وألا يبتلع تعليقٌ كودًا في نفس السطر
‏(وقع مرتين في القطع الأول — وحدات/بريطاني — وأُصلح ومختبَر:
سنتيمتر/نبضة/coeliac/haematuria). نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية 30 صيغة: 22/30 ← 30/30.
- إجابة قصيرة عربية 21 صيغة (مئة…اثنتان وعشرون): 15/21 ← 21/21.
- اتجاهات 21 صيغة: 10/21 ← 21/21.
- وحدات 20 صيغة: 10/20 ← 20/20.
- أسرار 20 صيغة: quality ‏15/20 وtransport ‏17/20 ← 19/20
  في الاثنين (swift متروك عمدًا)؛ ومفاتيح master/signing/
  auth/access وwebhook/security: ‏quality ‏0/6 وtransport
  ‏1/6 ← 6/6 في الاثنين؛ والبريء محفوظ.
- بحث 30 زوجًا: hybrid/studio/wb كلها 25/30 ← 30/30؛
  ومثنى إضافي 23 زوجًا: hybrid/wb ‏13/23 وstudio ‏10/23
  ← 23/23 في الثلاثة، وحاجبان لا تجد الكبد.
- placeholders ‏insert image/صورة هنا…: ‏0/20 ← 18/20 في
  studio وbridge (قيد المراجعة/نسخة تجريبية بريئتان عمدًا).
- normalizeSource: ‏rst/adoc/fasta/cif/parquet/sqlite كانت
  unknown-defaulted ← kind_inferred بأنواعها (zip متروك عمدًا).
- citeLabel: طبعة/وحدة تعليمية/فصل دراسي/عام/شهر/ساعة/
  صورة/مقطع صوتي/فيديو/تمرين/نشاط/حالة/مثال/تعريف وصفحة
  ‏3b وشريحة 3b وفصل 3-4: ‏2/20 ← 20/20.
- ymdOf: ‏'2026-02-30T10:00:00' و'2026/02/30' صارتا
  ‏'2026-03-02' (تاريخ مختلق) ← ''، والصحيح يبقى.
- كيانات 142: ‏121/142 ← 142/142، والحروف الكبيرة
  ‏(&Agrave;) كانت تُفقد حالتها (à) ← À.
- الإقلاع (studio+decisive): خام 298,764B ← 299,359B
  ‏(<300,000)، ومضغوط gzip ‏88,589B ← 88,391B (قُلّمت
  تعليقات تاريخية قديمة؛ التاريخ في BUILD-NOTES/git).

## البنود (20)
1. إجابة قصيرة: colour/metre/recognise/favour ≠ US؛ تُطوى.
2. إجابة قصيرة: haematology/amoeba/anaesthetist/diarrhoeal
   ≠ US؛ تُطوى.
3. إجابة قصيرة: مئة/مئة وخمسون/مئة وعشرون/ألف ومئة ≠
   ‏100/150/120/1100؛ تُحسب.
4. إجابة قصيرة: إحدى وعشرون/اثنتان وعشرون ≠ 21/22؛ تُحسب.
5. إجابة قصيرة: وسطي/جانبي/أيمن/أيسر/فوق/تحت ≠ medial/
   lateral/right/left/above/below؛ تُطوى.
6. إجابة قصيرة: راحي/أخمصي/منقاري/نفس الجانب/الجانب
   المقابل ≠ palmar/plantar/rostral/ipsilateral/
   contralateral؛ تُطوى.
7. إجابة قصيرة: مليلتر/بوصة/رطل/أونصة/مليمتر زئبق/
   نانومول/ميكرومول ≠ ml/inch/lb/oz/mmhg/nmol/umol؛ تُطوى
   قبل لتر/مليمتر/مول حتى لا تُقطع.
8. إجابة قصيرة: اختصارات h/min/s/sec ≠ ساعة/دقيقة/ثانية؛
   تُطوى إلى hour/minute/second.
9. redactSecrets: ‏session token/api token/otp code تسرّبت.
10. redactSecrets: ‏master/signing/auth/access key وwebhook
    secret وsecurity answer ومفتاح الوصول تسرّبت.
11. transport redact: ‏otp code وmaster/signing/auth/access
    key وsecurity answer ومفتاح الوصول تسرّبت؛ تُحجب.
12. redactDeep: ‏accessKey/authKey/masterKey/signingKey/
    securityAnswer/secretQuestion صُدّرت؛ swiftCode/clientId/
    keyCount تبقى.
13. بحث hybrid: حاجبان/جفنان/منخران/وركان/إبهامان/فكان/
    خدان/صدغان/كوعان/رسغان/كاحلان/وجنتين/شفتين/خصيتين/
    ركبتين غائبة؛ ضمن 25/30 و13/23 ← كاملة.
14. بحث studio: نفسها + فخذين/بطينين/وركين؛ 25/30 و10/23
    ← كاملة.
15. بحث wb: نفسها؛ 25/30 و13/23 ← كاملة.
16. placeholders: ‏to be written/not yet available/insert/
    add image here/[image]/[figure]/صورة هنا/الشكل هنا/
    أضف/أدرج صورة/غير متوفر حاليا/لم يضف بعد/awaiting
    content/content pending/image/figure placeholder/
    placeholder image/dummy text/نص وهمي مرّت نهائية في
    studio وbridge؛ تُرفض، والبريء محفوظ.
17. normalizeSource: ‏rst/adoc/fasta/cif/parquet/sqlite
    كانت unknown-defaulted؛ صارت kind_inferred، والصريح يغلب.
18. citeLabel: طبعة/وحدة تعليمية/فصل دراسي (term/semester)/
    عام/شهر/ساعة/صورة/مقطع صوتي/فيديو/تمرين/نشاط/حالة/
    مثال/تعريف فارغة وصفحة/شريحة 3b وفصل 3-4 فارغان؛
    تُسمّى كلها، وملحق B محفوظ.
19. normalizeCause: ‏careless/silly mistake وcalculation
    error وtime management وسهو ونفد الوقت كلها knowledge؛
    صارت rush. ولم أقرأ الخيارات/did not read options/
    language difficulty/صعوبة اللغة صارت interpretation،
    وخلط بين المفاهيم/conceptual error/misunderstood
    concept صارت understanding. وnormalizeConfidence:
    ‏completely sure/100% sure/quite confident كلها mid؛
    صارت high. وغير واثق/not confident at all/very unsure/
    شك كبير صارت low.
20. stripHtml: ‏&sigmaf;/&thetasym;/&piv;/&oline;/&frasl;/
    &aacute;/&atilde;/&euml;/&igrave;/&ograve;/&ugrave;/
    &yacute;/&thorn; بقيت مشفرة؛ فُكّت. والحروف الكبيرة
    ‏&Aacute;/&THORN;… بقيت مشفرة و&Agrave; فُكّت صغيرة
    ‏(à)؛ صارت بحالتها (Á/Þ/À). وymdOf: تاريخ ISO مستحيل
    بوقت '2026-02-30T…' وبشرطة '2026/02/30' اختُلق
    ‏'2026-03-02'؛ صار '' مع بقاء الصحيح. ونسخة/كاش 5.183.

## النسخة
5.183 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.183)؛ روابط
?v=5.183 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت
‏(بما فيها الصيغ المهربة 5\.182 في regex).
الإقلاع (studio+decisive) خام 299,359B ومضغوط 88,391B،
كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5183.test.mjs: ‏12 اختبارًا: 12/12.
- Regression كامل: 575 اختبارًا؛ 573 ناجحة وإخفاقان
  ‏(backup-full وquality-slice) نجحا منفردين (3/3 وضمن
  ‏14/15 معًا ثم backup وحده 3/3) — إخفاق توازٍ/امتلاء
  ‏/tmp ببروفايلات Chrome معروف من دورات سابقة؛ نُظّفت
  البروفايلات من /tmp. لا إخفاقات متبقية معروفة.
- فحص headless (CDP، بلا صور): أقلع RTL ‏(dir=rtl, lang=ar،
  ‏5 أزرار تنقّل) بصفر أخطاء كونسول. نُظّفت بروفايلات
  Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
