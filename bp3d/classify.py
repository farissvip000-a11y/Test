#!/usr/bin/env python3
"""BodyParts3D ontology -> element classification (systems, identity concept, part-of chain)."""
import json, collections, re, os

BASE = os.path.dirname(os.path.abspath(__file__))
UF = '/home/hatch/workspace/user/files'

def load(fn):
    rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(UF, fn))][1:]
    rows = [r for r in rows if len(r) >= 3]
    return rows

isa_rows = load('isa_element_parts.txt')
po_rows = load('partof_element_parts.txt')

concepts = {}          # fma -> name
isa_elem = collections.defaultdict(set)    # element -> {fma}
isa_concept_elems = collections.defaultdict(set)
po_elem = collections.defaultdict(set)
po_concept_elems = collections.defaultdict(set)
for fma, name, el in isa_rows:
    concepts[fma] = name
    isa_elem[el].add(fma); isa_concept_elems[fma].add(el)
for fma, name, el in po_rows:
    concepts[fma] = name
    po_elem[el].add(fma); po_concept_elems[fma].add(el)

elements = sorted(set(isa_elem) | set(po_elem))
print('concepts', len(concepts), 'elements', len(elements))

# identity concept: most specific isa concept (fewest elements), tie -> longest name
def identity(el):
    cs = isa_elem.get(el, set())
    if not cs: return None
    return sorted(cs, key=lambda c: (len(isa_concept_elems[c]), -len(concepts[c])))[0]

# part-of ancestor chain: containing concepts sorted by element count ascending (nearest first)
def chain(el):
    cs = [c for c in po_elem.get(el, set())]
    return sorted(cs, key=lambda c: len(po_concept_elems[c]))

# ---- system classification ----
# 1) part-of system ancestors
SYS_ANCESTOR = [
    ('skeletal system', 'skeleton'), ('nervous system', 'nervous'),
    ('respiratory system', 'respiratory'), ('urinary system', 'urinary'),
    ('cardiovascular system', 'cardiovascular'), ('digestive system', 'digestive'),
    ('muscular system', 'muscles'), ('lymphatic system', 'lymphatic'),
    ('sensory system', 'sensory'), ('endocrine system', 'endocrine'),
    ('integumentary system', 'skin'), ('skin', 'skin'),
]
# 2) keyword rules over identity + isa class names (order matters)
RULES = [
    ('joints', ['ligament', 'meniscus', 'articular cartilage', 'joint capsule', 'synovial', 'intervertebral disc', 'bursa', 'tendon', 'joint', 'labrum', 'annulus fibrosus', 'nucleus pulposus', 'interosseous membrane', 'raphe']),
    ('cardiovascular', ['arteries', 'veins']),
    ('nervous', ['colliculus', 'commissure', 'stria terminalis', 'stria of', 'decussation', 'septum of telencephalon', 'brachium of', 'interventricular foramen']),
    ('respiratory', ['cricoid cartilage', 'nasal cartilage', 'alar cartilage', 'septal nasal', 'thyroid cartilage', 'arytenoid', 'corniculate', 'cuneiform cartilage', 'conus elasticus']),
    ('urinary', ['deferent duct']),
    ('muscles', ['trapezius', 'levatores', 'interossei', 'lumbricals', 'intertransversarii', 'interspinales', 'tendinous ring']),
    ('digestive', ['ileocecal']),
    ('lymphatic', ['lymph', 'spleen', 'thymus', 'tonsil', 'peyer']),
    ('cardiovascular', ['artery', 'arterial', 'vein', 'venous', 'aorta', 'heart', 'atrium', 'ventricle', 'cardiac', 'coronary', 'capillary', 'vena cava', 'pulmonary trunk', 'valve of heart', 'pericardium', 'myocardium', 'endocardium']),
    ('nervous', ['nerve', 'nervous', 'brain', 'spinal cord', 'ganglion', 'plexus', 'cerebr', 'cerebell', 'medulla', 'pons', 'midbrain', 'thalamus', 'hypothalamus', 'cortex', 'meninges', 'dura mater', 'pia mater', 'arachnoid', 'tract', 'fasciculus', 'nucleus of', 'cauda equina', 'ventricle of brain', 'choroid plexus', 'hippocampus', 'amygdala', 'striatum', 'putamen', 'globus pallidus', 'substantia nigra', 'red nucleus', 'olive', 'pyramid of medulla', 'internal capsule', 'corpus callosum', 'fornix', 'septum pellucidum', 'pineal']),
    ('sensory', ['eye', 'retina', 'cornea', 'lens', 'iris', 'sclera', 'choroid', 'ciliary', 'vitreous', 'ear', 'cochlea', 'vestibul', 'tympanic', 'ossicle', 'malleus', 'incus', 'stapes', 'olfactory', 'taste', 'lacrimal', 'conjunctiva', 'eyelid', 'semicircular', 'utricle', 'saccule', 'macula', 'fovea', 'optic disc', 'pupil', 'aqueous']),
    ('endocrine', ['thyroid', 'parathyroid', 'adrenal', 'pituitary', 'hypophysis', 'pineal gland', 'islet', 'pancreatic islet']),
    ('respiratory', ['lung', 'bronch', 'trachea', 'larynx', 'pharynx', 'nasal cavity', 'pleura', 'alveol', 'epiglottis', 'lobar', 'segmental bronchus', 'diaphragm pleura', 'vocal']),
    ('digestive', ['stomach', 'intestine', 'colon', 'rectum', 'esophagus', 'oesophagus', 'liver', 'gallbladder', 'pancreas', 'duodenum', 'jejunum', 'ileum', 'cecum', 'caecum', 'appendix', 'tongue', 'salivary', 'bile', 'hepatic', 'anal', 'anus', 'sigmoid', 'peritoneum', 'mesentery', 'omentum', 'pylor', 'gastric', 'oral cavity', 'mouth', 'palate', 'gingiva', 'parotid', 'submandibular', 'sublingual']),
    ('urinary', ['kidney', 'renal', 'ureter', 'bladder', 'urethra', 'prostate', 'testis', 'testicle', 'ovary', 'uterus', 'uterine', 'vagina', 'penis', 'seminal', 'epididymis', 'ductus deferens', 'vas deferens', 'fallopian', 'ovarian', 'scrotum', 'spermatic', 'glans', 'cervix', 'endometrium', 'myometrium', 'vulva', 'labium', 'clitoris', 'nephron', 'glomerul', 'calyx', 'pelvis of kidney', 'trigone']),
    ('muscles', ['muscle', 'musculus', 'muscular', 'diaphragm', 'sphincter muscle']),
    ('skeleton', ['bone', 'vertebra', 'rib', 'skull', 'cranium', 'femur', 'tibia', 'fibula', 'humerus', 'radius', 'ulna', 'scapula', 'clavicle', 'sternum', 'patella', 'sacrum', 'coccyx', 'pelvis', 'mandible', 'maxilla', 'tooth', 'teeth', 'cartilage of', 'costal cartilage', 'hyoid', 'carpal', 'tarsal', 'metacarpal', 'metatarsal', 'phalanx', 'phalanges', 'sesamoid', 'cranium', 'zygomatic', 'sphenoid', 'ethmoid', 'occipital bone', 'frontal bone', 'parietal bone', 'temporal bone', 'vomer', 'lacrimal bone', 'nasal bone', 'palatine bone', 'ilium', 'ischium', 'pubis', 'talus', 'calcaneus', 'navicular', 'cuboid', 'cuneiform', 'scaphoid', 'lunate', 'triquetrum', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate']),
    ('skin', ['skin', 'subcutaneous', 'fascia', 'fat', 'adipose', 'hair', 'nail', 'mammary', 'breast', 'nipple']),
]

def classify(el):
    ch = chain(el)
    ch_names = [concepts[c].lower() for c in ch]
    idc = identity(el)
    id_name = concepts[idc].lower() if idc else ''
    isa_names = [concepts[c].lower() for c in isa_elem.get(el, set())]
    # skeletal system ancestor is authoritative for bones (but joints ancestors may also exist)
    for anc, sysk in SYS_ANCESTOR:
        if anc in ch_names:
            # joints override: ligament/joint elements inside skeletal system belong to joints
            if sysk == 'skeleton' and any(k in id_name or any(k in n for n in isa_names) for k in ['ligament', 'meniscus', 'joint', 'disc', 'bursa', 'tendon', 'labrum', 'synovial']):
                return 'joints', 'ancestor+jointkw'
            return sysk, 'ancestor'
    hay = id_name + ' | ' + ' | '.join(isa_names)
    for sysk, kws in RULES:
        for kw in kws:
            if kw in hay:
                return sysk, 'kw:' + kw
    return 'other', 'none'

out = {}
stats = collections.Counter()
unclass = []
for el in elements:
    idc = identity(el)
    sysk, how = classify(el)
    stats[sysk] += 1
    if sysk == 'other':
        unclass.append((el, concepts.get(idc, '?')))
    out[el] = {
        'fma': idc, 'en': concepts.get(idc, el),
        'isa': sorted(isa_elem.get(el, [])),
        'chain': chain(el),
        'system': sysk, 'how': how,
    }
print(stats)
print('unclassified', len(unclass))
for u in unclass[:60]: print('  ', u)

# --- drop aggregate 'set of ...' elements when individual member elements exist ---
def base_phrase(en):
    b = en.lower()
    if b.startswith('set of '): b = b[7:]
    b = re.sub(r'\b(right|left)\b', '', b).strip()
    b = re.sub(r'\s+', ' ', b)
    return b
names_l = {el: e['en'].lower() for el, e in out.items()}
dropped = []
for el, e in list(out.items()):
    if not e['en'].lower().startswith('set of'):
        continue
    base = base_phrase(e['en'])
    core = base.split(' of ')[0]
    core_s = core[:-3] + 'y' if core.endswith('ies') else (core[:-1] if core.endswith('s') else core)
    region = 'hand' if 'hand' in base else ('foot' if 'foot' in base else '')
    members = [o for o, n in names_l.items() if o != el and not n.startswith('set of') and (core in n or core_s in n) and (not region or region in n)]
    if members:
        dropped.append((el, e['en'], len(members)))
        e['system'] = 'excluded-set'; e['how'] = 'set-dup'
print('dropped sets', len(dropped))
for d in dropped: print('  ', d)
# non-structural spaces: keep record, no geometry publish
for el, e in out.items():
    if 'anatomical conduit space' in e['en'].lower() or e['en'].lower().endswith(' space'):
        e['system'] = 'excluded-space'; e['how'] = 'space'
stats2 = collections.Counter(e['system'] for e in out.values())
print('final', stats2)
json.dump({'concepts': concepts, 'elements': out}, open(os.path.join(BASE, 'classified.json'), 'w'))
print('written classified.json')
