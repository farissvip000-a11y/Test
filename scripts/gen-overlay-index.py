#!/usr/bin/env python3
"""Regenerate reader-summon index from current Z-Anatomy names + GLB packs.

Root cause fixed: overlay index still carried BodyParts3D FJ ids (2400)
while Z-Anatomy GLB nodes are ZA ids (3398), so summon found no structure.
Also remaps Sameh lower-limb ids by exact English name + side (preferring
lower-exact), with clear toe/navicular/sesamoid synonyms only.
"""
import collections, json, os, re, struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f: return json.load(f)
def save(p, d):
    with open(os.path.join(ROOT, p), 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
def norm(s):
    s = re.sub(r'\s+', ' ', str(s or '').lower().strip())
    return s[:-7] if s.endswith(' muscle') else s

names = load('anatomy/names.json')
manifest = load('anatomy/manifest.json')
old = load('apex-anatomy-overlay-index.json')

pack_of = {}
packs = []
for p in manifest['packs']:
    if not p['pack'].endswith('-lod1'): continue
    packs.append(p['pack'])
    data = open(os.path.join(ROOT, 'anatomy', p['file']), 'rb').read()
    ln = struct.unpack('<I', data[12:16])[0]
    gltf = json.loads(data[20:20+ln])
    for node in gltf.get('nodes', []):
        ids = [node.get('name')]
        if node.get('mesh') is not None:
            ids.append(gltf['meshes'][node['mesh']].get('name'))
        for i in ids:
            if i: pack_of[i] = p['pack']
missing = [i for i in names if i not in pack_of]
assert not missing, missing[:10]

by_name_side = collections.defaultdict(list)
for i, v in names.items():
    by_name_side[(norm(v['en']), v.get('side', ''))].append(i)

def match(en, side, system=None, prefer_lower=False):
    c = by_name_side.get((norm(en), side or ''), [])
    if len(c) == 1: return c[0]
    if prefer_lower:
        low = [x for x in c if names[x].get('system') == 'lower-exact']
        if len(low) == 1: return low[0]
    if system:
        same = [x for x in c if names[x].get('system') == system]
        if len(same) == 1: return same[0]
    return None

legacy = dict(old.get('legacy') or {})
for fj, en, ar, side, system, pi in old['items']:
    if fj in names: legacy[fj] = fj; continue
    hit = match(en, side, system)
    if hit: legacy[fj] = hit

items = [[i, v['en'], v['ar'], v.get('side', ''), v.get('system', ''), packs.index(pack_of[i])]
         for i, v in sorted(names.items(), key=lambda kv: norm(kv[1]['en']))]
save('apex-anatomy-overlay-index.json', {
    'v': 2,
    'source': 'Z-Anatomy CC BY-SA 4.0 (derived from BodyParts3D © DBCLS); sensory/lower-exact as noted in anatomy/LICENSES.md',
    'cols': ['fj', 'en', 'ar', 'side', 'sys', 'packIdx'],
    'packs': packs, 'count': len(items), 'items': items, 'legacy': legacy,
})
print('overlay index', len(items), 'legacy aliases', len(legacy))

# Sameh map: remap old FJ ids to current ids by name+side.
sameh = load('sameh-overlay-map.json')
SYN = [
    (r'\bbig toe\b', 'first finger of foot'), (r'\blittle toe\b', 'fifth finger of foot'),
    (r'\bsecond toe\b', 'second finger of foot'), (r'\bthird toe\b', 'third finger of foot'),
    (r'\bfourth toe\b', 'fourth finger of foot'), (r'\bfifth toe\b', 'fifth finger of foot'),
    (r'^navicular bone of foot$', 'navicular bone'),
    (r'^sesamoid bone of foot$', 'sesamoid bones of foot'),
    (r'^gemellus superior$', 'superior gemellus'), (r'^gemellus inferior$', 'inferior gemellus'),
    (r'^fibular vein$', 'fibular veins'), (r'^anterior tibial vein$', 'anterior tibial veins'),
    (r'^posterior tibial vein$', 'posterior tibial veins'),
    (r'^flexor accessorius$', 'quadratus plantae'),
    (r'^flexor digiti minimi brevis of foot$', 'flexor digiti minimi of foot'),
]
def sameh_match(en, side):
    hit = match(en, side, prefer_lower=True)
    if hit: return hit
    e = norm(en)
    for pat, rep in SYN: e = re.sub(pat, rep, e)
    return match(e, side, prefer_lower=True)

remapped = unresolved = 0
for entry in sameh['entries']:
    idmap = {}
    for st in entry.get('structures') or []:
        for sd in st.get('sides') or []:
            old_id = sd['fj']
            if old_id in names: idmap[old_id] = old_id; continue
            hit = sameh_match(st.get('en'), sd.get('side'))
            if hit: idmap[old_id] = hit; remapped += 1
            else: unresolved += 1
        st['all'] = [idmap.get(x, x) for x in st.get('all') or []]
        st['fj'] = idmap.get(st.get('fj'), st.get('fj'))
        for sd in st.get('sides') or []: sd['fj'] = idmap.get(sd['fj'], sd['fj'])
    if entry.get('primary') in idmap: entry['primary'] = idmap[entry['primary']]
save('sameh-overlay-map.json', sameh)
print('sameh remapped side refs', remapped, 'unresolved side refs', unresolved)
