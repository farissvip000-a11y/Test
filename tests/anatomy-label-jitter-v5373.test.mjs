// v5.373 Fariss: label shake while moving the model.
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL') + ' ' + m); };

// 1. No CSS transition on label position (retargeted per-frame = shake)
ok(!/\.an-lab\{[^}]*transition:left/.test(vt), 'no left/top transition on .an-lab');
ok(!/\.an-lab\{[^}]*backdrop-filter:blur/.test(vt), 'no backdrop blur over moving WebGL');
// 2. Transform-only positioning, same frame as leader line
ok(vt.includes("translate3d(' + lx.toFixed(2)"), 'label positioned by translate3d transform');
ok(!vt.includes('d.style.left = lxS'), 'label no longer positioned via left/top');
// 3. Continuous side offset, no discrete flip at centre
ok(vt.includes('44 * Math.tanh((s2.x - W / 2) / 60)'), 'continuous tanh side offset');
ok(!vt.includes('const side = s2.x < W / 2 ? -1 : 1'), 'discrete side flip removed');
// 4. DOM writes gated by identity key, not every frame
ok(vt.includes('if (key !== labState)'), 'text/style writes only on label change');
ok(!vt.includes('labPool.forEach((d) => { d.hidden = true'), 'no per-frame pool reset');
// 5. Numeric continuity: sweeping the anchor across centre, label x must
//    move monotonically with no jump > 2px per 1px anchor step
//    (old discrete flip jumped ~88px in one step).
const W = 800;
const lxOf = (x) => Math.max(52, Math.min(W - 52, x + 44 * Math.tanh((x - W / 2) / 60)));
let maxStep = 0, mono = true, prev = lxOf(0);
for (let x = 1; x <= W; x++) { const lx = lxOf(x); maxStep = Math.max(maxStep, Math.abs(lx - prev)); if (lx < prev - 1e-9) mono = false; prev = lx; }
ok(maxStep <= 2, 'max label step per 1px anchor move = ' + maxStep.toFixed(3) + 'px (was ~88px jump)');
ok(mono, 'label x monotonic across centre sweep');
ok(Math.abs(lxOf(W / 2) - W / 2) < 0.01, 'label centred above anchor at screen centre');
ok(lxOf(100) < 100 && lxOf(700) > 700, 'label still offsets outward away from centre');
// 6. One label only preserved
ok(vt.includes('exactly one label, by construction'), 'one-label rule preserved');

// 7. Model itself: inertia must not fight the finger during drag
ok(vt.includes('!anim && !dragging && (Math.abs(velYaw)'), 'inertia glide only after release, not during drag');
ok(vt.includes('dragging = true;'), 'dragging flag set on pointerdown');
ok(vt.includes('dragging = false;'), 'dragging flag cleared on release/cancel');
// 8. DPR adaptation frozen while moving (no canvas resize pop mid-drag)
ok(vt.includes('if (dragging || anim) { /* v5.373 freeze DPR'), 'DPR frozen while moving');
// 9. Cached canvas size: no clientWidth layout read per frame in resize/project
ok(vt.includes('cvW = r.width; cvH = r.height;'), 'ResizeObserver feeds cached canvas size');
// 10. Overlay summoned bone: no same-size setSize flicker, less damping lag
const ov = readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url), 'utf8');
ok(ov.includes('if (w === lastStageW && hgt === lastStageH) return;'), 'overlay setSize guarded against same-size flicker');
ok(ov.includes('dampingFactor = 0.14'), 'overlay damping tightened');

console.log(`\nanatomy-label-jitter-v5373: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
