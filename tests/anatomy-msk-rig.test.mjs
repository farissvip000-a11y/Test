import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('../apex-msk-rig.js');
const meta = JSON.parse(readFileSync(new URL('../anatomy/msk/human-muscle-rig.json', import.meta.url), 'utf8'));
let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.log('FAIL', name); } };

ok('328 structures', meta.structures.length === 328);
ok('118 joints', meta.joints.length === 118);
ok('male only', !JSON.stringify(meta).includes('female'));
ok('attribution CC BY', /Robin Neubauer/.test(meta.attribution) && /CC BY 4\.0/.test(meta.attribution));
const glb = new URL('../anatomy/msk/human-muscle-rig.male.meshopt.glb', import.meta.url);
ok('glb exists ~2MB', existsSync(glb) && statSync(glb).size > 1.5e6 && statSync(glb).size < 2.5e6);
ok('21 movements', api.MOVEMENTS.length === 21);
for (const m of api.MOVEMENTS) {
  for (const side of ['right', 'left']) {
    const s = api.solve(meta, api.expandAngles(m.angles, side));
    const bad = Object.values(s.local).filter(q => Math.abs(Math.hypot(...q) - 1) > 1e-6);
    ok(m.id + ' ' + side + ' unit quats', bad.length === 0);
    ok(m.id + ' ' + side + ' all joints posed', Object.keys(s.local).length === 118);
  }
}
/* impossible angle clamped to joint limit */
ok('elbow clamp 150', api.solve(meta, { forearm_r: { flexion: 999 } }).angles.forearm_r.flexion === 150);
ok('knee no hyperextension', api.solve(meta, { shin_r: { flexion: -90 } }).angles.shin_r.flexion === -5);
/* scapulohumeral rhythm: girdle+acromion turn with raised arm,
   close to upstream baked arms_overhead values */
const raised = api.solve(meta, { upper_arm_r: { abduction: 150 } });
const near = (q, ref, tol) => q.every((v, i) => Math.abs(v - ref[i]) < tol);
ok('girdle rhythm ~baked', near(raised.local.girdle_r, [-0.14857, -0.022157, -0.212284, 0.965594], 0.02));
ok('acromion rhythm ~baked', near(raised.local.acromion_r, [-0.210513, 0.219708, 0.051286, 0.9512], 0.02));
ok('clavicle follows (non-identity)', Math.abs(raised.local.clavicle_r[3]) < 0.999);
const rest = api.solve(meta, {});
ok('rest girdle identity', near(rest.local.girdle_r, [0, 0, 0, 1], 1e-9));
/* ease joints take a share */
const flex = api.solve(meta, { upper_arm_r: { flexion: 90 } });
ok('ease1 share', Math.abs(flex.local.upper_arm_ease1_r[3]) > Math.abs(flex.local.upper_arm_r[3]));
console.log(`anatomy-msk-rig ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
