// Fariss 2026-12-29 screenshots: rectus femoris hip flexion with detached
// shank, deltoid abduction with shards across the opposite shoulder,
// abdominal markers. Root cause: bilateral parts (trapezius, whole-body
// skin/fascia) classified by part centre -> opposite half followed the
// moving side; skin classified axial stayed behind. Fix for all muscles:
// per-vertex side remap + generic skin/fascia follows nearest capsule +
// leg chain no longer includes pelvis (hip muscles keep it explicitly).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('../apex-motion-engine.js');
globalThis.window = {}; require('../apex-muscle-oi-data.js');
const D = globalThis.window.APEX_MUSCLE_OI;
const sk = E.buildSkeleton([]);
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const seg = (cls, p) => E.skinVertex(cls, p, sk).map((x, i) => i < 2 ? E.SEGMENTS[x] : x);
const trap = E.classify({ en: 'trapezius muscle', center: [0, .6, 0], bbox: { a: [-.3, .3, -.1], b: [.3, .8, .1] } });
ok(trap.bilateral, 'trapezius bilateral');
ok(['scapulaL','clavicleL'].includes(seg(trap, [-.25, .65, -.05])[0]), 'left trapezius follows left shoulder girdle bones');
ok(['scapulaR','clavicleR'].includes(seg(trap, [.25, .65, -.05])[0]), 'right trapezius follows right shoulder girdle bones');
const skin = E.classify({ en: 'skin', center: [0, 0, 0], bbox: { a: [-.4, -1, -.2], b: [.4, 1, .2] } });
ok(seg(skin, [.1, -.7, -.02])[0] === 'shankR', 'shank skin follows shank, not axial');
ok(seg(skin, [-.28, .45, 0])[0].endsWith('L'), 'left arm skin follows left arm');
ok(['thoracic', 'ribs', 'lumbar'].includes(seg(skin, [0, .45, .12])[0]), 'trunk skin stays axial');
const gast = E.classify({ en: 'gastrocnemius muscle', side: 'right', center: [.1, -.6, 0] });
ok(!gast.allowed.includes('pelvis'), 'leg chain excludes pelvis');
const glut = E.classify({ en: 'gluteus maximus muscle', side: 'right', center: [.1, 0, -.1] });
ok(glut.allowed.includes('pelvis') && glut.allowed.includes('thighR'), 'hip muscle keeps pelvis+thigh');
// hip flexion: shank skin point must move with thigh (no detached shank)
const world = E.fk(E.poseForMove('hip-flex', 101, 1, sk));
const moved = E.transformPoint(skin, [.1, -.7, -.02], sk, world);
ok(moved[2] > 0.3 && moved[1] > -0.3, 'shank skin rises with hip flexion: ' + moved.map(x => x.toFixed(2)));
// shoulder abduction: left trapezius point must not move with right arm
const w2 = E.fk(E.poseForMove('shoulder-abd', 180, 1, sk));
const lp = E.transformPoint(trap, [-.25, .65, -.05], sk, w2);
ok(Math.abs(lp[0] + .25) < 0.05 && Math.abs(lp[1] - .65) < 0.05, 'opposite trapezius still: ' + lp.map(x => x.toFixed(2)));
// OI fractions: rectus femoris origin ASIS high, insertion patella low-front
ok(!!D['rectus femoris'].ep && D['rectus femoris'].ep.o[1] > 0.9 && D['rectus femoris'].ep.i[1] < 0.1, 'rectus femoris ep');
ok(D['rectus abdominis'].ep.o[1] < D['rectus abdominis'].ep.i[1], 'rectus abdominis origin below insertion');
ok(D['external oblique'].ep.o[0] > D['external oblique'].ep.i[0], 'external oblique lateral origin medial insertion');
console.log(`anatomy-bilateral-skinning ${n}/${n} PASS`);
