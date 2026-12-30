// Stage .55 — integrated elbow, derived-labelled.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const r = JSON.parse(readFileSync(root + 'anatomy/msk/elbow-integrated.json', 'utf8'));
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(r.derived === true, 'derived labelled');
ok(r.crossedMuscles.length === 10, '10 crossed (5/side)');
ok(r.nervesNear === 15, '15 nerves near left elbow');
ok(r.vesselsNear >= 20, 'vessels near: ' + r.vesselsNear);
ok(r.tissues.bones.length === 3 && r.tissues.ligaments.length === 5 &&
   r.tissues.skin.length === 3 && r.tissues.tendons.length === 3, 'all tissues listed');
ok(r.phases.length === 3, 'before/during/after');
ok(r.gaps.length >= 3, 'honest gaps');
console.log(`stage55 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
