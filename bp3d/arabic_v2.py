#!/usr/bin/env python3
"""APEX anatomy round-2: Arabic terminology v2 + relation provenance + data-model audit.

Rebuilds anatomy/names.json + concepts.json Arabic names with:
- verified_dictionary: exact full-name match in curated dictionaries (TN.EXACT + build_names OVERRIDES + additions)
- composed_standard: every token mapped by documented composition rules (TERMINOLOGY.md)
- machine_suggested: fallback (unknown token / unhandled pattern)
Also recomputes part-of chains with per-link provenance:
- official_partof: direct minimal-containment parent in BodyParts3D PART-OF source
- derived_transitive: ancestor via transitive closure of official containment steps
- browsing_derived: navigation grouping (system/region/root) for IS-A-only elements; IS-A never shown as part-of
"""
import json, os, re, sys, ast, collections

sys.path.insert(0, '/home/hatch/workspace/projects/Test/anatomy-build')
import translate_names as TN

BASE = os.path.dirname(os.path.abspath(__file__))
ANAT = '/home/hatch/workspace/projects/Test/publish-v5138/anatomy'
UF = '/home/hatch/workspace/user/files'

# ---- OVERRIDES from build_names.py (parsed, not executed) ----
src = open(os.path.join(BASE, 'build_names.py')).read()
tree = ast.parse(src)
OVERRIDES = {}
for node in tree.body:
    if isinstance(node, ast.Assign) and getattr(node.targets[0], 'id', '') == 'OVERRIDES':
        OVERRIDES = ast.literal_eval(node.value)

EXACT_ADD = {
    'levator palpebrae superioris': 'العضلة الرافعة للجفن العلوي',
    'levator veli palatini': 'العضلة الرافعة لشراع الحنك',
    'tensor veli palatini': 'العضلة الموترة لشراع الحنك',
    'little finger': 'الخنصر', 'big toe': 'إبهام القدم', 'index finger': 'السبابة',
    'middle finger': 'الإصبع الوسطى', 'ring finger': 'البنصر',
    'conus elasticus': 'المخروط المرن', 'stria terminalis': 'الشريط الانتهائي',
    'tuber cinereum': 'الحدبة الرمادية', 'upper jaw': 'الفك العلوي', 'lower jaw': 'الفك السفلي',
    'jaw': 'الفك', 'iliococcygeus': 'العضلة الحرقفية العصعصية',
    'pubococcygeus': 'العضلة العانية العصعصية', 'puborectalis': 'العضلة العانية المستقيمية',
    'interspinalis': 'العضلة بين الشوكات', 'intertransversarius': 'العضلة بين المستعرضات',
    'palatopharyngeus': 'العضلة الحنكية البلعومية', 'salpingopharyngeus': 'العضلة النفيرية البلعومية',
    'stylopharyngeus': 'العضلة الإبرية البلعومية', 'aryepiglotticus': 'العضلة الطرجهالية المزمارية',
    'vocalis': 'العضلة الصوتية', 'check ligament': 'الرباط المحدّد',
    'princeps pollicis artery': 'الشريان الرئيسي للإبهام',
    'dorsalis pedis artery': 'الشريان الظهري للقدم',
    'human body': 'جسم الإنسان',
    'communicating branch of nasociliary nerve with left ciliary ganglion': 'الفرع الموصل بين العصب الأنفي الهدبي والعقدة الهدبية',
    'communicating branch of nasociliary nerve with right ciliary ganglion': 'الفرع الموصل بين العصب الأنفي الهدبي والعقدة الهدبية',
    'communicating branch of nasociliary nerve with ciliary ganglion': 'الفرع الموصل بين العصب الأنفي الهدبي والعقدة الهدبية',
    'habenula': 'العنان', 'cranial dura mater': 'الأم الجافية القحفية',
    'region of wall of ventricular system of neuraxis': 'منطقة جدار الجهاز البطيني للمحور العصبي',
    'circumventricular organ of neuraxis': 'العضو حول البطينات للمحور العصبي',
    'lateral crico-arytenoid': 'العضلة الحلقية الطرجهالية الوحشية',
    'posterior crico-arytenoid': 'العضلة الحلقية الطرجهالية الخلفية',
    'oblique arytenoid': 'العضلة الطرجهالية المائلة',
    'transverse arytenoid': 'العضلة الطرجهالية المستعرضة',
    'thyro-arytenoid': 'العضلة الدرقية الطرجهالية',
    'cricothyroid': 'العضلة الحلقية الدرقية',
    'oblique part of cricothyroid': 'الجزء المائل من العضلة الحلقية الدرقية',
    'straight part of cricothyroid': 'الجزء المستقيم من العضلة الحلقية الدرقية',
    'dorsal interossei of hand': 'العضلات بين العظام الظهرية لليد',
    'palmar interossei of hand': 'العضلات بين العظام الراحية لليد',
    'dorsal interossei of foot': 'العضلات بين العظام الظهرية للقدم',
    'plantar interossei of foot': 'العضلات بين العظام الأخمصية للقدم',
    'taenia libera': 'الشريطة الحرة', 'taenia mesocolica': 'الشريطة المساريقية القولونية',
    'taenia omentalis': 'الشريطة الثربية',
    'genioglossus': 'العضلة الذقنية اللسانية', 'hyoglossus': 'العضلة اللامية اللسانية',
    'pre-hepatic portal vein': 'الوريد البابي قبل الكبد',
    'zone of bone organ': 'منطقة العظم',
    'stria medullaris': 'الخط النخاعي',
    'trapezoid': 'العظم شبه المنحرف', 'trapezium': 'العظم المربعي',
    'lamina terminalis': 'الصفيحة الانتهائية',
}
EXACT_ALL = {}
EXACT_ALL.update(TN.EXACT)
EXACT_ALL.update(OVERRIDES)
EXACT_ALL.update(EXACT_ADD)

MOD_ADD = {
    'basal': 'قاعدي', 'apical': 'قمي', 'mediobasal': 'إنسي قاعدي', 'laterobasal': 'وحشي قاعدي',
    'subsuperior': 'تحت العلوي', 'segmental': 'قطعي', 'circumflex': 'منعطف', 'venous': 'وريدي',
    'ventricular': 'بطيني', 'marginal': 'هامشي', 'callosomarginal': 'ثفني هامشي', 'diagonal': 'قطري',
    'hepatovenous': 'كبدي وريدي', 'septal': 'حاجزي', 'pancreaticoduodenal': 'بنكرياسي اثنا عشري',
    'tendinous': 'وتري', 'choroidal': 'مشيمي', 'frontobasal': 'جبهي قاعدي', 'ileocolic': 'لفائفي قولوني',
    'cricothyroid': 'حلقي درقي', 'nasociliary': 'أنفي هدبي', 'pericallosal': 'حول الثفني',
    'splenial': 'طحالي', 'pontine': 'جسري', 'geniculate': 'ركبي', 'musculophrenic': 'عضلي حجابي',
    'subscapular': 'تحت الكتف', 'suprascapular': 'فوق الكتف', 'thoracodorsal': 'صدري ظهري',
    'princeps': 'رئيسي', 'arterial': 'شرياني', 'infratrochlear': 'تحت البكرة', 'nasolacrimal': 'أنفي دمعي',
    'suspensory': 'معلق', 'supratrochlear': 'فوق البكرة', 'iliotibial': 'حرقفي ظنبوبي',
    'precuneal': 'طوقي', 'thalamogeniculate': 'مهادي ركبي', 'hypothalamic': 'وطائي', 'polar': 'قطبي',
    'terminal': 'انتهائي', 'thalamoperforating': 'مهادي ثاقب', 'prefrontal': 'قبل جبهي',
    'vermian': 'دودي', 'gray': 'سنجابي', 'cardinal': 'رئيسي', 'fusiform': 'مغزلي', 'alar': 'جناحي',
    'corniculate': 'قرني', 'arcuate': 'مقوس', 'costocervical': 'ضلعي رقبي', 'omentalis': 'ثربي',
    'ring': 'حلقي', 'little': 'صغير', 'big': 'كبير', 'ciliaris': 'هدبي', 'corona': 'تاجي',
    'postcommunicating': 'بعد الموصل', 'precommunicating': 'قبل الموصل', 'temporo': 'صدغي',
    'thoraco': 'صدري', 'crico': 'حلقي', 'thyro': 'درقي', 'supra': 'فوق', 'with': '',
    'flexor': 'قابض', 'extensor': 'باسط', 'abductor': 'مبعد', 'adductor': 'مقرب', 'opponens': 'مقابل',
    'ophthalmic': 'عيني', 'white': 'أبيض', 'medullaris': 'نخاعي', 'parahippocampal': 'نظير الحصين',
    'supramarginal': 'فوق الهامشي', 'celiac': 'بطني', 'hemiazygos': 'نظير الفرد', 'hepatovenous': 'كبدي وريدي',
    'thyrocervical': 'درقي رقبي', 'pectoral': 'صدري', 'great': 'كبير', 'small': 'صغير', 'main': 'رئيسي',
    'proper': 'خاص', 'ileocecal': 'لفائفي أعوري', 'uvular': 'لهوي', 'pterygomandibular': 'جناحي فكي سفلي',
    'extrinsic': 'خارجي', 'intrinsic': 'داخلي', 'vocal': 'صوتي', 'auriculotemporal': 'أذني صدغي',
    'cecal': 'أعوري', 'gastroduodenal': 'معدي اثنا عشري', 'mesenteric': 'مساريقي', 'gastroepiploic': 'معدي ثربي',
    'gastro': 'معدي', 'epiploic': 'ثربي', 'iliolumbar': 'حرقفي قطني', 'sigmoid': 'سيني', 'straight': 'مستقيم',
    'circumventricular': 'حول البطينات', 'interossei': 'بين العظام', 'interosseous': 'بين العظام',
    'bone': 'عظمي', 'pre': 'قبل', 'lobar': 'فصي', 'conduit': 'قنوي', 'anatomical': 'تشريحي',
    'systemic': 'جهازي', 'subsegmental': 'تحت القطعي', 'free': 'حر', 'bronchopulmonary': 'قصبي رئوي',
    'vascular': 'وعائي', 'intrapulmonary': 'داخل الرئة', 'caval': 'أجوفي', 'gastrointestinal': 'معدي معوي',
    'postvertebral': 'خلف الفقرات', 'irregular': 'غير منتظم', 'respiratory': 'تنفسي', 'cartilage': 'غضروفي',
    'intracranial': 'داخل القحف', 'pancreaticobiliary': 'بنكرياسي صفراوي', 'cavitated': 'مجوّف',
    'ocular': 'عيني', 'extra': 'خارج', 'intrahepatic': 'داخل الكبد', 'true': 'حقيقي', 'false': 'كاذب',
    'parenchymatous': 'متني', 'suboccipital': 'تحت القذالي', 'basicranial': 'قاعدي قحفي',
    'musculoskeletal': 'عضلي هيكلي', 'lobular': 'فصيصي', 'suprahyoid': 'فوق اللامي', 'neural': 'عصبي',
    'flat': 'مسطح', 'zone': 'منطقي', 'tree': 'شجري', 'wall': 'جداري', 'subdivision': 'تقسيمي',
    'ligament': 'رباطي', 'membrane': 'غشائي', 'organ': 'عضوي', 'system': 'جهازي', 'side': 'جانبي',
    'pulmopleural': 'رئوي جنبي', 'chest': 'صدري', 'girdle': 'حزامي', 'musculature': 'عضلي',
    'part': 'جزئي', 'limb': 'طرفي', 'typical': 'نموذجي', 'cartilaginous': 'غضروفي', 'investing': 'مغطٍّ',
    'prevertebral': 'أمام الفقرات', 'infrahyoid': 'تحت اللامي', 'nonparenchymatous': 'غير متني',
    'component': 'مكوّن', 'scalene': 'أخمعي', 'muscle': 'عضلي', 'urinary': 'بولي', 'pneumatized': 'هوائي',
    'solid': 'صلب', 'corticomedullary': 'قشري نخاعي', 'cell': 'خلوي', 'layer': 'طبقي', 'tissue': 'نسيجي',
    'circle': 'دائري', 'segment': 'قطعي', 'outflow': 'مخرجي',
    'nonskeletal': 'غير هيكلي', 'connective': 'ضام', 'bile': 'صفراوي', 'extrahepatic': 'خارج الكبد',
    'floating': 'عائم', 'atypical': 'غير نموذجي', 'bony': 'عظمي', 'antero': 'أمامي', 'coeliac': 'بطني',
    'cavernous': 'كهفي', 'variant': 'متغير', 'loose': 'رخو', 'mucoid': 'مخاطي', 'lata': 'عريضة',
    'membranous': 'غشائي', 'complex': 'مركب', 'terminalis': 'انتهائي', 'mammillary': 'حلمي',
    'supreme': 'أعلى', 'heterogeneous': 'غير متجانس', 'pubic': 'عاني', 'entity': 'كياني',
    'cavity': 'تجويفي', 'subcortex': 'تحت القشرة', 'neurocranium': 'قحفي عصبي', 'archicortex': 'قشري بدائي',
    'osseous': 'عظمي', 'myocardial': 'عضلي قلبي', 'immaterial': 'غير مادي', 'hyo': 'لامي', 'genital': 'تناسلي',
    'boundary': 'حدي', 'mons': 'جبلي', 'parenchyma': 'متني', 'fascia': 'لفافي', 'nuclear': 'نووي',
    'subaortic': 'تحت الأبهري',
    'levator': 'رافع', 'depressor': 'خافض', 'tensor': 'موتر', 'rotator': 'مدور', 'pronator': 'كاب',
    'supinator': 'باسط', 'dilator': 'موسع', 'constrictor': 'مضيق', 'corrugator': 'مغضن',
    'erector': 'ناصب', 'retractor': 'ساحب', 'protractor': 'دافع', 'compressor': 'ضاغط',
    'epigastric': 'شرسوفي', 'arytenoid': 'طرجهالي', 'collateral': 'جانبي', 'ciliary': 'هدبي',
    'caudate': 'مذنب', 'papillary': 'حليمي', 'perineal': 'عجاني', 'angular': 'زاوي',
    'subcostal': 'تحت الضلع', 'innermost': 'أعمق', 'sternocostal': 'قصي ضلعي', 'intermediate': 'متوسط',
    'brachiocephalic': 'عضدي رأسي', 'intertransversarius': 'بين المستعرضات', 'interspinalis': 'بين الشوكات',
    'breves': 'قصيرة', 'longi': 'طويلة', 'secondary': 'ثانوي', 'primary': 'أولي', 'lobe': 'فصي',
    'conus': 'مخروطي', 'artery': 'شرياني', 'nerve': 'عصبي', 'to': '',
}
HEAD_ADD = {
    'tributary': ('رافد', 'm'), 'disk': ('قرص', 'm'), 'ring': ('حلقة', 'f'), 'tree': ('شجرة', 'f'),
    'subdivision': ('قسم فرعي', 'm'), 'stria': ('خط', 'm'), 'chamber': ('حجرة', 'f'),
    'sac': ('كيس', 'm'), 'lake': ('بحيرة', 'f'), 'zone': ('منطقة', 'f'), 'set': ('مجموعة', 'f'),
    'jaw': ('فك', 'm'), 'network': ('شبكة', 'f'), 'neuraxis': ('محور عصبي', 'm'), 'component': ('مكوّن', 'm'),
    'arteries': ('شرايين', 'f'), 'veins': ('أوردة', 'f'), 'nerves': ('أعصاب', 'f'),
    'system': ('جهاز', 'm'), 'mediastinum': ('منصف', 'm'), 'compartment': ('حيّز', 'm'),
    'organ': ('عضو', 'm'), 'content': ('محتوى', 'm'), 'vasculature': ('شبكة وعائية', 'f'),
    'side': ('جانب', 'm'), 'chest': ('صدر', 'm'), 'girdle': ('حزام', 'm'), 'musculature': ('جهاز عضلي', 'm'),
    'cluster': ('عنقود', 'm'), 'sector': ('قطاع', 'm'), 'column': ('عمود', 'm'), 'apparatus': ('جهاز', 'm'),
    'limb': ('طرف', 'm'), 'zones': ('مناطق', 'f'), 'trees': ('أشجار', 'f'), 'walls': ('جدران', 'f'),
    'subdivisions': ('أقسام فرعية', 'f'), 'contents': ('محتويات', 'f'), 'parts': ('أجزاء', 'f'),
    'cell': ('خلية', 'f'), 'subsector': ('قطاع فرعي', 'm'), 'outflow': ('مخرج', 'm'), 'layer': ('طبقة', 'f'),
    'viscerocranium': ('قحف حشوي', 'm'), 'tissue': ('نسيج', 'm'), 'organs': ('أعضاء', 'f'),
    'circle': ('دائرة', 'f'), 'hemiliver': ('نصف كبد', 'm'), 'segments': ('قطع', 'f'), 'leaf': ('وريقة', 'f'),
    'subcortex': ('تحت القشرة', 'f'), 'entity': ('كيان', 'm'), 'neurocranium': ('قحف عصبي', 'm'),
    'cavity': ('تجويف', 'm'), 'archicortex': ('قشرة بدائية', 'f'),
    'intertransversarius': ('عضلة بين المستعرضات', 'f'), 'interspinalis': ('عضلة بين الشوكات', 'f'),
    'boundary': ('حد', 'm'), 'lata': ('لفافة عريضة', 'f'), 'complex': ('مركب', 'm'),
    'curtain': ('ستارة', 'f'), 'continuity': ('استمرارية', 'f'), 'parenchyma': ('متن', 'm'),
    'mons': ('جبل', 'm'), 'basicranium': ('قاعدة قحف', 'f'),
}
GENITIVE = {  # Latin genitive -> Arabic object noun (definite form used after لـ/من or idafa)
    'palpebrae': 'الجفن', 'labii': 'الشفة', 'anguli': 'الزاوية', 'oris': 'الفم', 'oculi': 'العين',
    'nasi': 'الأنف', 'supercilii': 'الحاجب', 'digitorum': 'الأصابع', 'digiti': 'الإصبع',
    'pollicis': 'الإبهام', 'hallucis': 'إبهام القدم', 'carpi': 'الرسغ', 'brachii': 'العضد',
    'femoris': 'الفخذ', 'capitis': 'الرأس', 'cervicis': 'الرقبة', 'colli': 'الرقبة',
    'thoracis': 'الصدر', 'lumborum': 'القطن', 'scapulae': 'لوح الكتف', 'dorsi': 'الظهر',
    'abdominis': 'البطن', 'costarum': 'الأضلاع', 'spinae': 'العمود الفقري', 'minimi': 'الخنصر',
    'indicis': 'السبابة', 'pedis': 'القدم', 'manus': 'اليد', 'veli': 'شراع الحنك', 'palatini': 'الحنك',
    'latae': 'اللفافة العريضة', 'nuchae': 'القفا', 'pubis': 'العانة', 'ischii': 'الإسك',
    'ilii': 'الحرقفة', 'sacri': 'العجز', 'ani': 'الشرج', 'perinei': 'العجان', 'uteri': 'الرحم',
    'vesicae': 'المثانة', 'urethrae': 'الإحليل', 'recti': 'المستقيم', 'coli': 'القولون',
    'hepatis': 'الكبد', 'renis': 'الكلية', 'splenis': 'الطحال', 'pancreatis': 'البنكرياس',
    'gastris': 'المعدة', 'duodeni': 'الاثنا عشري', 'jejuni': 'الصائم', 'ilei': 'اللفائفي',
    'appendicis': 'الزائدة', 'caeci': 'الأعور', 'sigmoidei': 'السيني', 'cardiae': 'الفؤاد',
    'pylori': 'البواب', 'fundi': 'القاع', 'corporis': 'الجسم', 'isthmi': 'البرزخ',
    'ampullae': 'الأمبولة', 'infundibuli': 'القمع', 'fimbriae': 'الأهداب', 'ostii': 'الفوهة',
    'meatus': 'الصماخ', 'sinus': 'الجيب', 'recessus': 'الردب', 'fossa': 'الحفرة',
    'sulcus': 'التلم', 'gyrus': 'التلفيف', 'lobus': 'الفص', 'lobulus': 'الفصيص',
    'segmentum': 'القطعة', 'pars': 'الجزء', 'portio': 'الجزء', 'regio': 'المنطقة',
    'area': 'الباحة', 'zona': 'المنطقة', 'lamina': 'الصفيحة', 'stratum': 'الطبقة',
    'tunica': 'الغلالة', 'membrana': 'الغشاء', 'ligamentum': 'الرباط', 'musculus': 'العضلة',
    'arteria': 'الشريان', 'vena': 'الوريد', 'nervus': 'العصب', 'ganglion': 'العقدة',
    'plexus': 'الضفيرة', 'tractus': 'السبيل', 'fasciculus': 'الحزمة', 'funiculus': 'الحبل',
    'nucleus': 'النواة', 'cortex': 'القشرة', 'medulla': 'اللب', 'substantia': 'المادة',
    'grisea': 'السنجابية', 'alba': 'البيضاء', 'nigra': 'السوداء', 'rubra': 'الحمراء',
}
ORD_M = {'first': 'الأول', 'second': 'الثاني', 'third': 'الثالث', 'fourth': 'الرابع', 'fifth': 'الخامس',
         'sixth': 'السادس', 'seventh': 'السابع', 'eighth': 'الثامن', 'ninth': 'التاسع', 'tenth': 'العاشر',
         'eleventh': 'الحادي عشر', 'twelfth': 'الثاني عشر'}
ORD_F = {'first': 'الأولى', 'second': 'الثانية', 'third': 'الثالثة', 'fourth': 'الرابعة', 'fifth': 'الخامسة',
         'sixth': 'السادسة', 'seventh': 'السابعة', 'eighth': 'الثامنة', 'ninth': 'التاسعة', 'tenth': 'العاشرة',
         'eleventh': 'الحادية عشرة', 'twelfth': 'الثانية عشرة'}
NUM_ORD = {'1': 'first', '2': 'second', '3': 'third', '4': 'fourth', '5': 'fifth', '6': 'sixth',
           '7': 'seventh', '8': 'eighth', '9': 'ninth', '10': 'tenth', '11': 'eleventh', '12': 'twelfth',
           'i': 'first', 'ii': 'second', 'iii': 'third', 'iv': 'fourth', 'v': 'fifth', 'vi': 'sixth',
           'vii': 'seventh', 'viii': 'eighth', 'ix': 'ninth', 'x': 'tenth', 'xi': 'eleventh', 'xii': 'twelfth'}
HEAD_PHRASES = {  # multiword heads -> (arabic definite, gender)
    'bronchial tree': ('الشجرة القصبية', 'f'), 'arterial tree': ('الشجرة الشريانية', 'f'),
    'venous tree': ('الشجرة الوريدية', 'f'), 'vascular tree': ('الشجرة الوعائية', 'f'),
    'pancreatic duct tree': ('شجرة القناة البنكرياسية', 'f'),
}
ACTION = {'levator': 'الرافعة', 'depressor': 'الخافضة', 'flexor': 'القابضة', 'extensor': 'الباسطة',
          'abductor': 'المبعدة', 'adductor': 'المقربة', 'pronator': 'الكابة', 'supinator': 'الباسطة',
          'tensor': 'الموترة', 'rotator': 'المدورة', 'corrugator': 'المغضنة', 'erector': 'الناصبة',
          'opponens': 'المقابلة', 'dilator': 'الموسعة', 'constrictor': 'المضيقة', 'compressor': 'الضاغطة',
          'retractor': 'الساحبة', 'protractor': 'الدافعة', 'sphincter': 'المصرة'}
MUSCLE_LATIN = {  # token -> feminine adjective for العضلة composition
    'brachii': 'العضدية', 'femoris': 'الفخذية', 'capitis': 'الرأسية', 'cervicis': 'الرقبية',
    'colli': 'الرقبية', 'thoracis': 'الصدرية', 'lumborum': 'القطنية', 'dorsi': 'الظهرية',
    'abdominis': 'البطنية', 'scapulae': 'لوح الكتف', 'costarum': 'الأضلاع',
}

PREP_START = ('بين', 'تحت', 'فوق', 'ذو', 'ذات', 'ما', 'وراء', 'نظير', 'محرك', 'قبل', 'بعد', 'حول', 'خلف', 'أمام', 'داخل', 'خارج', 'جنب')
def fem(w):
    if w in ('أعمق', 'الأعمق'): return 'الأعمق'
    if w == 'أبيض': return 'بيضاء'
    if w.startswith('ال'):
        base = w[2:]
        if base.endswith('ة'): return w
        if base.endswith('ي'): return 'ال' + base + 'ة'
        if base in ('أكبر',): return 'الكبرى'
        if base in ('أصغر',): return 'الصغرى'
        if base in ('أوسط',): return 'الوسطى'
        return 'ال' + TN.fem(base)
    return TN.fem(w)

def definite_phrase(w):
    """Add ال to each adjective word (not to prepositional phrases)."""
    words = w.split(' ')
    if words and words[0] in PREP_START:
        return w
    out = []
    for x in words:
        if x.startswith('ال') or x in PREP_START:
            out.append(x)
        else:
            out.append('ال' + x)
    return ' '.join(out)

def adj_ar(token, gender):
    if token in ORD_M:
        return ORD_F[token] if gender == 'f' else ORD_M[token]
    if token in MOD_ADD:
        w = MOD_ADD[token]
        return fem(w) if gender == 'f' else w
    return TN.adj(token, gender)

def def_adj(token, gender):
    w = adj_ar(token, gender)
    if w is None: return None
    return definite_phrase(w)

def toks(en):
    return [t for t in re.split(r'[\s\-]+', en.lower().strip()) if t]

def compose_phrase(en, system=None):
    """Return (arabic, status, unknown_tokens). status: verified_dictionary|composed_standard|machine_suggested"""
    low = en.lower().strip()
    low = re.sub(r'\s*\([^)]*\)\s*', ' ', low).strip().replace('subdivisionof', 'subdivision of')
    if low in EXACT_ALL:
        return EXACT_ALL[low], 'verified_dictionary', []
    if low.startswith('set of '):
        ar, st, unk = compose_phrase(en[7:].strip(), system)
        return 'مجموعة ' + ar, st, unk
    # teeth pattern
    m = re.match(r'^(upper|lower)\s+(first|second|third)\s+(secondary|primary)\s+(molar|premolar|incisor|canine)\s+tooth$', low)
    if m:
        jaw, ordi, dent, kind = m.groups()
        kinds = {'molar': ('الضرس', 'm'), 'premolar': ('الضاحكة', 'f'), 'incisor': ('القاطعة', 'f'), 'canine': ('الناب', 'm')}
        k_ar, g = kinds[kind]
        dent_ar = 'الدائم' if dent == 'secondary' else 'اللبني'
        if g == 'f': dent_ar = fem(dent_ar)
        ord_ar = ORD_F[ordi] if g == 'f' else ORD_M[ordi]
        jaw_ar = ('العلوية' if jaw == 'upper' else 'السفلية') if g == 'f' else ('العلوي' if jaw == 'upper' else 'السفلي')
        return f'{k_ar} {dent_ar} {ord_ar} {jaw_ar}', 'composed_standard', []
    m = re.match(r'^(upper|lower)\s+(central|lateral)\s+(secondary|primary)\s+incisor\s+tooth$', low)
    if m:
        jaw, pos, dent = m.groups()
        dent_ar = 'الدائمة' if dent == 'secondary' else 'اللبنية'
        pos_ar = 'المركزية' if pos == 'central' else 'الوحشية'
        jaw_ar = 'العلوية' if jaw == 'upper' else 'السفلية'
        return f'القاطعة {dent_ar} {pos_ar} {jaw_ar}', 'composed_standard', []
    m = re.match(r'^(upper|lower)\s+(secondary|primary)\s+(molar|premolar|incisor|canine)\s+tooth$', low)
    if m:
        jaw, dent, kind = m.groups()
        kinds = {'molar': ('الضرس', 'm'), 'premolar': ('الضاحكة', 'f'), 'incisor': ('القاطعة', 'f'), 'canine': ('الناب', 'm')}
        k_ar, g = kinds[kind]
        dent_ar = 'الدائم' if dent == 'secondary' else 'اللبني'
        if g == 'f': dent_ar = fem(dent_ar)
        jaw_ar = ('العلوية' if jaw == 'upper' else 'السفلية') if g == 'f' else ('العلوي' if jaw == 'upper' else 'السفلي')
        return f'{k_ar} {dent_ar} {jaw_ar}', 'composed_standard', []
    # of-split
    if ' of ' in low:
        left, right = low.split(' of ', 1)
        r_ar, r_st, r_unk = compose_phrase(right.strip(), system)
        l_ar, l_st, l_unk = compose_phrase(left.strip(), system)
        unk = l_unk + r_unk
        prep = 'من' if left.strip().split()[-1] in ('part', 'parts', 'subdivision', 'portion') else 'ل'
        if prep == 'ل' and len(left.strip().split()) == 1 and left.strip() not in ('set',):
            # bare-head idafa: جذع الشريان، جدار الجهاز، فص الكبد
            joined = (l_ar[2:] if l_ar.startswith('ال') else l_ar) + ' ' + r_ar
        elif prep == 'ل':
            joined = l_ar + ' لل' + r_ar[2:] if r_ar.startswith('ال') else l_ar + ' ل' + r_ar
        else:
            joined = l_ar + ' من ' + r_ar
        st = 'composed_standard' if not unk and r_st != 'machine_suggested' and l_st != 'machine_suggested' else 'machine_suggested'
        if l_st == 'verified_dictionary' and r_st == 'verified_dictionary' and not unk:
            st = 'composed_standard'
        return joined, st, unk
    t = toks(low)
    if not t:
        return '', 'machine_suggested', ['<empty>']
    if t[-1] == 'proper' and len(t) > 1:
        t = ['proper'] + t[:-1]
    # trailing number -> ordinal
    ordinal = None
    if t[-1] in NUM_ORD:
        ordinal = NUM_ORD[t[-1]]; t = t[:-1]
    elif t[-1] in ORD_M:
        ordinal = t[-1]; t = t[:-1]
    if not t:
        return '', 'machine_suggested', ['<ordinal-only>']
    # head phrase (multiword)
    head_ar = None; gender = 'm'; adj_tokens = []
    for n in (3, 2):
        if len(t) >= n and ' '.join(t[-n:]) in HEAD_PHRASES:
            head_ar, gender = HEAD_PHRASES[' '.join(t[-n:])]
            adj_tokens = t[:-n]; break
    if head_ar is None:
        last = t[-1]
        NONMUSCLE_HEADS = ('head', 'part', 'belly', 'tendon', 'fascia', 'ring', 'arch', 'ligament', 'membrane',
                           'aponeurosis', 'retinaculum', 'sheath', 'bursa', 'compartment', 'septum', 'raphe',
                           'body', 'tail', 'capsule', 'plate', 'disc', 'disk', 'cartilage', 'bone', 'muscle',
                           'insertion', 'origin', 'triangle', 'space', 'canal', 'foramen', 'groove', 'line')
        if system == 'muscles' and last not in NONMUSCLE_HEADS:
            t2 = [last] + t[:-1] if last in ('interspinalis', 'intertransversarius') and t[0] not in ('interspinalis', 'intertransversarius') else t
            return compose_muscle(t2, ordinal)
        if last in HEAD_ADD:
            hw, gender = HEAD_ADD[last]; head_ar = definite_phrase(hw); adj_tokens = t[:-1]
        elif last in TN.HEADS:
            hw, gender = TN.HEADS[last]; head_ar = definite_phrase(hw); adj_tokens = t[:-1]
        elif ' '.join(t) in TN.NOUNS:
            return TN.NOUNS[' '.join(t)], 'verified_dictionary', []
        elif system == 'muscles' or last in MUSCLE_LATIN or t[0] in ACTION or t[0] in ('levatores', 'interspinalis', 'intertransversarius') or last in ('lumbrical', 'interosseous', 'interossei'):
            return compose_muscle(t, ordinal)
        elif last in TN.NOUNS:
            head_ar = definite_phrase(TN.NOUNS[last]) if len(t) > 1 else TN.NOUNS[last]
            adj_tokens = t[:-1]
            gender = 'f' if TN.NOUNS[last].endswith('ة') or TN.NOUNS[last].startswith('العضلة') else 'm'
        else:
            return TN.translate_name(en, None), 'machine_suggested', [last]
    # split ordinals inside adjectives
    ords = [a for a in adj_tokens if a in ORD_M]
    adj_tokens = [a for a in adj_tokens if a not in ORD_M]
    if ords and not ordinal: ordinal = ords[0]
    unk = []
    parts = []
    for a in reversed(adj_tokens):  # relational (nearest head) first
        if a in GENITIVE:
            parts.append('ل' + GENITIVE[a] if not GENITIVE[a].startswith('ال') else 'لل' + GENITIVE[a][2:])
            continue
        w = def_adj(a, gender)
        if w is None:
            unk.append(a); w = TN.translit(a)
        parts.append(w)
    out = head_ar + ((' ' + ' '.join(parts)) if parts else '')
    if ordinal:
        out += ' ' + (ORD_F[ordinal] if gender == 'f' else ORD_M[ordinal])
    st = 'machine_suggested' if unk else 'composed_standard'
    return out, st, unk

def compose_muscle(t, ordinal=None):
    # patterns: [ordinal] lumbrical/interosseous ... handled via of-split mostly; here single phrase
    unk = []
    if t and t[0] in ('interspinalis', 'intertransversarius'):
        base = 'العضلة بين الشوكات' if t[0] == 'interspinalis' else 'العضلة بين المستعرضات'
        region = {'thoracis': 'الصدرية', 'cervicis': 'الرقبية', 'lumborum': 'القطنية'}
        for tok in t[1:]:
            if tok in region: base += ' ' + region[tok]
            else:
                a = def_adj(tok, 'f')
                if a: base += ' ' + a
                else: unk.append(tok)
        if ordinal: base += ' ' + ORD_F[ordinal]
        return base, ('machine_suggested' if unk else 'composed_standard'), unk
    if t and t[0] == 'levatores':
        objs, adjs = [], []
        for a in t[1:]:
            if a in GENITIVE: objs.append(GENITIVE[a])
            else:
                w = def_adj(a, 'f')
                if w is None: unk.append(a); w = TN.translit(a)
                adjs.append(w)
        out = 'العضلات الرافعة'
        if objs:
            out += ' لل' + objs[0][2:] if objs[0].startswith('ال') else ' ل' + objs[0]
            for o in objs[1:]: out += ' ' + o
        if adjs: out += ' ' + ' '.join(adjs)
        return out, ('machine_suggested' if unk else 'composed_standard'), unk
    if t and t[0] in ACTION:
        act = ACTION[t[0]]
        rest = t[1:]
        if rest[:2] == ['digiti', 'minimi']:
            rest = ['__khinsar__'] + rest[2:]
        objs = []
        adjs = []
        for a in rest:
            if a == '__khinsar__':
                objs.append('الخنصر')
            elif a in GENITIVE:
                objs.append(GENITIVE[a])
            elif a in MUSCLE_LATIN:
                adjs.append(MUSCLE_LATIN[a])
            elif a in ('superioris', 'inferioris'):
                adjs.append('العلوي' if a == 'superioris' else 'السفلي')
            else:
                w = def_adj(a, 'f')
                if w is None: unk.append(a); w = TN.translit(a)
                adjs.append(w)
        out = 'العضلة ' + act
        if adjs: out += ' ' + ' '.join(adjs)
        if objs:
            out += ' لل' + objs[0][2:] if objs[0].startswith('ال') else ' ل' + objs[0]
            for o in objs[1:]: out += ' ' + o
        if ordinal: out += ' ' + ORD_F[ordinal]
        return out, ('machine_suggested' if unk else 'composed_standard'), unk
    # Latin binomial: main adjective first, positional qualifiers last
    POSITIONAL = ('superior', 'inferior', 'lateral', 'medial', 'anterior', 'posterior', 'superficial',
                  'deep', 'long', 'short', 'major', 'minor', 'maximus', 'minimus', 'medius', 'external', 'internal')
    main_parts, pos_parts = [], []
    for a in t:
        if a in ORD_M:
            pos_parts.append(ORD_F[a])
        elif a in MUSCLE_LATIN:
            (pos_parts if a in POSITIONAL else main_parts).append(MUSCLE_LATIN[a])
        elif a in GENITIVE:
            main_parts.append('ل' + GENITIVE[a] if not GENITIVE[a].startswith('ال') else 'لل' + GENITIVE[a][2:])
        else:
            w = def_adj(a, 'f')
            if w is None: unk.append(a); w = TN.translit(a)
            (pos_parts if a in POSITIONAL else main_parts).append(w)
    out = 'العضلة ' + ' '.join(main_parts + pos_parts)
    if ordinal: out += ' ' + ORD_F[ordinal]
    return out, ('machine_suggested' if unk else 'composed_standard'), unk

def side_suffix(side):
    return ' — يمين' if side == 'right' else (' — يسار' if side == 'left' else '')

# ---------------- relation provenance ----------------
def _rows(fn):
    return [l.rstrip('\n').split('\t') for l in open(os.path.join(UF, fn))][1:]

_po_ce = collections.defaultdict(set); _isa_ce = collections.defaultdict(set)
for fma, name, el in _rows('partof_element_parts.txt'): _po_ce[fma].add(el)
for fma, name, el in _rows('isa_element_parts.txt'): _isa_ce[fma].add(el)
_po_sorted = sorted(_po_ce.items(), key=lambda kv: len(kv[1]))
_parent_cache = {}
def official_parent(cf):
    if cf in _parent_cache: return _parent_cache[cf]
    ce = _isa_ce.get(cf) or _po_ce.get(cf) or set()
    res = None
    if ce:
        for pf, pe in _po_sorted:
            if pf == cf: continue
            if len(pe) < len(ce): continue
            if ce <= pe: res = pf; break
    _parent_cache[cf] = res
    return res

def main():
    names = json.load(open(os.path.join(ANAT, 'names.json')))
    concepts = json.load(open(os.path.join(ANAT, 'concepts.json')))
    classified = json.load(open(os.path.join(BASE, 'classified.json')))
    C, E = classified['concepts'], classified['elements']
    REGION_PARENT = {
        ('muscles', 'head'): 'FMA9616', ('muscles', 'arm'): 'FMA9621', ('muscles', 'leg'): 'FMA9622', ('muscles', 'trunk'): 'FMA58274',
        ('skeleton', 'skull'): 'FMA46565', ('skeleton', 'spine'): 'FMA13478', ('skeleton', 'thorax'): 'FMA7480',
    }
    SYS_PARENT = {'skeleton': 'FMA23881', 'cardiovascular': 'FMA7161', 'nervous': 'FMA7157', 'respiratory': 'FMA7158',
                  'urinary': 'FMA7159', 'endocrine': 'FMA9668', 'skin': 'FMA72979', 'digestive': 'FMA7152',
                  'muscles': 'FMA75192', 'joints': 'FMA7490', 'sensory': 'FMA78499', 'lymphatic': 'FMA7155'}
    stats = collections.defaultdict(collections.Counter)
    unk_all = collections.Counter()
    prov_stats = collections.Counter()
    for el, rec in names.items():
        sysk = rec['system']
        ar, st, unk = compose_phrase(rec['en'], sysk)
        unk_all.update(unk)
        rec['concept_ar'] = ar
        rec['ar'] = ar + side_suffix(rec.get('side', ''))
        rec['review'] = st
        rec['aliases_ar'] = rec.get('aliases_ar', [])
        stats[sysk][st] += 1
        # chain with provenance
        cf = rec['fma']
        chain = []
        cur = cf; seen = {cf}
        for depth in range(8):
            p = official_parent(cur)
            if not p or p in seen: break
            prov = 'official_partof' if depth == 0 else 'derived_transitive'
            cen = C.get(p, p)
            car, _, _cu = compose_phrase(re.sub(r'^(left|right)\s+', '', cen, flags=re.I), None); unk_all.update(_cu)
            chain.append({'fma': p, 'en': cen, 'ar': car, 'provenance': prov})
            prov_stats[prov] += 1
            seen.add(p); cur = p
        NAME_FALLBACK = {'FMA75192': 'muscular system', 'FMA7490': 'joint', 'FMA78499': 'sensory system'}
        isa_fmas = {c['fma'] for c in rec.get('classes', [])} | {cf}
        if chain and chain[-1]['fma'] != 'FMA20394':
            # official chain does not reach the body root: append honest browsing tail
            sp = SYS_PARENT.get(sysk)
            for p in [x for x in (sp, 'FMA20394') if x]:
                if p == cf or p in seen or p in isa_fmas: continue
                cen = C.get(p, NAME_FALLBACK.get(p, p))
                car, _, _cu = compose_phrase(re.sub(r'^(left|right)\s+', '', cen, flags=re.I), None); unk_all.update(_cu)
                chain.append({'fma': p, 'en': cen, 'ar': car, 'provenance': 'browsing_derived'})
                prov_stats['browsing_derived'] += 1
                seen.add(p)
        if not chain:
            pk = rec.get('pack') or ''
            reg = pk.rsplit('-', 1)[-1] if '-' in pk else ''
            cands = []
            rp = REGION_PARENT.get((sysk, reg))
            if rp: cands.append(rp)
            sp = SYS_PARENT.get(sysk)
            if sp and sp not in cands: cands.append(sp)
            cands.append('FMA20394')
            for p in cands:
                if p == cf or p in seen or (p in isa_fmas and p != 'FMA20394'): continue
                cen = C.get(p, NAME_FALLBACK.get(p, p))
                car, _, _cu = compose_phrase(re.sub(r'^(left|right)\s+', '', cen, flags=re.I), None); unk_all.update(_cu)
                chain.append({'fma': p, 'en': cen, 'ar': car, 'provenance': 'browsing_derived'})
                prov_stats['browsing_derived'] += 1
                seen.add(p)
        rec['chain'] = chain
        rec['parent'] = chain[0] if chain else None
        # classes Arabic refresh
        for c in rec.get('classes', []):
            car, _, _cu = compose_phrase(re.sub(r'^(left|right)\s+', '', c['en'], flags=re.I), None); unk_all.update(_cu)
            c['ar'] = car
    # parentParts recompute
    by_parent = collections.defaultdict(list)
    for el, rec in names.items():
        if rec['chain']: by_parent[rec['chain'][0]['fma']].append(el)
    for el, rec in names.items():
        if rec['chain']:
            rec['parentParts'] = [x for x in by_parent[rec['chain'][0]['fma']] if x != el][:60]
    # concepts refresh
    for cf, crec in concepts.items():
        ar, st, _ = compose_phrase(crec['en'], crec.get('system'))
        crec['ar'] = ar; crec['review'] = st
        # partOf provenance from a representative element chain
        prov = []
        for el in crec['elements']:
            if names[el]['chain']:
                prov = [c['provenance'] for c in names[el]['chain']]
                crec['partOf'] = [c['fma'] for c in names[el]['chain']]
                break
        crec['partOfProvenance'] = prov
    json.dump(names, open(os.path.join(ANAT, 'names.json'), 'w'), ensure_ascii=False)
    json.dump(concepts, open(os.path.join(ANAT, 'concepts.json'), 'w'), ensure_ascii=False)
    # manifest version bump
    man = json.load(open(os.path.join(ANAT, 'manifest.json')))
    man['version'] = 'anatomy-bp3d-v2'
    json.dump(man, open(os.path.join(ANAT, 'manifest.json'), 'w'), ensure_ascii=False)
    # reports
    rep = {}
    tot = collections.Counter()
    for s in sorted(stats):
        c = stats[s]; n = sum(c.values())
        good = c['verified_dictionary'] + c['composed_standard']
        rep[s] = {'total': n, **dict(c), 'documented_plus_composed_pct': round(100 * good / n, 1)}
        tot.update(c)
    n = sum(tot.values()); good = tot['verified_dictionary'] + tot['composed_standard']
    print('TOTAL', dict(tot), 'good%', round(100 * good / n, 1))
    for s, r in rep.items(): print(s, r)
    print('provenance links:', dict(prov_stats))
    print('unknown tokens:', unk_all.most_common(30))
    json.dump({'per_system': rep, 'total': dict(tot), 'good_pct': round(100 * good / n, 1),
               'provenance': dict(prov_stats), 'unknown_tokens': dict(unk_all.most_common(50))},
              open(os.path.join(BASE, 'terminology-report-v2.json'), 'w'), ensure_ascii=False)
    # samples
    for sysk in ['respiratory', 'cardiovascular', 'skeleton', 'muscles', 'nervous']:
        print('---', sysk)
        c = 0
        for v in names.values():
            if v['system'] == sysk:
                print(' ', v['en'], '=>', v['ar'], f"[{v['review']}]"); c += 1
                if c >= 8: break

if __name__ == '__main__':
    main()
