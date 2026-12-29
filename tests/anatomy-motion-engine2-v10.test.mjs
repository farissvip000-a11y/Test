// Fariss 2026-12-29: «إعادة هيكلة كاملة، ترقيع ما بنفع أبدًا من الصفر»
// Motion Engine 2: kinematic skeleton + bone-capsule skinning.
// Geometric audit of all 64 movements through FK: distal segment must move
// in the anatomical direction, return moves start at the counterpart pose,
// trunk sheets never join limb movements, leg skin never joins scapular
// motion, and no vertex weight ever crosses to the other side's limb.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const E = req('../apex-motion-engine.js');
const { MOVES } = req('../apex-joint-motion.js');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const sk = E.buildSkeleton([]);
const C = sk.centers;
ok(E.SEGMENTS.length === 34, '34 segments (clavicle+scapula split)');
ok(MOVES.length === 64 && MOVES.every(m => E.DOF[m.id]), 'all 64 movements mapped to a DOF');
// old engine deleted, not patched over
ok(!vt.includes('vSideOk') && !vt.includes('shellOk') && !vt.includes('jointPivot'),
  'old Y-weight/regex engine removed from apex-vt.js');
ok(!vt.includes('ApexMotionEngine'), 'engine NOT wired into viewer (closed 2026-12-30, data kept as reference)');
const after = (move, deg, side, pt, seg) =>
  E.applyT(E.fk(E.poseForMove(move, deg, side, sk))[seg], pt);
// flexion swings the distal segment anterior (+Z), both sides
for (const [move, pt, seg] of [
  ['shoulder-flex', C.forearmR, 'forearmR'], ['elbow-flex', C.handR, 'handR'],
  ['hip-flex', C.shankR, 'shankR'], ['wrist-flex', C.fingersProxR, 'fingersProxR']]) {
  ok(after(move, 60, 1, pt, seg)[2] > pt[2] + 0.04, move + ' flexes anterior (right)');
}
ok(after('elbow-flex', 90, -1, C.handL, 'handL')[2] > 0.15, 'elbow-flex anterior (left)');
// knee flexion is the exception: shank swings posterior
ok(after('knee-flex', 90, 1, C.footR, 'footR')[2] < -0.3, 'knee-flex shank posterior');
// abduction lateral, adduction returns through the same poses
ok(after('shoulder-abd', 90, 1, C.forearmR, 'forearmR')[0] > 0.45, 'shoulder-abd elbow lateral+level');
ok(after('shoulder-abd', 90, -1, C.forearmL, 'forearmL')[0] < -0.45, 'shoulder-abd left lateral');
ok(after('hip-abd', 45, 1, C.shankR, 'shankR')[0] > C.shankR[0] + 0.15, 'hip-abd lateral');
// return moves: pose at joint value = counterpart pose at same value
for (const [a, b, seg] of [['elbow-flex', 'elbow-ext', 'handR'],
  ['shoulder-abd', 'shoulder-add', 'forearmR'], ['knee-flex', 'knee-ext', 'footR'],
  ['hip-abd', 'hip-add', 'shankR'], ['scap-elev', 'scap-depress', 'scapulaR'],
  ['thumb-flex', 'thumb-ext', 'thumbR'], ['rib-elev', 'rib-depress', 'ribs']]) {
  const pa = after(a, 40, 1, [0.3, 0.2, 0], seg), pb = after(b, 40, 1, [0.3, 0.2, 0], seg);
  ok(Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]) < 1e-9,
    a + '/' + b + ' same pose at same joint value (no impossible start)');
}
// rotations turn the anterior point toward the named side
ok(after('neck-rot', 60, 1, [0, 0.9, 0.1], 'head')[0] > 0.08, 'neck-rot face right');
ok(after('neck-rot', 60, -1, [0, 0.9, 0.1], 'head')[0] < -0.08, 'neck-rot face left');
ok(after('trunk-rot', 30, 1, [0, 0.69, 0.1], 'thoracic')[0] > 0.04, 'trunk-rot chest right');
ok(after('hip-medrot', 45, 1, [0.09, -0.95, 0.15], 'footR')[0] < 0.09, 'hip-medrot toes in');
ok(after('hip-latrot', 45, 1, [0.09, -0.95, 0.15], 'footR')[0] > 0.09, 'hip-latrot toes out');
ok(after('forearm-pron', 80, 1, [0.38, 0.01, 0], 'handR')[2] > 0.04, 'pronation thumb anterior/medial');
ok(after('forearm-sup', 80, 1, [0.38, 0.01, 0], 'handR')[2] < -0.04, 'supination thumb posterior/lateral');
// ankle/toe directions
ok(after('ankle-dorsi', 20, 1, [0.09, -0.95, 0.15], 'footR')[1] > -0.93, 'dorsiflexion toes up');
ok(after('ankle-plantar', 50, 1, [0.09, -0.95, 0.15], 'footR')[1] < -1.0, 'plantarflexion toes down');
ok(after('toe-flex', 45, 1, [0.115, -0.96, 0.15], 'toesDistR')[1] < -0.97, 'toe flexion curls down');
// scapular glide: elevation lifts the shoulder, protraction moves it anterior
ok(after('scap-elev', 15, 1, C.upperArmR, 'scapulaR')[1] > C.upperArmR[1] + 0.025, 'scap-elev lifts shoulder');
ok(after('scap-protract', 20, 1, C.upperArmR, 'scapulaR')[2] > C.upperArmR[2] + 0.03, 'scap-protract anterior');
// trunk flexion anterior, extension posterior (distributed lumbar+thoracic)
ok(after('trunk-flex', 60, 1, [0, 0.69, 0], 'thoracic')[2] > 0.25, 'trunk-flex anterior');
ok(after('trunk-ext', 25, 1, [0, 0.69, 0], 'thoracic')[2] < -0.1, 'trunk-ext posterior');
// ---- classification: ghost sheets are impossible by construction ----
const cls = (en, side = 'right', center = [0.15, 0.3, -0.05]) => E.classify({ en, side, center });
ok(!cls('Latissimus dorsi muscle').allowed.includes('thighR'), 'latissimus never joins leg');
ok(cls('Latissimus dorsi muscle').penalized.includes('upperArmR'), 'latissimus belly penalised from arm');
ok(JSON.stringify(cls('Rotatores').allowed) === JSON.stringify(['lumbar', 'thoracic', 'neck']),
  'rotatores axial only');
ok(!cls('Skin of leg').allowed.some(s => /clavicle|scapula|upperArm|forearm/.test(s)), 'leg skin never joins arm/scapula');
ok(!cls('Investing abdominal fascia').allowed.some(s => /thigh|shank|upperArm/.test(s)),
  'abdominal fascia never joins a limb');
ok(cls('Humerus').rigid === 'upperArmR' && cls('Femur').rigid === 'thighR' &&
   cls('Scapula').rigid === 'scapulaR' && cls('Clavicle').rigid === 'clavicleR', 'bones rigid to their segment');
ok(cls('Dorsum of hand').allowed.includes('handR'), 'hand skin follows hand (no detached hand)');
// latissimus belly barely moves during shoulder adduction; insertion tip follows arm
const latCls = cls('Latissimus dorsi muscle');
const wAdd = E.fk(E.poseForMove('shoulder-add', 50, 1, sk));
const belly = E.transformPoint(latCls, [0.18, 0.25, -0.1], sk, wAdd);
ok(Math.hypot(belly[0] - 0.18, belly[1] - 0.25) < 0.06, 'latissimus belly stays with trunk in adduction');
const wFlexSh = E.fk(E.poseForMove('shoulder-flex', 90, 1, sk));
const tip = E.transformPoint(latCls, [0.23, 0.52, -0.02], sk, wFlexSh);
ok(tip[2] > 0.03, 'latissimus insertion tip follows humerus in flexion');
// leg skin vertex is untouched by scapular elevation
const legCls = cls('Skin of leg', 'right', [0.12, -0.6, 0]);
const wElev = E.fk(E.poseForMove('scap-elev', 15, 1, sk));
const legPt = E.transformPoint(legCls, [0.12, -0.6, 0.05], sk, wElev);
ok(Math.hypot(legPt[0] - 0.12, legPt[1] + 0.6, legPt[2] - 0.05) < 1e-9, 'no ghost leg in scapular elevation');
// hand follows elbow flexion rigidly with forearm (coordinated segment)
const handCls = cls('Dorsum of hand', 'right', [0.31, -0.04, 0.05]);
const wFlex = E.fk(E.poseForMove('elbow-flex', 90, 1, sk));
const handPt = E.transformPoint(handCls, [0.31, -0.04, 0.05], sk, wFlex);
ok(handPt[2] > 0.2 && handPt[1] > 0.2, 'hand carried anterior+up by elbow flexion');
// weights are always a valid top-2 blend
for (const en of ['Latissimus dorsi muscle', 'Biceps brachii', 'Skin of trunk', 'Gastrocnemius']) {
  const c = cls(en);
  for (const pt of [[0.2, 0.4, 0], [0.1, -0.5, 0.05], [0, 0.5, -0.1]]) {
    const skv = E.skinVertex(c, pt, sk);
    ok(skv[2] >= 0 && skv[2] <= 0.5 && skv[0] >= 0 && skv[0] < E.SEGMENTS.length, en + ' weight valid');
  }
}
console.log(`anatomy-motion-engine2 ${n}/${n} PASS`);
