# BUILD NOTES — APEX v5.269 (overlay v1.1 transparent entity)
قاعدة: المنشور v5.268 + living v6.11 (لم يُدهس؛ محلي v5.265 أقدم بـ3 إصدارات).
1. خلفية العضو شفافة 100%: root/sheet/stage transparent + renderer clear alpha=0، العضو نفسه معتم.
2. لا شيء غير العضو يغطي الصفحة: صندوق عائم 64vw×58dvh أسفل الطرف، pointer-events:none إلا canvas وأزرار صغيرة.
3. النص حول العضو مقروء والقارئ قابل للتمرير (حذف قفل overflow).
4. الاستدعاء من مكتبة الجهاز: فهرس وحزم BodyParts3D cache-first، لا بحث/تحميل جديد إلا عند غياب الحزمة.
5. حفظ الاستدعاء مربوطًا بالمستند+الصفحة (apex.axo.pageLinks، سقف 300 رابط).
6. المرة الجاية يظهر العضو مع الصفحة تلقائيًا؛ الإغلاق اليدوي يُحترم في الجلسة.
7. أسماء التراكيب إنجليزية فقط في البطاقة والقائمة.
8. إصلاح عيب المنشور: vendor ‏5/5 من optional إلى critical في precache الرئيسي.
9. لا HTML ردًا على طلب وحدة JS في مسار living (Response.error).
10. LIVING_KEEP يشمل apex-living-v6.11-r2.
11. SW_VERSION ‏5.269 وبصمة/حجم overlay محدثة في precache.
12. فحص tests/v5269.test.mjs: ‏18/18 PASS + node --check للملفين.
