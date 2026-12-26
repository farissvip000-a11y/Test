// v5.410 Fariss: anatomy pointer anchored on the PRESSED SURFACE (never
// part centre / bbox fraction projecting into empty space), point notes/
// labels (pins) at any pressed point saved on-device with edit/delete,
// draggable name label + pin chips.
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

/* ---- functional: extract the real ray/anchor functions and run them ---- */
function extract(name, nextName) {
  const a = vt.indexOf('function ' + name);
  const b = vt.indexOf('function ' + nextName, a);
  if (a < 0 || b < 0) throw new Error('extract failed: ' + name);
  return vt.slice(a, b);
}
const eyeOf = () => [0, 0, 5];
const src = [
  extract('rayHitPart', 'nearestSurfaceVertex'),
  extract('nearestSurfaceVertex', 'surfaceAnchorAt'),
].join('\n');
const { rayHitPart, nearestSurfaceVertex } = new Function('eyeOf',
  src + '\nreturn { rayHitPart, nearestSurfaceVertex };')(eyeOf);

// Curved part: a bent tube (quarter arc) — its bbox centre is in EMPTY
// space inside the bend, exactly the old centre-anchor defect.
function bentTube() {
  const pos = [], nrm = [], idx = [];
  const R = 1, r = 0.12, SEG = 24, SIDES = 10;
  for (let i = 0; i <= SEG; i++) {
    const th = (i / SEG) * Math.PI / 2;
    const c = [Math.cos(th) * R, Math.sin(th) * R, 0];
    for (let j = 0; j < SIDES; j++) {
      const ph = (j / SIDES) * Math.PI * 2;
      const n = [Math.cos(th) * Math.cos(ph), Math.sin(th) * Math.cos(ph), Math.sin(ph)];
      pos.push(c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r);
      nrm.push(n[0], n[1], n[2]);
    }
  }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDES; j++) {
    const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES;
    const c2 = (i + 1) * SIDES + j, d = (i + 1) * SIDES + (j + 1) % SIDES;
    idx.push(a, c2, b, b, c2, d);
  }
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) {
    a[k] = Math.min(a[k], pos[i + k]); b[k] = Math.max(b[k], pos[i + k]);
  }
  return { items: [{ pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint32Array(idx) }],
    bbox: { a, b }, center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0] };
}
const part = bentTube();
const distToTubeAxis = (p) => Math.abs(Math.hypot(p[0], p[1]) - 1); // ~r on surface (in-plane approx)

// Old anchor (bbox centre) is far from the surface: the defect, proven.
t('old centre anchor sits in empty space (defect reproduced)',
  distToTubeAxis(part.center) > 0.12); // farther from the tube axis than the tube radius = outside the part

// Press on the tube at 45 degrees, from the camera side.
const th = Math.PI / 4;
const pressTarget = [Math.cos(th), Math.sin(th), 0.12];
const hit = rayHitPart(part, [pressTarget[0], pressTarget[1], 5], [0, 0, -1]);
t('ray through pressed point hits the part', !!hit);
t('hit point is ON the surface (tube radius), not the centre',
  !!hit && Math.abs(hit.point[2] - 0.12) < 0.02 &&
  Math.hypot(hit.point[0] - part.center[0], hit.point[1] - part.center[1]) > 0.2);
t('hit normal faces the pressing eye', !!hit && hit.normal[2] > 0.5);

// Ray into empty space inside the bend: no hit (pin mode places nothing).
t('ray into empty bend interior hits nothing',
  rayHitPart(part, [0.45, 0.45, 5], [0, 0, -1]) === null);
// Ray missing the bbox entirely.
t('ray outside bbox hits nothing', rayHitPart(part, [5, 5, 5], [0, 0, -1]) === null);

// Chip/list fallback: nearest surface vertex to the (empty) centre is
// still a real vertex ON the part.
const nv = nearestSurfaceVertex(part, part.center);
t('nearest-vertex fallback is on the surface',
  !!nv && Math.abs(Math.hypot(nv.point[0], nv.point[1]) - 1) <= 0.121 &&
  Math.abs(nv.point[2]) <= 0.121);

/* ---- static wiring ---- */
t('pickHit returns exact hit pixel, pickAt wraps it (compat)',
  /function pickHit\(cx, cy, radiusCss = 14\)/.test(vt) &&
  /x: r\.left \+ \(bestX \+ 0\.5\) \/ sx/.test(vt) &&
  /function pickAt\(cx, cy, radiusCss = 14\) \{ const hit = pickHit/.test(vt));
t('tap anchors from hit pixel surface, before choose',
  /const a = surfaceAnchorAt\(parts\[k\], hit\.x, hit\.y\);/.test(vt) &&
  /selAnchor = \{ name: parts\[k\]\.name, bonePart: null, point: a\.point/.test(vt));
t('drawLabels no longer anchors to centre/bbox fraction',
  !/const pt = bp\n\s*\? \[0,1,2\]\.map\(\(a\) => part\.bbox/.test(vt) &&
  /const anchor = anchorForPart\(part, bp\);/.test(vt) &&
  /No surface anchor ->\n\s*no label at all/.test(vt));
t('camera flies to pressed point, not centre',
  /selAnchor\.name === p\.name \? selAnchor\.point\.slice\(\) : centerOf\(p\)\.slice\(\)/.test(vt));
t('back-facing anchor dashed/faded, still on part',
  /facingOf\(anchor\.point, anchor\.normal\) < 0\.02/.test(vt) && /setLineDash\(\[4, 4\]\)/.test(vt));
t('pin button in anatomy bar', /data-anatomy-pin-btn/.test(vt) && /search, lowerBtn, labBtn, pinBtn, isolateBtn/.test(vt));
t('pin mode: empty space places nothing, reason shown',
  /pinMode && !quiz/.test(vt) && /دي منطقة فاضية/.test(vt));
t('pins saved on-device only (localStorage), capped',
  /PINS_KEY = 'apex\.anatomy\.pins\.v1'/.test(vt) && /pins\.length >= 300/.test(vt));
t('pin editor: save + delete + cancel', /savePinFromEditor/.test(vt) && /deletePinFromEditor/.test(vt) && /closePinEditor/.test(vt));
t('pin chip tap edits, drag moves + persists offset',
  /makeDraggable\(el, \(\) => \(\{ dx: pin\.dx/.test(vt) && /\(\) => openPinEditor\(null, pin\)/.test(vt) && /\(\) => savePins\(\)/.test(vt));
t('pins drawn at their point with leader + surface dot',
  /function drawPins\(ctx, W, H\)/.test(vt) && /anchorScreen\(pin\.point, part\)/.test(vt));
t('quiz hides pins and name', /quiz: no name, no pins/.test(vt) && /for \(const el of pinEls\.values\(\)\) el\.hidden = true;/.test(vt));
t('name label draggable, offset saved, dblclick resets',
  /makeDraggable\(labPool\[0\], \(\) => labOff/.test(vt) &&
  /apex\.anatomy\.laboff\.v1/.test(vt) && /labOff = \{ dx: 0, dy: 0 \}; saveLabOff\(\)/.test(vt));
t('card lists pins of selected part + add-at-point button',
  /ملاحظاتي على نقاط هذا الجزء/.test(vt) && /togglePinMode\(true\)/.test(vt));
t('one name label rule kept (pool of 1, quiz/labels gate)',
  /for \(let i = 0; i < 1; i\+\+\)/.test(vt) && /!labelsOn \|\| sel < 0/.test(vt));
t('solid-first/ghost-fallback pick order preserved (v5.384)',
  /const solid = scan\(false\)/.test(vt) && /return solid \|\| scan\(true\)/.test(vt));
t('offscreen pick preserved (v5.403)',
  /offscreen = ensurePickTarget\(\); gl\.bindFramebuffer/.test(vt) && /finally \{ endPick\(\); \}/.test(vt));

console.log(`\nanatomy-pins-surface-anchor-v5410: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
