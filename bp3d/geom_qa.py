#!/usr/bin/env python3
"""Geometry QA round 2: per-element deviation on landmark classes.
Compares published decimation (bp3d/out/*-raw.glb, pre-quantization) vs official
BodyParts3D 99% source OBJs. Flags elements where landmark detail likely blurred.
"""
import json, os, re, sys
import numpy as np
import trimesh

BASE = os.path.dirname(os.path.abspath(__file__))
ISA = os.path.join(BASE, 'isa_BP3D_4.0_obj_99')
OUT = os.path.join(BASE, 'out')
cl = json.load(open(os.path.join(BASE, 'classified.json')))
E = cl['elements']

CLASSES = {
    'foramina_canals': r'foramen|canal|meatus|fissure|aperture|hiatus|opening|incisura|notch',
    'articular': r'condyle|trochlea|facet|articular|glenoid|acetabulum|malleolus|head of|capitulum|fovea',
    'bifurcation_vessels': r'bifurcation|trunk|division|arch of|junction',
    'thin_nerves': r'nerve|ganglion|plexus|ramus|branch of',
    'tendon_insertions': r'tendon|tuberosity|epicondyle|crest|linea|spine of|process|tubercle|trochanter|insertion',
}
# pack file per element from published manifest mapping (system -> pack files)
man = json.load(open(os.path.join(BASE, '..', 'publish-v5138', 'anatomy', 'manifest.json')))
pack_elems = {}
# rebuild pack->elements from build rules: use out raw glb node names
def pack_of_element(el):
    return PACK_OF.get(el)

PACK_OF = {}
RAW_MESH = {}
for p in man['packs']:
    if p['pack'].endswith('-lod1'):
        continue
    raw = os.path.join(OUT, p['pack'] + '-raw.glb')
    if not os.path.exists(raw):
        print('missing raw', raw); continue
    sc = trimesh.load(raw)
    for node, geom in sc.geometry.items():
        PACK_OF[node] = p['pack']
        RAW_MESH[node] = geom

def load_src(el):
    m = trimesh.load(os.path.join(ISA, el + '.obj'), force='mesh', process=False)
    v = np.asarray(m.vertices, dtype=np.float64)
    nv = np.empty_like(v)
    nv[:, 0] = -v[:, 0]; nv[:, 1] = v[:, 2]; nv[:, 2] = -v[:, 1]
    nv /= 1000.0
    f = np.asarray(m.faces)[:, ::-1].copy()
    return trimesh.Trimesh(nv, f, process=False)

def dev_stats(src, out, n=600):
    from scipy.spatial import cKDTree
    pts, _ = trimesh.sample.sample_surface(src, n)
    ref, _ = trimesh.sample.sample_surface(out, max(4000, n * 6))
    tree = cKDTree(ref)
    dist, _ = tree.query(pts)
    d = dist * 1000.0  # mm (point-sample approximation of surface distance)
    return float(np.mean(d)), float(np.percentile(d, 95)), float(np.max(d))

results = []
for cls, pat in CLASSES.items():
    rx = re.compile(pat, re.I)
    cands = [el for el, e in E.items() if rx.search(e['en']) and el in RAW_MESH]
    # deterministic sample: sort by element id, take up to 40 spread
    cands.sort()
    if len(cands) > 40:
        step = len(cands) / 40
        cands = [cands[int(i * step)] for i in range(40)]
    for el in cands:
        e = E[el]
        src = load_src(el)
        out = RAW_MESH[el]
        raw_tris = len(src.faces); out_tris = len(out.faces)
        diag = float(np.linalg.norm(src.bounds[1] - src.bounds[0]) * 1000)
        if raw_tris == out_tris:
            mean = p95 = mx = 0.0
        else:
            mean, p95, mx = dev_stats(src, out)
        # flag: absolute + relative thresholds (landmarks are small features)
        flag = (mx > 3.0) or (p95 > 1.2) or (diag < 60 and mx > 1.5) or (diag < 30 and p95 > 0.6)
        results.append({'class': cls, 'el': el, 'en': e['en'], 'system': e['system'], 'pack': PACK_OF.get(el),
                        'raw_tris': int(raw_tris), 'out_tris': int(out_tris), 'diag_mm': round(diag, 1),
                        'mean_mm': round(mean, 3), 'p95_mm': round(p95, 3), 'max_mm': round(mx, 3), 'flag': bool(flag)})
        print(cls, el, e['en'][:44], f"raw={raw_tris} out={out_tris} diag={diag:.0f} mean={mean:.2f} p95={p95:.2f} max={mx:.2f}", 'FLAG' if flag else '')

# complex bones (foramina/articular surfaces live on these): skeleton elements with >4000 raw tris
for el, e in E.items():
    if e['system'] == 'skeleton' and el in RAW_MESH:
        src = load_src(el)
        if len(src.faces) > 4000:
            out = RAW_MESH[el]
            diag = float(np.linalg.norm(src.bounds[1] - src.bounds[0]) * 1000)
            mean, p95, mx = (0.0, 0.0, 0.0) if len(src.faces) == len(out.faces) else dev_stats(src, out)
            flag = (mx > 3.0) or (p95 > 1.2) or (diag < 60 and mx > 1.5)
            results.append({'class': 'complex_bones', 'el': el, 'en': e['en'], 'system': 'skeleton', 'pack': PACK_OF.get(el),
                            'raw_tris': int(len(src.faces)), 'out_tris': int(len(out.faces)), 'diag_mm': round(diag, 1),
                            'mean_mm': round(mean, 3), 'p95_mm': round(p95, 3), 'max_mm': round(mx, 3), 'flag': bool(flag)})
            print('complex_bones', el, e['en'][:44], len(src.faces), '->', len(out.faces), f'diag={diag:.0f} p95={p95:.2f} max={mx:.2f}', 'FLAG' if flag else '')

json.dump(results, open(os.path.join(BASE, 'geom-qa-r2.json'), 'w'), ensure_ascii=False)
import collections
for cls in CLASSES:
    r = [x for x in results if x['class'] == cls]
    fl = [x for x in r if x['flag']]
    print(cls, 'sampled', len(r), 'flagged', len(fl), 'packs', collections.Counter(x['pack'] for x in fl))
print('total flagged', sum(1 for x in results if x['flag']), '/', len(results))
