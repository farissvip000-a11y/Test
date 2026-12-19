#!/usr/bin/env python3
"""Round-2 anatomy gates: terminology coverage, provenance integrity, GLB/name consistency, budgets."""
import json, os, re, struct, sys, collections

BASE = os.path.dirname(os.path.abspath(__file__))
ANAT = os.path.join(BASE, '..', 'publish-v5138', 'anatomy')
fails = []
def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail)
    if not ok: fails.append(name)

names = json.load(open(os.path.join(ANAT, 'names.json')))
concepts = json.load(open(os.path.join(ANAT, 'concepts.json')))
man = json.load(open(os.path.join(ANAT, 'manifest.json')))
cov = json.load(open(os.path.join(ANAT, 'coverage.json')))

# 1) terminology gate
tot = collections.Counter(v['review'] for v in names.values())
good = tot['verified_dictionary'] + tot['composed_standard']
check('names coverage >=80% documented+composed', good / len(names) >= 0.80, f"{good}/{len(names)} = {100*good/len(names):.1f}%")
check('zero machine_suggested', tot['machine_suggested'] == 0, str(dict(tot)))
check('zero empty Arabic', all(v['ar'] and v['concept_ar'] for v in names.values()))
check('zero Latin letters in Arabic fields', not any(re.search(r'[A-Za-z]', v['ar'] + v['concept_ar']) for v in names.values()))
per_sys = collections.defaultdict(collections.Counter)
for v in names.values(): per_sys[v['system']][v['review']] += 1
for s, c in per_sys.items():
    n = sum(c.values()); g = c['verified_dictionary'] + c['composed_standard']
    check(f'coverage {s} >=80%', g / n >= 0.80, f'{100*g/n:.1f}%')

# 2) FMA integrity
fmas = [v['fma'] for v in names.values()]
check('every element FMA in concepts', all(f in concepts for f in fmas))
check('concept elements back-reference', all(el in names and names[el]['fma'] == f for f, c in concepts.items() for el in c['elements']))
check('manifest counts match', man['elements'] == len(names) and man['concepts'] == len(concepts), f"{man['elements']}/{man['concepts']}")

# 3) provenance integrity
PROV = {'official_partof', 'derived_transitive', 'browsing_derived'}
bad_prov = 0; isa_in_chain = 0; cycles = 0; no_root = 0; dual_membership = 0
for v in names.values():
    isa = {c['fma'] for c in v.get('classes', [])}
    seen = set()
    for c in v['chain']:
        if c.get('provenance') not in PROV: bad_prov += 1
        # browsing anchors must never duplicate an IS-A class (that would present IS-A as part-of);
        # official/derived PART-OF links may coincide with IS-A membership (documented dual membership in BP3D)
        if c['fma'] in isa and c.get('provenance') == 'browsing_derived': isa_in_chain += 1
        if c['fma'] in isa and c.get('provenance') != 'browsing_derived': dual_membership += 1
        if c['fma'] in seen: cycles += 1
        seen.add(c['fma'])
    if v['chain'] and v['chain'][-1]['fma'] != 'FMA20394': no_root += 1
    if v['chain'] and v['chain'][0]['provenance'] == 'derived_transitive': bad_prov += 1
check('provenance values valid + first link not derived', bad_prov == 0, f'bad={bad_prov}')
check('no browsing anchor duplicates an IS-A class', isa_in_chain == 0, f'violations={isa_in_chain} dual_membership_official={dual_membership}')
check('no chain cycles', cycles == 0)
check('every chain reaches human body root', no_root == 0, f'no_root={no_root}')
check('concepts partOfProvenance mirrors chains', all(len(c['partOf']) == len(c['partOfProvenance']) for c in concepts.values()))

# 4) GLB <-> names consistency + budgets
BUDGET = {'skeleton': 400000, 'muscles': 450000, 'joints': 200000, 'cardiovascular': 280000, 'nervous': 250000,
          'digestive': 180000, 'respiratory': 160000, 'urinary': 160000, 'lymphatic': 140000, 'sensory': 100000,
          'endocrine': 100000, 'skin': 100000}
def glb_nodes(p):
    d = open(p, 'rb').read()
    ln = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + ln])
    fj = [n['name'] for n in j.get('nodes', []) if (n.get('name') or '').startswith('FJ')]
    tris = 0
    for m in j.get('meshes', []):
        for pr in m['primitives']:
            acc = j['accessors'][pr['indices']] if 'indices' in pr else j['accessors'][pr['attributes']['POSITION']]
            tris += acc['count'] // 3
    return fj, tris
sys_tris = collections.Counter(); glb_elems = set()
for p in man['packs']:
    fj, tris = glb_nodes(os.path.join(ANAT, p['file']))
    if not p['pack'].endswith('-lod1'):
        glb_elems.update(fj); sys_tris[p['system']] += tris
    check(f"pack {p['pack']} elements match manifest", len(set(fj)) == p['elements'], f"glb={len(set(fj))} manifest={p['elements']}")
check('every GLB element has a name record', glb_elems <= set(names.keys()), f'missing={sorted(glb_elems - set(names.keys()))[:5]}')
check('every name record has geometry', set(names.keys()) <= glb_elems, f'missing={sorted(set(names.keys()) - glb_elems)[:5]}')
for s, cap in BUDGET.items():
    check(f'budget {s} <= {cap}', sys_tris[s] <= cap, f'{sys_tris[s]}')

# 5) coverage.json consistency
check('coverage totals match', cov['elements'] == len(names) and cov['concepts'] == len(concepts))
for row in cov['systems']:
    n = sum(1 for v in names.values() if v['system'] == row['system'])
    check(f"coverage {row['system']} elements", row['elements'] == n, f"{row['elements']} vs {n}")

print('---')
print('FAILURES:', fails if fails else 'none')
sys.exit(1 if fails else 0)
