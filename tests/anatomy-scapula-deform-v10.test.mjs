// Fariss screenshot 2026-12-29 20:04: Subscapularis card, arm overhead,
// scapula torn into white fragments detached from its muscles.
// Root causes, measured: (1) clavicle+scapula were ONE rigid 'girdle'
// segment rotating 60deg about the glenoid — the clavicle's sternal end
// left the sternum (x .02->.087, y .645->.47) and the inferior angle
// jutted to x .386 in air; (2) the girdle capsule was the clavicle line,
// so scapular muscle vertices weighted to upperArm/thorax instead of the
// scapula plate they sit on; (3) capsule scoring clamped inside fat axial
// capsules, tying trapezius/serratus vertices on the scapula to thorax.
// Fix: clavicle and scapula are separate segments (SC joint -> AC joint
// -> humerus), scapula capsule set covers the plate, soft capsule falloff.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const E = req('../apex-motion-engine.js');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const sk = E.buildSkeleton([]);
ok(E.SEGMENTS.length === 34 && E.PARENT.scapulaR === 'clavicleR' &&
   E.PARENT.upperArmR === 'scapulaR' && E.PARENT.clavicleR === 'thoracic',
   'clavicle -> scapula -> humerus chain');
ok(vt.includes('segQ[34]') && vt.includes('segQ[33]') && vt.includes('segT[33]'),
   'shader segment arrays sized for 34 segments');
const cls = (en) => E.classify({ en, side: 'right', center: [0.12, 0.55, -0.08],
  bbox: { a: [0.02, 0.45, -0.15], b: [0.24, 0.68, 0] } });
ok(cls('Scapula').rigid === 'scapulaR' && cls('Clavicle').rigid === 'clavicleR',
   'scapula and clavicle rigid to their own bones');
// scapular muscles sit on the scapula: origin vertices weight to it
for (const name of ['Subscapularis muscle', 'Infraspinatus muscle',
                    'Supraspinatus muscle', 'Trapezius', 'Serratus anterior muscle',
                    'Rhomboid major muscle', 'Scapular region']) {
  const w = E.skinVertex(cls(name), [0.10, 0.52, -0.10], sk);
  ok(E.SEGMENTS[w[0]] === 'scapulaR', name + ' origin follows scapula, got ' + E.SEGMENTS[w[0]]);
}
// subscapularis insertion follows humerus
const wi = E.skinVertex(cls('Subscapularis muscle'), [0.20, 0.60, 0.01], sk);
ok(E.SEGMENTS[wi[0]] === 'upperArmR', 'subscapularis insertion follows humerus');
for (const [mv, deg] of [['shoulder-abd', 180], ['shoulder-abd', 150],
                         ['shoulder-flex', 180], ['scap-uprot', 60]]) {
  for (const side of [1, -1]) {
    const s = side > 0 ? 'R' : 'L';
    const w = E.fk(E.poseForMove(mv, deg, side, sk));
    // clavicle sternal end never leaves the sternum
    const med = E.applyT(w['clavicle' + s], [0.018 * side, 0.64, 0.01]);
    ok(Math.hypot(med[0] - 0.018 * side, med[1] - 0.64, med[2] - 0.01) < 1e-9,
       mv + ' ' + deg + ' ' + s + ' clavicle sternal end fixed');
    // inferior angle wraps the thorax: lateral but not in air, anterior glide
    const inf = E.applyT(w['scapula' + s], [0.10 * side, 0.475, -0.10]);
    ok(Math.abs(inf[0]) < 0.30 && inf[2] > (mv === 'shoulder-flex' ? -0.09 : -0.06),
       mv + ' ' + deg + ' ' + s + ' inferior angle on thorax: ' + inf.map(x => x.toFixed(3)));
    // acromion stays at the clavicle lateral end (AC joint intact)
    const acr = E.applyT(w['scapula' + s], [0.195 * side, 0.655, -0.045]);
    const lat = E.applyT(w['clavicle' + s], [0.185 * side, 0.65, -0.04]);
    ok(Math.hypot(acr[0] - lat[0], acr[1] - lat[1], acr[2] - lat[2]) < 0.045,
       mv + ' ' + deg + ' ' + s + ' AC joint intact');
    // glenoid rises with elevation, humeral head carried with it
    const gle = E.applyT(w['scapula' + s], [0.19 * side, 0.60, -0.05]);
    ok(gle[1] > 0.62, mv + ' ' + deg + ' ' + s + ' glenoid elevated');
  }
}
// no tear cliff along subscapularis origin->insertion at full abduction
const sub = cls('Subscapularis muscle');
const w180 = E.fk(E.poseForMove('shoulder-abd', 180, 1, sk));
let prev = null, maxStep = 0;
for (let i = 0; i <= 40; i++) {
  const t = i / 40;
  const q = E.transformPoint(sub, [0.08 + 0.12 * t, 0.52 + 0.09 * t, -0.09 + 0.11 * t], sk, w180);
  if (prev) maxStep = Math.max(maxStep, Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]));
  prev = q;
}
ok(maxStep < 0.02, 'subscapularis continuous at 180 abduction, max neighbour step ' + maxStep.toFixed(4));
// return movements share poses (no impossible start) for scapular DOFs
for (const [a, b] of [['scap-elev', 'scap-depress'], ['scap-protract', 'scap-retract'],
                      ['scap-uprot', 'scap-downrot']]) {
  const pa = E.applyT(E.fk(E.poseForMove(a, 12, 1, sk)).scapulaR, [0.1, 0.5, -0.1]);
  const pb = E.applyT(E.fk(E.poseForMove(b, 12, 1, sk)).scapulaR, [0.1, 0.5, -0.1]);
  ok(Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]) < 1e-9, a + '/' + b + ' same pose');
}
console.log(`anatomy-scapula-deform ${n}/${n} PASS`);
