#!/usr/bin/env node
/* APEX 27 — إكمال عربي التشريح + توحيد هوية المكررات + ربط concepts بـ names
   (2027-01-01، بناء 10.20270101.16 عند الدمج — هذا السكربت لا ينشر ولا يغيّر البناء)

   ما يفعله، من الجذر وبقواعد حتمية قابلة لإعادة التشغيل (idempotent):
   1) ترجمة كل مدخل في anatomy/names.json عربيُّه fallback إنجليزي
      (556 مدخلاً / 312 اسماً فريداً عند أول تشغيل) بترجمة تشريحية عربية قياسية
      من القاموس أدناه، مع لاحقة الجانب «— يمين/يسار» من حقل side كما في بقية البيانات.
      الوسم review: en_fallback -> composed_standard (مصطلح قياسي مركّب، بانتظار مراجعة بشرية —
      لا يُوسم أي اسم «معتمد» قبل مراجعة فارس/طبية).
   2) إصلاح وسم en_fallback العالق على 118 مدخلاً عربيُّها موجود أصلاً.
   3) إصلاحات عربية/نوع موثقة اكتُشفت أثناء الفحص (supinator في FJ، صفيحة الجفن،
      رؤوس pronator teres، flexor digiti minimi brevis، الاثنا عشري،
      الوريد الأجوف السفلي كان نوعه «شريان»).
   4) المكررات بين الأنظمة (نفس en+side في أكثر من حزمة هندسية): لا تُحذف —
      كل معرّف هو mesh حقيقي في حزمته (lower-exact تتداخل عمداً مع muscles/nervous/joints،
      وحزمة sensory تحمل عضلات ساعد FJ وبنى عين موجودة أيضاً في ZA).
      التوحيد يكون بالهوية: حقل sameAs متبادل بين كل المعرّفات المتماثلة،
      وتوحيد type على النوع التشريحي الصحيح (عضلة ساعد ليست «عضو حسي»).
   5) ربط anatomy/concepts.json بـ names: حقل nameIds + link
      (element = العنصر FJ ما زال حياً في names؛ exact_en = تطابق اسم حرفي؛
       normalized_en = تطابق بعد قواعد حتمية آمنة: حذف secondary/tooth/bone/muscle
       الختامية، central->medial في الأسنان، حذف رقم العصب القحفي بين قوسين؛
       unmatched = لا مقابل في names الحالية — يُوثق ولا يُخترع رابط).
   لا يلمس: index.html / service-worker.js / build.json / precache-manifest.json / apex-library.js.
   بعد التشغيل يجب على الدمج إعادة توليد precache (hashes) كالمعتاد. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const namesPath = path.join(root, 'anatomy/names.json');
const conceptsPath = path.join(root, 'anatomy/concepts.json');
const names = JSON.parse(fs.readFileSync(namesPath, 'utf8'));
const concepts = JSON.parse(fs.readFileSync(conceptsPath, 'utf8'));

/* قاموس الترجمة: en (حروف صغيرة) -> عربي أساسي بلا لاحقة جانب.
   أرقام القطع (M1/M2/M3، B I..B X، Couinaud I..VIII، الأعصاب القحفية I..XII،
   الفقرات C1/C2) تبقى كما هي لأنها رموز قطعية قياسية لا أسماء. */
const AR = {
  // cardiovascular
  'deep branch of transverse cervical artery': 'الفرع العميق للشريان الرقبي المستعرض',
  'superficial branch of transverse cervical artery': 'الفرع السطحي للشريان الرقبي المستعرض',
  'ulnar recurrent artery': 'الشريان الراجع الزندي',
  'inferior vena cava (abdominal part)': 'الوريد الأجوف السفلي (الجزء البطني)',
  'inferior vena cava (thoracic part)': 'الوريد الأجوف السفلي (الجزء الصدري)',
  'insular branches of middle cerebral artery (m2)': 'الفروع الجزيرية للشريان المخي الأوسط (M2)',
  'insular branches of middle cerebral artery (m2-segment)': 'الفروع الجزيرية للشريان المخي الأوسط (القطعة M2)',
  'middle cerebral artery (m1-segment)': 'الشريان المخي الأوسط (القطعة M1)',
  'middle cerebral artery (m3 segment)': 'الشريان المخي الأوسط (القطعة M3)',
  'middle cerebral artery (m3-segment)': 'الشريان المخي الأوسط (القطعة M3)',
  // digestive
  'accessory parotid gland': 'الغدة النكفية الإضافية',
  'anterior lateral segment of liver (vi)': 'القطعة الأمامية الوحشية من الكبد (VI)',
  'anterior medial segment of liver (v)': 'القطعة الأمامية الإنسية من الكبد (V)',
  'left anterior lateral segment of liver (iii)': 'القطعة الأمامية الوحشية اليسرى من الكبد (III)',
  'left medial segment of liver (iv)': 'القطعة الإنسية اليسرى من الكبد (IV)',
  'left posterior lateral segment of liver (ii)': 'القطعة الخلفية الوحشية اليسرى من الكبد (II)',
  'posterior lateral segment of liver (vii)': 'القطعة الخلفية الوحشية من الكبد (VII)',
  'posterior medial segment of liver (viii)': 'القطعة الخلفية الإنسية من الكبد (VIII)',
  'posterior segment of liver (i)': 'القطعة الخلفية من الكبد (I)',
  // joints
  'anterior meniscotibial ligament (lateral meniscus)': 'الرباط الهلالي الظنبوبي الأمامي (الهلال الوحشي)',
  'anterior meniscotibial ligament (medial meniscus)': 'الرباط الهلالي الظنبوبي الأمامي (الهلال الإنسي)',
  'posterior meniscotibial ligament (lateral meniscus)': 'الرباط الهلالي الظنبوبي الخلفي (الهلال الوحشي)',
  'posterior meniscotibial ligament (medial meniscus)': 'الرباط الهلالي الظنبوبي الخلفي (الهلال الإنسي)',
  // lymphatic
  'anterior tibial node': 'العقدة الظنبوبية الأمامية',
  'fibular node': 'العقدة الشظوية',
  'intermediate deep inguinal node': 'العقدة الأربية العميقة المتوسطة',
  'intermediate lacunar node': 'العقدة الجوبية المتوسطة',
  'lateral lacunar node': 'العقدة الجوبية الوحشية',
  'medial lacunar node': 'العقدة الجوبية الإنسية',
  'posterior tibial node': 'العقدة الظنبوبية الخلفية',
  'proximal deep inguinal node': 'العقدة الأربية العميقة القريبة',
  'retropyloric nodes': 'العقد خلف البواب',
  'subpyloric nodes': 'العقد تحت البواب',
  'suprapyloric node': 'العقدة فوق البواب',
  // muscles
  'abdominal part of pectoralis major muscle': 'الجزء البطني من العضلة الصدرية الكبيرة',
  'opponens digiti minimi muscle of foot': 'العضلة المعارضة لخنصر القدم',
  // nervous: cranial nerves + cortex
  'communicating branch of median nerve with ulnar nerve': 'الفرع الموصل بين العصب المتوسط والعصب الزندي',
  'olfactory nerve (i)': 'العصب الشمي (I)',
  'optic nerve (ii)': 'العصب البصري (II)',
  'oculomotor nerve (iii)': 'العصب المحرك للعين (III)',
  'trochlear nerve (iv)': 'العصب البكري (IV)',
  'trigeminal nerve (v)': 'العصب ثلاثي التوائم (V)',
  'abducens nerve (vi)': 'العصب المبعد (VI)',
  'facial nerve (vii)': 'العصب الوجهي (VII)',
  'vestibulocochlear nerve (viii)': 'العصب الدهليزي القوقعي (VIII)',
  'glossopharyngeal nerve (ix)': 'العصب اللساني البلعومي (IX)',
  'vagus nerve (x)': 'العصب المبهم (X)',
  'accessory nerve (xi)': 'العصب الإضافي (XI)',
  'hypoglossal nerve (xii)': 'العصب تحت اللسان (XII)',
  'cingulate gyrus (posteroventral part)': 'التلفيف الحزامي (الجزء الخلفي البطني)',
  'cingulate gyrus and sulcus (middle anterior part)': 'التلفيف والتلم الحزاميان (الجزء الأوسط الأمامي)',
  'cingulate gyrus and sulcus (middle posterior part)': 'التلفيف والتلم الحزاميان (الجزء الأوسط الخلفي)',
  'cingulate gyrus and sulcus (posterior dorsal part)': 'التلفيف والتلم الحزاميان (الجزء الخلفي الظهري)',
  'cingulate sulcus (marginal part)': 'التلم الحزامي (الجزء الحافي)',
  'insula (subcentral gyrus and ant. and post. sulci)': 'الجزيرة (التلفيف تحت المركزي والتلمين الأمامي والخلفي)',
  'lateral occipital gyrus (middle occipital gyrus)': 'التلفيف القذالي الوحشي (التلفيف القذالي الأوسط)',
  'medial occipitotemporal gyrus (parahippocampal)': 'التلفيف القذالي الصدغي الإنسي (المجاور للحصين)',
  'occipitotemporal sulcus (lateral part)': 'التلم القذالي الصدغي (الجزء الوحشي)',
  'orbital gyri (frontomarginal gyrus and sulcus)': 'التلافيف الحجاجية (التلفيف والتلم الجبهيان الحافيان)',
  'orbital part of inferior frontal gyrus': 'الجزء الحجاجي من التلفيف الجبهي السفلي',
  'orbital sulci (h-shaped orbital sulci)': 'الأتلام الحجاجية (على شكل H)',
  'orbital sulci (lateral orbital sulcus)': 'الأتلام الحجاجية (التلم الحجاجي الوحشي)',
  'straight gyrus (gyrus rectus)': 'التلفيف المستقيم',
  'superior temporal gyrus (lateral part)': 'التلفيف الصدغي العلوي (الجزء الوحشي)',
  // respiratory: segmental bronchi
  'anteromedial basal segmental bronchus of left lung': 'القصبة القطعية القاعدية الأمامية الإنسية للرئة اليسرى',
  'anterior basal segmental bronchus of left lung (bviii)': 'القصبة القطعية القاعدية الأمامية للرئة اليسرى (BVIII)',
  'anterior basal segmental bronchus of right lung (bviii)': 'القصبة القطعية القاعدية الأمامية للرئة اليمنى (BVIII)',
  'anterior segmental bronchus of left lung (biii)': 'القصبة القطعية الأمامية للرئة اليسرى (BIII)',
  'anterior segmental bronchus of right lung (biii)': 'القصبة القطعية الأمامية للرئة اليمنى (BIII)',
  'apical segmental bronchus of right lung (bi)': 'القصبة القطعية القمية للرئة اليمنى (BI)',
  'apicoposterior segmental bronchus of left lung (bi+bii)': 'القصبة القطعية القمية الخلفية للرئة اليسرى (BI+BII)',
  'inferior lingular segmental bronchus of left lung (bv)': 'القصبة القطعية اللسينية السفلية للرئة اليسرى (BV)',
  'lateral basal segmental bronchus of left lung (bix)': 'القصبة القطعية القاعدية الوحشية للرئة اليسرى (BIX)',
  'lateral basal segmental bronchus of right lung (bix)': 'القصبة القطعية القاعدية الوحشية للرئة اليمنى (BIX)',
  'lateral segmental bronchus of right lung (biv)': 'القصبة القطعية الوحشية للرئة اليمنى (BIV)',
  'medial basal segmental bronchus of left lung (bvii)': 'القصبة القطعية القاعدية الإنسية للرئة اليسرى (BVII)',
  'medial basal segmental bronchus of right lung (bvii)': 'القصبة القطعية القاعدية الإنسية للرئة اليمنى (BVII)',
  'medial segmental bronchus of right lung (bv)': 'القصبة القطعية الإنسية للرئة اليمنى (BV)',
  'posterior basal segmental bronchus of left lung (bx)': 'القصبة القطعية القاعدية الخلفية للرئة اليسرى (BX)',
  'posterior basal segmental bronchus of right lung (bx)': 'القصبة القطعية القاعدية الخلفية للرئة اليمنى (BX)',
  'posterior segmental bronchus of right lung (bii)': 'القصبة القطعية الخلفية للرئة اليمنى (BII)',
  'superior lingular segmental bronchus of left lung (biv)': 'القصبة القطعية اللسينية العلوية للرئة اليسرى (BIV)',
  'superior segmental bronchus of left lung (bvi)': 'القصبة القطعية العلوية للرئة اليسرى (BVI)',
  'superior segmental bronchus of right lung (bvi)': 'القصبة القطعية العلوية للرئة اليمنى (BVI)',
  // skeleton: teeth
  'lower canine': 'الناب السفلي', 'upper canine': 'الناب العلوي',
  'lower first premolar': 'الضاحكة الأولى السفلية', 'upper first premolar': 'الضاحكة الأولى العلوية',
  'lower second premolar': 'الضاحكة الثانية السفلية', 'upper second premolar': 'الضاحكة الثانية العلوية',
  'lower lateral incisor': 'القاطعة الوحشية السفلية', 'upper lateral incisor': 'القاطعة الوحشية العلوية',
  'lower medial incisor': 'القاطعة الإنسية السفلية', 'upper medial incisor': 'القاطعة الإنسية العلوية',
  'lower first molar tooth': 'الضرس الأول السفلي', 'upper first molar tooth': 'الضرس الأول العلوي',
  'lower second molar tooth': 'الضرس الثاني السفلي', 'upper second molar tooth': 'الضرس الثاني العلوي',
  // skeleton: skull / ear / sinuses
  'ethmoid bone': 'العظم الغربالي',
  'anterior cells of ethmoid bone': 'الخلايا الغربالية الأمامية',
  'middle cells of ethmoid bone': 'الخلايا الغربالية الوسطى',
  'posterior cells of ethmoid bone': 'الخلايا الغربالية الخلفية',
  'frontal sinus': 'الجيب الجبهي', 'sphenoid sinus': 'الجيب الوتدي',
  'inferior nasal concha': 'المحارة الأنفية السفلية',
  'nasal septal cartilage': 'غضروف الحاجز الأنفي',
  'lateral process of nasal septal cartilage': 'الناتئ الوحشي لغضروف الحاجز الأنفي',
  'malleus': 'المطرقة', 'incus': 'السندان', 'stapes': 'الركاب',
  // skeleton: spine / thorax
  'atlas (c1)': 'الفهقة (C1)', 'axis (c2)': 'المحور (C2)', 'coccyx': 'العصعص',
  'vertebra c3': 'الفقرة الرقبية الثالثة', 'vertebra c4': 'الفقرة الرقبية الرابعة',
  'vertebra c5': 'الفقرة الرقبية الخامسة', 'vertebra c6': 'الفقرة الرقبية السادسة',
  'vertebra c7': 'الفقرة الرقبية السابعة',
  'vertebra t1': 'الفقرة الصدرية الأولى', 'vertebra t2': 'الفقرة الصدرية الثانية',
  'vertebra t3': 'الفقرة الصدرية الثالثة', 'vertebra t4': 'الفقرة الصدرية الرابعة',
  'vertebra t5': 'الفقرة الصدرية الخامسة', 'vertebra t6': 'الفقرة الصدرية السادسة',
  'vertebra t7': 'الفقرة الصدرية السابعة', 'vertebra t8': 'الفقرة الصدرية الثامنة',
  'vertebra t9': 'الفقرة الصدرية التاسعة', 'vertebra t10': 'الفقرة الصدرية العاشرة',
  'vertebra t11': 'الفقرة الصدرية الحادية عشرة', 'vertebra t12': 'الفقرة الصدرية الثانية عشرة',
  'vertebra l1': 'الفقرة القطنية الأولى', 'vertebra l2': 'الفقرة القطنية الثانية',
  'vertebra l3': 'الفقرة القطنية الثالثة', 'vertebra l4': 'الفقرة القطنية الرابعة',
  'vertebra l5': 'الفقرة القطنية الخامسة',
  'costal cartilage of first rib': 'الغضروف الضلعي للضلع الأول',
  'costal cartilage of second rib': 'الغضروف الضلعي للضلع الثاني',
  'costal cartilage of third rib': 'الغضروف الضلعي للضلع الثالث',
  'costal cartilage of fourth rib': 'الغضروف الضلعي للضلع الرابع',
  'costal cartilage of fifth rib': 'الغضروف الضلعي للضلع الخامس',
  'costal cartilage of sixth rib': 'الغضروف الضلعي للضلع السادس',
  'costal cartilage of seventh rib': 'الغضروف الضلعي للضلع السابع',
  'costal cartilage of eighth rib': 'الغضروف الضلعي للضلع الثامن',
  'costal cartilage of ninth rib': 'الغضروف الضلعي للضلع التاسع',
  'costal cartilage of tenth rib': 'الغضروف الضلعي للضلع العاشر',
  'manubrium of sternum': 'قبضة القص', 'xiphoid process': 'الناتئ الرهابي',
  // skeleton: wrist / foot
  'scaphoid bone': 'العظم القاربي', 'lunate bone': 'العظم الهلالي',
  'triquetrum bone': 'العظم المثلثي', 'pisiform bone': 'العظم الحمصي',
  'trapezium bone': 'العظم المربعي', 'trapezoid bone': 'العظم شبه المنحرف',
  'capitate bone': 'العظم الكبير', 'hamate bone': 'العظم الكلابي',
  'navicular bone': 'العظم الزورقي', 'sesamoid bones of foot': 'العظام السمسمية للقدم',
  // skin: regions (TA surface anatomy)
  'anal region': 'المنطقة الشرجية', 'angle of mouth': 'زاوية الفم',
  'anterior notch of auricle': 'الثلمة الأمامية لصيوان الأذن',
  'anterior region of ankle': 'المنطقة الأمامية للكاحل',
  'anterior region of arm': 'المنطقة الأمامية للعضد',
  'anterior region of elbow': 'المنطقة الأمامية للمرفق',
  'anterior region of forearm': 'المنطقة الأمامية للساعد',
  'anterior region of knee': 'المنطقة الأمامية للركبة',
  'anterior region of leg': 'المنطقة الأمامية للساق',
  'anterior region of thigh': 'المنطقة الأمامية للفخذ',
  'anterior region of wrist': 'المنطقة الأمامية للرسغ',
  'antihelix': 'الحلزون المقابل', 'antitragus': 'مقابل الزنمة',
  'apex of auricle': 'قمة صيوان الأذن', 'auricular region': 'المنطقة الأذنية',
  'auricular tubercle': 'الحدبة الأذنية', 'buccal region': 'المنطقة الشدقية',
  'carotid triangle': 'المثلث السباتي', 'cavity of concha': 'جوف المحارة',
  'concha of auricle': 'محارة صيوان الأذن', 'crura of antihelix': 'ساقا الحلزون المقابل',
  'cubital fossa': 'الحفرة المرفقية', 'cymba conchae': 'زورق المحارة',
  'deltoid region': 'المنطقة الدالية', 'deltopectoral triangle': 'المثلث الدالي الصدري',
  'distal transverse arch of foot': 'القوس المستعرضة البعيدة للقدم',
  'dorsal surfaces of digits of foot': 'السطوح الظهرية لأصابع القدم',
  'dorsal surfaces of digits of hand': 'السطوح الظهرية لأصابع اليد',
  'dorsum of foot': 'ظهر القدم', 'dorsum of hand': 'ظهر اليد',
  'eminentia conchae': 'بروز المحارة',
  'eminentia fossae triangularis': 'بروز الحفرة المثلثية',
  'eminentia scaphae': 'بروز زورق الأذن',
  'epigastric region': 'المنطقة الشرسوفية', 'eyebrow': 'الحاجب', 'eyelashes': 'الأهداب',
  'femoral triangle': 'المثلث الفخذي', 'fossa antihelica': 'حفرة الحلزون المقابل',
  'frontal region': 'المنطقة الجبهية', 'gluteal fold': 'الثنية الألوية',
  'gluteal region': 'المنطقة الألوية',
  'greater supraclavicular fossa': 'الحفرة الكبيرة فوق الترقوة',
  'hairs of eyebrow': 'شعر الحاجب', 'hallucial eminence': 'بروز إبهام القدم',
  'heel region': 'منطقة العقب', 'helix': 'حلزون الأذن', 'hip region': 'منطقة الورك',
  'hypochondriac region': 'المنطقة المراقية', 'hypogastric region': 'المنطقة الخثلية',
  'infra-orbital region': 'المنطقة تحت الحجاج',
  'infraclavicular fossa': 'الحفرة تحت الترقوة',
  'inframammary region': 'المنطقة تحت الثدي',
  'infrascapular region': 'المنطقة تحت لوح الكتف',
  'inguinal region': 'المنطقة الأربية',
  'interscapular region': 'المنطقة بين لوحي الكتف',
  'intertragic incisure': 'الثلمة بين الزنمتين',
  'labial commissure': 'الصوار الشفوي',
  'lateral bicipital groove': 'التلم الوحشي للعضلة ذات الرأسين',
  'lateral border of foot': 'الحافة الوحشية للقدم',
  'lateral border of forearm': 'الحافة الوحشية للساعد',
  'lateral malleolus': 'الكعب الوحشي',
  'lateral part of longitudinal arch of foot': 'الجزء الوحشي من القوس الطولية للقدم',
  'lateral region of abdomen': 'المنطقة الوحشية للبطن',
  'lateral region of neck': 'المنطقة الوحشية للعنق',
  'lateral region of thorax': 'المنطقة الوحشية للصدر',
  'lateral retromalleolar region': 'المنطقة الوحشية خلف الكعب',
  'lesser supraclavicular fossa': 'الحفرة الصغيرة فوق الترقوة',
  'lobule of auricle': 'شحمة الأذن', 'lumbar region': 'المنطقة القطنية',
  'mammary region': 'منطقة الثدي', 'mastoid region': 'المنطقة الخشائية',
  'medial bicipital groove': 'التلم الإنسي للعضلة ذات الرأسين',
  'medial border of foot': 'الحافة الإنسية للقدم',
  'medial border of forearm': 'الحافة الإنسية للساعد',
  'medial malleolus': 'الكعب الإنسي',
  'medial part of longitudinal arch of foot': 'الجزء الإنسي من القوس الطولية للقدم',
  'medial retromalleolar region': 'المنطقة الإنسية خلف الكعب',
  'mental region': 'المنطقة الذقنية', 'mentolabial sulcus': 'التلم الذقني الشفوي',
  'metatarsal region': 'منطقة مشط القدم', 'muscular triangle': 'المثلث العضلي',
  'nail plate (foot)': 'صفيحة الظفر (القدم)', 'nail plate': 'صفيحة الظفر',
  'nasal region': 'المنطقة الأنفية', 'nasolabial sulcus': 'التلم الأنفي الشفوي',
  'occipital region': 'المنطقة القذالية', 'oral region': 'المنطقة الفموية',
  'orbital region': 'المنطقة الحجاجية', 'palm': 'راحة اليد',
  'palmar surfaces of digits of hand': 'السطوح الراحية لأصابع اليد',
  'parietal region': 'المنطقة الجدارية',
  'parotideomasseteric region': 'المنطقة النكفية الماضغية',
  'pectoral region': 'المنطقة الصدرية',
  'perionyx (foot)': 'ما حول الظفر (القدم)', 'perionyx': 'ما حول الظفر',
  'philtrum': 'النثرة',
  'plantar surfaces of digits of foot': 'السطوح الأخمصية لأصابع القدم',
  'popliteal fossa': 'الحفرة المأبضية',
  'posterior auricular groove': 'التلم خلف الأذن',
  'posterior region of arm': 'المنطقة الخلفية للعضد',
  'posterior region of elbow': 'المنطقة الخلفية للمرفق',
  'posterior region of forearm': 'المنطقة الخلفية للساعد',
  'posterior region of knee': 'المنطقة الخلفية للركبة',
  'posterior region of leg': 'المنطقة الخلفية للساق',
  'posterior region of neck': 'المنطقة الخلفية للعنق',
  'posterior region of thigh': 'المنطقة الخلفية للفخذ',
  'posterior region of wrist': 'المنطقة الخلفية للرسغ',
  'presternal region': 'المنطقة أمام القص',
  'proximal transverse arch of foot': 'القوس المستعرضة القريبة للقدم',
  'radial foveola': 'النقرة الكعبرية', 'sacral region': 'المنطقة العجزية',
  'scapha': 'زورق الأذن', 'scapular region': 'منطقة لوح الكتف',
  'sole': 'أخمص القدم',
  'sternocleidomastoid region': 'منطقة العضلة القصية الترقوية الخشائية',
  'submandibular triangle': 'المثلث تحت الفك السفلي',
  'submental triangle': 'المثلث تحت الذقن', 'temporal region': 'المنطقة الصدغية',
  'tragus': 'زنمة الأذن', 'triangle of auscultation': 'مثلث التسمع',
  'triangular fossa': 'الحفرة المثلثية',
  'tubercle of upper lip': 'حدبة الشفة العلوية',
  'umbilical region': 'المنطقة السرية', 'umbilicus': 'السرة',
  'urogenital region': 'المنطقة البولية التناسلية',
  'vertebral region': 'المنطقة الفقرية', 'zygomatic region': 'المنطقة الوجنية',
};
/* السلاميات: قاعدة منهجية (بعيدة/وسطى/قريبة × إصبع يد/قدم × الترتيب) */
const ORD = { first: 'الأول', second: 'الثاني', third: 'الثالث', fourth: 'الرابع', fifth: 'الخامس' };
for (const [pos, posAr] of [['distal', 'البعيدة'], ['middle', 'الوسطى'], ['proximal', 'القريبة']]) {
  for (const [ord, ordAr] of Object.entries(ORD)) {
    AR[`${pos} phalanx of ${ord} toe`] = `السلامية ${posAr} لإصبع القدم ${ordAr}`;
    AR[`${pos} phalanx of ${ord} finger of hand`] = `السلامية ${posAr} لإصبع اليد ${ordAr}`;
  }
}

const hasLatin = (s) => /[A-Za-z]{3,}/.test(s || '');
const sideSuffix = (v) => (v.side === 'right' ? ' — يمين' : v.side === 'left' ? ' — يسار' : '');
const stats = { translated: 0, staleTagFixed: 0, arFixes: 0, typeFixes: 0, sameAsEntries: 0, untranslated: [] };

/* 1+2) الترجمة وإصلاح الوسم العالق */
for (const [id, v] of Object.entries(names)) {
  if (hasLatin(v.ar)) {
    const base = AR[v.en.toLowerCase().trim()];
    if (!base) { stats.untranslated.push(id + ' ' + v.en); continue; }
    if (v.ar === base + sideSuffix(v)) continue; // مترجم أصلاً؛ الباقي رمز قطعي بين قوسين
    v.ar = base + sideSuffix(v);
    if (v.review === 'en_fallback') v.review = 'composed_standard';
    stats.translated++;
  } else if (v.review === 'en_fallback') {
    v.review = 'composed_standard';
    stats.staleTagFixed++;
  }
}

/* 3) إصلاحات موثقة (قيمة أساسية بلا جانب؛ تُطبق فقط إن طابقت القيمة الخاطئة الحالية) */
const AR_FIXES = [
  // supinator في FJ كان «الباسطة للساعد» — الصحيح الاستلقائية (كما في ZA)
  [/^supinator$/i, 'العضلة الباسطة للساعد', 'العضلة الاستلقائية'],
  // tarsal plate للجفن ليست رسغ قدم
  [/^tarsal plate of upper eyelid$/i, 'الصفيحة الرسغية القدمية للجفن العلوي', 'صفيحة الجفن العلوي'],
  [/^tarsal plate of lower eyelid$/i, 'الصفيحة الرسغية القدمية للجفن السفلي', 'صفيحة الجفن السفلي'],
  // ترتيب كلمات مكسور — من concepts الموثقة
  [/^flexor digiti minimi brevis of foot$/i, 'الخنصر القدم القابضة الإصبع', 'العضلة القابضة القصيرة لخنصر القدم'],
  [/^flexor digiti minimi brevis of hand$/i, 'الخنصر اليد القابضة الإصبع', 'العضلة القابضة القصيرة لخنصر اليد'],
  [/^humeral head of pronator teres$/i, 'رأس العضلة الكابة المدورة السطحي', 'الرأس العضدي للعضلة الكابة المدورة'],
  [/^ulnar head of pronator teres$/i, 'رأس العضلة الكابة المدورة العميق', 'الرأس الزندي للعضلة الكابة المدورة'],
  [/^duodenum$/i, 'الاثنا عشر', 'الاثنا عشري'],
  // توحيد عربي المجموعة المكررة: iliopectineal = الحرقفي العاني (لا المشطي)
  [/^iliopectineal bursa$/i, 'الجراب الحرقفي المشطي', 'الجراب الحرقفي العاني'],
  // ترتيب كلمات مكسور: «العضلة عصب...» -> «عصب العضلة...»
  [/^nerve to quadratus femoris muscle$/i, 'العضلة عصب المربعة الفخذية', 'عصب العضلة المربعة الفخذية'],
  [/^nerve to mylohyoid muscle$/i, 'العضلة عصب الضرسية اللامية', 'عصب العضلة الضرسية اللامية'],
];
for (const v of Object.values(names)) {
  for (const [re, wrong, right] of AR_FIXES) {
    if (re.test(v.en) && v.ar === wrong + sideSuffix(v)) { v.ar = right + sideSuffix(v); stats.arFixes++; }
    if (re.test(v.en) && v.concept_ar === wrong) v.concept_ar = right;
  }
  // الوريد الأجوف السفلي ليس شرياناً
  if (/^inferior vena cava/i.test(v.en) && v.type === 'شريان') { v.type = 'وريد'; stats.typeFixes++; }
}
// نفس الإصلاحات في concepts (supinator / tarsal plate / duodenum)
for (const c of Object.values(concepts)) {
  for (const [re, wrong, right] of AR_FIXES) {
    if (re.test(c.en) && c.ar === wrong) { c.ar = right; stats.arFixes++; }
  }
}

/* 4) توحيد هوية المكررات: sameAs متبادل + type تشريحي واحد للمجموعة.
   النوع القانوني: الأكثر تحديداً — «عضو حسي» و«عصب/جهاز عصبي» العامان يخسران
   أمام نوع حقيقي (عضلة/قيد/رباط...)، و«عصب» يخسر أمام «عضو حسي» لبنى العين/الدمع،
   والصيغ المختصرة تُستبدل بالكاملة (محفظة مفصل، هلال غضروفي، صفاق). */
const TYPE_RANK = { 'عضو حسي': 1, 'عصب/جهاز عصبي': 1, 'عصب': 2, 'محفظة': 2, 'هلال': 2, 'سفاق': 2, 'غضروف': 2 };
/* عضلة مصنفة «عضو حسي» (بقايا حزمة sensory في FJ) -> عضلة */
for (const v of Object.values(names)) {
  if (v.type === 'عضو حسي' && v.ar.startsWith('العضلة')) { v.type = 'عضلة'; stats.typeFixes++; }
}
const groups = new Map();
for (const [id, v] of Object.entries(names)) {
  // تطبيع الهوية: «Brachioradialis» = «Brachioradialis muscle» (8 مجموعات إضافية)
  const key = v.en.toLowerCase().trim().replace(/ muscle$/, '') + '|' + (v.side || '');
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(id);
}
let dupGroups = 0;
for (const ids of groups.values()) {
  if (ids.length < 2) continue;
  dupGroups++;
  const types = [...new Set(ids.map((id) => names[id].type))];
  const canonical = types.sort((a, b) => (TYPE_RANK[b] || 3) - (TYPE_RANK[a] || 3))[0];
  for (const id of ids) {
    names[id].sameAs = ids.filter((x) => x !== id).sort();
    stats.sameAsEntries++;
    if (names[id].type !== canonical) { names[id].type = canonical; stats.typeFixes++; }
  }
}

/* 5) ربط concepts بـ names */
const normEn = (s) => s.toLowerCase().trim()
  .replace(/\s*\((i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)\)\s*$/, '')
  .replace(/\bsecondary\b/g, '').replace(/\bcentral\b/g, 'medial')
  .replace(/ tooth$/, '').replace(/ bone$/, '').replace(/ muscle$/, '')
  .replace(/\s+/g, ' ').trim();
const byExact = new Map(), byNorm = new Map();
for (const [id, v] of Object.entries(names)) {
  const e = v.en.toLowerCase().trim(), n = normEn(v.en);
  if (!byExact.has(e)) byExact.set(e, []);
  byExact.get(e).push(id);
  if (!byNorm.has(n)) byNorm.set(n, []);
  byNorm.get(n).push(id);
}
const linkStats = { element: 0, exact_en: 0, normalized_en: 0, unmatched: 0 };
for (const c of Object.values(concepts)) {
  const alive = (c.elements || []).filter((e) => names[e]);
  if (alive.length) { c.nameIds = alive; c.link = 'element'; linkStats.element++; continue; }
  const exact = byExact.get(c.en.toLowerCase().trim());
  if (exact) { c.nameIds = [...exact].sort(); c.link = 'exact_en'; linkStats.exact_en++; continue; }
  const norm = byNorm.get(normEn(c.en));
  if (norm) { c.nameIds = [...norm].sort(); c.link = 'normalized_en'; linkStats.normalized_en++; continue; }
  c.nameIds = []; c.link = 'unmatched'; linkStats.unmatched++;
}

fs.writeFileSync(namesPath, JSON.stringify(names));
fs.writeFileSync(conceptsPath, JSON.stringify(concepts));
console.log(JSON.stringify({ ...stats, dupGroups, linkStats,
  namesBytes: fs.statSync(namesPath).size, conceptsBytes: fs.statSync(conceptsPath).size }, null, 1));
if (stats.untranslated.length) { console.error('UNTRANSLATED:', stats.untranslated); process.exit(1); }
