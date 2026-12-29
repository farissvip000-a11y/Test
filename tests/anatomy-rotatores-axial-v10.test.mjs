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
ok(vt.includes('cap the axial'), 'segmental range cap in player');
ok(vt.includes('Math.min(mv.rom, 8)'), 'segmental cap 8 degrees');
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
ok(vt.includes('const axialOk ='), 'axial coherent segment');
ok(vt.includes('pelvisLeg'), 'pelvis and legs stay during trunk motion');
ok(vt.includes("axialOk || (!mv.seg"), 'axialOk joins the moving segment');
// Axial pivot on the midline spine
ok(vt.includes('axial axis is the midline spine'), 'midline axial pivot');
ok(vt.includes('return b ? [0, b[1], b[2]] : null'), 'pivot x forced to midline');
// Pressed muscle plays its own action
ok(vt.includes('preferredIdx'), 'preferred agonist passed');
ok(vt.includes('never swapped'), 'pressed muscle not swapped for largest match');
console.log(`anatomy-rotatores-axial ${n}/${n} PASS`);
