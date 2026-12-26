# APEX MCQ — معركة المعرفة الطبية 3D

لعبة أسئلة طبية ثلاثية الأبعاد: فارس القلعة ضد أعداء يتبدلون حسب المرحلة،
وزعيم (عملاق العظام) كل 5 مراحل. 25 مرحلة في 5 عوالم طبية.
إجابة صحيحة = هجوم البطل، خطأ/انتهاء وقت = هجوم العدو + شرح فوري.

## التشغيل

تحتاج خادم HTTP (وحدات ES + تحميل GLB لا تعمل من `file://` مباشرة):

```bash
cd ~/workspace/projects/apex-mcq-game-build
python3 -m http.server 8000
# افتح: http://localhost:8000/game/
```

عند الدمج في APEX لاحقًا: انقل `game/` مع `vendor/` و`models/opt/` بنفس
البنية النسبية، أو عدّل `MODEL_BASE` والاستيرادات في أعلى `game.js`.

## البنية

| الملف | الحجم | الوصف |
|---|---:|---|
| `game/index.html` | 15KB | واجهة عربية RTL: بداية/خريطة/معركة/نتيجة + الاعتمادات |
| `game/game.js` | 34KB | محرك اللعبة: Three.js، أنيميشن crossfade، منطق المعركة |
| `game/questions.js` | 6KB | بنك APEX الطبي (48 سؤالًا، مستخرج من apex-battle.js) |
| `game/vendor/meshopt_decoder.module.js` | 25KB | فاكّ ضغط meshopt (من three@0.160.0) |
| `../vendor/three.module.js` | 1.24MB | Three.js 0.160 |
| `../vendor/GLTFLoader.js` | 106KB | محمّل GLB |
| `../models/opt/castle-knight.glb` | 2.12MiB | البطل (15 حركة) — يُحمَّل عند أول معركة |
| `../models/opt/<enemy>.glb` | 0.81–1.47MiB | عدو المرحلة فقط — lazy عند الحاجة |

الأعداء: skeleton-warrior, zombie, vampire, mummy, ghost-knight,
giant-spider (بالتناوب)، والزعيم bone-colossus في المراحل 5/10/15/20/25.

## الأسئلة

- بنك مدمج 48 سؤالًا (تشريح/فسيولوجيا/أحياء دقيقة…) مع شروحات.
- محاولة تلقائية لدمج أسئلة فارس: نمط apex-battle (`window.__r('js/database/db.js')`)
  ثم تعداد قواعد IndexedDB الموجودة والبحث عن مخزن `questions`
  (mcq + tf). تعمل فقط إذا فُتحت اللعبة من نفس أصل APEX (نفس الدومين).
- التقدم/النقاط/العملات/المستوى محفوظة في `localStorage` (`apex.mcq.game.v1`).

## الاعتمادات

- النماذج ثلاثية الأبعاد: **vinish.dev** — CC BY 4.0 (مذكورة في شاشة البداية والخريطة).
- Three.js: MIT · meshoptimizer: MIT.

## الدمج في APEX (v5.398 — محلي، غير منشور)

- المكان: `game/` داخل نسخة APEX، مكتفية ذاتيًا: `vendor/` و`models/opt/`
  (8 نماذج فقط: castle-knight + 6 أعداء + bone-colossus) داخل `game/` نفسها،
  والمسارات في `game.js`/`index.html` نسبية `./vendor/` و`./models/opt/`.
- الفتح: زر «أسئلة 3D» بجانب BATTLE (جانبي + سفلي) → overlay بـ iframe
  (`game/index.html` صراحةً، لا `game/`) داخل APEX، والإغلاق يرجع. لا شيء
  يُحمَّل قبل أول ضغطة.
- البيانات: ملفات اللعبة والنماذج مسجلة `optional` في precache — تنزيل
  تلقائي على Wi-Fi/ethernet المعروف فقط، وverify-only (صفر بايت) على بيانات
  الهاتف/المجهول/توفير البيانات. عند اللعب قبل ذلك تُنزَّل الملفات عند
  الحاجة فقط (الفارس + عدو المرحلة) وتُخزَّن runtime بعد التحقق بالهاش،
  مع تأكيد لمرة واحدة على اتصال خلوي معروف.
