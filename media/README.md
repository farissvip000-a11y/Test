# وسائط زولاي — APEX media

هذا المجلد يستضيف الوسائط التي يولّدها زولاي لفارس (فيديو/صوت/صور/ملفات شرح)،
وتظهر وتُشغَّل داخل لوحة «مساعد زولاي» في APEX (قسم «وسائطي»).

- رابط أي ملف: `https://farissvip000-a11y.github.io/Test/media/<file>`
- في رد زولاي تُكتب الوسائط هكذا:
  `⟦APEX⟧{"v":1,"from":"zolai","text":"...","media":[{"kind":"video","url":"media/<file>.mp4","title":"...","durationSec":214}]}`
- التسمية: `<topic>-<yyyymmdd>.mp4` (مثال: `brachial-plexus-20261219.mp4`).
- تُرفع الملفات عبر حزمة zip إلى `incoming/` (سير عمل unpack-publish).
- ملفات العيّنة: `test-sample.mp4` / `test-sample.mp3` (لاختبار التشغيل داخل التطبيق).
