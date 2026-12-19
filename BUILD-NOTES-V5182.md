# APEX v5.182 — twenty-three-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.182 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية + قياسات قبل/بعد): إملاء بريطاني
‏(haematemesis/haemolysis/defence)، أعداد عربية مركبة
‏(خمسة وعشرون/مئتان وخمسون/ثلاثمئة/مليون/واحد وربع)،
مستويات تشريحية (محوري/سهمي/إكليلي/مستعرض/ثنائي الجانب)،
وحدات (كيلوغرام/مليمول/وحدة دولية/فهرنهايت)، أسرار
ssh/credit card/passport/رقم الهوية/رمز الاسترداد/المفتاح
الخاص/كلمة سر البريد، مثنى وجمع تكسير (ضلوع/وجنتان/فخذان…)،
placeholders ‏work in progress/قريبا/مسودة أولية، أنواع
mhtml/eml/glb/cb7/oxps/colpkg، إحالة حاشية/مرجع/ثانية/يوم/
أسبوع/مجلد وفصل IV ومديات، أسباب/ثقة مكتوبة، كيانات
&Omicron;/&alefsym;/&curren;، وتاريخ مستحيل في ymdOf.
لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
‏(ستة وعشرون لا تساوي 25، سهمي لا يساوي axial، ضلوع لا تجد
الكبد)، وألا يُحجب البريء (credit card concept/passport
number format/رقم الهوية مهم/draft concept/todo list تبقى
مقروءة)، وألا تتجاوز وحدتا الإقلاع 300KB خامًا ومضغوطًا،
وأن يبقى النوع الصريح للمصدر غالبًا، وألا يُخطف «خمس»
‏(0.2) لغموضها فتُركت عمدًا، وألا يبتلع تعليقٌ فرعَ appendix
في citeLabel (وقع في القطع الأول وأُصلح ومختبَر: ملحق B).
نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- إجابة قصيرة بريطانية 31 صيغة: 27/31 ← 31/31.
- إجابة قصيرة عربية 20 صيغة (خمسة وعشرون…واحد وربع):
  ‏4/20 ← 19/20 (خمس غامضة متروكة عمدًا).
- مستويات/جهات 20 صيغة: 4/20 ← 20/20.
- وحدات 20 صيغة: 11/20 ← 20/20 (كيلوغرام كان يُقطع
  بغرام، وكيلومتر بمتر، قبل الإصلاح).
- أسرار 14 صيغة جديدة: تسرّبت في quality وtransport
  ← محجوبة في الاثنين بحجب واحد نظيف؛ والبريء محفوظ.
- بحث 47 زوجًا (ضلوع…أذينان): hybrid ‏26/47 وstudio
  ‏24/47 وwb ‏24/47 ← 47/47 في الثلاثة، وضلوع لا تجد الكبد.
- placeholders ‏work in progress/قريبا…: مرّت نهائية في
  studio وbridge ← تُرفض، وdraft concept بريئة.
- normalizeSource: ‏mhtml/eml/bib/glb/cb7/oxps/colpkg/
  geojson… كانت unknown-defaulted (وcolpkg/geojson تُقطع
  أصلًا بحد امتداد {2,5}) ← kind_inferred بأنواعها.
- citeLabel: حاشية/مرجع/ثانية/يوم/أسبوع/مجلد/عدد وفصل
  ‏IV وجدول 3b ومديات درس/وحدة/قسم فارغة ← تُسمّى كلها.
- ymdOf: ‏'2026-02-30' صارت '2026-03-02' (تاريخ مختلق)
  ← ''، و'2024-02-29' تبقى صحيحة.
- الإقلاع (studio+decisive): خام 295,122B ← 298,764B
  ‏(<300,000)، ومضغوط gzip ‏87,518B ← 88,589B.

## البنود (23)
1. إجابة قصيرة: haematemesis/haemolysis/haemophilia/
   defence ≠ US؛ تُطوى.
2. إجابة قصيرة: خمسة وعشرون/واحد وعشرون/ثلاثة وثلاثون/
   اثنان وأربعون/تسعة وتسعون ≠ 25/21/33/42/99؛ تُحسب.
3. إجابة قصيرة: مئتان وخمسون/ثلاثمئة/أربعمئة/مليون/
   مئة ألف/عشرة آلاف/خمسة آلاف ≠ أرقامها؛ تُطوى.
4. إجابة قصيرة: واحد وربع/اثنان وربع/ثلاثة ونصف ≠
   ‏1.25/2.25/3.5؛ تُحسب.
5. إجابة قصيرة: محوري/سهمي/إكليلي/مستعرض/طولي/مائل/
   عمودي/أفقي ≠ axial/sagittal/coronal/…؛ تُطوى.
6. إجابة قصيرة: علوي≠superior (كان upper فقط)/سفلي/
   داخلي/خارجي/مركزي/محيطي/ثنائي الجانب/أحادي الجانب.
7. إجابة قصيرة: كيلوغرام/كيلومتر/نانومتر/ميكرومتر كانت
   تُقطع بغرام/متر؛ تُطوى قبلها إلى kg/km/nm/um.
8. إجابة قصيرة: مليمول/وحدة دولية/فهرنهايت/سعرة حرارية/
   مول ≠ mmol/iu/f/kcal/mol؛ تُطوى.
9. redactSecrets: ‏ssh key/encryption key/client secret/
   database password/admin password تسرّبت.
10. redactSecrets: ‏credit card/bank account/passport
    number/national id/رقم الهوية/رقم الجواز/رمز الاسترداد/
    المفتاح الخاص/كلمة سر البريد تسرّبت.
11. transport redact: نفس الصيغ تسرّبت؛ وحجب مزدوج
    ‏[redacted] [redacted] لكلمة سر البريد/المفتاح الخاص
    أُصلح لحجب واحد بلا كسر «كلمة السر مهمة».
12. redactDeep: ‏creditCard/passportNumber/nationalId/
    bankAccount/encryptionKey/sshKey صُدّرت؛ cardCount/
    passportPhoto تبقى.
13. بحث hybrid: ضلوع/أحشاء/سموم/جراثيم/ديدان/وجنتان/
    فخذان/ساقان/ذراعان/ركبتان/شفتان/خصيتان/مبيضان/عينان/
    أذنان/يدان/قدمان/كتفان/ثنايا/تلافيف/بطينان/أذينان
    غائبة؛ ضمن 26/47 ← 47/47.
14. بحث studio: نفسها + أهداب؛ 24/47 ← 47/47.
15. بحث wb: نفسها؛ 24/47 ← 47/47.
16. placeholders: ‏work in progress/under development/
    to be determined/announced/coming later/قريبا/سيضاف
    لاحقا/لم يكتمل/غير مكتمل/مسودة أولية/draft only/
    sample text/نموذج تجريبي/املأ الفراغ/your text here/
    اكتب إجابتك هنا مرّت نهائية في studio وbridge؛ تُرفض.
17. normalizeSource: ‏mhtml/mht/webloc→web وeml/ics/vcf/
    bib/ris/nbib/log/py/lit/colpkg/geojson→text وglb/gltf/
    stl/cb7/cbt/nrrd/drawio→image وoxps→pdf؛ وحد الامتداد
    ‏{2,5}←{2,7} حتى لا تُقطع colpkg/geojson؛ والصريح يغلب.
18. citeLabel: حاشية/مرجع/يوم/أسبوع/مجلد/عدد/ثانية
    فارغة؛ تُسمّى كلها (ثانية 90 ← عند 01:30).
19. citeLabel: جدول 3b وفصل IV فارغان ومديات قسم/درس/
    وحدة تُختصر أو تفرغ؛ تُسمّى، وملحق B محفوظ.
20. normalizeCause: ‏panic/هلعت/anxious/توترت/overthinking/
    second guessed/changed my answer كلها knowledge؛
    صارت rush. وmisread the question/قرأت السؤال خطأ/
    language barrier/حاجز اللغة/trick question/negation/
    except question صارت interpretation.
21. normalizeConfidence: ‏very confident/absolutely sure/
    واثق تماما كلها mid؛ صارت high. وnot at all confident/
    zero confidence/صفر ثقة/no idea/لا أعرف صارت low.
22. stripHtml: ‏&Omicron;/&omicron;/&alefsym;/&image;/
    &real;/&weierp;/&curren;/&brvbar;/&uml;/&ordf;/&ordm;/
    &iexcl;/&iquest;/&lowast;/&ni;/&prod;/&lang;/&rang;/
    &scaron;/&Yuml;/&fnof;/&circ;/&tilde; بقيت مشفرة؛ فُكّت.
23. ymdOf: تاريخ مستحيل '2026-02-30' اختُلق '2026-03-02'؛
    صار '' مع بقاء الكبيسة الصحيحة. ونسخة/كاش 5.182.

## النسخة
5.182 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.182)؛ روابط
?v=5.182 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت
‏(بما فيها الصيغ المهربة 5\.181 في regex).
الإقلاع (studio+decisive) خام 298,764B ومضغوط 88,589B،
كلاهما < 300,000.

## الاختبارات
- tests/bundle-v5182.test.mjs: ‏12 اختبارًا: 12/12.
- Regression كامل: 563 اختبارًا؛ 561 ناجحة في التشغيل
  المتوازي وإخفاقان (backup-full وdesign-slice) نجحا
  منفردين معًا 6/6 — إخفاق توازٍ معروف من دورات سابقة.
  لا إخفاقات متبقية معروفة.
- فحص headless (load-current، بلا صور): أقلع RTL بصفر
  أخطاء كونسول. نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
