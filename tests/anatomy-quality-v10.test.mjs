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
ok(pw.qualityKey === 'low' && pw.dprCap <= 1.25 && pw.labelCap === 8, 'weak auto -> low DPR + few labels');
ok(pw.lodUpgrade === false && pw.antialias === false, 'weak auto -> LOD1 only, no MSAA');
ok(Q.contextAttrs(pw).powerPreference === 'low-power' && Q.contextAttrs(pw).preserveDrawingBuffer === true,
  'weak context attrs keep snapshot buffer');
const ps = Q.resolveProfile('auto', { hardwareConcurrency: 8, deviceMemory: 8, devicePixelRatio: 3 });
ok(ps.qualityKey === 'high' && ps.dprCap === 2.5 && ps.lodUpgrade === true, 'strong auto -> high, bone-sharp DPR');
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
ok(changed && changed.dprScale < 1.75 && changed.reason === 'slow-frames', 'governor steps DPR down on slow frames');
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
ok(Q.sanitizeQuality({ mode: 'evil', dprCap: 99 }).mode === 'auto' && Q.sanitizeQuality({ dprCap: 99 }).dprCap === 2.5,
  'imported quality sanitized/clamped');
ok(Q.sanitizeQuality(null) === null, 'missing quality -> null');

// Honest source ceiling + precise integration points are part of the module.
ok(Q.SOURCE_LIMITS.some((s) => /lymphatic/i.test(s)) && Q.SOURCE_LIMITS.some((s) => /No female/.test(s)),
  'source limits declared honestly');
ok(Q.INTEGRATION.length >= 6 && Q.INTEGRATION.every((s) => /apex-|index\.html/.test(s)),
  'integration points name exact files');
console.log(`anatomy-quality-v10: ${n}/${n} PASS`);
