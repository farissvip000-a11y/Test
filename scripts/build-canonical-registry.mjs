// build-canonical-registry.mjs — P0 (ChatGPT master directive 2026-12-29):
// one coordinate frame + one canonical ID space across the Z-Anatomy atlas
// (3,398 structures), the human-muscle-rig movement core (328 structures,
// 118 joints) and the measured binding files in anatomy/msk/.
// Deterministic: same inputs -> same registry. Nothing is invented:
// unmatched rig muscles are listed with a reason, never force-matched.
// Usage: node scripts/build-canonical-registry.mjs [root]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const names = read('anatomy/names.json');            // atlas id -> {en, ar, side, system, ...}
const rig = read('anatomy/msk/human-muscle-rig.json');
const muscleMap = read('anatomy/msk/muscle-bone-node-map.json');
const attachments = read('anatomy/msk/attachment-constraints.json');
const tendon = read('anatomy/msk/tendon-glide-paths.json');
const soft = read('anatomy/msk/soft-tissue-collision-bindings.json');
const vessels = read('anatomy/msk/vessel-bindings.json');
const nerves = read('anatomy/msk/nerve-bindings.json');
const organs = read('anatomy/msk/organ-bindings.json');

// ---- canonical coordinate frame -------------------------------------------
// All binding files already live in the rig bind-pose frame; atlas geometry
// was transformed into it with rig = (-x, y, z) (verified on femur/humerus/
// tibia/sacrum landmarks vs rig joints, no scale factor — see the
// transformFromZAnatomy field in vessel/nerve/organ bindings).
const frame = {
  name: 'apex-canonical-rig-bind',
  units: 'metres',
  axes: { up: '+Y', front: '+Z', left: '+X' },
  origin: 'rig root joint (ground level, midline); pelvis joint at y=0.855019',
  transforms: {
    'human-muscle-rig': 'identity (native frame)',
    'z-anatomy-atlas': 'canonical = (-x, y, z), no scale; verified on bone landmarks vs rig joints',
  },
  honesty: 'Bind-pose frame. Derived geometric endpoints/weights stay labelled derived in their source files; this registry unifies identity and frame, it does not upgrade estimates into measurements.',
};

// ---- muscle name matching (rig -> atlas), deterministic rules only -------
const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\bmuscles?$/, '').trim();
const ALIAS = {
  'deltoid front part': 'clavicular part of deltoid',
  'deltoid middle part': 'acromial part of deltoid',
  'deltoid rear part': 'scapular spinal part of deltoid',
  'external oblique': 'external abdominal oblique',
  'internal oblique': 'internal abdominal oblique',
  'trapezius upper part': 'descending part of trapezius',
  'trapezius middle part': 'transverse part of trapezius',
  'trapezius lower part': 'ascending part of trapezius',
  'lumbricals of the hand': 'lumbrical muscles of hand',
  'lumbricals of the foot': 'lumbrical muscles of foot',
};
// Rig aggregates that are groups of atlas muscles (one-to-many, anatomical).
const GROUP_MEMBERS = {
  rhomboids: ['rhomboid major', 'rhomboid minor'],
  splenius: ['splenius capitis', 'splenius colli'],
  scalenes: ['scalenus anterior', 'scalenus medius', 'scalenus posterior'],
  'scalene': ['scalenus anterior', 'scalenus medius', 'scalenus posterior'],
  'intercostal': ['external intercostal', 'internal intercostal', 'innermost intercostal'],
  'deep spinal muscles multifidus group': ['multifidus colli', 'multifidus thoracis', 'multifidus lumborum'],
};
function variants(s) {
  const n = norm(s); const out = new Set([n]);
  if (ALIAS[n]) out.add(ALIAS[n]);
  let m = n.match(/^(long|short|medial|lateral|oblique|transverse|superficial|deep|humeral|ulnar|radial|humero ulnar) head of (.+)$/);
  if (m) { out.add(`${m[2]} ${m[1]} head`); out.add(m[2]); }
  m = n.match(/^(.+?) (long|short|medial|lateral|clavicular|sternocostal) (head|part)$/);
  if (m) { out.add(`${m[2]} head of ${m[1]}`); out.add(`${m[2]} part of ${m[1]}`); out.add(m[1]); }
  m = n.match(/^(.+?) part of (.+)$/);
  if (m) out.add(`${m[2]} ${m[1]} part`);
  return out;
}
const atlasMuscleIdx = new Map();
for (const [id, v] of Object.entries(names)) {
  if (v.system !== 'muscles') continue;
  for (const varnt of variants(v.en)) {
    const k = varnt + '|' + v.side;
    if (!atlasMuscleIdx.has(k)) atlasMuscleIdx.set(k, []);
    atlasMuscleIdx.get(k).push(id);
  }
}
function matchMuscle(m) {
  const found = new Set();
  for (const varnt of variants(m.nameEn)) {
    for (const id of atlasMuscleIdx.get(varnt + '|' + m.side) || []) found.add(id);
  }
  if (found.size) return { atlasIds: [...found].sort(), match: found.size > 1 ? 'one-to-many' : 'name+side' };
  const members = GROUP_MEMBERS[norm(m.nameEn)];
  if (members) {
    const ids = new Set();
    for (const mem of members) for (const id of atlasMuscleIdx.get(mem + '|' + m.side) || []) ids.add(id);
    if (ids.size) return { atlasIds: [...ids].sort(), match: 'group-members' };
  }
  return { atlasIds: [], match: 'unmatched' };
}

// ---- entities --------------------------------------------------------------
const attachById = new Map(attachments.constraints.map((c) => [c.id, c]));
const tendonById = new Map(tendon.paths.map((p) => [p.id, p]));
const entities = [];
const unmatched = [];

for (const j of rig.joints) {
  entities.push({
    canonicalId: 'apex:joint:' + j.name, kind: 'joint', rigJoint: j.name,
    parent: j.parent ? 'apex:joint:' + j.parent : null,
    positionM: j.position, dof: Object.keys(j.dof || {}),
  });
}
let muscleMatched = 0;
for (const m of muscleMap.muscles) {
  const { atlasIds, match } = matchMuscle(m);
  if (atlasIds.length) muscleMatched++;
  else unmatched.push({ rigId: m.id, nameEn: m.nameEn, side: m.side, reason: 'rig aggregate/group or name absent from atlas muscles; no forced match' });
  const att = attachById.get(m.id); const ten = tendonById.get(m.id);
  entities.push({
    canonicalId: 'apex:muscle:' + m.id, kind: 'muscle', rigId: m.id,
    nameEn: m.nameEn, side: m.side, group: m.group, atlasIds, match,
    originAnchorJoint: att ? 'apex:joint:' + att.origin.anchorJoint : null,
    insertionAnchorJoint: att ? 'apex:joint:' + att.insertion.anchorJoint : null,
    crossedJoints: ten ? ten.crossedJoints.map((j) => 'apex:joint:' + j) : [],
    skinNodes: (m.skinNodes || []).map((n) => ({ joint: 'apex:joint:' + n.joint, weightShare: n.weightShare })),
  });
}
for (const id of muscleMap.excludedNoGeometryInGLB || []) {
  entities.push({ canonicalId: 'apex:muscle:' + id, kind: 'muscle', rigId: id, atlasIds: [], match: 'no-geometry-in-glb', honesty: 'named in rig metadata, no geometry in the GLB; no data invented' });
}
const softIds = new Set(soft.bindings.map((b) => b.id));
for (const [kind, file] of [['vessel', vessels], ['nerve', nerves], ['organ', organs]]) {
  for (const b of file.bindings) {
    entities.push({
      canonicalId: 'apex:structure:' + b.id, kind, atlasId: b.id,
      nameEn: b.en, side: b.side, system: b.system, pack: b.pack,
      nearestJoints: (b.nearestJoints || []).map((n) => ({ joint: 'apex:joint:' + n.joint, distanceM: n.distanceM })),
      nearestSegment: b.nearestSegment || null,
      derivedSkinWeights: b.derivedSkinWeights || null,
    });
  }
}

const registry = {
  kind: 'apex-canonical-registry',
  version: 'p0-2026-12-29',
  generated: '2026-12-29',
  frame,
  sources: {
    atlas: 'anatomy/names.json (Z-Anatomy CC BY-SA 4.0, derived from BodyParts3D © DBCLS)',
    rig: 'anatomy/msk/human-muscle-rig.json + .glb (human-muscle-rig 1.2.0, CC BY 4.0)',
    bindings: 'anatomy/msk/*-bindings.json, muscle-bone-node-map.json, attachment-constraints.json, tendon-glide-paths.json, elongation-limits.json (measured/derived as labelled in each file)',
  },
  counts: {
    atlasStructures: Object.keys(names).length,
    rigStructures: rig.structures.length,
    rigJoints: rig.joints.length,
    musclesWithGeometry: muscleMap.muscles.length,
    musclesMatchedToAtlas: muscleMatched,
    musclesUnmatched: unmatched.length,
    musclesNoGeometry: (muscleMap.excludedNoGeometryInGLB || []).length,
    vessels: vessels.bindings.length,
    nerves: nerves.bindings.length,
    organs: organs.bindings.length,
    softTissueCapsules: soft.bindings.length,
    softTissueCoveredByMuscleMap: [...softIds].filter((id) => muscleMap.muscles.some((m) => m.id === id)).length,
    entities: entities.length,
  },
  unmatchedMuscles: unmatched,
  entities,
};

const out = join(root, 'anatomy/msk/canonical-registry.json');
writeFileSync(out, JSON.stringify(registry, null, 1) + '\n');
console.log('canonical-registry:', JSON.stringify(registry.counts));
console.log('unmatched muscles:', unmatched.map((u) => u.rigId).join(', '));
