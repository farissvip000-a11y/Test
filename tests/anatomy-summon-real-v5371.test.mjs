// v5.371 Fariss rated anatomy summon 1/10: black bone, rotate/drag not
// distinguished, appears anywhere, messy. Latest: «ألوان العظم حقيقية أهم شيء».
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const ov = readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url), 'utf8');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1. Real bone colours: ivory palette, no saturated rainbow on bone surface
ok(ov.includes("REAL_BONE = ['#ead9b8'"), 'overlay real bone ivory');
ok(!/PART_COLORS = \['#e63946'/.test(ov), 'overlay parts not rainbow');
ok(ov.includes("'#efdfba','#dcc096'"), 'overlay part shades are bone tones');
ok(vt.includes("REAL_BONE = ['#ead9b8'"), 'main viewer real bone ivory');
ok(!/PART_COLORS = \['#e63946'/.test(vt), 'main viewer parts not rainbow');

// 2. Black bone root cause: LOD1 packs have NO normals; compute them
ok(ov.includes('computeVertexNormals'), 'normals computed when pack lacks them');
ok(ov.includes('ensureNormals(o)'), 'every summoned mesh gets normals');
ok(ov.includes('flatShading: !(mesh.geometry'), 'flat fallback only without normals');

// 3. Rotate vs drag فرز: bone drag rotates, pinch zooms, grip moves only
ok(ov.includes('S.controls.enablePan = false'), 'pan off');
ok(ov.includes('ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE'), 'touch map rotate/pinch');
ok(!ov.includes('wireBoneMove(S.renderer.domElement)'), 'no long-press/two-finger move on bone');
ok(ov.includes("✥ تحريك"), 'labelled move grip');

// 4. Place: hides outside its reader, returns inside, closes if reader gone
ok(ov.includes('function readerVisible(root)'), 'reader visibility check');
ok(ov.includes('function placeGuard()'), 'place guard');
ok(ov.includes('S.autoHidden = true'), 'auto-hides outside reader');
ok(ov.includes('if (root && !root.isConnected) { close(); return; }'), 'closes when reader gone');
ok(ov.includes('!readerVisible(root)) { autoKey = null; return; }'), 'no auto-open outside visible reader');

// 5. Mess: one compact pill, no tools column / toggle / min / auto-hide
ok(!ov.includes("class: 'axo-tools'"), 'no side tools column');
ok(!ov.includes('axo-toggle'), 'no toggle button');
ok(!ov.includes('els.minBtn'), 'no minimize button');
ok(ov.includes('border-radius:99px;box-shadow:0 6px 20px'), 'compact pill toolbar');
ok(ov.includes('no auto-hide dance'), 'toolbar never dances');

// 6. Quality: full pack preferred, LOD1 offline fallback
ok(ov.includes("pk0.replace(/-lod1$/, '')"), 'full pack preferred');
ok(ov.includes('packMap[lod] = lod'), 'lod1 fallback on fetch failure');

console.log(`anatomy-summon-real-v5371: ${n}/${n} PASS`);
