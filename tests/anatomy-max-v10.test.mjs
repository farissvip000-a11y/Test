// MAX round (Fariss 2026-12-28 «أكمل طور ماكس»): saved views (name/rename/
// delete+undo/export/import, clip+peel in the view), derived muscle peel
// (counter, restore last/all, true muscles only), interactive planes.
// Conditions: BodyParts3D only, no invented structures, no female model,
// one tap-label, no floating controls, clear Arabic, light/offline/local.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const studio = readFileSync(join(root, 'apex-anatomy-studio.js'), 'utf8');
const peel = readFileSync(join(root, 'apex-anatomy-peel.js'), 'utf8');
const joint = readFileSync(join(root, 'apex-joint-motion.js'), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('PASS', m); };

// Load the shipped file with a minimal shell and run its pure helpers.
const sandbox = { console, setInterval: () => 0, localStorage: { getItem: () => null, setItem: () => {} } };
sandbox.window = sandbox;
vm.runInNewContext(studio, sandbox, { filename: 'apex-anatomy-studio.js' });
const max = sandbox.ApexAnatomyStudio.maxViews;
ok(max && typeof max.sanitize === 'function', 'max helpers exposed');
ok(max.planeAxes.transverse === 1 && max.planeAxes.sagittal === 0 && max.planeAxes.coronal === 2,
  'plane axes match viewer clipAxis (0 sagittal, 1 transverse, 2 coronal)');
ok(!max.layerKeys.includes('female-hra') && max.layerKeys.length === 13, '13 known layers, no female model key');

// Sanitizer: hostile/corrupt imported views cannot break the viewer.
ok(max.sanitize(null) === null && max.sanitize('x') === null && max.sanitize({}) === null, 'empty view rejected');
const bad = max.sanitize({ name: '<img src=x onerror=alert(1)>', curSys: 'female-hra',
  cam: { yaw: NaN, pitch: 9, dist: -1, t: [0, 0] },
  layers: { muscles: 1, evil: true }, opacity: { muscles: 5, nervous: NaN },
  clip: { on: 1, frac: 7, axis: 9 }, peel: [['a'.repeat(200), 'biceps brachii'], 'nope'],
  selName: 'x'.repeat(500) });
ok(bad && bad.curSys === null, 'unknown system dropped, never invented');
ok(bad.cam === null, 'non-finite camera dropped');
ok(bad.layers.muscles === true && !('evil' in bad.layers), 'unknown layer dropped');
ok(bad.opacity.muscles === 1 && !('nervous' in bad.opacity), 'opacity clamped, NaN dropped');
ok(bad.clip.frac === 1 && bad.clip.axis === 1, 'clip frac/axis clamped to safe values');
ok(JSON.stringify(bad.peel) === JSON.stringify([['biceps brachii']]), 'peel names capped/filtered');
ok(bad.selName === null, 'oversized selection name dropped');
const good = max.sanitize({ name: '  ساعد أمامي  ', curSys: 'muscles',
  cam: { yaw: 1, pitch: 0.2, dist: 2, t: [0, 1, 0] }, layers: { skeleton: true },
  clip: { on: true, frac: 0.4, axis: 2 }, peel: [['flexor carpi radialis']] });
ok(good.name === 'ساعد أمامي' && good.curSys === 'muscles' && good.clip.axis === 2 && good.id,
  'valid view kept with id, name trimmed');
ok(max.sanitize(good).id === good.id, 'sanitize is idempotent (import dedupe works)');

// Peel targets true muscles only.
for (const m of ['biceps brachii', 'rectus femoris', 'deltoid']) ok(max.isTrueMuscleName(m), 'true muscle: ' + m);
for (const m of ['calcaneal tendon', 'plantar aponeurosis', 'fascia lata', 'flexor retinaculum of wrist', 'anterior cruciate ligament'])
  ok(!max.isTrueMuscleName(m), 'not peeled as muscle: ' + m);

// Views UI: naming, rename, delete+undo, export/import, all local.
for (const m of ['اسم العرض (اختياري)', 'إعادة تسمية', 'تأكيد الحذف؟', 'تراجع', 'تصدير العروض', 'استيراد العروض',
                 'apex-anatomy-views.json', '512 * 1024', 'لا عروض محفوظة بعد'])
  ok(studio.includes(m), 'views UI: ' + m);
ok(studio.includes('title.textContent = v.name'), 'view name rendered as text, never HTML');
ok(!studio.includes("el('b', null, v.name)"), 'old innerHTML name rendering gone');
ok(studio.includes('مساحة التخزين ممتلئة'), 'quota failure reported honestly, not fake-saved');
ok(studio.includes('الحد 30'), '30-view cap disclosed when trimming');

// Restore: real awaited load (no fixed timer), busy guard, exact state.
ok(studio.includes('await A.openSystem(v.curSys)'), 'restore awaits the real system load');
ok(!studio.includes('setTimeout(r, 900)') && !studio.includes('setTimeout(function (r) { setTimeout'), 'no fixed-timer restore race');
ok(studio.includes('__apexViewRestoring'), 'concurrent restores blocked');
ok(studio.includes('A.setClip(v.clip.on, v.clip.frac, v.clip.axis)'), 'clip state restored from view');
ok(studio.includes('x.layer === \'muscles\') x.visible = !peelSet[x.name]'), 'peel state restored from view');
ok(studio.includes('curHidden'), 'hidden current system saved/restored');
ok(studio.includes('x.name === v.selName && x.visible'), 'selection restored only if visible (one label)');
ok(studio.includes('تغيّر النظام أثناء الاستعادة'), 'mid-restore system change aborts honestly');

// Peel: counter, restore last/all, system-scoped, selected muscle kept.
for (const m of ['استعد كل التقشير', 'استعد آخر طبقة', 'قشّر طبقة عمق كاملة', 'معاينة:'])
  ok(studio.includes(m), 'peel UI: ' + m);
for (const m of ['لا تقشير حاليًا', 'طبقات عمق تشريحية', 'REGION_AR'])
  ok(peel.includes(m), 'peel engine: ' + m);
ok(studio.includes('unpeelAllB.disabled = !st.layers'), 'restore buttons disabled when nothing peeled');

// Planes: interactive buttons apply the real clip, then reveal the model.
for (const m of ['مستعرض Transverse', 'سهمي Sagittal', 'إكليلي Coronal', 'إيقاف المقطع',
                 'A.setClip(axis !== null', 'syncClipUI()', 'closeDrawers(); /* reveal the sliced model'])
  ok(studio.includes(m), 'planes: ' + m);
for (const m of ['dorsiflexion', 'plantarflexion', 'opposition', 'Flexion', 'Extension'])
  ok(joint.toLowerCase().includes(m.toLowerCase()), 'movement term: ' + m);
ok(!studio.includes('استخدم أزرار المقطع في الأدوات لرؤيتها'), 'static-only planes text replaced by real buttons');

// Published behaviour untouched: layers chooser + presets still present.
for (const m of ['الطبقات', 'إظهار', 'تعتيم', 'إخفاء', 'عضلات + عظام', 'إظهار الكل'])
  ok(studio.includes(m), 'published layers kept: ' + m);
ok(!/position:\s*fixed/.test(studio.slice(studio.indexOf('MAX round: saved views'))), 'no floating controls added');

// Full colour audit: every real part (2,400 names) x edu/real — no grey
// voids, no dark blobs, tissue identity stable across layers.
const names = JSON.parse(readFileSync(join(root, 'anatomy/names.json'), 'utf8'));
const hsl = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, sat, l]; };
for (const mode of ['edu', 'real']) {
  let grey = 0, dark = 0, total = 0;
  for (const v of Object.values(names)) {
    const c = sandbox.ApexStudioColor({ en: v.en, name: v.en, layer: v.system, type: v.type,
      _origColor: [0.85, 0.83, 0.78] }, mode);
    const [, sat, l] = hsl(c); total++;
    if (sat < 0.08) grey++; if (l < 0.16) dark++;
  }
  ok(total === 3398 && grey === 0 && dark === 0, `colour audit ${mode}: ${total} parts, 0 grey, 0 dark`);
}
const hueOf = (en, layer, type, mode = 'edu') =>
  hsl(sandbox.ApexStudioColor({ en, name: en, layer, type, _origColor: [0.85, 0.83, 0.78] }, mode))[0];
ok(hueOf('sacrum', 'skeleton', 'عظم') > 25 && hueOf('sacrum', 'skeleton', 'عظم') < 55, 'sacrum is bone ivory, not grey');
ok([hueOf('diaphragm', 'respiratory', 'عضو تنفسي')].some(h => h < 20 || h > 340), 'diaphragm is muscle red, not teal');
ok([hueOf('tongue', 'digestive', 'عضو هضمي')].some(h => h < 20 || h > 340), 'tongue is muscle red, not orange');
ok(hueOf('tibial nerve', 'lower-exact', 'عصب') > 35 && hueOf('tibial nerve', 'lower-exact', 'عصب') < 65,
  'lower-exact nerve is nerve-yellow, not blue');
ok(hueOf('anterior cruciate ligament', 'lower-exact', 'رباط') > 30, 'cruciate ligament is straw, not blue');
ok([hueOf('extensor digitorum', 'sensory', 'عضو حسي')].some(h => h < 20 || h > 340), 'forearm extensor is muscle red, not cyan');
const realMuscle = sandbox.ApexStudioColor({ en: 'biceps brachii', layer: 'muscles', _origColor: [0.85, 0.83, 0.78] }, 'real');
ok(JSON.stringify(realMuscle) !== JSON.stringify([0.85, 0.83, 0.78]) && (hsl(realMuscle)[0] < 20 || hsl(realMuscle)[0] > 340),
  'real mode: GLB default ivory never paints muscle');
for (const neon of ['#67e8f9', '#2dd4bf', '#4ade80', '#fb923c', '#ef4444'])
  ok(!studio.includes(neon), 'neon/jumbled colour gone: ' + neon);
ok(studio.includes('function paintLegend()') && studio.includes('REAL_PAL'), 'legend matches active colour mode');
ok(studio.includes('function syncDepth()'), 'depth sync hook retained after slider removal');
ok(studio.includes('grid-template-columns:repeat(auto-fill,minmax(128px,1fr))'), 'legend two columns, no wasted void');


// Shader regression (2026-12-28, model invisible in EVERY system): FS used
// clipAxis without declaring it, so the whole program failed to compile.
// Every uniform the JS side uploads, or any shader declares, must be
// declared in each shader that uses it.
const vt = readFileSync(join(root, 'apex-vt.js'), 'utf8');
const shaderOf = (name) => {
  const m = vt.match(new RegExp('const ' + name + " = '([^']*)'"));
  assert(m, name + ' shader literal found'); return m[1];
};
const declaredIn = (src) => new Set([...src.matchAll(/uniform\s+\w+\s+(\w+)\s*;/g)].map(m => m[1]));
const shaders = { VS: shaderOf('VS'), FS: shaderOf('FS'), FSID: shaderOf('FSID') };
const uniformCandidates = new Set();
for (const src of Object.values(shaders)) for (const u of declaredIn(src)) uniformCandidates.add(u);
for (const m of vt.matchAll(/gl\.uniform\w+\(U\(\w+,\s*'(\w+)'\)/g)) uniformCandidates.add(m[1]);
ok(uniformCandidates.has('clipAxis') && declaredIn(shaders.FS).has('clipAxis'),
  'FS declares uniform float clipAxis (invisible-model regression)');
for (const [name, src] of Object.entries(shaders)) {
  const declared = declaredIn(src);
  const used = [...uniformCandidates].filter(u => new RegExp('\\b' + u + '\\b').test(src));
  const missing = used.filter(u => !declared.has(u));
  ok(missing.length === 0, `${name}: every used uniform declared (${used.length} used, missing: ${missing.join(',') || 'none'})`);
}

// Colour regression (2026-12-28): GLB vertex colours are pack-uniform —
// respiratory all pale pink-red, urinary all red. Real mode must not let
// _origColor bypass tissue identity/palettes ever again.
const packOrig = { respiratory: [0.83, 0.54, 0.54], urinary: [0.55, 0.30, 0.35] };
for (const sys of ['respiratory', 'urinary']) {
  const parts = Object.values(names).filter(v => v.system === sys);
  const uniq = new Set(parts.map(v => sandbox.ApexStudioColor(
    { en: v.en, name: v.en, layer: sys, type: v.type, _origColor: packOrig[sys] }, 'real')
    .map(x => x.toFixed(3)).join(',')));
  ok(parts.length === (sys === 'respiratory' ? 36 : 17) && uniq.size > 3,
    `${sys} real mode: ${parts.length} parts, ${uniq.size} colours, not one pack colour`);
}
const realHue = (en, layer, type, orig) =>
  hsl(sandbox.ApexStudioColor({ en, name: en, layer, type, _origColor: orig }, 'real'));
ok(realHue('superior pulmonary vein', 'respiratory', 'عضو تنفسي', packOrig.respiratory)[0] > 180,
  'respiratory vein is muted blue, not pack pink-red');
ok(realHue('thyroid cartilage', 'respiratory', 'عضو تنفسي', packOrig.respiratory)[0] > 180,
  'respiratory cartilage is pale blue, not pack pink-red');
ok(realHue('main bronchus', 'respiratory', 'عضو تنفسي', packOrig.respiratory)[2] >
   realHue('pulmonary artery', 'respiratory', 'عضو تنفسي', packOrig.respiratory)[2],
  'bronchus lighter rose-taupe than artery red');
ok(realHue('kidney', 'urinary', 'عضو بولي/تناسلي', packOrig.urinary)[2] < 0.45 &&
   realHue('urinary bladder', 'urinary', 'عضو بولي/تناسلي', packOrig.urinary)[2] > 0.55,
  'kidney calm reddish-brown, bladder pale rose-tan, not uniform red');

// Tendinous = tendon tissue; semitendinosus stays a true muscle.
ok(realHue('common tendinous ring', 'muscles', 'عضلة', [0.7, 0.21, 0.19])[2] > 0.6,
  'common tendinous ring is pale tendon, not muscle red');
ok(realHue('semitendinosus', 'muscles', 'عضلة', [0.7, 0.21, 0.19])[0] < 20,
  'semitendinosus stays muscle red');
ok(!max.isTrueMuscleName('common tendinous ring') && max.isTrueMuscleName('semitendinosus'),
  'peel: tendinous ring excluded, semitendinosus peeled as muscle');

// Dead female-hra colour-table entries removed; index slot kept so CLASS.m
// category indices never shift, and a stray class hit still colours safely.
ok(!('female-hra' in sandbox.ApexAnatomyStudio.palette) &&
   !('female-hra' in sandbox.ApexAnatomyStudio.realPalette),
  'female-hra gone from edu+real colour tables');
ok(sandbox.ApexAnatomyStudio.cats.length === 18 && sandbox.ApexAnatomyStudio.cats[6] === 'female-hra',
  'cats index slot kept (no CLASS.m index shift)');
ok(sandbox.ApexStudioColor({ en: 'uterus', name: 'uterus', layer: 'urinary', type: '' }, 'real')
  .every(x => Number.isFinite(x)), 'stray female-hra class hit still returns a safe colour');

console.log(`anatomy-max-v10: ${n}/${n} PASS`);
