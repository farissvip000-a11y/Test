// Fariss 2026-12-29: muscles/timing wrong in the mother browser.
// One deterministic session owns angle+phase+velocity; FK measured
// segment rotation must match the announced joint at end range.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const S = req('../apex-motion-session.js');
const E = req('../apex-motion-engine.js');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const msk = readFileSync(new URL('../apex-msk-rig.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const near = (a, b, eps, m) => ok(Math.abs(a - b) <= eps, `${m}: ${a} vs ${b}`);

// Duration follows excursion, never one fixed fast cycle.
near(S.durationFor(0, 150), 5000, 1, 'elbow 150 one-way 5s');
near(S.durationFor(0, 15), 2500, 1, 'small glide minimum readable duration');
ok(S.durationFor(0, 150, true) > S.durationFor(0, 150), 'reduced motion slower');

// Deterministic advance, capped frame gap, exact pause/resume/speed.
const s = S.create({ from: 0, to: 150 });
s.play(1000);
let sample = s.advance(1016);
ok(sample.jointDeg > 0 && sample.jointDeg < 1, 'starts gently, no jump');
sample = s.advance(5000); // janky/background gap
ok(sample.phase <= 0.02, 'frame gap capped instead of pose jump');
const paused = s.pause(5100);
sample = s.advance(9000);
near(sample.jointDeg, paused.jointDeg, 1e-9, 'pause preserves exact pose');
s.play(9000);
sample = s.advance(9016);
ok(sample.jointDeg > paused.jointDeg, 'resume continues from paused pose');
const beforeSpeed = s.sample(9016).jointDeg;
s.setSpeed(2, 9016);
near(s.sample(9016).jointDeg, beforeSpeed, 1e-9, 'speed change preserves pose');

// Manual slider is exact and invertible through minimum-jerk phase.
sample = s.setJoint(108, 10000);
near(sample.jointDeg, 108, 1e-6, 'manual 108 exact');
sample = s.setJoint(150, 10100);
near(sample.jointDeg, 150, 1e-6, 'manual end range exact');
ok(sample.direction === -1, 'end range reverses next play');

// End hold then reverse, without teleporting.
const e = S.create({ from: 0, to: 30 });
e.play(0);
for (let t = 16; t <= 2600; t += 16) sample = e.advance(t);
ok(sample.atTo && sample.holding, 'holds at end range');
for (let t = 2616; t <= 3600; t += 16) sample = e.advance(t);
ok(sample.direction === -1 && sample.jointDeg < 30, 'reverses after hold');

// FK measured segment rotation equals announced joint for key moves.
const sk = E.buildSkeleton([]);
for (const [id, deg, side] of [
  ['elbow-flex', 108, 1], ['elbow-flex', 150, 1], ['elbow-flex', 150, -1],
  ['shoulder-abd', 180, 1], ['shoulder-flex', 180, 1],
  ['knee-flex', 135, 1], ['hip-flex', 120, 1],
  ['trunk-rot', 30, 1], ['neck-rot', 60, 1], ['wrist-flex', 80, 1]
]) {
  const world = E.fk(E.poseForMove(id, deg, side, sk));
  const measured = E.measureMove(id, side, sk, world);
  near(measured.angleDeg, deg, 0.01, `${id} measured segment rotation`);
}
ok(E.measureMove('scap-elev', 1, sk, E.fk(E.poseForMove('scap-elev', 15, 1, sk))) === null,
  'glide honestly has no rotation measurement');

// Forearm soft tissue can never be assigned to the upper arm.
const forearm = E.classify({ en: 'Flexor carpi radialis', side: 'right', center: [0.28, 0.1, 0] });
ok(!forearm.allowed.includes('upperArmR') && forearm.allowed.includes('forearmR'),
  'forearm muscle follows forearm chain only');
ok(E.skeletonKey(sk).length > 100, 'skin cache skeleton fingerprint exists');

// Viewer wiring: one commit path, compact card, declared side, no old clock.
ok(vt.includes('ApexMotionSession.create') && vt.includes('commitPose(session.advance(now)'),
  'viewer commits one session sample');
ok(!vt.includes('const dur = (reduced ? 4200 : 2400) / speed'),
  'old fixed-duration clock deleted');
ok(vt.includes("p.side === 'left' ? -1 : p.side === 'right' ? 1"),
  'declared anatomical side wins over screen position');
ok(vt.includes('an-motion-card') && vt.includes('measured segment rotation'),
  'compact card + measured readout');
ok(vt.includes('p._skinKey !== skinKey'), 'stale skin weights invalidated');
ok(msk.includes('ApexMotionSession.create') && !msk.includes('state.t += dt / 2.5'),
  'MSK core uses same deterministic session');
ok(index.indexOf('apex-motion-session.js') < index.indexOf('apex-motion-engine.js'),
  'session loads before motion consumers');

console.log(`anatomy-motion-session ${n}/${n} PASS`);
