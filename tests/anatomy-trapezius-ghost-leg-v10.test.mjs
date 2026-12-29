// Fariss 2026-12-29 screenshot: Descending part of trapezius, scapular
// elevation — grey ghost leg duplicated beside the body (whole-body shell
// took motion weights: scap moves are pack 'trunk') and Insertion marker in
// the lower back (farthest-vertex pair wrong for sheet muscles).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const oi = readFileSync(new URL('../apex-muscle-oi-data.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// Region by joint, not pack: scapula/shoulder = arm region
ok(vt.includes("/^(scap|shoulder|elbow|forearm|wrist|finger|thumb)/.test(mv.id)"), 'scap moves use arm region');
ok(vt.includes("const regionOk = region === 'arm'"), 'regionOk uses joint region');
ok(vt.includes("const vLatOk = region === 'arm'"), 'vertex lateral gate uses joint region');
ok(vt.includes('shellOk'), 'axial shell gated near pivot');
ok(!vt.includes("mv.pack === 'arm' ? (p.center[1] > -0.52"), 'old pack-only region gate gone');
// Trapezius parts: own O/I/action + anatomical endpoint fractions
for (const part of ['descending part of trapezius', 'transverse part of trapezius', 'ascending part of trapezius'])
  ok(oi.includes(`"${part}"`), part + ' entry exists');
ok(oi.includes('i:"Lateral third of clavicle"'), 'descending insertion = lateral clavicle');
ok(oi.includes('ep:{o:[0,0.97,0.3], i:[1,0.8,0.7]}'), 'descending endpoints superior, insertion lateral-superior');
ok(vt.includes('oi.d.ep'), 'oiEndpoints honours anatomical fractions');
ok(vt.includes('medialX'), 'endpoint x is medial->lateral, side-aware');
console.log(`anatomy-trapezius-ghost-leg ${n}/${n} PASS`);
