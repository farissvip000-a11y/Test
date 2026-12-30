/* P1 cycle 5 — elbow model anatomical review (not counts only).
   Checks the .55/.59 elbow sets against the structures that
   anatomically cross/act at the elbow, using only repo sources:
   atlas names, HBD movement map, tendon-glide paths, OI data. */
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const J = (f) => JSON.parse(readFileSync(root + f, 'utf8'));
const names = J('anatomy/names.json'), mm = J('anatomy/hbd/muscle-movements.json');
const tendon = J('anatomy/msk/tendon-glide-paths.json');
const ver = J('anatomy/msk/elbow-verification-59.json');
const oi = readFileSync(root + 'apex-muscle-oi-data.js', 'utf8');

/* Muscles crossing the elbow (origin above, insertion below) or
   acting directly on it — standard anatomy, each verified present
   in repo sources below; absence from a source is reported, not filled. */
const ELBOW_MUSCLES = [
  ['Biceps brachii', 'flexion + supination'],
  ['Brachialis', 'flexion (all positions)'],
  ['Brachioradialis', 'flexion, mid-prone'],
  ['Triceps brachii', 'extension (long/lateral/medial heads)'],
  ['Anconeus', 'extension assist, joint stabiliser'],
  ['Pronator teres', 'pronation + weak flexion'],
  ['Flexor carpi radialis', 'common flexor origin (medial epicondyle)'],
  ['Flexor carpi ulnaris', 'common flexor origin'],
  ['Palmaris longus', 'common flexor origin'],
  ['Flexor digitorum superficialis', 'common flexor origin'],
  ['Extensor carpi radialis longus', 'lateral supracondylar ridge'],
  ['Extensor carpi radialis brevis', 'common extensor origin (lateral epicondyle)'],
  ['Extensor digitorum', 'common extensor origin'],
  ['Extensor carpi ulnaris', 'common extensor origin'],
  ['Supinator', 'supination, deep branch of radial nerve through it'],
];
const crossed = new Set(tendon.paths
  .filter((p) => (p.crossedJoints || []).some((j) => /forearm|elbow/i.test(JSON.stringify(j))))
  .map((p) => p.id));
const rows = ELBOW_MUSCLES.map(([name, role]) => {
  const atlas = Object.entries(names).filter(([, m]) =>
    m.system === 'muscles' && m.en.toLowerCase().includes(name.toLowerCase()));
  const slug = name.toLowerCase().replace(/ /g, '_');
  const inTendon = tendon.paths.filter((p) => p.id.startsWith(slug)).map((p) => p.id);
  return { name, role, atlasEntries: atlas.length,
    hbdMovements: (mm.muscles[name] || []).length,
    hbdSplitParts: name === 'Triceps brachii' ? ['Triceps, long head', 'Triceps, short heads']
      .map((p) => p + ':' + (mm.muscles[p] || []).length) : undefined,
    oi: oi.includes('"' + name.toLowerCase() + '"'),
    tendonPaths: inTendon,
    tendonCrossedElbow: inTendon.filter((id) => crossed.has(id)) };
});
const verdicts = (list) => list.reduce((a, e) => (a[e.verdict] = (a[e.verdict] || 0) + 1, a), {});
console.log(JSON.stringify({
  elbowMuscles: rows,
  crossedInTendonPaths: [...crossed],
  nerves: { total: ver.nerves.length, verdicts: verdicts(ver.nerves),
    names: ver.nerves.map((n) => n.nameEn) },
  vessels: { claimed: ver.vessels.length, verdicts: verdicts(ver.vessels),
    rejected: ver.vessels.filter((v) => /rejected/.test(v.verdict)).map((v) => v.nameEn),
    lymphNodesNotVessels: ver.vessels.filter((v) => /lymph/.test(v.verdict)).map((v) => v.nameEn) },
  anatomicalGaps: [
    'Tendon-glide crossed set = biceps long head + brachialis + triceps heads only (5/side): brachioradialis, pronator teres, anconeus, common flexor/extensor groups and supinator cross the elbow anatomically but their anchor chains do not register forearm/elbow crossing — anchor-method incompleteness, documented in elbow-integrated.json gaps.',
    'Biceps short head crosses the elbow but registers upper_arm only in tendon paths.',
    'Nerve/vessel proximity is centroid/bbox-derived around the LEFT elbow point only; right elbow has no equivalent set.',
    'Capsule/ligaments (ulnar/radial collateral, annular, quadrate) are listed in elbow-integrated.json tissues but have no mesh-level penetration proof; skin has no rig geometry.',
    'Range -8..150deg with comfortable 0..140: hyperextension -8 is a rig limit, not a claim about Fariss or a textbook norm.',
  ],
}, null, 1));
