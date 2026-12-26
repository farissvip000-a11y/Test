# APEX v5.403 — developer WhatsApp contact (trial, DEVICE UNVERIFIED)

Fariss: «التواصل مع المطور امسح المعلومات القديمة واكتب رقم الواتس حقي
0967238949 وخلي زر علامة واتس الزول يضغطو يفتح الواتس ويظهر ليهو رقمي طوالي»

Help contact section replaced: old contact info removed (in-app contact
button, Telegram bot, GitHub handle, app address table). Now only:
«التواصل مع المطور», WhatsApp icon button linking
https://wa.me/249967238949 (opens WhatsApp chat on the number directly),
and the number 0967238949 displayed beside it.
Anatomy 40/40 unchanged, zero anatomy re-download.
Tests: node --check apex-study.js + service-worker.js PASS, precache
126 entries regenerated, only apex-study.js + index.html hashes changed.
