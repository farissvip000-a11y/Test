// Fariss 2026-12-29 Rotatores screenshots: Origin at shoulder, Insertion
// at pelvis (grouped part spanning whole spine, farthest-vertex pair),
// and trunk rotation tearing the body (trunk muscles rotated while
// arms/head/organs/skin stayed; pelvis shell stretched into a bar).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const oi = readFileSync(new URL('../apex-muscle-oi-data.js', import.meta.url), 'utf8');
const jm = require('../apex-joint-motion.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// Segmental stabilisers never spin the whole trunk
ok(jm.moveForMuscle('rotatores', 'Rotates and stabilises spine') === 'trunk-rot', 'rotatores rotate (segmental cap in player)');
ok(!!jm.moveForMuscle('multifidus', 'Extends, rotates and stabilizes spine'), 'multifidus moves');
ok(jm.moveForMuscle('external abdominal oblique', 'Compresses abdomen; rotates trunk') === 'trunk-rot', 'oblique still rotates trunk');
ok(!vt.includes('cap the axial'), 'no axial player in atlas (closed 2026-12-30)');
ok(!vt.includes('mv.rom'), 'no atlas ROM player (closed)');
// Grouped muscles: local component endpoints + anatomical fractions
ok(vt.includes('connected components via triangles'), 'endpoints inside one connected component');
ok(vt.includes('local segment window'), 'merged-sheet group fallback window');
ok(vt.includes('oi.d.group'), 'group flag honoured');
for (const m of ['rotatores', 'multifidus', 'interspinales thoracis', 'levatores costarum breves',
  'lumbricals of hand', 'dorsal interossei of hand', 'dorsal interossei of foot'])
  ok(oi.split('\n').some((l) => l.startsWith('"' + m + '":') && l.includes('group:1,ep:{')), m + ' group endpoints');
ok((oi.match(/group:1/g) || []).length >= 20, 'grouped muscles covered broadly');
// Rotatores: origin lateral-inferior (transverse), insertion medial-superior (spinous)
ok(oi.includes('ep:{o:[0.9,0.08,0.08],i:[0.08,0.92,0.08]}'), 'rotatores transverse->spinous above');
// Axial coherence: everything above pivot moves, pelvis/legs stay
ok(!vt.includes('axialOk'), 'no axial segment logic (closed)');
ok(!vt.includes('pelvisLeg'), 'no trunk motion in atlas (closed)');
ok(vt.includes('hbdContractFor(p, p.en)'), 'rotatores card links to studio by entityId contract');
// Axial pivot on the midline spine
ok(!vt.includes('midline axial pivot'), 'no axial pivot (closed)');
ok(vt.includes('oiEndpoints'), 'OI endpoints kept');
// Pressed muscle plays its own action
ok(!vt.includes('preferredIdx'), 'no preferred agonist (closed)');
ok(vt.includes('data-hbd-link'), 'pressed muscle identity link');
console.log(`anatomy-rotatores-axial ${n}/${n} PASS`);
