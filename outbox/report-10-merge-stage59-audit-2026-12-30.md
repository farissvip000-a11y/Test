# تقرير مرحلة .59 — تحقق تشريحي للكوع (APEX) — 2026-12-30

**الحالة:** توثيق وتدقيق فقط. لم يُنشر شيء ولم يُعدَّل كود التطبيق. كل عنصر أدناه سجل مباشر في ملف مصدر فعلي؛ وصفه «عابراً/قريباً من الكوع» مشتق بحساب موثق. ما لم يثبت مكتوب «غير مؤكد».

## الخلاصة بالأعداد

| المجموعة | عدد .55 | نتيجة .59 |
|---|---:|---|
| عضلات عابرة | 10 | 10 موثقة = **5 يسار + 5 يمين** (ليست 10 حول كوع واحد)؛ ثقة عالية 2 (brachialis جهتين)، متوسطة 8 |
| أعصاب قريبة | 15 | 15 موثقة، كلها يسار؛ عالية 6، متوسطة 6، منخفضة/غير مؤكدة 3 |
| «أوعية» قريبة | 23 | **18 وعاءً دموياً فقط** + عقدتان لمفيتان قرب الكوع + **3 إيجابيات كاذبة مرفوضة**؛ من الـ23: عالية القرب 10 (منها العقدتان)، متوسطة 4، منخفضة/غير مؤكدة 6، مرفوضة 3 |
| المجموع الموثق | 48 | 48 عنصراً، كل واحد باسم ومصدر وجهة/مباشرة-مشتقة وثقة وسبب في ملف البيانات |

**أهم اكتشاف:** معيار .55 (مركز الكتلة داخل كرة 0.15م حول نقطة الكوع الأيسر `[0.210,1.049,0.065]`) أدخل الطحال وعقد الطحال وشرايين داخل الكلية اليسرى ضمن «أوعية الكوع» لأن مراكزها وقعت داخل الكرة، رغم أن أقرب قطعة لها في البيانات هي العمود الفقري. لذلك رقم 23 لا يصح تقديمه كعدد أوعية كوع.

## المصادر والطريقة

- .55: `scripts/elbow-separation.mjs` + `tests/anatomy-merge-stage55-v10.test.mjs` (أعيد تشغيله: **7/7**) + `anatomy/msk/elbow-integrated.json` (`derived: true`).
- العضلات: `anatomy/msk/tendon-glide-paths.json` — `crossedJoints` يحتوي forearm/elbow، وهو فرق متماثل لسلاسل مفاصل الارتكاز؛ المنشأ/الانغراس نهايات هندسية مشتقة لا ملحقات كتابية (حسب `method` في المصدر). تقاطع مع `anatomy/msk/canonical-registry.json`.
- الأعصاب: `anatomy/msk/nerve-bindings.json` (مصدره `nervous.glb`). الأوعية: `anatomy/msk/vessel-bindings.json` (مصدره `cardio-vessels.glb, lymphatic.glb`). القرب = مسافة `centroidM` من نقطة الكوع الأيسر < 0.15م، وأضافت .59 بعد صندوق الإحاطة فحصاً ثانياً. تقاطع مع السجل القانوني و`anatomy/names.json`: كل المعرّفات موجودة فيهما، لا عنصر مخترع.
- الثقة (عتبات تدقيق .59، ليست إثباتاً كتابياً): عالية = مركز ≤0.075م وصندوق ≤0.03م؛ متوسطة = صندوق ≤0.03م أو مركز ≤0.075م؛ منخفضة/غير مؤكدة = غير ذلك. للعضلات: عالية = مطابقة سجل اسم+جهة بمعرّف أطلس واحد؛ متوسطة = مطابقة one-to-many.
- مباشرة/مشتقة: `recordProvenance=direct-record` (السجل موجود فعلاً) و`elbowClassification=derived` (العبور/القرب محسوب) لكل الـ48.

## العضلات العابرة العشر

| المعرّف | الاسم | الجهة | crossedJoints | مطابقة السجل | الثقة |
|---|---|---|---|---|---|
| biceps_brachii_long_l | Biceps brachii, long head | left | forearm_l | one-to-many (ZA1395, ZA1423) | medium |
| biceps_brachii_long_r | Biceps brachii, long head | right | forearm_r | one-to-many (ZA1396, ZA1424) | medium |
| brachialis_l | Brachialis | left | forearm_l | name+side (ZA1331) | high |
| brachialis_r | Brachialis | right | forearm_r | name+side (ZA1332) | high |
| triceps_lateral_l | Triceps brachii, lateral head | left | forearm_l | one-to-many (ZA1391, ZA1397, ZA1401) | medium |
| triceps_lateral_r | Triceps brachii, lateral head | right | forearm_r | one-to-many (ZA1392, ZA1398, ZA1402) | medium |
| triceps_long_l | Triceps brachii, long head | left | forearm_l | one-to-many (ZA1391, ZA1397, ZA1401) | medium |
| triceps_long_r | Triceps brachii, long head | right | forearm_r | one-to-many (ZA1392, ZA1398, ZA1402) | medium |
| triceps_medial_l | Triceps brachii, medial head | left | forearm_l | one-to-many (ZA1391, ZA1397, ZA1401) | medium |
| triceps_medial_r | Triceps brachii, medial head | right | forearm_r | one-to-many (ZA1392, ZA1398, ZA1402) | medium |

ملاحظات العضلات: مطابقة الأطلس للرأس الطويل لذات الرأسين تشمل الرأسين الطويل والقصير معاً، وكل رأس من رؤوس الثلاثية يطابق الرؤوس الثلاثة كلها؛ فهوية الرأس الدقيقة من السجل القانوني وحده غير مؤكدة (الثقة المتوسطة). والاكتمال غير مؤكد: في نفس ملف المسارات `biceps_brachii_short` عابر لـ`upper_arm` فقط، و`brachioradialis` و`pronator_teres` عابران لـ`radius` فقط، و`anconeus` بلا عبور — فطريقة الارتكاز تفوّت عناصر، وقائمة العشر ليست قائمة كاملة لعبور كوع واحد.

## الأعصاب الخمسة عشر (كلها يسار)

| المعرّف | الاسم | الجهة | بعد المركز (م) | بعد الصندوق (م) | الحكم | الثقة |
|---|---|---|---:|---:|---|---|
| ZA2301 | Muscular branches of radial nerve | left | 0.036529 | 0.0 | near-left-elbow-derived | high |
| ZA2385 | Posterior branch of medial antebrachial cutaneous nerve | left | 0.045292 | 0.0 | near-left-elbow-derived | high |
| ZA2275 | Median nerve | left | 0.05046 | 0.008042 | near-left-elbow-derived | high |
| ZA2558 | Ulnar nerve | left | 0.059975 | 0.0 | near-left-elbow-derived | high |
| ZA2014 | Anterior branch of medial antebrachial cutaneous nerve | left | 0.066242 | 0.017189 | near-left-elbow-derived | high |
| ZA2383 | Posterior antebrachial cutaneous nerve | left | 0.070577 | 0.029315 | near-left-elbow-derived | high |
| ZA2299 | Muscular branches of median nerve | left | 0.073 | 0.047644 | near-left-elbow-derived | medium |
| ZA2303 | Muscular branches of ulnar nerve | left | 0.083383 | 0.059561 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA2305 | Musculocutaneous nerve | left | 0.086603 | 0.00671 | near-left-elbow-derived | medium |
| ZA2216 | Lateral antebrachial cutaneous nerve | left | 0.090788 | 0.027616 | near-left-elbow-derived | medium |
| ZA2172 | Inferior lateral brachial cutaneous nerve | left | 0.097778 | 0.068872 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA2036 | Anterior interosseous nerve of forearm | left | 0.10913 | 0.020684 | near-left-elbow-derived | medium |
| ZA2406 | Posterior interosseous nerve of forearm | left | 0.112909 | 0.054121 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA2111 | Deep branch of radial nerve | left | 0.115271 | 0.028909 | near-left-elbow-derived | medium |
| ZA2443 | Radial nerve | left | 0.135748 | 0.0 | near-left-elbow-derived | medium |

الأعصاب غير المؤكدة القرب (مركز فقط): ZA2303 Muscular branches of ulnar nerve، ZA2172 Inferior lateral brachial cutaneous nerve، ZA2406 Posterior interosseous nerve of forearm. القرب لا يعني عبور المفصل ولا قياس شبكة.

## «الأوعية» الثلاثة والعشرون كما ادعتها .55

| المعرّف | الاسم | الجهة | بعد المركز (م) | بعد الصندوق (م) | الحكم | الثقة |
|---|---|---|---:|---:|---|---|
| ZA0275 | Inferior ulnar collateral artery | left | 0.017463 | 0.005149 | near-left-elbow-derived | high |
| ZA1311 | Supratrochlear nodes | left | 0.020129 | 0.009149 | near-left-elbow-but-not-vessel-lymph-node | high |
| ZA0625 | Superior ulnar collateral artery | left | 0.023252 | 0.006563 | near-left-elbow-derived | high |
| ZA0094 | Basilic vein | left | 0.029295 | 0.00219 | near-left-elbow-derived | high |
| ZA0516 | Radial collateral artery | left | 0.029643 | 0.0 | near-left-elbow-derived | high |
| ZA0385 | Median cubital vein | left | 0.03878 | 0.014603 | near-left-elbow-derived | high |
| ZA1187 | Cubital nodes | left | 0.04443 | 0.028565 | near-left-elbow-but-not-vessel-lymph-node | high |
| ZA0016 | (Ulnar recurrent artery) | left | 0.045955 | 0.036001 | near-left-elbow-derived | medium |
| ZA0520 | Recurrent interosseous artery | left | 0.046272 | 0.017232 | near-left-elbow-derived | high |
| ZA0397 | Middle collateral artery | left | 0.051095 | 0.012345 | near-left-elbow-derived | high |
| ZA0115 | Cephalic vein | left | 0.051529 | 0.016965 | near-left-elbow-derived | high |
| ZA0131 | Common interosseous artery | left | 0.082346 | 0.076371 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA0098 | Brachial veins | left | 0.091048 | 0.008932 | near-left-elbow-derived | medium |
| ZA0659 | Ulnar artery | left | 0.114375 | 0.027966 | near-left-elbow-derived | medium |
| ZA0096 | Brachial artery | left | 0.116343 | 0.007931 | near-left-elbow-derived | medium |
| ZA0142 | Deep brachial artery | left | 0.118595 | 0.083289 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA1285 | Spleen | None | 0.135308 | 0.097736 | rejected-false-positive-not-elbow-vessel | rejected-unconfirmed |
| ZA0486 | Posterior interosseous artery | left | 0.137238 | 0.084455 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA0661 | Ulnar veins | left | 0.139861 | 0.041302 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA1286 | Splenic nodes | None | 0.140784 | 0.13168 | rejected-false-positive-not-elbow-vessel | rejected-unconfirmed |
| ZA0301 | Intrarenal arteries of left kidney | None | 0.144825 | 0.128667 | rejected-false-positive-not-elbow-vessel | rejected-unconfirmed |
| ZA0518 | Radial veins | left | 0.14856 | 0.04291 | near-by-centroid-only-unconfirmed | low-unconfirmed |
| ZA0383 | Median antebrachial vein | left | 0.149056 | 0.038504 | near-by-centroid-only-unconfirmed | low-unconfirmed |

المرفوضة كأوعية كوع: ZA1285 Spleen، ZA1286 Splenic nodes، ZA0301 Intrarenal arteries of left kidney — أقرب قطعة لها `spine_03->spine_04` والجهة غير مذكورة. العقدتان اللمفيتان قرب الكوع وليستا وعاءين: ZA1311 Supratrochlear nodes، ZA1187 Cubital nodes. غير المؤكدة القرب من الأوعية الدموية: ZA0131 Common interosseous artery، ZA0142 Deep brachial artery، ZA0486 Posterior interosseous artery، ZA0661 Ulnar veins، ZA0518 Radial veins، ZA0383 Median antebrachial vein. حقل `type` في المصدر يسمي كل وريد «شريان» ويسمي الطحال «عقدة لمفية»؛ اعتُمد الاسم لا حقل النوع، وكل حالة معلّمة في ملف البيانات.

## اختبار Biceps + 10 عضلات متعددة الأفعال

المصدر: `anatomy/hbd/muscle-movements.json` — Human-Body-Diagram core bundle index-CYUJCzh7.js movement definitions (work lists); generated by scripts/build-hbd-muscle-movements.mjs. الخريطة: 159 عضلة، 59 حركة، 105 عضلة متعددة الأفعال (≥2). قاعدة الاختيار: Biceps brachii منفصلة، ثم أعلى 10 بعدد الحركات مع كسر التعادل أبجدياً. الخريطة لا تذكر جهة للعضلة نفسها؛ الجهة (`sides`: one/both/whole) لكل حركة.

### Biceps brachii — 5 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| curl (Bend the elbow) | ثني المرفق | Elbow and forearm | one | 1 |
| palm-up (Turn the palm up) | استلقاء الساعد | Elbow and forearm | one | 1 |
| pull-down (Pull down from overhead) | السحب من فوق الرأس | Shoulder | both | 0.65 |
| raise-front (Raise the arm forward) | رفع الذراع للأمام | Shoulder | one | 0.35 |
| hug (Bring the arm across) | تقريب الذراع عبر الجسم | Shoulder | one | 0.25 |

### Flexor digitorum profundus — 10 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| fist (Make a fist) | قبض اليد | Wrist and hand | one | 1 |
| hinge (Hinge and lift) | الانحناء والرفع | Whole body | whole | 0.6 |
| shrug (Shrug) | رفع الكتفين | Shoulder blade | both | 0.5 |
| pull-down (Pull down from overhead) | السحب من فوق الرأس | Shoulder | both | 0.5 |
| press-up (Press overhead) | الدفع فوق الرأس | Shoulder | both | 0.5 |
| curl (Bend the elbow) | ثني المرفق | Elbow and forearm | one | 0.5 |
| straighten-elbow (Straighten the elbow) | بسط المرفق | Elbow and forearm | one | 0.5 |
| palm-up (Turn the palm up) | استلقاء الساعد | Elbow and forearm | one | 0.5 |
| palm-down (Turn the palm down) | كبّ الساعد | Elbow and forearm | one | 0.5 |
| wrist-bend (Bend the wrist) | ثني الرسغ | Wrist and hand | one | 0.4 |

### Flexor digitorum superficialis — 10 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| fist (Make a fist) | قبض اليد | Wrist and hand | one | 0.9 |
| wrist-bend (Bend the wrist) | ثني الرسغ | Wrist and hand | one | 0.6 |
| hinge (Hinge and lift) | الانحناء والرفع | Whole body | whole | 0.5 |
| shrug (Shrug) | رفع الكتفين | Shoulder blade | both | 0.45 |
| pull-down (Pull down from overhead) | السحب من فوق الرأس | Shoulder | both | 0.45 |
| press-up (Press overhead) | الدفع فوق الرأس | Shoulder | both | 0.45 |
| curl (Bend the elbow) | ثني المرفق | Elbow and forearm | one | 0.45 |
| straighten-elbow (Straighten the elbow) | بسط المرفق | Elbow and forearm | one | 0.45 |
| palm-up (Turn the palm up) | استلقاء الساعد | Elbow and forearm | one | 0.45 |
| palm-down (Turn the palm down) | كبّ الساعد | Elbow and forearm | one | 0.45 |

### Front deltoid — 8 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| raise-front (Raise the arm forward) | رفع الذراع للأمام | Shoulder | one | 1 |
| press-up (Press overhead) | الدفع فوق الرأس | Shoulder | both | 1 |
| push (Push forward) | الدفع للأمام | Shoulder | both | 0.8 |
| hug (Bring the arm across) | تقريب الذراع عبر الجسم | Shoulder | one | 0.75 |
| reach (Reach forward) | المد للأمام | Shoulder blade | both | 0.5 |
| raise-side (Raise the arm to the side) | رفع الذراع جانباً | Shoulder | one | 0.5 |
| turn-in (Turn the arm inward) | تدوير الذراع للداخل | Shoulder | one | 0.3 |
| curl (Bend the elbow) | ثني المرفق | Elbow and forearm | one | 0.2 |

### Longissimus — 8 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| straighten-back (Straighten the back) | بسط الظهر | Trunk and breathing | whole | 1 |
| hinge (Hinge and lift) | الانحناء والرفع | Whole body | whole | 0.9 |
| side-bend (Bend to the side) | الانحناء جانباً | Trunk and breathing | one | 0.5 |
| squat (Squat) | القرفصاء | Whole body | whole | 0.5 |
| look-up (Tip the head back) | إمالة الرأس للخلف | Neck | both | 0.4 |
| twist (Twist the trunk) | لفّ الجذع | Trunk and breathing | one | 0.4 |
| kick-back (Swing the leg back) | أرجحة الساق للخلف | Hip | one | 0.35 |
| walk (Walk) | المشي | Whole body | whole | 0.2 |

### Infraspinatus — 7 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| turn-out (Turn the arm outward) | تدوير الذراع للخارج | Shoulder | one | 1 |
| open-arms (Open the arms wide) | فتح الذراعين واسعاً | Shoulder | both | 0.65 |
| raise-side (Raise the arm to the side) | رفع الذراع جانباً | Shoulder | one | 0.5 |
| raise-front (Raise the arm forward) | رفع الذراع للأمام | Shoulder | one | 0.5 |
| pull-down (Pull down from overhead) | السحب من فوق الرأس | Shoulder | both | 0.35 |
| press-up (Press overhead) | الدفع فوق الرأس | Shoulder | both | 0.35 |
| reach (Reach forward) | المد للأمام | Shoulder blade | both | 0.3 |

### Lower trapezius — 7 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| press-down (Press the shoulders down) | ضغط الكتفين للأسفل | Shoulder blade | both | 1 |
| raise-side (Raise the arm to the side) | رفع الذراع جانباً | Shoulder | one | 0.6 |
| pull-down (Pull down from overhead) | السحب من فوق الرأس | Shoulder | both | 0.6 |
| squeeze-back (Draw the shoulder blades back) | سحب لوحي الكتف للخلف | Shoulder blade | both | 0.5 |
| press-up (Press overhead) | الدفع فوق الرأس | Shoulder | both | 0.5 |
| raise-front (Raise the arm forward) | رفع الذراع للأمام | Shoulder | one | 0.45 |
| open-arms (Open the arms wide) | فتح الذراعين واسعاً | Shoulder | both | 0.4 |

### Serratus anterior — 7 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| reach (Reach forward) | المد للأمام | Shoulder blade | both | 1 |
| raise-front (Raise the arm forward) | رفع الذراع للأمام | Shoulder | one | 0.8 |
| raise-side (Raise the arm to the side) | رفع الذراع جانباً | Shoulder | one | 0.75 |
| press-up (Press overhead) | الدفع فوق الرأس | Shoulder | both | 0.75 |
| push (Push forward) | الدفع للأمام | Shoulder | both | 0.6 |
| hug (Bring the arm across) | تقريب الذراع عبر الجسم | Shoulder | one | 0.5 |
| press-down (Press the shoulders down) | ضغط الكتفين للأسفل | Shoulder blade | both | 0.4 |

### Upper trapezius — 7 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| shrug (Shrug) | رفع الكتفين | Shoulder blade | both | 1 |
| tilt-head (Tilt the head) | إمالة الرأس جانباً | Neck | one | 0.7 |
| raise-side (Raise the arm to the side) | رفع الذراع جانباً | Shoulder | one | 0.65 |
| look-up (Tip the head back) | إمالة الرأس للخلف | Neck | both | 0.6 |
| press-up (Press overhead) | الدفع فوق الرأس | Shoulder | both | 0.6 |
| raise-front (Raise the arm forward) | رفع الذراع للأمام | Shoulder | one | 0.4 |
| hinge (Hinge and lift) | الانحناء والرفع | Whole body | whole | 0.4 |

### Gluteus maximus — 6 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| kick-back (Swing the leg back) | أرجحة الساق للخلف | Hip | one | 1 |
| hinge (Hinge and lift) | الانحناء والرفع | Whole body | whole | 1 |
| squat (Squat) | القرفصاء | Whole body | whole | 0.85 |
| thigh-out (Turn the thigh outward) | تدوير الفخذ للخارج | Hip | one | 0.7 |
| leg-out (Swing the leg out) | تبعيد الساق | Hip | one | 0.35 |
| walk (Walk) | المشي | Whole body | whole | 0.35 |

### Latissimus dorsi — 6 حركات

| الحركة | الاسم العربي | المنطقة | الجهة sides | effort |
|---|---|---|---|---:|
| draw-back (Draw the arm back) | سحب الذراع للخلف | Shoulder | one | 1 |
| pull-down (Pull down from overhead) | السحب من فوق الرأس | Shoulder | both | 1 |
| press-down (Press the shoulders down) | ضغط الكتفين للأسفل | Shoulder blade | both | 0.7 |
| turn-in (Turn the arm inward) | تدوير الذراع للداخل | Shoulder | one | 0.55 |
| hinge (Hinge and lift) | الانحناء والرفع | Whole body | whole | 0.4 |
| side-bend (Bend to the side) | الانحناء جانباً | Trunk and breathing | one | 0.35 |

**صدق الخريطة:** هذه قوائم عمل HBD بقيم effort، ليست مشتقة من منشأ/انغراس ولا تثبت أن العضلة محرك رئيسي لكل حركة. مثال يستوجب الحذر: Flexor digitorum profundus/superficialis مدرجتان مع `straighten-elbow` و`shrug` و`hinge` و`palm-down` — وجودها في الخريطة موثق، لكن صحتها التشريحية كأفعال لهاتين العضلتين **غير مؤكدة** من هذا المصدر وحده ولم تُعتمد هنا كحقيقة.

## ما لم يثبت

- 10 عضلات = 5 يسار + 5 يمين (رأس طويل للعضلة ذات الرأسين، العضدية، و3 رؤوس للثلاثية لكل جهة)؛ ليست قائمة كاملة لعضلات عبور كوع واحد.
- طريقة الارتكاز تفوّت عناصر موجودة في نفس ملف المسارات: biceps_brachii_short crossed=[upper_arm] فقط، brachioradialis وpronator_teres crossed=[radius] فقط، anconeus crossed=[] — لذلك الاكتمال غير مؤكد.
- الأعصاب والأوعية حول الكوع الأيسر فقط لأن نقطة المرجع يسارية؛ لا توجد قائمة يمين مقابلة في .55.
- ضمن 23: عقدتان لمفيتان قرب الكوع، و3 إيجابيات كاذبة (Spleen, Splenic nodes, Intrarenal arteries of left kidney). العدد الفعلي للأوعية الدموية المدرجة 18 قبل تقييم الثقة.
- حقل type يسمي الأوردة «شريان»؛ والطحال «عقدة لمفية».
- مطابقة الأطلس للعضلة ذات الرأسين والثلاثية one-to-many وتخلط الرؤوس؛ هوية كل رأس من السجل القانوني وحده غير مؤكدة.
- لا قياس اختراق شبكة ولا تحقق جهاز في هذه المرحلة؛ كل قرب/عبور مشتق.
- لا تحقق جهاز ولا قياس اختراق شبكة ولا فحص بصري في هذه المرحلة؛ كل قرب/عبور مشتق من بيانات موجودة.

## الملفات والتحقق

- البيانات: `anatomy/msk/elbow-verification-59.json` (48 عنصراً + اختبار الحركات).
- سكربت التحقق: `scripts/verify-elbow-59.mjs` — يعيد حساب مجموعات .55 من المصادر ويقارنها بالبيانات ويطبع الأعداد. النتيجة عند التشغيل: **27/27 pass, 0 fail**، والأعداد 10/15/23/48، والأوعية الدموية الفعلية ضمن المدعاة 18.
- هذا التقرير: `outbox/report-10-merge-stage59-audit-2026-12-30.md`.
- لم يُنشر شيء ولم يُعدَّل كود التطبيق.
