// Fariss 2026-12-29 motion-test defects regression (static + geometry rules)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../apex-ui-v5419.css', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// 1 O/I labels offset with leader lines + de-overlap, not centered on point
ok(vt.includes('mkBox(so, si') && vt.includes('leader'), 'OI offset boxes');
ok(!vt.includes("ly = Math.max(4, Math.min(H - 22, s2.y - 30))"), 'old covering label gone');
// 2 name not clipped: wraps, clamped by real size
ok(css.includes('.an-studio-root .an-lab{max-width:min(240px,72vw)'), 'label wraps');
ok(vt.includes('d.offsetWidth') && vt.includes('d.offsetHeight'), 'clamp by real size');
ok(!vt.includes('max-width:150px;overflow:hidden;text-overflow:ellipsis'), 'ellipsis clip gone');
// 3 motion text lines preserved
ok(css.includes('[data-motion-out]{white-space:pre-line') && !vt.includes('data-motion-out'), 'motion readout gone (closed), CSS rule harmless');
// 4 side: anatomical right = x>0 in Z-Anatomy packs (ZA1396 right +0.22), metadata preferred, default right
ok(!vt.includes('sideSign'), 'no atlas motion side logic (closed 2026-12-30)');
ok(vt.includes('p.side'), 'declared side kept on parts');
ok(!vt.includes('Math.sign(side)'), 'no motion side default (closed)');
ok(vt.includes('p.side = m.side'), 'part side from names metadata');
// 5 card+drawer together cap + stage minimum (was 117px)
ok(css.includes('max-height:19dvh!important'), 'both-open cap');
ok(css.includes('.an>.an-stage{min-height:240px!important}'), 'stage minimum');
console.log(`anatomy-motion-defects ${n}/${n} PASS`);
