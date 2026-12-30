# باب Vercel للوسيط — APEX Test بناء 10.20261230.36 (تجريبي، DEVICE UNVERIFIED)

فارس: جهاز→وسيط ما في اتصال (Zain لا يصل Cloudflare بثبات)، وربط Vercel اكتمل.

## المنشور
- مشروع Vercel `apex-relay-door` إنتاج: https://apex-relay-door.vercel.app
  (deployment READY، alias الإنتاج نفسه). Proxy صرف بلا أسرار لنفس الوسيط
  وقاعدته: `/v1/*` و`/health`.
- APEX: الباب أولاً في `RELAY_BASES` (apex-muse.js) وأولاً في CSP
  `connect-src` (index.html)، والأبواب الثلاثة Cloudflare بعده احتياطاً.
- بناء 10.20261230.36 (gen-precache)، precache gate PASS.

## اختبار إرسال فعلي طرفاً لطرف عبر باب Vercel وحده
صندوق مؤقت: register 201، إرسال APEX ‏201 pending، claim استلم النص،
reply ‏200 answered، inbox أظهر الرد، ثم حذف الصندوق المؤقت 200.
`/health` عبر الباب 200. أول محاولة register انتهت مهلتها؛ إعادة المحاولة
نجحت — مذكور بصدق.

## خطوة فارس
تحديث مرة واحدة، تأكيد 10.20261230.36 في «حول»، إرسال «الو» من APEX:
المفروض تصل بلا شريط تعذّر. جهازه هو الحكم؛ Zain→Vercel غير مثبت بعد.
