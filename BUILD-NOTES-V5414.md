# v5.414 — المحفز والصوت والخريطة (trial, DEVICE UNVERIFIED)

نسخة عمل محلية من `Test-v5413-link-code` (الحي SW 5.413). **لم يُنشر شيء ولم
يُرفع SW** (`service-worker.js` ما زال `5.413`). عند النشر: رفع SW + إضافة
`apex-motivator.js` للـprecache مسؤولية فريق النشر.

## ما نُفذ

1. **محفز دراسة شخصي** (`apex-motivator.js:mountHome`، خطاف في الرئيسية
   `apex-core.js` بعد الـhero): يسأل الهدف/الحلم ويحفظه محليًا، عبارات يومية
   ثابتة لليوم مخصصة بالهدف (طب/امتحان/عام)، أصلية موسومة «من APEX» أو
   اقتباسات/أمثال موثقة المصدر فقط (طه 114، الرعد 11، أمثال مشهورة)،
   استبدال/حفظ/إخفاء/تعديل هدف، إعادة إظهار وحذف محفوظة من الإعدادات.
   **بلا نماذج محلية نهائيًا** (نصوص ثابتة فقط).
2. **تذكيرات قابلة للتحكم** (`apex-core.js:reminderAllowed/showNow/
   syncTaskReminders/syncReviewReminder` + واجهة `mountSettings`): إذن مشروح،
   أنواع (مهام/مراجعة/تنبيه)، وقت، تكرار (يومي/أيام دراسة/أسبوعي)، سقف يومي
   منخفض قابل للتعديل (افتراضي 3)، ساعات هدوء (22:00–07:00)، تأجيل (من
   الإشعار عبر `#/settings?snooze=` أو زر تأجيل الكل ساعة)، إيقاف كامل يلغي
   المجدول، إكمال المهمة يلغي تذكيرها (فلتر `!t.done` + إعادة مزامنة عند
   تغيير `tasks`)، وصدق حدود الخلفية: بلا خادم Push تظهر أثناء فتح APEX أو
   عند فتحه بعد موعدها.
3. **خريطة معرفية بجيمني مستقلة عن Mind Studio**
   (`apex-motivator.js:mountKnowledge/callGeminiMap/cleanMap`، خطاف في
   `#/brain`): عقد/علاقات بحث وتحرير (عقدة/إحالة/إضافة/حذف) وحفظ واستعادة
   (قائمة + تصدير/استيراد JSON)، ربط بملف مكتبة + صفحة/شريحة + اقتباس، غير
   المدعوم موسوم «مقترحة/غير متحققة» و«غير مراجعة طبيًا»، مهلة 90 ثانية +
   إلغاء، وفشل الحفظ يُعاد من الناتج الخام المحفوظ دون إعادة استدعاء جيمني.
4. **الدردشة الصوتية** (`index.html` طبقة `.axv` + `apex-voice.js:
   fitViewport`): كانت z-index 150 تحت النوافذ (10000) والأزرار العائمة
   (9990) فتُغطى وتبهت حتى دون تقسيم؛ الآن 10060، مساحة مدمجة تترك الشريط
   السفلي ظاهرًا دون أن يغطي الأزرار، `visualViewport` يمنع تغطية لوحة
   المفاتيح، أزرار/نص حالة غير باهتة، وفتح الإعدادات/الأدوات/النص يصغّرها
   لشريط mini أولًا فلا شاشة تغطي شاشة.
5. **تصدير/استيراد/استرجاع** للمحفز والخرائط JSON من الإعدادات، وهي أيضًا
   داخل النسخة الاحتياطية الكاملة (localStorage `apex.*` غير السرية).

## جرد Claude P0/P1 مقابل الكود الحالي (ملف:دالة)

| البند | الحالة | الدليل |
|---|---|---|
| إخفاء/تمويه صوت/TTS جيمني القديم | موجود جزئيًا — ما زال `speechSynthesis` في مسارات قديمة | `apex-library.js:6641`، `apex-v5237.js:213`؛ مسار جيمني TTS الحقيقي في `index.html` (APEX_TTS) و`apex-generate.js` cap=tts. لم ألمسه (خارج نطاقي الآمن) |
| نوع المفتاح/تسريبه | موجود سليم | `index.html:915 ApexKeyPolicy` (ذاكرة افتراضيًا، حفظ محلي بموافقة صريحة)، المفتاح في ترويسة `x-goog-api-key` لا في URL (`apex-ai.js:2770`)، تنقيح سجلات `ApexZolaiGate.redact`، استبعاد الأسرار من النسخ `apex-study.js:1605 LS_SECRET_RE` |
| فقدان بيانات محلية/تصدير-استيراد | موجود سليم + أُكمل لنطاقي | `apex-study.js:1610 collectExtras` / `1637 applyExtras` (دمج/استبدال + نسخة أمان)؛ أضفت تصدير/استيراد المحفز والخرائط |
| محتوى طبي غير مراجَع | موجود جزئيًا + أُكمل | `apex-decisive.js:201 reviewState:'unreviewed'`؛ أضفت الوسم لبطاقات/أسئلة جيمني المولدة (`apex-generate.js`) ولكل عقدة/علاقة خريطة |
| أخطاء عربية مصنفة 400/401/403/404/429/5xx | موجود سليم في `apex-ai.js:2595 aiFailureText` + `2686 classifyGem`؛ كان معطوبًا في مركز التوليد (رسائل `Gemini HTTP nnn` خام) | أُصلح: `apex-generate.js:679 gemHttpError` + `apex-motivator.js:httpErrorText` |
| مهلة/إلغاء | موجود سليم غالبًا | `apex-ai.js:2723 gemFetch` (signal)، ping بمهلة 30ث؛ أضفت مهلة 90ث + زر إلغاء لخريطة جيمني |

## اختبارات

- `tests/motivator-v5414.test.mjs`: **162 فحصًا PASS** (وحدة نقية + أسلاك).
- `gemini-destinations-v5407` PASS، `gemini-ppt-autosave-v5394` PASS 19/19.
- فشل سابق لوجودي (مثبت في نسخة v5.413 الأصلية أيضًا): اختبارات مثبتة على
  إصدارات قديمة `notifications-v5355` (10/12)، `getlang-home-v5411`،
  `ppt-verb-v5412`، `v5405-...`، `backup-full-csp-sri`.
- `node --check` سليم لكل الملفات المعدلة.

## لم يُختبر (DEVICE UNVERIFIED)

كل شيء على جهاز فارس: ظهور المحفز، إذن/وصول الإشعارات فعليًا، توليد خريطة
بمفتاح جيمني عامل (المفتاح الحالي ميت/403 حسب الذاكرة)، الصوت مع لوحة
المفاتيح والشريط السفلي، والاستيراد على الجهاز.

---

# v5.414 anatomy — regions + tap dimming (LOCAL ONLY, not published, SW stays 5.413)

Base: copy of Test-v5413-link-code. Changed: `apex-vt.js` only, plus tests
`tests/anatomy-regions-dim-v5414.test.mjs` (24/24) and
`tests/anatomy-regions-e2e-v5414.mjs` (16/16, headless Chromium SwiftShader,
390x844). `service-worker.js` byte-identical to v5.413; anatomy packs
untouched (manifest hashes 42/42 verified — 21 packs x LOD1/LOD0).

## Regions («مناطق» button)
Six regions, grouping DERIVED from pack + part-of chain + name (data has no
region field; chains are inconsistent between sides), labelled derived in
the panel. Structures are real elements; lower-exact rows labelled
Z-Anatomy, others BodyParts3D. Toggles: category (Bones/Muscles/Joints &
ligaments/Nerves/Vessels & heart/...), side (Right/Left/Midline), and
individual component (filter + eye). Exit restores pre-region visibility.
Only missing packs load, LOD1 first, from cache when present.

Actual members (elements / unique en+side):
- Upper Limb 322/295: bones 64, muscles 102, joints&ligaments 4,
  vessels 152, nerves 0 — ABSENT in packs (no brachial plexus, no
  median/ulnar/radial nerve; no shoulder/elbow/wrist capsules; only
  interosseous membrane of forearm + flexor retinaculum of wrist).
- Lower Limb 475/445: bones 66, muscles 121, joints&ligaments 86,
  nerves 60, vessels 114, lymphatic 14, skin 14. Nerves/ligaments/
  menisci/capsules are lower-exact (Z-Anatomy), not BodyParts3D.
- Head & Neck 509/447, Thorax 609/318, Abdomen & Pelvis 436/295,
  Back & Spine 110/102. 2342/2400 elements in >=1 region; 58 unassigned.
- Each region panel declares its absent structures. Duplicate elements
  exist in source data (e.g. forearm muscles duplicated in sensory pack);
  counts are elements, unique counts above.

## Tap dimming (after v5.403 offscreen pick)
Measured causes, all fixed:
1. Ghost pass skipped during the 680ms fly-to (`needGhost=!anim&&...`):
   rest of body vanished for the whole flight. Now drawn during anim.
2. choose() boosted DPR to min(2.5, devicePixelRatio) for bones: canvas
   backing-store + pick-FBO realloc mid-tap, 4x fragments. Removed;
   quality tier governs.
3. ID pick vertex-processed the whole scene (scissor clips fragments
   only) then drained the pipeline in readPixels. Now culled to segments
   whose projected bounds can touch the finger rect.
4. Surface-anchor CPU ray capped 120k -> 30k sampled triangles.

Headless SwiftShader, skeleton-upper, quality low, before -> after:
pick 6509.7ms -> 226.6ms; tap 660.1ms -> 30.1ms; repeated taps
1789-4116ms -> 113-638ms; DPR 1->2 became 1->1; frame gaps max
2065ms -> 1072ms. Brightness mean before tap 0.0305, after 0.0508
(near-black 0.946 -> 0.873); one transient frame at 0.0102 during the
flight (ghost alpha 0.07 for the rest is Fariss's one-label/rest-
transparent rule, kept). SwiftShader absolute numbers are NOT phone
numbers; the relative stall removal is the evidence.

DEVICE UNVERIFIED. Not published; SW not bumped.
