# APEX v5.175 — twenty-one-item bundle (Fariss rule: >=10 fixes/additions per release)

## برومت زولاي + النائب (قرار الدورة)
زولاي: نفّذ دورة v5.175 باكتشاف أخطاء حقيقية بنفسك (فحص دوال نقية
بحالات واقعية من بنوك أسئلة ومكتبة عربية + قياسات): صيغ MCQ بالأقواس/
الخيار، شرطة/ميكرو/أسس في الإجابة القصيرة، أسرار موسومة بالعربية،
placeholders، أنواع مصادر صورة/فيديو، علامات صفحات في chunking،
اختصارات studio، جمع لاتيني في searchChunks، ألوان مسماة/hsl، أسباب
تخمين/وقت، ثقة بالنسبة/المذكر، rect بالنسبة/الأركان، جرعة مدى/BP،
ترقيم عربي في العارض، clip بالعناقيد، أحجام صغيرة/ساعات، placeholders
Gemini، SSH repo، جمع لاتيني/ellipsis في wb. لا صور، لا commit/push.
النائب (مراجعة مستقلة): وافق بشرط ألا تُقبل إجابة خاطئة سابقًا
(banana تبقى خطأ، Na+ ≠ Na، 10^8 ≠ 10^9، banana ليس لونًا)، وألا
يتجاوز clip سقفه (بقي سقف UTF-16 — regression أمسك كسره وأُصلح)،
وألا تتجاوز وحدتا الإقلاع ميزانية 300KB (ضُغط الكود الجديد حتى
299,959B بدل رفع البوابة)، وأن يبقى النوع الصريح للمصدر غالبًا.
نُفّذت الشروط ومختبَرة.

## القياسات (قبل/بعد)
- searchChunks «artery» و«arteries» على 2000 مقطع جمع: 0/0 نتيجة ←
  10/10 (الـprefilter افترض الجذع substring — كاذب للجمع اللاتيني
  كما كان لجمع التكسير).
- chunkSource على نص 20 صفحة بعلامات --- page N ---: ‏23 مقطعًا
  بصفر محددات صفحة ← 40 مقطعًا كلها بمحددات صفحة (حد الصفحة يُحترم).
- contrastRatio ‏white/black وhsl: ‏null/null ← 21/21.
- gradeOne ‏×10k: ‏~12–20ms؛ clip عربي عادي ×10k: ‏~3ms (مسار سريع
  بلا segmenter)، وclip عناقيد ×10k: ‏~95ms.

## البنود (21)
1. MCQ: ‏(B)/[B]/option B/الخيار ب كانت خطأ/مرفوضة؛ optionIndex يجرّدها.
2. إجابة قصيرة: beta-blocker≠beta blocker و3-5≠3–5؛ شرطة/داش تُطوى
   في answerNorm فقط (لا تضخم WER).
3. إجابة قصيرة: 5 µg≠5 mcg و10^9≠10⁹؛ ميكرو وأسس علوية تُطوى.
4. redactSecrets: «كلمة السر: …» و«المفتاح: …» وpassword: تسرّبت؛ تُحجب.
5. hasPlaceholder: ‏{{name}} وTODO و<placeholder> وXXX وlorem مرّت؛ تُحظر.
6. normalizeSource: ‏scan.png/photo.jpg/lec.mov/lec.mkv صارت text؛
   image/video تُستنتج والصريح يغلب.
7. chunkSource: علامات --- page N ---/صفحة N: ضاعت محدداتها وتسرّبت
   العلامة للمقاطع؛ وحدات صفحات (ونص ما قبل أول علامة محفوظ).
8. studio splitSentences: ‏e.g. قسّمت المقاطع شظايا (wb أُصلح v5.174)؛
   حماية اختصارات بنقطتي e.g./i.e.
9. searchChunks: artery/arteries على نص جمع 0 نتيجة؛ أشكال سطحية
   للجمع اللاتيني في الـprefilter.
10. contrastRatio: ‏white/hsl()/rgb(100%)/#fff8 باطلة فلم تُحكم
    الشرائح؛ تُحسب (وbanana يبقى null).
11. normalizeCause: تخمين/ضيق وقت/نفاد الوقت كلها knowledge؛ تُصنّف.
12. normalizeConfidence: ‏80%/٩٠٪/عالي/منخفض/0.8 كلها mid/low؛
    نسبة ومرادفات مذكرة وكسر 0..1.
13. normalizeRect: ‏{x:'10%',w:'50%'} وأركان {x1,y1,x2,y2} انهارت
    لشظية ركن؛ نسبة وأركان مدعومة.
14. highlightToCloze: ‏5-10 mg و120/80 mmHg فرّغا الذيل فقط؛ المدى
    كاملًا مصطلحًا واحدًا.
15. presenterSession: «١. القلب» و«> الدماغ» بقيا عنوانين؛ يُجرّدان.
16. clip: إيموجي عائلة/علم/علامات مركبة انقسمت؛ عناقيد grapheme
    ضمن سقف UTF-16 نفسه.
17. fmtMB/fmtDuration: ‏50KB ظهرت 0MB و61 دقيقة 61:01؛ ‏KB/B وصيغة ساعات.
18. validateGeminiOutput: ‏TODO:/{{organ}}/lorem مرّت نهائية؛ تُرفض.
19. normRepo: ‏git@github.com:owner/repo.git وgithub.com/owner/repo
    رُفضا؛ يُقبلان (و../evil يبقى مرفوضًا).
20. transport redact: «كلمة السر …» تسرّبت في سجلات النقل؛ تُحجب.
21. wb: ‏arteries/muscles لم تجد المفرد و«القلب...» قسّمت جملة؛
    جذوع لاتينية وellipsis ليست حد جملة. ونسخة/كاش 5.175 في كل
    المواضع وروابط ?v=5.175 للوحدات الست المعدّلة.

## النسخة
5.175 في APP_VERSION وبوابة زولاي وApexDecisive.VERSION وهوية
bridge/policy وtransport version وSW (apex-27-v5.175)؛ روابط
?v=5.175 للوحدات الست المعدّلة (quality/studio/decisive/transport/
bridge/wb-anatomy). تأكيدات النسخة القديمة في الاختبارات حُدّثت،
وثلاثة تأكيدات لون مسمى (red كان null) حُدّثت للسلوك الجديد المقصود.

## الاختبارات
- tests/bundle-v5175.test.mjs: ‏22 اختبارًا: 22/22.
- Regression غير المتصفح: ‏446/446. ستة فشول أثناء الدورة أُصلحت:
  سقف clip، بوابة حجم الإقلاع 300KB (ضغط بدل رفعها)، وثلاثة
  تأكيدات لون مسمى + اختبار لون غير صالح صار banana.
- Regression كامل: ‏485/485 (446 غير متصفح + 39 متصفح في 12 ملفًا
  شُغّلت متسلسلة).
- فحص headless (load-current، بلا صور): أقلع RTL بصفر أخطاء كونسول.
  نُظّفت بروفايلات Chrome من /tmp بعد التشغيل.
- لا commit ولا push في هذه الدورة؛ التغييرات في الشجرة فقط.
