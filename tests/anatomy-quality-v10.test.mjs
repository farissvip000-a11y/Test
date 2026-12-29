// APEX Anatomy Quality v10: adaptive DPR/LOD/lighting + weak-device detection.
// Pure module test — no viewer files are modified by this round.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const Q = createRequire(import.meta.url)(join(root, 'apex-anatomy-quality.js'));
const studio = readFileSync(join(root, 'apex-anatomy-studio.js'), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('PASS', m); };

// Weak-device detection from signals, not UA guessing.
const weak = Q.detectDevice({ hardwareConcurrency: 4, deviceMemory: 2, devicePixelRatio: 2, screenW: 720, screenH: 1600 });
ok(weak.tier === 'weak' && weak.reasons.length >= 2, 'weak phone detected with reasons');
ok(Q.detectDevice({ hardwareConcurrency: 8, deviceMemory: 8, devicePixelRatio: 3 }).tier === 'strong', 'strong device detected');
ok(Q.detectDevice({ apexLite: true, hardwareConcurrency: 8, deviceMemory: 8 }).tier !== 'strong', 'APEX_LITE demotes tier');
ok(Q.detectDevice({}).tier === 'mid', 'unknown device defaults to mid, never crashes');

// Auto profile: weak phone gets light DPR/labels/LOD, no antialias cost.
const pw = Q.resolveProfile('auto', { hardwareConcurrency: 4, deviceMemory: 2, devicePixelRatio: 2.75 });
ok(pw.qualityKey === 'low' && pw.dprCap === 1 && pw.labelCap === 8, 'weak auto -> unified low DPR 1 + few labels');
ok(pw.lodUpgrade === false && pw.antialias === false, 'weak auto -> LOD1 only, no MSAA');
ok(Q.contextAttrs(pw).powerPreference === 'low-power' && Q.contextAttrs(pw).preserveDrawingBuffer === true,
  'weak context attrs keep snapshot buffer');
const ps = Q.resolveProfile('auto', { hardwareConcurrency: 8, deviceMemory: 8, devicePixelRatio: 3 });
ok(ps.qualityKey === 'high' && ps.dprCap === 2 && ps.lodUpgrade === true, 'strong auto -> high, unified DPR cap 2');
// User choice wins; save-data still blocks the LOD0 download.
const forced = Q.resolveProfile('high', { hardwareConcurrency: 4, deviceMemory: 2, devicePixelRatio: 2 });
ok(forced.qualityKey === 'high' && /القرار لك/.test(forced.advisory), 'explicit high on weak respected + advisory');
const saver = Q.resolveProfile('high', { hardwareConcurrency: 8, deviceMemory: 8, saveData: true });
ok(saver.lodUpgrade === false, 'saveData blocks LOD upgrade even on high');
ok(Q.resolveProfile('bogus', {}).mode === 'auto', 'bogus mode sanitized to auto');

// Governor: downgrades under sustained slow frames, frozen while interacting.
const gov = Q.createGovernor(Q.resolveProfile('med', { hardwareConcurrency: 8, deviceMemory: 4, devicePixelRatio: 2 }));
let changed = null;
for (let i = 0; i < 80 && !changed; i++) { const r = gov.sample(40, {}); if (r.changed) changed = r; }
ok(changed && changed.dprScale < 1.5 && changed.reason === 'slow-frames', 'governor steps DPR down from unified med cap 1.5');
const frozen = Q.createGovernor(Q.resolveProfile('med', { devicePixelRatio: 2 }));
for (let i = 0; i < 200; i++) frozen.sample(60, { interacting: true });
ok(frozen.state().dprScale === frozen.state().cap, 'governor never resizes mid-drag');
const bone = Q.createGovernor(Q.resolveProfile('high', { devicePixelRatio: 3 }));
for (let i = 0; i < 400; i++) bone.sample(34, { boneMax: true });
ok(bone.state().dprScale >= 1.75, 'bone-max clarity floor held while frames tolerable');
const therm = Q.createGovernor(Q.resolveProfile('high', { devicePixelRatio: 3 }));
for (let i = 0; i < 3000; i++) therm.sample(80, {});
ok(therm.state().thermalLock === true && therm.state().dprScale >= therm.state().floor, 'thermal lock after repeated downgrades, floor respected');
ok(gov.sample(NaN, {}).changed === false, 'NaN frame sample ignored');

// Calm realistic lighting: warm rim, tissue roughness, bone least glossy.
const boneL = Q.lightingFor('bone', 'mid'), cartL = Q.lightingFor('cartilage', 'mid');
ok(boneL.fresnelColor[2] < boneL.fresnelColor[0], 'fresnel warm-neutral, never blue on ivory');
ok(boneL.specStrength < cartL.specStrength && boneL.roughness > cartL.roughness, 'bone rougher/less glossy than cartilage');
ok(boneL.gamma > 0.92 && boneL.exposure <= 1, 'gentler gamma/exposure than current FS wash');
ok(Q.lightingGLSL().includes('uFresCol') && Q.lightingGLSL().includes('apexLight'), 'GLSL lighting snippet exported');

// Calm palette audit against the real studio REAL_PAL values.
ok(Q.isCalm('#ead9b8') && Q.isCalm('#a03a34'), 'ivory bone + calm muscle red pass');
ok(!Q.isCalm('#00e5ff'), 'neon cyan rejected');
const realPal = { bone: '#ead9b8', muscle: '#a03a34', artery: '#c23b36', vein: '#4a6396', nerve: '#e6d28a' };
ok(Q.auditPalette(realPal).calm, 'studio realistic palette is calm');
ok(studio.includes("bone: '#ead9b8'"), 'audit anchored to actual studio palette');

// Layer budget: advisory fade, never hide a chosen layer, curSys exempt.
const plan = Q.layerPlan(pw, 'skeleton', { skeleton: 'show', muscles: 'show', nervous: 'show', cardiovascular: 'show', digestive: 'show', skin: 'hide' });
ok(plan.plan.skeleton === 'show' && plan.plan.skin === 'hide', 'current system exempt, hidden stays hidden');
ok(Object.values(plan.plan).every((v) => v !== 'hide' || v === plan.plan.skin), 'budget fades instead of hiding chosen layers');
ok(plan.fadedForBudget.length >= 1 && !!plan.note, 'budget fade explained to user');

// Saved-view quality stamp: non-destructive + sanitized import.
const view = { name: 'ركبة', cam: { yaw: 1 } };
const stamped = Q.withQuality(view, pw);
ok(!view.quality && stamped.quality.mode === 'auto' && stamped.name === 'ركبة', 'withQuality copies, never mutates');
ok(Q.sanitizeQuality({ mode: 'evil', dprCap: 99 }).mode === 'auto' && Q.sanitizeQuality({ dprCap: 99 }).dprCap === 2,
  'imported quality sanitized/clamped');
ok(Q.sanitizeQuality(null) === null, 'missing quality -> null');

// Honest source ceiling + precise integration points are part of the module.
ok(Q.SOURCE_LIMITS.some((s) => /3,398/.test(s)) && Q.SOURCE_LIMITS.some((s) => /No female/.test(s)),
  'source limits declared honestly');
ok(Q.INTEGRATION.length >= 6 && Q.INTEGRATION.every((s) => /apex-|index\.html/.test(s)),
  'integration points name exact files');

// Unified pixel ratio: PIXEL_RATIO/LABEL_CAP must mirror apex-vt.js QUALITY.
const vt = readFileSync(join(root, 'apex-vt.js'), 'utf8');
const qm = vt.match(/const QUALITY = \{ low: \{ dpr: ([\d.]+), labels: (\d+) \}, med: \{ dpr: ([\d.]+), labels: (\d+) \}, high: \{ dpr: ([\d.]+), labels: (\d+) \} \}/);
ok(!!qm, 'apex-vt.js QUALITY table found for drift check');
ok(Q.PIXEL_RATIO.low === +qm[1] && Q.PIXEL_RATIO.med === +qm[3] && Q.PIXEL_RATIO.high === +qm[5],
  'pixel ratio unified with renderer (1/1.5/2), no silent drift');
ok(Q.LABEL_CAP.low === +qm[2] && Q.LABEL_CAP.med === +qm[4] && Q.LABEL_CAP.high === +qm[6],
  'label caps unified with renderer (8/14/18)');
// Fragment budget on the measured 390x636 portrait stage.
ok(Q.backingPixels(390, 636, 1) === 390 * 636 && Q.backingPixels(390, 636, 2.75) > 1800000,
  'backing pixels: low tier 0.25MP vs native-dpr 1.88MP');
ok(Q.fragmentSaving(390, 636, 1, 2.75) > 0.85 && Q.fragmentSaving(390, 636, 0.85, 1) > 0.25,
  'weak tier saves >85% fragments vs native; 0.85 floor saves >25% vs 1.0');
ok(Q.backingPixels(0, 636, 1) === 0 && Q.fragmentSaving(390, 636, 1, 0) === 0, 'pixel helpers reject junk input');

// Context-loss guard: preventDefault (restore possible), callbacks, detach.
const listeners = {};
const fakeCanvas = { addEventListener: (t, f) => { (listeners[t] ||= []).push(f); },
  removeEventListener: (t, f) => { listeners[t] = (listeners[t] || []).filter((x) => x !== f); } };
let lostMsg = '', restoredMsg = '';
const guard = Q.attachContextGuard(fakeCanvas, { onLost: (e) => { lostMsg = e.message; },
  onRestored: (e) => { restoredMsg = e.message; } });
ok(Q.attachContextGuard(fakeCanvas, {}) === guard, 'context guard idempotent per canvas');
let prevented = false;
listeners.webglcontextlost[0]({ preventDefault: () => { prevented = true; } });
ok(prevented && guard.isLost() && guard.losses() === 1 && /ذاكرة/.test(lostMsg),
  'webglcontextlost preventDefault + calm Arabic status');
listeners.webglcontextrestored[0]();
ok(!guard.isLost() && /عاد/.test(restoredMsg), 'webglcontextrestored clears lost state');
guard.detach();
ok(listeners.webglcontextlost.length === 0 && Q.attachContextGuard(null) === null,
  'guard detach removes listeners; null canvas safe');
ok(/attachContextGuard\(cv/.test(vt) && /contextAttrs/.test(vt) && !/vec3\(0\.106,0\.141,0\.188\)/.test(vt), 'renderer wires context guard + attrs, warm bone rim');

// No grey / no dark / no neon in either studio palette (parsed, not copied).
ok(!Q.isCalm('#808080') && !Q.isCalm('#23272e') && !Q.isCalm('#00e5ff'), 'grey, dark and neon all rejected');
const parsePal = (re) => { const m = studio.match(re); const pal = {};
  for (const [, k, v] of m[1].matchAll(/["']?([\w-]+)["']?\s*:\s*["'](#[0-9a-f]{6})["']/g)) pal[k] = v; return pal; };
const realPalFull = parsePal(/var REAL_PAL = \{([^}]*)\}/);
ok(Object.keys(realPalFull).length >= 16 && Q.auditTissuePalette(realPalFull).ok,
  'studio REAL palette: no grey/dark/neon (' + Object.keys(realPalFull).length + ' tissues)');
const eduPal = parsePal(/"pal":\{([^}]*)\}/);
ok(Object.keys(eduPal).length >= 16 && Q.auditTissuePalette(eduPal).ok,
  'studio EDU palette: distinct but no grey/dark/neon');
ok(Q.colorReport('#808080').reasons.includes('grey') && Q.colorReport('#14181f').reasons.includes('dark')
  && Q.colorReport('#00e5ff').reasons.includes('neon'), 'colorReport names the failure reason');
ok(Q.colorReport(realPalFull.bone).ok && Q.colorReport(realPalFull.bone).lightness > 0.75,
  'bone stays bright ivory, never grey/dark');

console.log(`anatomy-quality-v10: ${n}/${n} PASS`);
