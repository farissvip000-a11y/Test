// Fariss 2026-12-28: muscle colours cut/patchy + clear Layers chooser +
// Medtastic comparison gaps (3-plane slice, complete offline packs).
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const studio = readFileSync(join(root, 'apex-anatomy-studio.js'), 'utf8');
const vt = readFileSync(join(root, 'apex-vt.js'), 'utf8');
const gen = readFileSync(join(root, 'scripts/gen-precache.mjs'), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('PASS', m); };

// Muscle colour family: no cyan/teal/orange muscles inside red layer.
ok(studio.includes("part.layer === 'muscles'"), 'muscle layer colour override');
ok(studio.includes('CLASS.pal.muscle'), 'muscles use muscle palette');
ok(/tendon\|\\btendinous\\b\|aponeurosis/.test(studio), 'tendons pale, not red/cyan');
ok(studio.includes('Math.max(-7, Math.min(7'), 'muscle shade steps clamped');
// Clear Layers button + chooser show/fade/hide + presets.
ok(studio.includes('🧩 الطبقات'), 'clear layers button in top bar');
ok(studio.includes('data-layers-chooser') || studio.includes('layersChooser'), 'layers chooser present');
for (const m of ['إظهار', 'تعتيم', 'إخفاء', 'عضلات + عظام', 'عضلات فقط', 'عظام فقط', 'أوعية + أعصاب', 'إظهار الكل'])
  ok(studio.includes(m), 'layers UI: ' + m);
ok(studio.includes('setLayerOpacity(k, mode === \'fade\' ? 0.3 : 1)'), 'fade is real opacity');
// 3-plane slice.
for (const m of ['Transverse', 'Sagittal', 'Coronal', 'clipAxis'])
  ok(vt.includes(m), 'slice: ' + m);
ok(vt.includes('allB.a[clipAxis]'), 'clip value follows chosen axis');
// Complete offline anatomy packs (head/trunk muscles, sensory, endocrine).
for (const f of ['muscles-head', 'muscles-trunk', 'sensory', 'endocrine']) {
  ok(existsSync(join(root, 'anatomy', f + '.glb')), f + ' exists');
  ok(vt.includes('./anatomy/' + f + '.glb'), f + ' in offline packs');
  ok(gen.includes('./anatomy/' + f + '.glb'), f + ' in precache list');
  ok(gen.includes('./anatomy/' + f + '-lod1.glb'), f + ' lod1 in precache list');
}
ok(vt.includes('…/48'), 'offline completeness denominator 48');
console.log(`anatomy-layers-medtastic-v10: ${n}/${n} PASS`);
