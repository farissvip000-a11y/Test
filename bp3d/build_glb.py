#!/usr/bin/env python3
"""BodyParts3D OBJ -> per-system GLB (trimesh + fast_simplification), budgets per deputy plan.
Outputs raw GLBs to bp3d/out/, then gltfpack via build_all.sh. Node name = element id (FJ####).
Coordinate map: BP3D (x=left+, y=anterior-, z=up, mm) -> glTF (-x, z, -y)/1000 with reversed winding.
"""
import json, os, sys, collections, hashlib
import numpy as np
import trimesh
import fast_simplification

BASE = os.path.dirname(os.path.abspath(__file__))
ISA = os.path.join(BASE, 'isa_BP3D_4.0_obj_99')
OUT = os.path.join(BASE, 'out'); os.makedirs(OUT, exist_ok=True)
d = json.load(open(os.path.join(BASE, 'classified.json')))
C, E = d['concepts'], d['elements']

BUDGETS = {  # LOD0 triangle targets (deputy plan ranges; round 2 reallocates toward landmark-dense packs)
    'skeleton': 398000, 'muscles': 450000, 'joints': 160000, 'cardiovascular': 275000,
    'nervous': 250000, 'digestive': 170000, 'respiratory': 160000, 'urinary': 60000,
    'lymphatic': 30000, 'sensory': 100000, 'endocrine': 60000, 'skin': 60000,
}
BASE_COLOR = {
    'skeleton': (0.93, 0.89, 0.80), 'muscles': (0.72, 0.22, 0.20), 'joints': (0.85, 0.78, 0.55),
    'nervous': (0.95, 0.80, 0.25), 'digestive': (0.80, 0.45, 0.30), 'respiratory': (0.85, 0.55, 0.55),
    'urinary': (0.55, 0.30, 0.35), 'lymphatic': (0.45, 0.70, 0.45), 'sensory': (0.60, 0.70, 0.85),
    'endocrine': (0.70, 0.50, 0.75), 'skin': (0.85, 0.65, 0.55),
}
def elem_color(sysk, en, idx):
    lo = en.lower()
    if sysk == 'cardiovascular':
        if 'vein' in lo or 'venous' in lo or 'vena' in lo or 'sinus' in lo: base = (0.25, 0.35, 0.75)
        elif 'heart' in lo or 'atrium' in lo or 'ventricle' in lo or 'myocardium' in lo or 'pericardium' in lo: base = (0.75, 0.30, 0.35)
        else: base = (0.80, 0.20, 0.18)
    else:
        base = BASE_COLOR.get(sysk, (0.7, 0.7, 0.7))
    v = 0.92 + 0.13 * ((idx * 37) % 10) / 9.0  # deterministic per-part tint variation
    return tuple(min(1.0, c * v) for c in base)

def load_mesh(el):
    m = trimesh.load(os.path.join(ISA, el + '.obj'), force='mesh', process=False)
    v = np.asarray(m.vertices, dtype=np.float64)
    nv = np.empty_like(v)
    nv[:, 0] = -v[:, 0]; nv[:, 1] = v[:, 2]; nv[:, 2] = -v[:, 1]
    nv /= 1000.0
    f = np.asarray(m.faces)[:, ::-1].copy()  # reverse winding after mirrored axis map
    return nv, f

def decimate(v, f, target):
    if len(f) <= target or len(f) < 120:
        return v, f
    try:
        nv, nf = v, f
        for _ in range(3):
            nv, nf = fast_simplification.simplify(nv.astype(np.float64), nf.astype(np.int64), target_count=int(target))
            if len(nf) == 0 or len(nf) <= target * 1.15: break
        if len(nf) == 0: return v, f
        return nv, nf
    except Exception as ex:
        print('  decimate fail', ex); return v, f

def deviation(v0, f0, v1, f1, n=800):
    """sampled symmetric-ish deviation: distance from original surface points to simplified mesh"""
    try:
        m0 = trimesh.Trimesh(v0, f0, process=False); m1 = trimesh.Trimesh(v1, f1, process=False)
        pts, _ = trimesh.sample.sample_surface(m0, n)
        _, dist, _ = trimesh.proximity.closest_point(m1, pts)
        return float(np.mean(dist) * 1000), float(np.max(dist) * 1000)  # mm
    except Exception:
        return None, None

# muscle region + skeleton subgroup assignment
def muscle_region(en, cy):
    lo = en.lower()
    leg = ['femoris','glute','iliopsoas','psoas','iliacus','sartorius','gracilis','adductor','pectineus','semitendinosus','semimembranosus','quadriceps','vastus','gastrocnemius','soleus','plantaris','plantar','popliteus','tibialis','peroneus','fibular','hallucis','of foot','foot','thigh','knee','ankle','patellar','calcane','piriformis','obturator','gemellus','tensor fasciae','biceps femoris','digitorum longus','digitorum brevis']
    head = ['masseter','temporalis','pterygoid','orbicularis','frontalis','occipitalis','zygomaticus','buccinator','platysma','sternocleidomastoid','scalen','digastric','mylohyoid','geniohyoid','stylohyoid','omohyoid','sternohyoid','thyrohyoid','sternothyroid','hyoid','capitis','colli','splenius','levator scapulae','levator anguli','levator labii','levator veli','palpebrae','depressor','mentalis','risorius','auricular','epicrani','ciliary','rectus of eye','oblique of eye','glossus','lingual','pharyng','laryng','palat','arytenoid','crico','epiglott','vocalis','constrictor','stylo','genio','mylo','nasalis','procerus','corrugator','supercilii','anguli oris','labii','suboccipital','tongue','veli','uvulae','tendinous ring']
    trunk = ['trapezius','pectoralis','latissimus','rhomboid','serratus','subclavius','diaphragm','intercostal','transversus','abdominis','abdominal','thoracolumbar','linea alba','pyramidalis','lumborum','thoracis','intertransversarii','rotatores','costarum','levator ani','coccygeus','sphincter','inguinal','perineal','erector','multifidus','interspinales','iliocostalis','longissimus','spinalis','semispinalis','levatores']
    arm = ['brachii','brachialis','brachioradialis','bicipit','triceps brachii','deltoid','anconeus','coracobrachialis','forearm','carpi','carpal','metacarpal','indicis','pronator','supinator','palmaris','palmar','opponens','thenar','hypothenar','hand','wrist','elbow','shoulder','supraspinatus','infraspinatus','teres','subscapularis','pollicis','digitorum superficialis','digitorum profundus','extensor digitorum']
    if 'pollicis' in lo: return 'arm'
    for kw in leg:
        if kw in lo: return 'leg'
    for kw in head:
        if kw in lo: return 'head'
    for kw in trunk:
        if kw in lo: return 'trunk'
    for kw in arm:
        if kw in lo: return 'arm'
    if 'interossei' in lo or 'lumbrical' in lo or 'flexor' in lo or 'extensor' in lo:
        return 'leg' if cy < 0.45 else 'arm'
    if cy > 1.42: return 'head'
    if cy < 0.85: return 'leg'
    return 'trunk'

def skeleton_group(en):
    lo = en.lower()
    skull = ['skull','cranium','frontal bone','parietal bone','temporal bone','occipital bone','sphenoid','ethmoid','maxilla','mandible','zygomatic','nasal bone','lacrimal','palatine','vomer','hyoid','malleus','incus','stapes','tooth','teeth','incisor','canine','premolar','molar','concha','turbinate']
    spine = ['vertebra','sacrum','coccyx','atlas','axis','disc']
    upper = ['humerus','radius','ulna','scapula','clavicle','carpal','metacarpal','phalanx of hand','scaphoid','lunate','triquetrum','pisiform','trapezium','trapezoid','capitate','hamate','sesamoid of hand']
    lower = ['femur','tibia','fibula','patella','tarsal','metatarsal','talus','calcaneus','navicular','cuboid','cuneiform','phalanx of foot','hip bone','ilium','ischium','pubis','pelvic','acetabulum']
    thorax = ['rib','sternum','costal cartilage','manubrium','xiphoid']
    for kw in skull:
        if kw in lo: return 'skull'
    for kw in spine:
        if kw in lo: return 'spine'
    for kw in thorax:
        if kw in lo: return 'thorax'
    for kw in upper:
        if kw in lo: return 'upper'
    for kw in lower:
        if kw in lo: return 'lower'
    return 'lower'

def build_pack(pack_id, sysk, elems, budget, lod_factor=1.0):
    meshes = {}
    raw = {}
    total = 0
    for el in elems:
        v, f = load_mesh(el)
        raw[el] = (v, f); total += len(f)
    eff_budget = int(budget * lod_factor)
    devs = []
    # round-2 allocation: sqrt-weighted shares protect small landmark elements (vessels/nerves/foramina)
    shares = {}
    if total > eff_budget:
        import re as _re
        _lm = _re.compile(r'ethmoid|sphenoid|temporal bone|occipital|frontal bone|maxilla|mandible|sacrum|scapula|division|bifurcation|junction|foramen|canal|condyle|trochlea|acetabulum|glenoid|meatus|fissure', _re.I)
        weights = {el: max(1.0, len(raw[el][1]) ** 0.5) * (2.2 if _lm.search(E[el]['en']) else 1.0) for el in elems}
        remaining = eff_budget
        pending = set(elems)
        for _ in range(6):
            wsum = sum(weights[el] for el in pending) or 1.0
            capped = []
            for el in list(pending):
                n = len(raw[el][1])
                sh = int(remaining * weights[el] / wsum)
                floor = min(n, 150 if lod_factor >= 1.0 else 50)
                if n < (250 if lod_factor >= 1.0 else 120):
                    sh = n  # tiny elements keep full detail
                sh = max(floor, min(n, sh))
                shares[el] = sh
                if sh >= n:
                    capped.append(el)
            for el in capped:
                pending.discard(el); remaining -= shares[el]
            if not pending or remaining <= 0:
                break
            # rescale pending to remaining budget
            wsum = sum(weights[el] for el in pending) or 1.0
            for el in pending:
                n = len(raw[el][1])
                shares[el] = max(min(n, 150 if lod_factor >= 1.0 else 50), min(n, int(remaining * weights[el] / wsum)))
            break
    scene = trimesh.Scene()
    tris_out = 0
    for i, el in enumerate(elems):
        v, f = raw[el]
        if total > eff_budget:
            share = shares.get(el, len(f))
            nv, nf = decimate(v, f, share)
            if len(nf) < len(f) and len(f) > 2000 and len(devs) < 12:
                dm, dx = deviation(v, f, nv, nf)
                if dm is not None: devs.append((dm, dx))
            v, f = nv, nf
        m = trimesh.Trimesh(vertices=v, faces=f, process=False)
        col = elem_color(sysk, E[el]['en'], i)
        m.visual.vertex_colors = np.tile(np.array([col[0]*255, col[1]*255, col[2]*255, 255], dtype=np.uint8), (len(v), 1))
        scene.add_geometry(m, node_name=el, geom_name=el)
        tris_out += len(f)
    path = os.path.join(OUT, pack_id + '-raw.glb')
    scene.export(path)
    dev = None
    if devs:
        dev = {'mean_mm': round(float(np.mean([x[0] for x in devs])), 3), 'max_mm': round(float(np.max([x[1] for x in devs])), 3), 'sampled': len(devs)}
    print(f'{pack_id}: elems={len(elems)} raw={total} out={tris_out} budget={eff_budget} dev={dev} -> {os.path.getsize(path)//1024}KB')
    return {'pack': pack_id, 'system': sysk, 'elements': elems, 'raw_tris': int(total), 'tris': int(tris_out), 'deviation': dev, 'raw_file': path}

def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    by_sys = collections.defaultdict(list)
    for el, e in E.items():
        if e['system'].startswith('excluded') or e['system'] == 'other': continue
        by_sys[e['system']].append(el)
    packs = []
    # muscles split
    if not only or only == 'muscles':
        regs = collections.defaultdict(list)
        for el in by_sys['muscles']:
            v, f = load_mesh(el); cy = float(v[:, 1].mean())
            regs[muscle_region(E[el]['en'], cy)].append(el)
        bshare = {'head': 0.18, 'arm': 0.24, 'leg': 0.36, 'trunk': 0.22}
        for r in ['head', 'arm', 'leg', 'trunk']:
            packs.append(build_pack(f'muscles-{r}', 'muscles', sorted(regs[r]), int(BUDGETS['muscles'] * bshare[r])))
            packs.append(build_pack(f'muscles-{r}-lod1', 'muscles', sorted(regs[r]), int(BUDGETS['muscles'] * bshare[r]), 0.38))
        print('muscle regions', {r: len(v) for r, v in regs.items()})
    # skeleton split
    if not only or only == 'skeleton':
        grps = collections.defaultdict(list)
        for el in by_sys['skeleton']:
            grps[skeleton_group(E[el]['en'])].append(el)
        bshare = {'skull': 0.36, 'spine': 0.20, 'thorax': 0.10, 'upper': 0.16, 'lower': 0.18}
        for g in ['skull', 'spine', 'thorax', 'upper', 'lower']:
            packs.append(build_pack(f'skeleton-{g}', 'skeleton', sorted(grps[g]), int(BUDGETS['skeleton'] * bshare[g])))
            packs.append(build_pack(f'skeleton-{g}-lod1', 'skeleton', sorted(grps[g]), int(BUDGETS['skeleton'] * bshare[g]), 0.38))
        print('skeleton groups', {g: len(v) for g, v in grps.items()})
    # cardio split: heart vs vessels
    if not only or only == 'cardiovascular':
        heart = [el for el in by_sys['cardiovascular'] if any(k in E[el]['en'].lower() for k in ['heart','atrium','ventricle','myocardium','pericardium','endocardium','papillary','chordae','valve'])]
        vess = [el for el in by_sys['cardiovascular'] if el not in set(heart)]
        packs.append(build_pack('cardio-heart', 'cardiovascular', sorted(heart), 66000))
        packs.append(build_pack('cardio-heart-lod1', 'cardiovascular', sorted(heart), 66000, 0.38))
        packs.append(build_pack('cardio-vessels', 'cardiovascular', sorted(vess), 196000))
        packs.append(build_pack('cardio-vessels-lod1', 'cardiovascular', sorted(vess), 196000, 0.38))
        print('cardio heart', len(heart), 'vessels', len(vess))
    for sysk in ['joints', 'nervous', 'digestive', 'respiratory', 'urinary', 'lymphatic', 'sensory', 'endocrine', 'skin']:
        if only and only != sysk: continue
        packs.append(build_pack(sysk, sysk, sorted(by_sys[sysk]), BUDGETS[sysk]))
        packs.append(build_pack(sysk + '-lod1', sysk, sorted(by_sys[sysk]), BUDGETS[sysk], 0.38))
    json.dump(packs, open(os.path.join(BASE, 'packs.json'), 'w'))
    print('packs written', len(packs))

if __name__ == '__main__':
    main()
