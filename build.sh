#!/bin/sh
# يجمع الأجزاء بالترتيب ويغلق الوحدة ويفحص الصياغة. الأجزاء: a(بيانات/تخطيط) b(محرك) c(واجهة) d(حفظ+render) e(CSS)
cd "$(dirname "$0")"
cat a.js b.js $(ls c.js d.js e.js 2>/dev/null) > ../whiteboard.js
echo '};' >> ../whiteboard.js
node --check ../whiteboard.js && echo BUILD_OK
