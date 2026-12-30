// Stage .59 — verify elbow-verification-59.json against its actual sources.
// Recomputes stage .55 sets from source files; does not modify app code or publish.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const J = f => JSON.parse(readFileSync(root + f, 'utf8'));
const doc = J('anatomy/msk/elbow-verification-59.json');
const integrated = J('anatomy/msk/elbow-integrated.json');
const tendon = J('anatomy/msk/tendon-glide-paths.json');
const registry = J('anatomy/msk/canonical-registry.json');
const names = J('anatomy/names.json');
const mm = J('anatomy/hbd/muscle-movements.json');
const elbow = [0.210, 1.049, 0.065];
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
const dist = c => Math.hypot(c[0]-elbow[0], c[1]-elbow[1], c[2]-elbow[2]);

// Recompute .55 sets exactly as scripts/elbow-separation.mjs does.
const crossed = tendon.paths
  .filter(p => (p.crossedJoints || []).some(j => /forearm|elbow/i.test(JSON.stringify(j))))
  .map(p => p.id);
const nearIds = file => J('anatomy/msk/' + file).bindings
  .filter(e => dist(e.centroidM) < 0.15).map(e => e.id);
const nerveIds = nearIds('nerve-bindings.json');
const vesselIds = nearIds('vessel-bindings.json');

ok(doc.muscles.length === 10 && crossed.length === 10, '10 crossed muscles recomputed');
ok(doc.nerves.length === 15 && nerveIds.length === 15, '15 nerves recomputed');
ok(doc.vessels.length === 23 && vesselIds.length === 23, '23 claimed vessels recomputed');
ok(JSON.stringify(doc.muscles.map(m => m.id).sort()) === JSON.stringify([...crossed].sort()), 'muscle ids match source');
ok(JSON.stringify(doc.nerves.map(m => m.id).sort()) === JSON.stringify([...nerveIds].sort()), 'nerve ids match source');
ok(JSON.stringify(doc.vessels.map(m => m.id).sort()) === JSON.stringify([...vesselIds].sort()), 'vessel ids match source');
ok(JSON.stringify(integrated.crossedMuscles.sort()) === JSON.stringify([...crossed].sort()), '.55 integrated muscle list matches');
ok(integrated.nervesNear === 15 && integrated.vesselsNear === 23, '.55 counts 15/23');

const all = [...doc.muscles, ...doc.nerves, ...doc.vessels];
ok(all.length === 48, '48 elements documented');
ok(all.every(e => e.nameEn && e.source?.file && e.source?.recordId === e.id), 'every element: name + source file/record');
ok(all.every(e => e.recordProvenance === 'direct-record' && e.elbowClassification === 'derived'), 'direct record / derived classification on all');
ok(all.every(e => e.confidence && e.reasonAr), 'confidence + reason on all');
ok(doc.muscles.filter(m => m.side === 'left').length === 5 &&
   doc.muscles.filter(m => m.side === 'right').length === 5, 'muscles 5 left + 5 right');
ok(doc.nerves.every(n => n.side === 'left'), 'nerves all left (left elbow point)');

// Every nerve/vessel id must exist in registry + names (no invented elements).
const regIds = new Set(registry.entities.map(e => e.atlasId).filter(Boolean));
ok([...doc.nerves, ...doc.vessels].every(e => regIds.has(e.id) && names[e.id]), 'nerve/vessel ids in registry + names');
const rigIds = new Set(registry.entities.map(e => e.rigId).filter(Boolean));
ok(doc.muscles.every(m => rigIds.has(m.id)), 'muscle ids in registry');

// Known false positives / non-vessels must stay flagged, never silently counted as vessels.
const byId = Object.fromEntries(doc.vessels.map(v => [v.id, v]));
for (const id of ['ZA1285', 'ZA1286', 'ZA0301'])
  ok(byId[id]?.verdict === 'rejected-false-positive-not-elbow-vessel', id + ' flagged false positive');
for (const id of ['ZA1311', 'ZA1187'])
  ok(byId[id]?.verdict === 'near-left-elbow-but-not-vessel-lymph-node', id + ' flagged lymph node, not vessel');
const cardio = doc.vessels.filter(v => v.system === 'cardiovascular' &&
  v.verdict !== 'rejected-false-positive-not-elbow-vessel');
ok(cardio.length === 18, '18 actual cardiovascular entries among 23');

// Multi-action test: Biceps + deterministic top-10 from the map.
const t = doc.multiActionTest;
ok(t.biceps.muscle === 'Biceps brachii' && t.biceps.movementCount === 5, 'Biceps brachii: 5 movements');
ok(JSON.stringify(t.biceps.movements.map(m => m.id)) ===
   JSON.stringify(mm.muscles['Biceps brachii'].map(m => m.id)), 'Biceps movements match map');
const expected10 = Object.entries(mm.muscles)
  .filter(([k, v]) => k !== 'Biceps brachii' && v.length >= 2)
  .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
  .slice(0, 10).map(([k]) => k);
ok(t.selected10.length === 10 &&
   JSON.stringify(t.selected10.map(m => m.muscle)) === JSON.stringify(expected10),
   'selected 10 = top multi-action by count, alphabetical tie-break');
ok([t.biceps, ...t.selected10].every(m => m.movementCount >= 2 &&
   m.movements.length === m.movementCount && m.unresolvedMovementIds.length === 0 &&
   m.movements.every(x => x.sides && x.region && x.nameAr)),
   'each tested muscle: all movements resolved with sides/region/Arabic name');
ok([t.biceps, ...t.selected10].every(m =>
   JSON.stringify(m.movements.map(x => x.id)) === JSON.stringify(mm.muscles[m.muscle].map(x => x.id))),
   'tested movements verbatim from map');

const conf = list => list.reduce((a, e) => (a[e.confidence] = (a[e.confidence] || 0) + 1, a), {});
console.log(JSON.stringify({
  stage: '.59', pass, fail,
  counts: { muscles: doc.muscles.length, nerves: doc.nerves.length,
            vesselsClaimed: doc.vessels.length, total: all.length,
            cardiovascularAmongClaimed: cardio.length },
  confidence: { muscles: conf(doc.muscles), nerves: conf(doc.nerves), vessels: conf(doc.vessels) },
  bicepsMovements: t.biceps.movements.map(m => `${m.id}(${m.sides},effort=${m.effort})`),
  selected10: t.selected10.map(m => `${m.muscle}:${m.movementCount}`),
}, null, 1));
process.exit(fail ? 1 : 0);
