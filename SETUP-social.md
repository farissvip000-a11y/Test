# APEX SOCIAL — المرحلة 1: الإعداد (تجريبي)

## ما في الحزمة
- `supabase/migrations/0001_social_phase1.sql`: الجداول، RLS، الدوال، مخزن الصور. شغّله مرة واحدة على مشروع جديد.
- `social.js`: الواجهة والعميل (بدون مكتبات خارجية).
- `social-config.js`: الرابط والمفتاح العام فقط.

## الخطوات
1. **أنشئ مشروعاً مجانياً في Supabase.** المشروع المجاني يتوقف إذا لم يكن فيه نشاط لمدة أسبوع، والحدود الحالية: 500MB قاعدة بيانات و1GB تخزين و200 اتصال Realtime.
2. **شغّل SQL**: من SQL Editor الصق محتوى `0001_social_phase1.sql` ونفّذه. يجب أن تظهر رسالة `APEX SOCIAL phase 1 schema installed`.
3. **فعّل Google**: Authentication → Providers → Google. تحتاج Client ID وClient Secret من Google Cloud Console (OAuth client من نوع Web application). في Google أضف Authorized redirect URI هو الرابط الذي تعرضه Supabase في صفحة Google provider (من نوع `https://<project>.supabase.co/auth/v1/callback`).
4. **أضف رابط التطبيق**: Authentication → URL Configuration → Redirect URLs. أضف عنوان الصفحة بالضبط (مثل `https://your-host/index.html`). بدونه لن يرجع المستخدم للتطبيق.
5. **تحقق من social-config.js**: الرابط والمفتاح العام (Settings → API). لا تضع `service_role` أبداً.
6. **انشر الملفات** كما هي مع `index.html`، ثم افتح الإعدادات ← APEX SOCIAL.
7. **الاختبار الحقيقي** (لم يُنفَّذ بعد): حسابا Google على جهازين. أرسل طلب صداقة من الأول وابحث عنه بـ APEX ID، ثم اقبل من الثاني، وتحقق من ظهور الإشعار وقائمة الأصدقاء.

## حدود معروفة
- بيانات الدراسة تبقى على الجهاز في هذه المرحلة ولا تُرفع. لا يوجد دمج لأنه لا توجد بيانات دراسة على الخادم.
- الإشعارات داخل التطبيق فقط (لا Push). تُحدَّث عند فتح اللوحة.
- عند العودة من Google قد تحتاج فتح الإعدادات ← APEX SOCIAL يدوياً.
- تنظيف البيانات القديمة: `select public.cleanup_social_data();` يدوياً، أو تفعيل pg_cron لتشغيله يومياً.

## ما اختُبر وما لم يُختبر
- اختُبر: صياغة `social.js` (فحص Node).
- لم يُختبر: تنفيذ SQL على PostgreSQL حقيقي، RLS، تسجيل Google، الدوال، الصور، الإشعارات، الانقطاع والمزامنة، أجهزة حقيقية.
