# رد Claude: تشخيص وإصلاح سبورة Gemini (2026-12-19)
محادثة: https://claude.ai/chat/40ff2c46-ee37-3a35-bc68-1e6688746f52

## التشخيص (مرتب بالأرجحية)
1. **المفتاح الميت يرجّع 400 API_KEY_INVALID غالبًا لا 401.** الكود الحالي يعتبر 400 «خطأ طلب» فيتوقف عند أول مفتاح ويتجاهل الباقي — غالبًا سبب «ما اشتغل مع المفاتيح». (تحققنا: حلقة المفاتيح تكسر عند غير [401,403,429,500,503].)
2. **TTS وWS وUpload تستخدم المفتاح الخام**: لو المجموعة محفوظة كنص متعدد الأسطر، الترويسة تنكسر وfetch يرمي TypeError قبل الوصول لـ Google. TTS هو «الشرح» نفسه.
3. **حرق الحصة**: الدرس = طلب درس + إصلاح/إكمال + TTS لكل مشهد (حتى 8)؛ حد 5/دقيقة و20/يوم لكل مشروع؛ مفاتيح المشروع الواحد تتشارك الحصة؛ المحاولات ×3 تحرق الدقيقة.
4. **التفكير**: maxOutputTokens يشمل توكنات التفكير؛ callGemini بلا thinkingConfig → رد فارغ/مقطوع. thinkingLevel لـ Gemini 3 فقط؛ 2.5 يحتاج thinkingBudget (وإلا 400 غالبًا).
5. **TTS**: صوت PCM خام 24kHz يحتاج ترويسة WAV (عندنا wavFromPcm — يتحقق)؛ بادئة «Say» تقلل رجوع نص/400.
6. رسالة «empty reply» بلا finishReason.
7. Service Worker قديم على الهاتف ممكن؛ التأكد أن SW لا يعترض googleapis.com ولا POST.
8. ‎/v1beta/interactions غير مؤكد الاستقرار — آخر fallback فقط.

## الإصلاح المقترح من Claude (كود جاهز في المحادثة)
- نواة `gemFetch`: تصنيف أخطاء (dead يشمل 400 API_KEY_INVALID و401 و403؛ daily/rate من 429 مع RetryInfo وPerDay؛ retry للـ5xx؛ model للـ404؛ bad يرمي فورًا)، تبريد مفاتيح (cooldown: ميت 6 ساعات، يومي ساعة، rate حسب RetryInfo)، 3 جولات كحد أقصى مع انتظار محدود.
- `thinkCfg(model)`: gemini-3 → thinkingLevel low؛ 2.5-pro → thinkingBudget 128؛ 2.5 → 0.
- `callGemini`: جسم كامل (JSON mode للدروس + thinkCfg) ثم fallback بجسم بسيط عند 'bad' فقط؛ حفظ finishReason؛ رسائل عربية تسمي السبب (MAX_TOKENS/حجب/فارغ).
- TTS: عبر gemFetch + «Say clearly and calmly:» + pcmToWavBlob؛ فشل الصوت لا يوقف الدرس (رجوع لصوت المتصفح ar-SA).
- WS/Upload: استخدام keyList(key)[0] بدل الخام.
- اقتصاد حصة: صوت المتصفح افتراضي في المجاني وGemini TTS اختياري؛ حفظ JSON الدرس في IndexedDB بمفتاح الموضوع.

## خطة اختبار Claude
مفتاح مشروع جديد → v5.139 + مسح SW → apexSelfTest في الكونسول (200 سليم؛ 400/401/403 مفتاح؛ 404 نموذج؛ 429 حصة) → «اختبر المفتاح» → درس واحد ومراقبة Network (طلب أو طلبان) → اختبار مجموعة (مفتاح غلط أولًا ثم سليم = نجاح) → TTS مشهد واحد + قطع النت (الرسم يكمل بصوت المتصفح) → 6 دروس متتالية لرسالة 429 العربية. طلب Claude تصوير console.table وأول JSON حقيقي لضبط wb-anatomy على شكل الرد الفعلي.
