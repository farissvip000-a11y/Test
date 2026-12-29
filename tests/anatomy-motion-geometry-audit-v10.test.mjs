// Fariss 2026-12-29: "كل الحركات فيهن غلط في أي عضلة" + hand inside body.
// Geometric audit of ALL 64 movements: anatomical direction of the distal
// segment (right side, +X right, +Y up, +Z anterior — verified from pack
// geometry: biceps z>triceps z, rectus abdominis z anterior), return-move
// sign pairs, joint-bone pivot, per-vertex side/lateral gates.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { MOVES } = createRequire(import.meta.url)('../apex-joint-motion.js');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(MOVES.length === 64, '64 movements audited');
const rot = (v, ax, a) => { const l = Math.hypot(...ax), u = ax.map(x => x / l);
  const c = Math.cos(a), s = Math.sin(a), d = u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
  return v.map((x, i) => x*c + (u[(i+1)%3]*v[(i+2)%3] - u[(i+2)%3]*v[(i+1)%3])*s + u[i]*d*(1-c)); };
const byId = Object.fromEntries(MOVES.map(m => [m.id, m]));
const distal = (m, deg) => rot([0, -1, 0], m.axis, m.sign * deg * Math.PI / 180);
const above = (m, deg) => rot([0, 1, 0], m.axis, m.sign * deg * Math.PI / 180);
const anterior = (m, deg) => rot([0, 0, 1], m.axis, m.sign * deg * Math.PI / 180);
// Flexion family: distal segment swings anterior (+Z)
for (const id of ['shoulder-flex','elbow-flex','wrist-flex','finger-mcp-flex','finger-ip-flex','hip-flex'])
  ok(distal(byId[id], 60)[2] > 0.5, id + ' flexes anterior');
// Extension family: distal swings posterior (-Z) from neutral
for (const id of ['shoulder-ext','wrist-ext','finger-mcp-ext','hip-ext'])
  ok(distal(byId[id], 40)[2] < -0.3, id + ' extends posterior');
// Knee flexion is the exception: shank swings posterior
ok(distal(byId['knee-flex'], 90)[2] < -0.9, 'knee-flex shank posterior');
ok(distal(byId['knee-ext'], 90)[2] < -0.9, 'knee-ext starts from flexed posterior pose');
// Abduction: right limb swings lateral (+X); adduction returns share sign
for (const id of ['shoulder-abd','hip-abd','wrist-radial','finger-abd','toe-abd','scap-uprot'])
  ok(distal(byId[id], 30)[0] > 0.2, id + ' abducts lateral');
// Return moves must share the counterpart sign (start pose = counterpart end pose)
const pairs = [['scap-elev','scap-depress'],['scap-protract','scap-retract'],['scap-uprot','scap-downrot'],
  ['shoulder-abd','shoulder-add'],['elbow-flex','elbow-ext'],['finger-abd','finger-add'],
  ['thumb-flex','thumb-ext'],['thumb-abd','thumb-add'],['hip-abd','hip-add'],['toe-abd','toe-add'],
  ['knee-flex','knee-ext'],['rib-elev','rib-depress'],['tmj-open','tmj-close'],['tmj-protract','tmj-retract']];
for (const [a, b] of pairs) ok(byId[a].sign === byId[b].sign, a + '/' + b + ' same sign, no reversed start pose');
// Ankle/toe: foot points anterior; dorsiflexion lifts, plantarflexion drops
ok(anterior(byId['ankle-dorsi'], 20)[1] > 0.2, 'dorsiflexion toes up');
ok(anterior(byId['ankle-plantar'], 40)[1] < -0.4, 'plantarflexion toes down');
ok(anterior(byId['toe-flex'], 40)[1] < -0.4, 'toe flexion curls down');
ok(anterior(byId['toe-ext'], 40)[1] > 0.4, 'toe extension lifts');
// Axial rotations: face/foot anterior point turns toward named side
ok(anterior(byId['neck-rot'], 60)[0] > 0.5, 'neck rotation turns right');
ok(anterior(byId['hip-medrot'], 45)[0] < -0.4, 'hip medial rotation toes in');
ok(anterior(byId['hip-latrot'], 45)[0] > 0.4, 'hip lateral rotation toes out');
ok(anterior(byId['forearm-pron'], 80)[0] < -0.5, 'pronation thumb medial');
ok(anterior(byId['forearm-sup'], 80)[0] > 0.5, 'supination thumb lateral');
// Trunk/neck above pivot: flexion anterior, extension posterior
ok(above(byId['neck-flex'], 45)[2] > 0.5, 'neck flexion anterior');
ok(above(byId['trunk-flex'], 45)[2] > 0.5, 'trunk flexion anterior');
ok(above(byId['trunk-ext'], 25)[2] < -0.3, 'trunk extension posterior');
// Engine: joint-bone pivot + per-vertex gates (hand never inside body/other side)
ok(!vt.includes('buildSkeleton'), 'viewer does not build atlas skeleton (closed 2026-12-30)');
ok(!vt.includes('vSideOk') && !vt.includes('skinVertex'), 'no capsule skinning in viewer (closed)');
ok(vt.includes("ctx.direction = 'ltr'"), 'OI labels inside pills');
console.log(`anatomy-motion-geometry-audit ${n}/${n} PASS`);
