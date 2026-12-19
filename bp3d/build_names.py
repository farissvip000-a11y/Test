#!/usr/bin/env python3
"""Build anatomy/names.json (viewer), concepts.json, manifest.json from classified.json + packs.json.
Arabic via anatomy-build/translate_names.py dictionary+patterns; status exact vs machine_suggested.
"""
import json, os, sys, re, collections, hashlib
sys.path.insert(0, '/home/hatch/workspace/projects/Test/anatomy-build')
import translate_names as TN

BASE = os.path.dirname(os.path.abspath(__file__))
ANAT = '/home/hatch/workspace/projects/Test/anatomy'
d = json.load(open(os.path.join(BASE, 'classified.json')))
C, E = d['concepts'], d['elements']
packs = json.load(open(os.path.join(BASE, 'packs.json')))
pack_of = {}
for p in packs:
    if p['pack'].endswith('-lod1'): continue
    for el in p['elements']: pack_of[el] = p['pack']

SYS_MAP = {'skeleton': 'bones', 'muscles': 'muscles', 'joints': 'joints', 'cardiovascular': 'vessels',
           'nervous': 'nerves', 'lymphatic': 'lymph', 'digestive': 'organs', 'respiratory': 'organs',
           'urinary': 'organs', 'sensory': 'organs', 'endocrine': 'organs', 'skin': 'organs'}
TYPE_AR = {'skeleton': 'عظم', 'muscles': 'عضلة', 'joints': 'مفصل/رباط', 'cardiovascular': 'وعاء/قلب',
           'nervous': 'عصب/جهاز عصبي', 'digestive': 'عضو هضمي', 'respiratory': 'عضو تنفسي',
           'urinary': 'عضو بولي/تناسلي', 'lymphatic': 'عضو لمفي', 'sensory': 'عضو حسي',
           'endocrine': 'غدة صماء', 'skin': 'جلد/نسيج خارجي'}

OVERRIDES = {
    'gingiva of upper jaw': 'لثة الفك العلوي', 'gingiva of lower jaw': 'لثة الفك السفلي',
    'check ligament of lateral rectus': 'الرباط المحدّد للمستقيم الوحشي', 'check ligament of medial rectus': 'الرباط المحدّد للمستقيم الإنسي',
    'corona ciliaris': 'التاج الهدبي', 'lacrimal lake': 'البحيرة الدمعية', 'deferent duct': 'القناة الناقلة للمني (الأسهر)',
    'parenchyma of pancreas': 'نسيج البنكرياس الحشوي', 'pancreatic duct tree': 'شجرة القناة البنكرياسية',
    'common tendinous ring': 'الحلقة الوترية المشتركة', 'inferior oblique': 'العضلة المائلة السفلية', 'inferior rectus': 'العضلة المستقيمة السفلية',
    'lateral rectus': 'العضلة المستقيمة الوحشية', 'medial rectus': 'العضلة المستقيمة الإنسية', 'superior rectus': 'العضلة المستقيمة العلوية',
    'superior oblique': 'العضلة المائلة العلوية', 'corpus cavernosum of penis': 'الجسم الكهفي للقضيب', 'corpus spongiosum of penis': 'الجسم الإسفنجي للقضيب',
    'skin': 'الجلد', 'hair of head': 'شعر الرأس', 'hair of trunk': 'شعر الجذع', 'lobe of thymus': 'فص الغدة التوتية',
    'cricoid cartilage': 'الغضروف الحلقي', 'anterior communicating artery': 'الشريان الموصل الأمامي',
    'anterior cerebral artery': 'الشريان المخي الأمامي', 'middle cerebral artery': 'الشريان المخي الأوسط', 'posterior cerebral artery': 'الشريان المخي الخلفي',
    'anterior inferior cerebellar artery': 'الشريان المخيخي السفلي الأمامي', 'posterior inferior cerebellar artery': 'الشريان المخيخي السفلي الخلفي',
    'superior cerebellar artery': 'الشريان المخيخي العلوي', 'basilar artery': 'الشريان القاعدي', 'vertebral artery': 'الشريان الفقري',
    'internal carotid artery': 'الشريان السباتي الباطن', 'external carotid artery': 'الشريان السباتي الظاهر', 'common carotid artery': 'الشريان السباتي الأصلي',
    'aorta': 'الأبهر (الأورطي)', 'ascending aorta': 'الأبهر الصاعد', 'descending aorta': 'الأبهر النازل', 'arch of aorta': 'قوس الأبهر', 'abdominal aorta': 'الأبهر البطني', 'thoracic aorta': 'الأبهر الصدري',
    'superior vena cava': 'الوريد الأجوف العلوي', 'inferior vena cava': 'الوريد الأجوف السفلي', 'pulmonary trunk': 'الجذع الرئوي',
    'heart': 'القلب', 'right atrium': 'الأذين الأيمن', 'left atrium': 'الأذين الأيسر', 'right ventricle': 'البطين الأيمن', 'left ventricle': 'البطين الأيسر',
    'brain': 'الدماغ', 'spinal cord': 'الحبل الشوكي', 'cerebellum': 'المخيخ', 'cerebral hemisphere': 'نصف الكرة المخية',
    'lung': 'الرئة', 'right lung': 'الرئة اليمنى', 'left lung': 'الرئة اليسرى', 'trachea': 'الرغامى (القصبة الهوائية)', 'larynx': 'الحنجرة', 'pharynx': 'البلعوم',
    'liver': 'الكبد', 'gallbladder': 'المرارة', 'pancreas': 'البنكرياس', 'stomach': 'المعدة', 'spleen': 'الطحال',
    'kidney': 'الكلية', 'urinary bladder': 'المثانة البولية', 'prostate': 'البروستاتا (الموثة)', 'testis': 'الخصية',
    'duodenum': 'الاثنا عشر', 'jejunum': 'الصائم', 'ileum': 'اللفائفي', 'colon': 'القولون', 'rectum': 'المستقيم', 'esophagus': 'المريء', 'tongue': 'اللسان',
    'eye': 'العين', 'eyeball': 'المقلة', 'retina': 'الشبكية', 'cornea': 'القرنية', 'lens': 'العدسة', 'iris': 'القزحية', 'sclera': 'الصلبة',
    'thyroid gland': 'الغدة الدرقية', 'adrenal gland': 'الغدة الكظرية', 'pituitary gland': 'الغدة النخامية',
    'set of': 'مجموعة', 'bronchial tree': 'الشجرة القصبية', 'arterial tree': 'الشجرة الشريانية', 'venous tree': 'الشجرة الوريدية', 'vascular tree': 'الشجرة الوعائية',
    'human body': 'جسم الإنسان', 'muscle of upper limb': 'عضلات الطرف العلوي', 'muscle of lower limb': 'عضلات الطرف السفلي',
    'muscle of head': 'عضلات الرأس', 'muscle of trunk': 'عضلات الجذع', 'muscle of neck': 'عضلات الرقبة', 'muscle of thorax': 'عضلات الصدر', 'muscle of abdomen': 'عضلات البطن',
    'skull': 'الجمجمة', 'vertebral column': 'العمود الفقري', 'rib cage': 'القفص الصدري', 'skeletal system': 'الجهاز الهيكلي',
    'cardiovascular system': 'جهاز القلب والأوعية الدموية', 'nervous system': 'الجهاز العصبي', 'respiratory system': 'الجهاز التنفسي',
    'urinary system': 'الجهاز البولي', 'endocrine system': 'جهاز الغدد الصماء', 'integumentary system': 'الجهاز اللحافي', 'alimentary system': 'الجهاز الهضمي',
    'thigh': 'الفخذ', 'arm': 'العضد', 'leg': 'الساق', 'head': 'الرأس', 'neck': 'الرقبة', 'thorax': 'الصدر', 'abdomen': 'البطن', 'pelvis': 'الحوض',
    'face': 'الوجه', 'ear': 'الأذن', 'upper limb': 'الطرف العلوي', 'lower limb': 'الطرف السفلي', 'hand': 'اليد', 'foot': 'القدم',
    'trunk': 'الجذع', 'back': 'الظهر', 'brain': 'الدماغ', 'spinal cord': 'الحبل الشوكي', 'muscle organ': 'عضلة', 'head of organ': 'رأس العضو',
    'head of muscle organ': 'رأس العضلة', 'organ zone': 'منطقة من العضو', 'cardinal organ part': 'جزء رئيسي من العضو', 'organ region': 'منطقة العضو',
}
PATTERN_FIX = [
    (r'\bsegmental artery\b', 'الشريان القطعي'), (r'\bsegmental vein\b', 'الوريد القطعي'),
    (r'\bbronchial tree\b', 'الشجرة القصبية'), (r'\bbronchial\b', 'القصبي'),
]
_ar_cache = {}
def ar_of(en, system=None):
    k = (en.lower(), system)
    if k not in _ar_cache:
        low = en.lower().strip()
        if low in OVERRIDES:
            _ar_cache[k] = OVERRIDES[low]
        elif low.startswith('set of '):
            _ar_cache[k] = 'مجموعة ' + ar_of(en[7:].strip(), system)
        else:
            _ar_cache[k] = TN.translate_name(en, SYS_MAP.get(system, system))
    return _ar_cache[k]

# ---- concept-level part-of graph (chains for IS-A-only elements too) ----
import collections as _c
UF = '/home/hatch/workspace/user/files'
def _rows(fn):
    return [l.rstrip('\n').split('\t') for l in open(os.path.join(UF, fn))][1:]
_isa_ce = _c.defaultdict(set); _po_ce = _c.defaultdict(set)
for fma, name, el in _rows('isa_element_parts.txt'): _isa_ce[fma].add(el)
for fma, name, el in _rows('partof_element_parts.txt'): _po_ce[fma].add(el)
def _elems_of(cf):
    return _isa_ce.get(cf) or _po_ce.get(cf) or set()
_po_list = sorted(_po_ce.items(), key=lambda kv: len(kv[1]))
_parent_cache = {}
def concept_parent(cf):
    if cf in _parent_cache: return _parent_cache[cf]
    ce = _elems_of(cf); res = None
    if ce:
        for pf, pe in _po_list:
            if pf == cf: continue
            if len(pe) < len(ce): continue
            if ce <= pe: res = pf; break
    _parent_cache[cf] = res; return res
def concept_chain(cf, maxn=8):
    out = []; seen = {cf}; cur = cf
    for _ in range(maxn):
        p = concept_parent(cur)
        if not p or p in seen: break
        out.append(p); seen.add(p); cur = p
    return out
GENERIC_CLASSES = {'physical anatomical entity', 'anatomical entity', 'anatomical structure', 'body part', 'organ part', 'organ', 'anatomical system', 'structure', 'material anatomical entity', 'anatomical cluster', 'region of body', 'body region', 'set of anatomical entities', 'anatomical set', 'cardinal body part', 'body substance', 'anatomical space', 'portion of tissue', 'tissue', 'organ component', 'organ subdivision', 'organ region', 'body part subdivision', 'subdivision of body part'}

def exact_hit(en):
    if en.lower().strip() in OVERRIDES: return True
    key = ' '.join(TN.tokens_of(en)).lower()
    return key in TN.EXACT

def side_of(en):
    lo = en.lower()
    if lo.startswith('left ') or ' left ' in lo or lo.endswith(' left'): return 'left'
    if lo.startswith('right ') or ' right ' in lo or lo.endswith(' right'): return 'right'
    return ''

def strip_side(en):
    s = re.sub(r'^(left|right)\s+', '', en, flags=re.I)
    s = re.sub(r'\s+of\s+(left|right)\s+', ' of ', s, flags=re.I)
    s = re.sub(r'\s+(left|right)$', '', s, flags=re.I)
    return s.strip()

# parent -> elements (for select-all)
parent_elems = collections.defaultdict(list)
for el, e in E.items():
    if e['chain']:
        parent_elems[e['chain'][0]].append(el)

names = {}
report = collections.defaultdict(lambda: {'total': 0, 'exact': 0, 'machine': 0, 'no_ar': 0})
concepts_out = {}
published = [el for el, e in E.items() if not e['system'].startswith('excluded') and e['system'] != 'other']
for el in sorted(published):
    e = E[el]; sysk = e['system']
    en_full = e['en']; side = side_of(en_full); en = strip_side(en_full)
    ar = ar_of(en, sysk) + TN.side_ar(side)
    status = 'exact' if exact_hit(en) else 'machine_suggested'
    report[sysk]['total'] += 1
    report[sysk]['exact' if status == 'exact' else 'machine'] += 1
    if not ar.strip(): report[sysk]['no_ar'] += 1
    chain_fmas = [c for c in (concept_chain(e['fma']) or e['chain'][:8]) if c != e['fma']]
    if not chain_fmas:
        # Derived chain for IS-A-only elements (documented): bilateral concept + region/system FMA concepts + root.
        derived = []
        base = strip_side(en_full).lower()
        for cf in e['isa']:
            if cf != e['fma'] and C[cf].lower() == base:
                derived.append(cf); break
        REGION_PARENT = {
            ('muscles', 'head'): 'FMA9616', ('muscles', 'arm'): 'FMA9621', ('muscles', 'leg'): 'FMA9622', ('muscles', 'trunk'): 'FMA58274',
            ('skeleton', 'skull'): 'FMA46565', ('skeleton', 'spine'): 'FMA13478', ('skeleton', 'thorax'): 'FMA7480',
        }
        SYS_PARENT = {'skeleton': 'FMA23881', 'cardiovascular': 'FMA7161', 'nervous': 'FMA7157', 'respiratory': 'FMA7158',
                      'urinary': 'FMA7159', 'endocrine': 'FMA9668', 'skin': 'FMA72979', 'digestive': 'FMA7152'}
        # region from pack
        pk = pack_of.get(el, '')
        reg = pk.rsplit('-', 1)[-1] if '-' in pk else ''
        rp = REGION_PARENT.get((sysk, reg))
        if rp: derived.append(rp)
        sp = SYS_PARENT.get(sysk)
        if sp and sp not in derived: derived.append(sp)
        if sysk == 'muscles' and 'FMA58274' not in derived and reg == 'trunk': pass
        derived.append('FMA20394')  # human body
        chain_fmas = derived
    chain = []
    for cf in chain_fmas[:8]:
        cen = C[cf]
        chain.append({'fma': cf, 'en': cen, 'ar': ar_of(strip_side(cen), sysk)})
    parent = chain[0] if chain else None
    pp = []
    classes = []
    isa_sorted = sorted([cf for cf in e['isa'] if cf != e['fma'] and C[cf].lower() not in GENERIC_CLASSES], key=lambda cf: len(_elems_of(cf)))
    for cf in isa_sorted[:3]:
        classes.append({'fma': cf, 'en': C[cf], 'ar': ar_of(strip_side(C[cf]), sysk)})
    names[el] = {
        'ar': ar, 'en': en, 'side': side, 'system': sysk, 'type': TYPE_AR.get(sysk, 'جزء'),
        'fma': e['fma'], 'concept': en, 'concept_ar': ar_of(en, sysk),
        'parent': parent, 'chain': chain, 'parentParts': pp, 'classes': classes,
        'pack': pack_of.get(el), 'review': status,
        'aliases_en': [c['en'] for c in classes][:3],
    }
    # concept record (plan schema, compact)
    cf = e['fma']
    if cf not in concepts_out:
        concepts_out[cf] = {'fmaId': cf, 'en': en, 'ar': ar_of(en, sysk), 'system': sysk,
                            'elements': [], 'partOf': chain_fmas[:8], 'isA': [c['fma'] for c in classes],
                            'review': status}
    concepts_out[cf]['elements'].append(el)

# parentParts: siblings under the same nearest part-of concept
_by_parent = collections.defaultdict(list)
for el2, rec in names.items():
    if rec['chain']: _by_parent[rec['chain'][0]['fma']].append(el2)
for el2, rec in names.items():
    if rec['chain']:
        rec['parentParts'] = [x for x in _by_parent[rec['chain'][0]['fma']] if x != el2][:60]
    rec['parent'] = rec['chain'][0] if rec['chain'] else None
_chain_cov = sum(1 for r in names.values() if r['chain'])
print('chain coverage', _chain_cov, '/', len(names))

os.makedirs(ANAT, exist_ok=True)
json.dump(names, open(os.path.join(ANAT, 'names.json'), 'w'), ensure_ascii=False)
json.dump(concepts_out, open(os.path.join(ANAT, 'concepts.json'), 'w'), ensure_ascii=False)

# manifest from packed GLBs (filled by pack step; sizes read if present)
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''): h.update(chunk)
    return h.hexdigest()

man_packs = []
for p in packs:
    fn = p['pack'] + '.glb'
    fp = os.path.join(ANAT, fn)
    entry = {'pack': p['pack'], 'system': p['system'], 'file': fn, 'elements': len(p['elements']),
             'tris': p['tris'], 'raw_tris': p['raw_tris'], 'deviation': p['deviation']}
    if os.path.exists(fp):
        entry['bytes'] = os.path.getsize(fp); entry['sha256'] = sha(fp)
    man_packs.append(entry)
manifest = {'source': 'BodyParts3D 4.0 (DBCLS)', 'license': 'CC BY 4.0', 'version': 'anatomy-bp3d-v1',
            'packs': man_packs, 'elements': len(names), 'concepts': len(concepts_out)}
json.dump(manifest, open(os.path.join(ANAT, 'manifest.json'), 'w'), ensure_ascii=False)

rep = {k: dict(v) for k, v in report.items()}
tot = sum(v['total'] for v in rep.values()); ex = sum(v['exact'] for v in rep.values())
json.dump({'per_system': rep, 'total': tot, 'exact': ex, 'exact_pct': round(100 * ex / tot, 1)}, open(os.path.join(BASE, 'translation-review-report.json'), 'w'), ensure_ascii=False)
print('names', len(names), 'concepts', len(concepts_out))
for k, v in sorted(rep.items()): print(k, v, 'exact%', round(100 * v['exact'] / max(1, v['total']), 1))
print('overall exact%', round(100 * ex / tot, 1))
print('names.json KB', os.path.getsize(os.path.join(ANAT, 'names.json')) // 1024)
import gzip
raw = open(os.path.join(ANAT, 'names.json'), 'rb').read()
print('names.json gz KB', len(gzip.compress(raw)) // 1024)
