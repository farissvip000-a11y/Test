// Stage .55 — integrated elbow report (derived, labelled).
// Bones/muscles/tendons/nerves/vessels/skin around the elbow from
// existing bindings; capsule gaps are broadphase estimates, NOT
// mesh penetration measurements. Honest gaps are reported.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const J = f => JSON.parse(readFileSync(root + 'anatomy/msk/' + f, 'utf8'));
const tendon = J('tendon-glide-paths.json');
const paths = tendon.paths || tendon.entries || tendon.items || [];
const elbow = [0.210, 1.049, 0.065]; // left forearm joint, rig frame
const near = (c, r = 0.15) => c && Math.hypot(c[0]-elbow[0], c[1]-elbow[1], c[2]-elbow[2]) < r;
function collect(file, key) {
  const d = J(file); const arr = d[key] || d.bindings || d.entries || [];
  return arr.filter(e => near(e.centroidM || e.centroid || e.center));
}
const nerves = collect('nerve-bindings.json', 'bindings');
const vessels = collect('vessel-bindings.json', 'bindings');
const crossed = paths.filter(p => (p.crossedJoints || []).some(j =>
  /forearm|elbow/i.test(JSON.stringify(j))));
const report = {
  kind: 'apex-elbow-integrated', derived: true,
  note: 'Capsule/binding estimates labelled derived; mesh-level penetration not claimed.',
  elbowJoint: { id: 'forearm_l', position: elbow, rangeDeg: [-8, 150], comfortable: [0, 140] },
  phases: ['before 0deg', 'during 70deg', 'after 140deg'],
  crossedMuscles: crossed.map(p => p.muscle || p.name || p.id),
  nervesNear: nerves.length, vesselsNear: vessels.length,
  tissues: {
    bones: ['humerus', 'radius', 'ulna'],
    tendons: ['common flexor tendon (HBD)', 'common extensor tendon (HBD)', 'biceps/triceps patches (HBD)'],
    ligaments: ['articular capsule', 'ulnar collateral', 'radial collateral', 'annular', 'quadrate'],
    skin: ['anterior region of elbow', 'posterior region of elbow', 'cubital fossa'],
  },
  gaps: [
    'rig has no arm skin geometry; skin from atlas/HBD only',
    'capsule overlap is broadphase, not penetration proof',
    'brachioradialis/pronator/anconeus crossing not in tendon paths (anchor method)',
  ],
};
writeFileSync(root + 'anatomy/msk/elbow-integrated.json', JSON.stringify(report, null, 1));
console.log(JSON.stringify({ crossed: report.crossedMuscles.length,
  nerves: nerves.length, vessels: vessels.length }, null, 1));
