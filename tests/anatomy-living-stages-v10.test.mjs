import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const core = require('../apex-skeleton-core.js');
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const byId = id => core.MUSCLES.find(m => m.id === id);
const short = (skel, id) => core.muscleState(skel, byId(id)).shorteningPct;

ok('muscles >= 50', core.MUSCLES.length >= 50);
ok('validateMuscles clean', core.validateMuscles().length === 0);
ok('every muscle both ends on real bones', core.MUSCLES.every(m =>
  core.BONES.some(b => b[0] === m.origin.bone) && core.BONES.some(b => b[0] === m.insertion.bone)));
ok('no template generation marker', !/template/i.test(readFileSync(new URL('../apex-skeleton-core.js', import.meta.url), 'utf8').replace(/never template-generated|بدون قوالب/g, '')));

/* Prime mover shortens, antagonist lengthens — measured, not claimed. */
let s = new core.Skeleton(); s.setAngle('elbowR', 0, 140);
ok('biceps shortens in elbow flexion', short(s, 'biceps-brachiiR') > 20);
ok('brachialis shortens', short(s, 'brachialisR') > 5);
ok('triceps lengthens (antagonist)', short(s, 'triceps-brachiiR') < 0);
ok('hand moves forward in elbow flexion', s.pose().handR.end[2] > 0.2);
s = new core.Skeleton(); s.setAngle('kneeR', 0, 125);
ok('hamstrings shorten in knee flexion', short(s, 'biceps-femorisR') > 20);
ok('rectus femoris lengthens', short(s, 'rectus-femorisR') < 0);
ok('foot goes backward in knee flexion', s.pose().footR.end[2] < -0.2);
s = new core.Skeleton(); s.setAngle('shoulderR', 0, 150);
ok('deltoid shortens in abduction', short(s, 'deltoidR') > 5);
ok('clavicle+scapula coupled', s.angles.sternoclavicularR[0] > 0 && s.angles.scapulothoracicR[0] > 30);
s = new core.Skeleton(); s.setAngle('hipR', 0, 110);
ok('iliopsoas shortens in hip flexion', short(s, 'iliopsoasR') > 10);
ok('gluteus maximus lengthens', short(s, 'gluteus-maximusR') < 0);
s = new core.Skeleton(); s.setAngle('ankleR', 0, -45);
ok('gastrocnemius shortens in plantarflexion', short(s, 'gastrocnemiusR') > 0);
ok('tibialis anterior lengthens', short(s, 'tibialis-anteriorR') < 0);

/* Movement choice: multi-action muscle offers every action. */
ok('biceps offers 3 movements', core.actionsFor('biceps-brachiiR').length === 3);
ok('brachialis offers 1', core.actionsFor('brachialisR').length === 1);
ok('unknown muscle offers none', core.actionsFor('nope').length === 0);

/* Timing: phases ordered, duration from range, never one fixed time. */
const p1 = core.movementPlan('biceps-brachiiR', 0);
const p2 = core.movementPlan('trapeziusR', 1);
ok('plan phases ordered', p1.phases.map(p => p.id).join() === 'setup,stabilize,main,hold,eccentric,rest');
ok('duration scales with range', p1.total > p2.total + 2);
ok('sample starts at 0', core.samplePlan(p1, 0).angle === 0);
ok('sample reaches target in hold', Math.abs(core.samplePlan(p1, 0.8 + p1.phases[2].sec + 0.4).angle - 140) < 1);
ok('sample returns to 0 at end', Math.abs(core.samplePlan(p1, p1.total).angle) < 1);
ok('prime activation peaks in main', core.samplePlan(p1, 0.8 + p1.phases[2].sec / 2).activation.prime > 0.8);
ok('roles per muscle', p1.roles['biceps-brachiiR'] === 'prime' && p1.roles['brachialisR'] === 'synergist' && p1.roles['triceps-brachiiR'] === 'antagonist');
ok('target inside ROM', core.MUSCLES.every(m => m.actions.every((a, i) => {
  const plan = core.movementPlan(m.id, i); return plan && Math.abs(plan.target) <= 180;
})));
/* Thickness grows as muscle shortens (volume preserving). */
s = new core.Skeleton(); const t0 = core.muscleState(s, byId('biceps-brachiiR')).thickness;
s.setAngle('elbowR', 0, 140);
ok('belly thickens when shortened', core.muscleState(s, byId('biceps-brachiiR')).thickness > t0);
console.log(`living-stages ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
