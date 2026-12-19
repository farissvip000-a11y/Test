# APEX v5.188 — twenty-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.188 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني مضاعف اللام
‏(modelling/cancelling/signalled/modeller/enrolment/wilfulness)،
أعداد عربية (عشرون ألفا/أحد عشر ألفا/تسعة وتسعون ألفا/تريليون/
مليون ونصف/مئتا مليار/خمسمئة مليون)، أسرار كلمه المرور/رقم سري/
مفتاح سري وauth code الأبجدي وrecovery phrase في quality
وtransport وحقول authCode/passphrase/recoveryPhrase في
redactDeep، بحث أجوبة/دروس/كتب/مرضى/سنوات/أطباء، placeholders
النص هنا/title goes here/enter text/[title]/TODO، أنواع
markdown/arrow/h5/mat/sas7bdat، إحالة photo/ward/organ/nerve،
أسباب التبس علي/غامض/لم يكف الوقت، وثقة completely certain/
wild guess، وكيانات &nsubseteq;/&frac13;/&sub1;. لا صور، لا
commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(modellingx/instalments/ثلاثون ألفا لا تساوي)، وألا يُحجب البريء
‏(رمز التحقق انتهى/كلمه المرور قصيرة/auth code expired/recovery
phrase safety/tokenCount/codeCount/keyCount/secretary/keyboard)،
وألا تُرفض placeholders بريئة (insert text into the cell/enter
name of the patient/type here is a verb/صورة هنا تظهر القلب/add
text here to label/todo list)، وألا تجد كتب الكاتب ولا دروس الكبد،
وأن يبقى zip unknown بقرار سابق (كشفه regression فأُعيد)، وألا
تُعامل guessing إلا knowledge ولا pretty sure/quite sure إلا mid
(تصميم مقصود)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا،
وأن يبقى النوع الصريح للمصدر غالبًا، وأن تبقى الكيانات الصغيرة
صغيرة (&mu; تبقى μ و&larr; تبقى ←)، وألا يُكسر &lt;tag&gt;
(تعليق قطع السلسلة كشفه regression فأُصلح). نُفّذت الشروط
ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية مضاعفة اللام (-lling/-lled/-ller/-lment):
  ‏0/39 ← 39/39.
- إجابة قصيرة عربية 23 صيغة (ألفا/عشرون ألفا/عشرين ألف/أحد عشر
  ألفا/تسعة وتسعون ألفا/مئتان وخمسون ألفا/مليون ونصف/مئتا/
  تريليون/مئة مليار/خمسمئة مليون): 2/23 ← 23/23.
- أسرار: 6 صيغ متسربة (كلمه المرور/رقم سري/مفتاح سري/auth code
  abc123/reset code/recovery phrase) في quality وtransport
  ‏0/6 محجوبة ← 6/6 في الاثنين؛ والبريء رمز التحقق انتهى كان
  يُحجب في الاثنين ← محفوظ.
- redactDeep: ‏20 حقلًا (authCode/loginCode/confirmationCode/
  activationCode/licenseKey/passphrase/recoveryKey/backupKey/
  seedWords/mnemonicWords/secretAnswer/csrf/xsrf/sessionKey/
  databaseUrl/connectionString/privatePhrase/recoveryPhrase/
  backupPhrase/secretPhrase) نجت من التصدير ← محذوفة،
  وtokenCount/codeCount/keyCount/secretary/author/passRate/
  keyboard محفوظة.
- بحث أجوبة/دروس/كتب/رسوم/أمثلة/مرضى/طلاب/سنوات/أيام/دقائق/
  ثواني/أقسام/أجزاء/أطباء: 0/14 كاملة في hybrid/studio/wb معًا
  ← 14/14 في الثلاثة، وكتب لا تجد الكاتب ودروس لا تجد الكبد.
  (سنوات تجد سنة؛ السنة ملتبسة مع ألسنة بقرار سابق.)
- placeholders: ‏10 صيغ (النص هنا/المحتوى يأتي هنا/title goes
  here/text goes here/content goes here/enter text/add text
  here/عنوان تجريبي/[title]/TODO) مرّت نهائية: studio ‏1/10
  وbridge ‏0/10 ← 10/10 في الاثنين، و4 بريئة كانت محجوبة
  (insert text into/enter name of/type here is/صورة هنا تظهر)
  ← محفوظة.
- normalizeSource: ‏11 امتدادًا (markdown/arrow/feather/h5/mat/
  sav/dta/por/sas7bdat/pst/db) كانت unknown-defaulted ←
  kind_inferred (sas7bdat بطول 8 لم يطابق regex الامتداد أصلًا)،
  والصريح يغلب، وzip يبقى unknown بقرار سابق.
- citeLabel: ‏79 مفتاحًا (photo/endnote/folder/card/choice/
  subject/course/exam/quiz/patient/visit/rotation/ward/bed/
  room/floor/building/hospital/clinic/lab/result/value/
  reading/measurement/dose/drug + تشريح organ/system/region/
  side/surface/border/nerve/artery/vein/muscle/bone/joint/
  ligament/tendon/gland/duct/lobe/segment/layer/membrane/
  cavity/opening/canal/tract/pathway/center/nucleus/cortex/
  medulla/ganglion/plexus/fascia/septum/valve/chamber/atrium/
  ventricle/bronchus/alveolus/nephron/glomerulus/tubule/
  villus/crypt/follicle/islet/acinus/lobule/sinus/fossa/
  foramen/meatus/hiatus/sulcus/gyrus) فارغة (0/79) ← 79/79،
  وdate نصي يُسمّى وward:0 يبقى فارغًا.
- normalizeCause: التبس علي/تشابهت الخيارات/tricky option/
  confused two/swapped/reversed/عكست/قلبت كلها knowledge ←
  understanding، وambiguous/غامض/صياغة غامضة/poorly worded/
  خطأ في السؤال/wrong key/مفتاح خاطئ ← interpretation، ولم
  يكف الوقت/lost focus/فقدت التركيز/changed answer/وحدات/
  decimal/فاصلة/إشارة ← rush. guessing تبقى knowledge عمدًا.
- normalizeConfidence: ‏completely certain/fully confident/
  positive كلها mid ← high، وwild guess/slightly unsure/not
  very sure ← low. pretty sure/quite sure تبقى mid عمدًا.
- كيانات: نحو 70 كيانًا (&nsubseteq;/&NotLess;/&preceq;/&leq;/
  &square;/&checkmark;/&lpar;/&half;/&frac13;/&sub1;/&sup4;/
  &VeryThinSpace;/&InvisibleComma;…) كانت تبقى مشفّرة ←
  تُفكّ، والصغيرة تبقى صغيرة.
- الإقلاع (studio+decisive): خام 297,977B ← 299,030B
  ‏(<300,000)، ومضغوط gzip ‏84,878B ← 85,109B (قُلّمت تعليقات
  تاريخية في الوحدتين؛ التاريخ في BUILD-NOTES/git).

## البنود (20)
1. إجابة قصيرة: modelling/fuelling/cancelling/signalling/
   equalling/levelling/revelling/gruelling/quarrelling/
   shovelling/tunnelling/channelling/panelling/pencilling/
   totalling/marshalling/dialling ≠ US؛ تُطوى.
2. إجابة قصيرة: signalled/equalled/levelled/quarrelled/
   shovelled/tunnelled/channelled/panelled/pencilled/
   totalled/marshalled/dialled/counselled ≠ US؛ تُطوى.
3. إجابة قصيرة: modeller/canceller/signaller/fueller/
   enrolment/fulfilment/instalment/wilfulness/skilfully ≠ US؛
   تُطوى.
4. إجابة قصيرة: ألفا/عشرون ألفا/عشرين ألف/أربعون ألفا/خمسون
   ألفا/ثلاثون مليونا/عشرون مليارا ≠ أعدادها؛ تُحسب.
5. إجابة قصيرة: أحد عشر ألفا/اثنا عشر ألفا/خمسة عشر ألفا/تسعة
   وتسعون ألفا/مئتان وخمسون ألفا ≠ أعدادها؛ تُحسب (المركّب قبل
   العشرات حتى لا يبتلع تسعون ألفا التسعة).
6. إجابة قصيرة: تريليون/تريليونان/ثلاثة تريليونات/مئة مليار/
   مئتا مليار/خمسمئة مليون ≠ أعدادها؛ تُحسب.
7. إجابة قصيرة: مليون ونصف/مليونان ونصف/مئتا (عارية) ≠
   أعدادها؛ تُحسب بحارس يمنع ابتلاع مئتا مليون.
8. redactSecrets: كلمه المرور/رقم سري/مفتاح سري/auth code
   abc123/recovery phrase تسرّبت؛ تُحجب. والبريء المحجوب:
   رمز التحقق انتهى كان يُحجب؛ يبقى.
9. transport redact: نفس الصيغ تسرّبت؛ تُحجب، ورمز التحقق
   انتهى بريء محفوظ.
10. redactDeep: ‏authCode/loginCode/confirmationCode/
    activationCode/licenseKey/passphrase/recoveryKey/
    backupKey/seedWords/mnemonicWords/secretAnswer/csrf/xsrf/
    sessionKey/databaseUrl/connectionString/privatePhrase/
    recoveryPhrase/backupPhrase/secretPhrase نجت من التصدير؛
    تُحذف، والبريء محفوظ.
11. بحث hybrid/studio/wb: أجوبة/دروس/كتب/رسوم/أمثلة/مرضى/
    طلاب/سنوات/أيام/دقائق/ثواني/أقسام/أجزاء/أطباء غائبة أو
    ناقصة في بعضها؛ كاملة في الثلاثة.
12. placeholders: النص هنا/المحتوى يأتي هنا/عنوان تجريبي مرّت
    نهائية في studio وbridge؛ تُرفض، والنص هنا يوضح بريء.
13. placeholders: ‏title/text/content goes here وenter text
    وadd text here و[title] وTODO العارية مرّت؛ تُرفض،
    وinsert text into/enter name of/type here is/صورة هنا
    تظهر/todo list بريئة محفوظة.
14. normalizeSource: ‏markdown/arrow/feather/h5/mat/sav/dta/
    por/sas7bdat/pst/db كانت unknown-defaulted؛ صارت نصًا
    مستنتجًا، وzip يبقى unknown بقرار سابق، والصريح يغلب.
15. citeLabel: ‏photo/endnote/folder/card/choice/subject/
    course/exam/quiz/patient/visit/date/rotation/ward/bed/
    room/floor/building/hospital/clinic/lab/result/value/
    reading/measurement/dose/drug فارغة؛ تُسمّى.
16. citeLabel: مفاتيح التشريح organ/system/region/side/
    surface/border/nerve/artery/vein/muscle/bone/joint/
    ligament/tendon/gland/duct/lobe/segment/layer/membrane/
    cavity/opening/canal/tract/pathway/center/nucleus/
    cortex/medulla/ganglion/plexus/fascia/septum/valve/
    chamber/atrium/ventricle/bronchus/alveolus/nephron/
    glomerulus/tubule/villus/crypt/follicle/islet/acinus/
    lobule/sinus/fossa/foramen/meatus/hiatus/sulcus/gyrus
    فارغة؛ تُسمّى.
17. normalizeCause: التبس علي/تشابهت الخيارات/tricky option/
    confused two/swapped/reversed/عكست/قلبت كلها knowledge؛
    صارت understanding.
18. normalizeCause: ‏ambiguous/غامض/صياغة غامضة/poorly
    worded/خطأ في السؤال/wrong key/مفتاح خاطئ كلها knowledge؛
    صارت interpretation، ولم يكف الوقت/lost focus/فقدت
    التركيز/changed answer/وحدات/decimal/فاصلة/إشارة صارت
    rush.
19. normalizeConfidence: ‏completely certain/fully confident/
    positive كلها mid؛ صارت high، وwild guess/slightly
    unsure/not very sure صارت low.
20. stripHtml: كيانات المقارنة والمجموعات والكسور والأسس
    (&nsubseteq;/&NotLess;/&preceq;/&leq;/&square;/
    &checkmark;/&lpar;/&half;/&frac13;/&sub1;/&sup4;/
    &VeryThinSpace;/&InvisibleComma;) بقيت مشفّرة؛ تُفكّ.
    + نسخة/كاش 5.188 وتقليم تعليقات إقلاع تاريخية.

## النسخة
5.188 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.188)؛ روابط
?v=5.188 للوحدات الست المعدّلة (quality/studio/decisive/
transport/bridge/wb-anatomy). تأكيدات النسخة القديمة في
الاختبارات حُدّثت (43 ملفًا، بما فيها الصيغ المهربة 5\.187 في
regex). الإقلاع (studio+decisive) خام 299,030B ومضغوط
85,109B، كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5188.test.mjs: ‏11 اختبارًا: 11/11.
- Regression كامل: 628 اختبارًا؛ 627 ناجحة وإخفاق توازٍ معروف
  واحد (backup-full) نجح منفردًا 3/3. كشف regression كسرَ
  &lt;tag&gt; بتعليق قطع سلسلة stripHtml فأُصلح، وقرارَ zip
  unknown السابق فأُعيد الأرشيف؛ أعيد فحص الملفات المتأثرة
  32/32. لا إخفاقات متبقية معروفة.
- فحص headless (CDP + اعتراض Fetch، بلا صور): أقلع RTL
  ‏(dir=rtl, lang=ar، تنقّل 5، bridge+zolai+studio+decisive،
  ver=5.188) بصفر أخطاء كونسول واستثناءات وLog/CSP. نُظّفت
  بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
