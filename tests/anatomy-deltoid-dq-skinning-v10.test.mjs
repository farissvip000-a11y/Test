// Fariss video 2026-12-29: deltoid shoulder flexion tore the body apart,
// hand detached. Root cause: shader negated the plain translation tb when
// dot(qa,qb)<0; near 180deg flexion dot crosses 0, so some blended vertices
// flipped across the body while neighbours did not. Fix: true
// dual-quaternion skinning in shader + CPU (sign flips the whole DQ).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const E = req('../apex-motion-engine.js');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(!vt.includes('tb=-tb'), 'shader never negates plain translation');
ok(vt.includes('db=-db') && vt.includes('vec4 dq=mix(da,db,wb)'),
  'shader blends dual quaternions with whole-DQ sign alignment');
const sk = E.buildSkeleton([]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// DQ blend endpoints reproduce the rigid transforms exactly
const w180 = E.fk(E.poseForMove('shoulder-flex', 180, 1, sk));
const p = [0.24, 0.58, 0.05];
ok(dist(E.applyT(E.blendTransforms(w180.scapulaR, w180.upperArmR, 0), p),
        E.applyT(w180.scapulaR, p)) < 1e-9, 'DQ w=0 is scapula rigid');
ok(dist(E.applyT(E.blendTransforms(w180.scapulaR, w180.upperArmR, 1), p),
        E.applyT(w180.upperArmR, p)) < 1e-9, 'DQ w=1 is upperArm rigid');
// continuity across the weight range at 180deg: no tear between neighbours
for (const [mv, deg] of [['shoulder-flex', 180], ['shoulder-abd', 180],
                         ['shoulder-flex', 170], ['shoulder-ext', 60]]) {
  const w = E.fk(E.poseForMove(mv, deg, 1, sk));
  let prev = null, maxJump = 0;
  for (let i = 0; i <= 50; i++) {
    const pt = E.applyT(E.blendTransforms(w.thoracic, w.upperArmR, i / 50), p);
    if (prev) maxJump = Math.max(maxJump, dist(pt, prev));
    prev = pt;
  }
  ok(maxJump < 0.05, mv + ' ' + deg + ' blend continuous (max step ' +
     maxJump.toFixed(3) + '), no torn sheet');
  // blended vertex stays within the body envelope, never flung across
  const mid = E.applyT(E.blendTransforms(w.thoracic, w.upperArmR, 0.5), p);
  ok(Math.abs(mid[0]) < 0.6 && mid[1] > -0.2 && mid[1] < 1.1,
     mv + ' ' + deg + ' blended vertex inside body envelope');
}
// deltoid vertices follow clavicle/scapula/upperArm and end overhead in flexion,
// hand carried with the arm (not detached)
const delt = E.classify({ en: 'Clavicular part of deltoid muscle', side: 'right', center: [0.22, 0.58, 0.02] });
const dPt = E.transformPoint(delt, [0.26, 0.52, 0.04], sk, w180);
ok(dPt[1] > 0.70, 'deltoid insertion ends overhead at 180 flexion');
const hand = E.classify({ en: 'Dorsum of hand', side: 'right', center: [0.31, -0.04, 0.05] });
const hPt = E.transformPoint(hand, [0.31, -0.04, 0.05], sk, w180);
ok(hPt[1] > 0.9 && Math.abs(hPt[0]) < 0.45, 'hand overhead with arm, not detached');
// pectoralis/latissimus belly vertices (thoracic+upperArm blend) stay put
const pec = E.classify({ en: 'Pectoralis major muscle', side: 'right', center: [0.14, 0.52, 0.09] });
const pecPt = E.transformPoint(pec, [0.16, 0.5, 0.1], sk, w180);
ok(dist(pecPt, [0.16, 0.5, 0.1]) < 0.25, 'pectoralis belly not flung in 180 flexion');
console.log(`anatomy-deltoid-dq-skinning ${n}/${n} PASS`);
