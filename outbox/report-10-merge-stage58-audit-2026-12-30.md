# تقرير تدقيق هوية تشريح APEX — مرحلة .58

- التاريخ: 2026-12-30
- المستودع المحلي: `~/workspace/projects/Test-v5419-shortcuts`
- البناء وقت تشغيل التدقيق: **10.20261230.13** (المهمة ذكرت 10.20261230.11؛ عند بدء العمل كان `build.json` على .12 ثم تقدّم إلى .13 أثناء التدقيق — ملف الهوية `anatomy/hbd/muscle-movements.json` لم يتغير، آخر تعديل 03:55 UTC، و`apex-hbd-motion.js` آخر تعديل 04:11 UTC)
- السكربت: `scripts/audit-identity-58.mjs` — قابل لإعادة التشغيل: `node scripts/audit-identity-58.mjs` أو `--json` لمخرجات آلية. للقراءة فقط، لا يكتب شيئاً، ويخرج برمز 1 عند وجود أخطاء.
- لم يُنشر شيء ولم تُعدَّل ملفات التطبيق؛ الملفان الوحيدان المكتوبان هما السكربت وهذا التقرير.

## منهج التدقيق

السكربت يفحص الهوية الموحدة من مرحلة .51 ضد مصادرها الفعلية، وبكود التطبيق نفسه لا بإعادة كتابته:

- الهوية: `anatomy/hbd/muscle-movements.json` (identity / muscles / noMovement / aliases / movements).
- النواة: `anatomy/hbd/names/muscles.txt` (الأسماء المسماة ووسوم الجهة `[left, right]`)، بنفس تحليل `scripts/build-hbd-muscle-movements.mjs`.
- الأطلس: `anatomy/names.json` (3,398 تركيباً)، وبحث الرجوع يطابق `exactAtlasEntry` في `apex-vt.js` حرفياً (en مطابق تماماً دون حساسية حالة الأحرف)، ومسار الأطلس←HBD يطابق زر البطاقة الفعلي: `openHbdStudio((oiFor(p)||{}).k || p.en)` ثم `matchMuscle`، وقاعدة `oiFor` (أطول مفتاح OI محتوى) منقولة كما هي.
- الأصل التشريحي: `apex-muscle-oi-data.js` يُنفَّذ كما هو (`window.APEX_MUSCLE_OI`).
- كود HBD: `apex-hbd-motion.js` يُنفَّذ داخل VM بـDOM وهمي وsessionStorage وهمي، فالدوال المختبرة (`matchMuscle`/`sideOf`/`saveState`/`loadState`/snapshot/restore عبر زر الإغلاق) هي دوال التطبيق المشحونة نفسها.

التصنيف: **خطأ** = كسر في سلامة الهوية أو الربط. **فجوة موثقة** = غياب ناتج عن سياسة معلنة في الكود/البيانات (زر رجوع exact-only، وOI «المدخلات الواثقة فقط») — تُعدّ وتُسرد كاملة ولا تُخفى، لكنها ليست فساد هوية. الهدف صفر خطأ؛ النتيجة الفعلية **13 خطأ** موثقة أدناه، ولم يُخترع أي إصلاح في البيانات.

## التعداد الأساسي

| البند | العدد |
|---|---|
| معرفات الهوية الموحدة | **491** (exact ‏395، split ‏5، synonym ‏42، part-of ‏49) |
| عضلات النواة بحركات | 159 |
| عضلات النواة بلا حركة مشغّلة (noMovement) | 236 |
| أسماء بديلة (aliases) | 96 |
| حركات النواة | 59 |
| أسطر أسماء النواة المسماة | 388 |
| تراكيب الأطلس | 3,398 |
| مدخلات عضلات الأطلس / أسماء فريدة | 683 / 344 |
| مفاتيح OI | 259 |

اتساق داخلي: 395 exact = 159 + 236. أسطر النواة 388 = 395 ناقص 11 اسم جزء من قوائم العمل (Upper/Middle/Lower trapezius، Front/Middle/Rear deltoid، Upper/Lower pectoralis major، Triceps long/short heads، Biceps femoris long head) زائد 4 كليات مقسمة (Deltoid، Pectoralis major، Trapezius، Triceps brachii) — تصميم مقصود موثق في سكربت البناء، ليس خطأ.

## النتائج بالأعداد

### 1) معرفات يتيمة (بلا هدف في النواة/الأطلس)
- هدف نواة مفقود: **0** من 491 (كل `core[]` موجود في muscles∪noMovement).
- هوية بلا مصدر (ناقصة id/rel/core): **0**. صيغة id مخالفة لـ`muscle:<key>`: **0**. `coreIds` غير متسقة أو بلا هوية: **0**.
- أسماء نواة بلا هوية: **0**. مراجع حركات مكسورة: **0**.
- **الاتجاه العكسي أطلس←HBD: 16 مدخلاً يتيماً من 683** (8 أسماء × جهتين) عبر مسار التطبيق الفعلي؛ 531 مدخلاً وصل عبر مفتاح OI و152 عبر en مباشرة، والمحلولة 667/683. التفاصيل في الأخطاء.

### 2) مكررة
- معرفات هوية مكررة: **0**. أسماء نواة مكررة بعد التطبيع: **0**. أسماء مسماة مكررة: **0**. معرفات حركات مكررة: **0** (59 فريدة). مفاتيح OI الخام مكررة: **0**. مفاتيح هوية غير مطبعة: **0**.
- **سجلات أطلس مكررة: 4** (نظام|en|جهة) — في نظام sensory، التفاصيل في الأخطاء. `globalIndex()` في `apex-vt.js` يحذف تكرارها وقت التشغيل، فلا تصل للطالب مكررة، لكنها مكررة في البيانات الخام.

### 3) بلا أصل (origin) — بقراءتيه
- أصل الهوية (provenance): **0** بلا rel/core/id — كل معرف له مصدر وعلاقة معلنة.
- الأصل التشريحي (OI origin) بقاعدة `oiFor` المشحونة على المفتاح أو أهداف النواة: **311/491** لها أصل OI، و**180/491 بلا أصل OI** (exact ‏176 + part-of ‏4). مدخلات OI ذات أصل فارغ: **0** من 259.
- من الـ180، عدد 69 اسمها موجود في عضلات الأطلس — وكلها تراكيب غير عضلية بطبيعتها (لفافات، أجربة، شبكيات، أربطة، حواجز: anserine bursa، fascia lata، iliotibial tract… القائمة الكاملة في الملحق). ملف OI يعلن سياسته: «Confident entries only; uncertain omitted». لذلك صُنّفت فجوة موثقة لا خطأ هوية، مع سردها كاملة.

### 4) الجهتان يمين/يسار
- حمل الجهة في الكود (`matchMuscle` باسم + `(right)`/`(left)`): **491/491** — الجهة محمولة، والمعرف نفسه للجهتين، وأجزاء split تحمل الجهة أيضاً.
- القابلة بالدليل (وسم `[left, right]` في النواة أو الجهتان في الأطلس): **469، ناجحة 469، فاشلة 0**.
- غير القابلة بالدليل: 22 — 4 وسطية بلا وسم (diaphragm، diaphragmatic fascia، linea alba، transversalis fascia)، 11 اسم جزء من قوائم العمل بلا سطر مسمى، 4 كليات split، 3 أجزاء trapezius بديلة. حتى هذه تحمل الجهة في الكود (491/491 أعلاه)؛ النقص في دليل الوسم لا في الحمل.
- جهات الأطلس: 338 اسم عضلة بالجهتين، اسم واحد بجهة واحدة فقط (`iliocostalis colli muscle`: مدخل بلا جهة + يمين، لا يسار — فجوة موثقة)، 5 أسماء بلا جهة أصلاً.

### 5) انتقال متكرر أطلس←HBD←أطلس — محاكاة منطقية 20 عضلة
حالات مرحلة .51 العشرون، 3 دورات لكل حالة (أطلس+جهة ← `matchMuscle` ← معرف + اسم نواة ← بحث أطلس exact ← إعادة دخول): **20/20 ثابتة** — لا انحراف معرف، لا فقد جهة، لا تبديل هوية بين العضلات. لكن زر الرجوع exact «افتحها في الأطلس» متاح في **2/20 فقط** (Brachioradialis، Levator scapulae) لأن أسماء النواة بلا لاحقة «muscle» بينما en في الأطلس بها غالباً، والبحث exact-only بتصميم معلن. على مستوى النواة كلها: **156/395** اسماً له رجوع exact و**239/395** بلا رجوع (القائمة الكاملة في الملحق) — فجوة موثقة، الهوية نفسها سليمة.

| الحالة | المعرف | الجهة | 3 دورات | رجوع أطلس exact |
|---|---|---|---|---|
| Biceps brachii | `muscle:biceps-brachii` | — | ثابت | غير متاح |
| Latissimus dorsi | `muscle:latissimus-dorsi` | — | ثابت | غير متاح |
| Serratus anterior | `muscle:serratus-anterior` | — | ثابت | غير متاح |
| Supraspinatus | `muscle:supraspinatus` | — | ثابت | غير متاح |
| Infraspinatus | `muscle:infraspinatus` | — | ثابت | غير متاح |
| Subscapularis | `muscle:subscapularis` | — | ثابت | غير متاح |
| Brachialis | `muscle:brachialis` | — | ثابت | غير متاح |
| Brachioradialis | `muscle:brachioradialis` | — | ثابت | متاح |
| Sternocleidomastoid | `muscle:sternocleidomastoid` | — | ثابت | غير متاح |
| Levator scapulae | `muscle:levator-scapulae` | — | ثابت | متاح |
| Rhomboid major | `muscle:rhomboid-major` | — | ثابت | غير متاح |
| Coracobrachialis | `muscle:coracobrachialis` | — | ثابت | غير متاح |
| Deltoid | `muscle:deltoid` | — | ثابت | غير متاح |
| Trapezius | `muscle:trapezius` | — | ثابت | غير متاح |
| Pectoralis major | `muscle:pectoralis-major` | — | ثابت | غير متاح |
| Triceps brachii | `muscle:triceps-brachii` | — | ثابت | غير متاح |
| Biceps brachii (right) | `muscle:biceps-brachii` | right | ثابت | غير متاح |
| Biceps brachii (left) | `muscle:biceps-brachii` | left | ثابت | غير متاح |
| Deltoid (right) | `muscle:deltoid` | right | ثابت | غير متاح |
| Latissimus dorsi (left) | `muscle:latissimus-dorsi` | left | ثابت | غير متاح |

### 6) حفظ/استعادة الحالة بعد إعادة تحميل (فحص كود persistence)
- `openForMuscle('Biceps brachii (right)')` حفظ فعلاً في sessionStorage تحت `apex-hbd-state`: `{"muscle":"Biceps brachii (right)","at":…}`. ✔
- snapshot/restore للأطلس: بعد تغيير الاختيار وهمياً إلى 99، ضغط زر «إغلاق» الحقيقي استدعى `choose(7,false)` و`goto(cam)` — استعادة الاختيار والكاميرا تعمل. ✔
- إعادة تحميل محاكاة (VM جديد، نفس مخزن sessionStorage): `loadState()` أعاد الحالة المحفوظة كاملة. ✔
- **لكن: لا شيء يستدعي `loadState()` عند بدء التشغيل/إعادة التحميل.** مسح كل `apex-*.js` و`index.html`: صفر مستعيد خارجي، وفي `apex-hbd-motion.js` نفسه صفر موقع استدعاء (تعريف + تصدير فقط). الحالة تُحفظ وتُقرأ بنجاح لو طُلبت، لكنها لا تُستعاد تلقائياً أبداً بعد إعادة التحميل — خطأ موثق أدناه. (اختبار مرحلة .53 يفحص وجود النصين فقط، لا الاستدعاء.)

## الأخطاء الـ13 الموثقة (الهدف صفر — لم يتحقق، ولا إصلاح مخترع)

### أ) 8 أسماء عضلات أطلس يتيمة أطلس←HBD (16 مدخلاً بالجهتين)
الطالب الذي يضغطها في الأطلس يصل إلى رسالة «غير موجودة في استوديو الحركة» رغم أن 6 منها هويتها موجودة:

1. `Ary-epiglottic part of oblique arytenoid muscle`
2. `External part of thyro-arytenoid muscle`
3. `Lateral crico-arytenoid muscle`
4. `Posterior crico-arytenoid muscle`
5. `Thyro-epiglottic part of thyro-arytenoid muscle`
6. `Pubo-analis muscle`
7. `Calcaneal tendon`
8. `Lateral femoral intermuscular septum`

الآلية بدليل: في الستة الأولى الهوية موجودة بلا لاحقة «muscle» (مثلاً `muscle:pubo-analis` part-of Levator ani، و`muscle:lateral-crico-arytenoid` exact)، لكن مسار التطبيق يكسرها مرتين: `oiFor` يقارن اسم الأطلس المطبّع (شرطات←مسافات، لاحقة muscle باقية) بمفاتيح OI الخام ذات الشرطات (`pubo-analis`، `lateral crico-arytenoid`…) فتفشل الاحتوائية، ثم `matchMuscle` يطبّع ويبقي لاحقة «muscle» فلا يجد المفتاح. العضلات ذات اللاحقة ومفاتيح OI بلا شرطات تنجو بالاحتوائية (531 مدخلاً). أما `Calcaneal tendon` و`Lateral femoral intermuscular septum` فلا هوية ولا اسم نواة لهما أصلاً (النواة فيها medial femoral intermuscular septum وحواجز أخرى، لا هذا). أي إصلاح (تطبيع لاحقة/شرطات أو إضافة هوية) قرار بيانات/كود لم يُتخذ هنا.

### ب) 4 سجلات أطلس مكررة في `anatomy/names.json`
- `sensory|extensor carpi ulnaris|right` — المفتاحان FJ1472 وFJ1517
- `sensory|extensor carpi ulnaris|left` — FJ1472M وFJ1517M
- `sensory|flexor digitorum superficialis|right` — FJ1475 وFJ1499
- `sensory|flexor digitorum superficialis|left` — FJ1475M وFJ1499M

سجلات متطابقة المحتوى بمفاتيح مختلفة، مصنفة sensory ونوعها «عضو حسي» وهي عضلات. `globalIndex()` يحذف التكرار وقت التشغيل فلا أثر مرئياً مؤكداً، لكن البيانات الخام مكررة. لم تُحذف هنا.

### ج) خطأ persistence واحد
الحالة تُحفظ (`apex-hbd-state`) و`loadState()` يعمل، لكن لا مستدعي له عند بدء التشغيل/إعادة التحميل في أي ملف تطبيق — الاستعادة بعد إعادة التحميل غير موصولة. لم يُوصل هنا (تعديل تطبيق خارج نطاق التدقيق).

## الفجوات الموثقة (ليست أخطاء هوية)

1. رجوع HBD←أطلس exact غائب عن 239/395 اسم نواة (زر «افتحها في الأطلس» مخفي لها بسياسة exact-only المعلنة) — ومن حالات .51 العشرين متاح في 2 فقط.
2. 180/491 هوية بلا أصل OI تشريحي (سياسة «الواثق فقط»؛ 69 منها تراكيب غير عضلية في عضلات الأطلس).
3. `iliocostalis colli muscle` في الأطلس بلا مدخل يسار (بلا جهة + يمين فقط).

## إعادة التشغيل والتحقق المتقاطع

- `node scripts/audit-identity-58.mjs` → يطبع كل الأعداد والقوائم الكاملة، خروج 1 لوجود 13 خطأ. `--json` لمخرجات آلية كاملة.
- اختبار مرحلة .51 القائم ما زال ناجحاً كما هو: `node tests/anatomy-merge-stage51-v10.test.mjs` → `stage51 92/92 multi=20 identities=491`.
- حدود التدقيق: محاكاة منطقية وكود حقيقي في VM، لا اختبار جهاز؛ سلاسة/حركة على هاتف فاريس خارج نطاق هذا التدقيق ولم تُدَّعَ.

## ملحق: القوائم الكاملة

<details><summary>180 هوية بلا أصل OI تشريحي</summary>

longissimus, triceps long head, triceps short heads, dorsal interossei of the hand, lumbricals of the hand, flexor digiti minimi of the hand, abductor digiti minimi of the hand, opponens digiti minimi of the hand, iliocostalis, interspinales, intertransversarii, levatores costarum, lumbricals of the foot, flexor digiti minimi of the foot, abductor digiti minimi of the foot, digastric, anserine bursa, antebrachial fascia, anterior compartment of arm, anterior compartment of forearm, anterior compartment of leg, anterior compartment of thigh, anterior intermuscular septum of leg, anterior layer of thoracolumbar fascia, anterior tarsal tendon sheaths, arytenoid muscles, axillary fascia, bicipitoradial bursa, brachial fascia, bursae of lower limb, bursae of upper limb, calf muscles, carpal tendon sheaths, clavipectoral fascia, common flexor tendon sheath, common tendinous ring, common tendon sheath of fibularis muscles, coracobrachial bursa, cricothyroid, cruciform part of fibrous sheath of digit of hand, crural fascia, dartos fascia, deep gluteal muscles, deep infrapatellar bursa, deep part of anterior compartment of forearm, deep part of posterior compartment of forearm, deep part of posterior compartment of leg, digital fascia of foot, digital fascia of hand, dorsal carpal tendon sheaths, dorsal fascia of foot, dorsal fascia of hand, dorsal interossei of the foot, endo abdominal fascia, epaxial muscles, epicranial aponeurosis, epicranius muscle, extensor retinaculum of wrist, extra ocular muscles, facial muscles, fascia lata, fasciae, fasciae of abdomen, fasciae of back, fasciae of head, fasciae of lower limb, fasciae of thorax, fasciae of upper limb, fibular tarsal tendon sheaths, flexor retinaculum of ankle, flexor retinaculum of wrist, gluteal aponeurosis, gluteal fascia, hamstrings, hypaxial muscles of back, hypothenar fascia, iliopectineal arch, iliopectineal bursa, iliopsoas fascia, iliopsoas muscle, iliotibial tract, inferior extensor retinaculum of ankle, inferior fibular retinaculum, inferior tarsus, infrahyoid muscles, inguinal ligament, intermuscular gluteal bursae, intertubercular tendon sheath, investing abdominal fascia, laryngeal muscles, lateral compartment of leg, lateral crico arytenoid, lateral intermuscular septum of arm, lateral patellar retinaculum, linea alba, masticatory muscles, medial and lateral plantar fascia, medial compartment of thigh, medial femoral intermuscular septum, medial intermuscular septum of arm, medial patellar retinaculum, membranous layer of subcutaneous tissue of abdomen, middle layer of thoracolumbar fascia, muscles of abdomen, muscles of foot, muscles of hand, muscles of head, muscles of neck, muscles of pelvis, muscles of thorax, muscles of tongue, opponens digiti minimi of the foot, orbital septum, palmar aponeurosis, palmar carpal tendon sheaths, parotid fascia, pectoral fascia, perineal fascia, peroneal tendons, pharyngeal muscles, plantar aponeurosis, popliteal fascia, posterior compartment of forearm, posterior compartment of leg, posterior compartment of thigh, posterior crico arytenoid, posterior intermuscular septum of leg, posterior layer of thoracolumbar fascia, quadriceps, rotator cuff, rotator cuff muscles, scapulohumeral muscles, spinotransversales muscles, splenius muscles, subacromial bursa, subcutaneous acromial bursa, subcutaneous bursa of lateral malleolus, subcutaneous bursa of medial malleolus, subcutaneous bursa of tuberosity of tibia, subcutaneous calcaneal bursa, subcutaneous infrapatellar bursa, subcutaneous olecranon bursa, subcutaneous prepatellar bursa, subcutaneous trochanteric bursa, subfacial prepatellar bursa, suboccipital muscles, subtendinous calcaneal bursa, subtendinous prepatellar bursa, superficial gluteal muscles, superficial investing cervical fascia, superficial layer of temporal fascia, superficial muscles of head, superficial musculoaponeurotic system, superficial part of anterior compartment of forearm, superficial part of posterior compartment of forearm, superficial part of posterior compartment of leg, superficial transverse metacarpal ligament, superficial transverse metatarsal ligament, superior extensor retinaculum of ankle, superior fibular retinaculum, superior tarsus, suprahyoid muscles, suprapatellar bursa, synovial sheaths of digits of hand, tendon sheath abd pollicis longus ext pollicis brevis, tendon sheath of extensors carpi radialis, tendon sheaths of digits of hand, tendon sheaths of lower limb, tendon sheaths of upper limb, thenar fascia, thoracolumbar fascia, thyro arytenoid, tibial tarsal tendon sheaths, transversalis fascia, transverse intermuscular septum of leg, transversospinal muscles, ary epiglottic, external part of thyro arytenoid, thyro epiglottic part of thyro arytenoid, ary epiglottic part of oblique arytenoid

</details>

<details><summary>239 اسم نواة بلا رجوع أطلس exact</summary>

Sternocleidomastoid, Longus colli, Longus capitis, Scalenus anterior, Rectus capitis anterior, Splenius capitis, Semispinalis, Splenius cervicis, Upper trapezius, Rectus capitis posterior major, Rectus capitis posterior minor, Obliquus capitis superior, Longissimus, Obliquus capitis inferior, Scalenus medius, Scalenus posterior, Rectus capitis lateralis, Rhomboid minor, Rhomboid major, Middle trapezius, Lower trapezius, Rear deltoid, Serratus anterior, Pectoralis minor, Front deltoid, Lower pectoralis major, Infraspinatus, Latissimus dorsi, Subclavius, Middle deltoid, Supraspinatus, Subscapularis, Teres minor, Upper pectoralis major, Coracobrachialis, Biceps brachii, Teres major, Triceps, long head, Brachialis, Triceps, short heads, Anconeus, Pronator teres, Flexor carpi ulnaris, Flexor pollicis brevis, Adductor pollicis, Dorsal interossei of the hand, Palmar interossei, Opponens pollicis, Lumbricals of the hand, Flexor digiti minimi of the hand, Abductor digiti minimi of the hand, Opponens digiti minimi of the hand, Rectus abdominis, External oblique, Internal oblique, Transversus abdominis, Pyramidalis, Iliocostalis, Spinalis, Multifidus, Quadratus lumborum, Interspinales, Intertransversarii, External intercostals, Levatores costarum, Serratus posterior superior, Internal intercostals, Innermost intercostals, Transversus thoracis, Serratus posterior inferior, Iliacus, Rectus femoris, Sartorius, Pectineus, Gluteus maximus, Biceps femoris, long head, Semitendinosus, Semimembranosus, Gluteus medius, Gluteus minimus, Piriformis, Gracilis, Quadratus femoris, Superior gemellus, Inferior gemellus, Vastus lateralis, Vastus medialis, Vastus intermedius, Biceps femoris, Gastrocnemius, Popliteus, Plantaris, Soleus, Tibialis posterior, Fibularis longus, Fibularis brevis, Flexor hallucis brevis, Tibialis anterior, Fibularis tertius, Quadratus plantae, Lumbricals of the foot, Flexor digiti minimi of the foot, Abductor digiti minimi of the foot, Plantar interossei, Lateral pterygoid, Digastric, Geniohyoid, Mylohyoid, Masseter, Temporalis, Medial pterygoid, Stylohyoid, Thyrohyoid, Palatopharyngeus, Stylopharyngeus, Hyoglossus, Sternohyoid, Sternothyroid, Omohyoid, Adductor hallucis, Anterior compartment of arm, Anterior compartment of forearm, Anterior compartment of leg, Anterior compartment of thigh, Anterior tarsal tendon sheaths, Arytenoid muscles, Axillary fascia, Buccinator, Bursae of lower limb, Bursae of upper limb, Calf muscles, Carpal tendon sheaths, Coccygeus, Cricothyroid, Dartos fascia, Deep gluteal muscles, Deep part of anterior compartment of forearm, Deep part of posterior compartment of forearm, Deep part of posterior compartment of leg, Digital fascia of foot, Digital fascia of hand, Dorsal carpal tendon sheaths, Dorsal fascia of foot, Dorsal interossei of the foot, Endo-abdominal fascia, Epaxial muscles, Epicranius muscle, Erector spinae, Extra-ocular muscles, Facial muscles, Fascia of latissimus dorsi muscle, Fascia of serratus anterior muscle, Fascia of trapezius muscle, Fasciae, Fasciae of abdomen, Fasciae of back, Fasciae of head, Fasciae of lower limb, Fasciae of thorax, Fasciae of upper limb, Fibular tarsal tendon sheaths, Frontalis, Genioglossus, Gluteal aponeurosis, Gluteal fascia, Hamstrings, Hypaxial muscles of back, Hypothenar fascia, Iliopsoas muscle, Inferior oblique, Inferior rectus, Infrahyoid muscles, Infraspinatus fascia, Laryngeal muscles, Lateral compartment of leg, Lateral crico-arytenoid, Lateral rectus, Levator ani, Levator labii superioris alaeque nasi, Masticatory muscles, Medial and lateral plantar fascia, Medial compartment of thigh, Medial rectus, Membranous layer of subcutaneous tissue of abdomen, Mentalis, Muscles of abdomen, Muscles of foot, Muscles of hand, Muscles of head, Muscles of neck, Muscles of pelvis, Muscles of thorax, Muscles of tongue, Nasalis, Occipitalis, Opponens digiti minimi of the foot, Orbicularis oculi, Orbicularis oris, Orbital septum, Palmar carpal tendon sheaths, Parotid fascia, Pelvic diaphragm, Perineal fascia, Peroneal tendons, Pharyngeal muscles, Posterior compartment of forearm, Posterior compartment of leg, Posterior compartment of thigh, Posterior crico-arytenoid, Procerus, Quadriceps, Risorius, Rotator cuff, Rotator cuff muscles, Scapulohumeral muscles, Spinotransversales muscles, Splenius muscles, Subcutaneous olecranon bursa, Suboccipital muscles, Superficial gluteal muscles, Superficial muscles of head, Superficial musculoaponeurotic system, Superficial part of anterior compartment of forearm, Superficial part of posterior compartment of forearm, Superficial part of posterior compartment of leg, Superior oblique, Superior rectus, Suprahyoid muscles, Temporoparietalis, Tendon sheaths of digits of hand, Tendon sheaths of lower limb, Tendon sheaths of upper limb, Thenar fascia, Thoracolumbar fascia, Thyro-arytenoid, Tibial tarsal tendon sheaths, Transversospinal muscles, Zygomaticus major, Zygomaticus minor

</details>

<details><summary>22 هوية غير قابلة للجهتين بالدليل (تحمل الجهة في الكود رغم ذلك)</summary>

upper trapezius, middle trapezius, lower trapezius, rear deltoid, front deltoid, lower pectoralis major, middle deltoid, upper pectoralis major, triceps long head, triceps short heads, diaphragm, biceps femoris long head, diaphragmatic fascia, linea alba, transversalis fascia, pectoralis major, deltoid, trapezius, descending part of trapezius, transverse part of trapezius, ascending part of trapezius, triceps brachii

</details>
