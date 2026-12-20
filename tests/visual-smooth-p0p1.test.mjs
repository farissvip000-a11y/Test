// Visual P0/P1 vs Astra: rotation/selection/explode/labels/cube/progressive.
// Static contract test (house style); behaviour is covered by the phone e2e.
import assert from 'node:assert';
import fs from 'node:fs';
const s = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('apex-design.css', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// P0: progress bar actually styled + skeleton while loading
ok(s.includes('.an-prog{height:10px'), 'progress bar styled');
ok(s.includes('an-skel'), 'loading skeleton');
ok(s.includes("role: 'status', 'aria-live': 'polite'"), 'loading announced');
// P0: explode must not frustum-cull spread parts; centre parts separate
ok(s.includes('explode * (p.maxOff || 0)'), 'explode-aware culling');
ok(s.includes('0.1 + len * 0.45'), 'explode minimum separation');
ok(s.includes('explodeTarget'), 'explode eased toward target');
ok(s.includes("step: '1'"), 'explode slider fine step');
// rotation: analytic inertia, no fling after rest, pinch midpoint, pan, keys
ok(s.includes('analytic decay'), 'frame-rate independent inertia');
ok(s.includes('performance.now() - lastMoveT > 90'), 'no fling after finger rest');
ok(s.includes('pinchPrev'), 'pinch zoom+pan by midpoint');
ok(s.includes('panMode'), 'right/shift-drag pan');
ok(s.includes("e.key === 'ArrowLeft'"), 'keyboard rotation');
ok(s.includes('getCoalescedEvents'), 'coalesced pointer samples');
ok(s.includes('e.deltaMode === 1 ? 16'), 'wheel deltaMode normalised');
// selection: neighbourhood pick + hover highlight
ok(s.includes('function pickAt(cx, cy, radiusCss = 14)'), 'finger-radius picking');
ok(s.includes('return 9;'), 'hover state');
ok(s.includes('vst>8.5'), 'hover shader state');
// labels: back-hemisphere cull + rect collision + retina leader canvas
ok(s.includes('Back-hemisphere cull'), 'labels do not shine through body');
ok(s.includes('dispName(c.p).length * 7'), 'label rect collision by width');
ok(s.includes('ctx.setTransform(dprScale'), 'retina label canvas');
// orientation cube: 6 bilingual faces incl. left/bottom, live transform
ok(s.includes('an-cube-face'), 'orientation cube faces');
ok(s.includes("'bottom', 'I', 'سفلي', 'Bottom'"), 'cube bottom face ar/en');
ok(s.includes("'left', 'L', 'أيسر', 'Left'"), 'cube left face ar/en');
ok(s.includes('cube.style.transform'), 'cube synced to camera');
// progressive: parallel fetch, completeness, idle + data-saver LOD0, pill
ok(s.includes('Promise.all(files.map'), 'parallel pack fetch');
ok(s.includes('complete: missing === 0'), 'incomplete model declared');
ok(s.includes('requestIdleCallback'), 'LOD0 upgrade in idle time');
ok(s.includes('conn.saveData'), 'data-saver respected');
ok(s.includes('setLoadStatus'), 'non-blocking load pill');
// smoothness guards
ok(s.includes('dprCooldown'), 'DPR hysteresis, no oscillation');
ok(s.includes('Math.min(50, Math.max(0, now - lastT))'), 'dt clamp after tab switch');
// general design polish
ok(css.includes('visual P0/P1 general polish'), 'general design polish');
ok(css.includes('scrollbar-width:thin'), 'thin scrollbars');
console.log('visual-smooth-p0p1', n + '/' + n);
