// v5.290 anatomy slice — textual + extracted-behaviour tests (no phone claim).
// 1) zero names before tap, one English name after, no FJ code without names.json
// 2) Sameh Doss 24-colour bones + dark rim in main viewer and living model
// 3) card/list docked below the stage (zero covering), exit reachable
// 4) overlay auto-hide top options + position tied to document+page (cap 300),
//    without breaking 100% transparency / drag / page-link saving
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const liv = readFileSync(new URL('../living-trial/index.html', import.meta.url), 'utf8');
const ov = readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url), 'utf8');
let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log('PASS', name); };
const paletteOf = (src) => {
  const m = src.match(/BONE_COLORS = \[([\s\S]*?)\n\s*\];/);
  assert.ok(m, 'BONE_COLORS block');
  return { rules: (m[1].match(/\[.*?, '#[0-9a-f]{6}'\]/g) || []).length,
           hexes: new Set(m[1].match(/#[0-9a-f]{6}/g)) };
};

// ---- 1) names: zero before tap, exactly one after, English only, no FJ ----
ok('label pool is exactly 1 (was 18; zoom tiers painted 6/12/18 pre-tap)', () => {
  assert.ok(idx.includes('for (let i = 0; i < 1; i++) { const d = h(\'div\', { class: \'an-lab\''));
  assert.ok(!idx.includes('zoomCap'), 'multi-label zoom cap removed');
  assert.ok(!idx.includes('chosen.forEach'), 'multi-label painter removed');
});
ok('drawLabels returns before painting when nothing tapped / quiz / labels off', () => {
  const di = idx.indexOf('function drawLabels()');
  const seg = idx.slice(di, idx.indexOf('let raf = 0;', di));
  assert.ok(seg.includes('if (quiz || !labelsOn || sel < 0'));
  assert.equal((seg.match(/d\.hidden = false/g) || []).length, 1, 'one tag unhidden');
  assert.ok(seg.includes('d.textContent = dispName(parts[sel])'));
});
ok('dispName: English only, FJ/ZA/Arabic/absent names.json never displayed', () => {
  const i = idx.indexOf('// Sameh Doss coloured bones (v5.290): identical');
  const j = idx.indexOf('const TYPE_EN', i);
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext("const NAMES={FJ1:{en:'femur'},FJ2:{en:'عظم الفخذ'}};" +
    'const nameOf=(p)=>NAMES[p.name]||{en:p.name};\n' + idx.slice(i, j) +
    '\nglobalThis.__t={dispName,boneColorHex,BONE_COLORS};', ctx);
  const t = ctx.__t;
  assert.equal(t.dispName({ name: 'FJ1' }), 'femur');
  assert.equal(t.dispName({ name: 'FJ2' }), 'Structure', 'Arabic en hidden');
  assert.equal(t.dispName({ name: 'FJ1234' }), 'Structure', 'no names.json -> no FJ code');
  assert.equal(t.dispName({ name: 'ZA99' }), 'Structure');
  assert.equal(t.boneColorHex('femur', 'FJ1'), '#3fa7d6');
  assert.equal(t.boneColorHex('ilium', 'FJ9'), '#2e7cd6');
});
ok('snapshot + quiz options go through dispName (no raw part.en)', () => {
  assert.ok(idx.includes('const selName = sel >= 0 && parts[sel] ? dispName(parts[sel])'));
  assert.ok(idx.includes('}, dispName(o))));'));
});

// ---- 2) Sameh Doss colours + dark rim, main + living + overlay identical ----
ok('palette identical in all three screens: 43 rules, 24 colours', () => {
  const a = paletteOf(idx), b = paletteOf(liv), c = paletteOf(ov);
  for (const p of [a, b, c]) { assert.equal(p.rules, 43); assert.equal(p.hexes.size, 24); }
  assert.deepEqual([...a.hexes].sort(), [...c.hexes].sort());
  assert.deepEqual([...b.hexes].sort(), [...c.hexes].sort());
});
ok('main viewer paints bone parts and dark-rims them in the shader', () => {
  assert.ok(idx.includes("p.bone = isBonePart(p); if (p.bone) p.color = hexRgb(boneColorHex(p.en, p.name));"));
  assert.ok(idx.includes("const isBonePart = (p) => p.layer === 'skeleton' || p.type === 'عظم';"));
  assert.ok(idx.includes('attribute float bone;'));
  assert.ok(idx.includes("gl.bindAttribLocation(p, 7, 'bone');"));
  assert.ok(idx.includes('boneA[vo + v] = p.bone ? 1 : 0;'));
  assert.ok(idx.includes('vec3(0.106,0.141,0.188)'), '#1b2430 rim');
  assert.ok(idx.includes('gl.vertexAttribPointer(7, 1, gl.FLOAT, false, 0, 0);'));
  assert.equal((idx.match(/if \(b\.bb\) gl\.deleteBuffer\(b\.bb\);/g) || []).length, 2);
});
ok('living model paints bone vertex colours, dark rim, no grey multipliers', () => {
  assert.ok(liv.includes('const boneC = isBoneMesh(m) ? new THREE.Color(boneColorOf(m)) : null;'));
  assert.ok(liv.includes("if(pk==='skeleton-thorax') return true;"));
  assert.ok(liv.includes('if (e.srcs.some(isBoneMesh)) applyBoneRim(mat);'));
  assert.ok(liv.includes('vec3(0.106,0.141,0.188)'), '#1b2430 rim');
  assert.ok(!liv.includes('0xa8a8a8'), 'jaw/teeth grey gone');
  assert.ok(!liv.includes('0xd8cfc0'), 'skull beige gone');
  assert.ok(!liv.includes('0x54402a'), 'brown emissive wash gone');
});

// ---- 3) zero covering: card/list below stage, exit reachable ----
ok('card/list/downloads/coverage are docked below the stage, not inside it', () => {
  assert.ok(idx.includes('stage.append(views);'));
  assert.ok(!idx.includes('stage.append(views, card, listPanel);'));
  assert.ok(!idx.includes('stage.append(dlPanel);'));
  assert.ok(!idx.includes('stage.append(covPanel);'));
  assert.ok(idx.includes('anOffBar, stage, card, listPanel, dlPanel, covPanel,'));
  assert.ok(idx.includes('.an>.an-card{position:static;inset:auto;bottom:auto;max-height:38dvh;'));
  assert.ok(idx.includes('.an>.an-list{position:static;inset:auto;width:auto;max-height:38dvh;'));
});
ok('exit reachable from docked card and list', () => {
  assert.ok(idx.includes("L('إغلاق البطاقة ✕', 'Close card ✕')"));
  assert.ok(idx.includes("onclick: () => { listPanel.hidden = true; } }, '✕')"));
});

// ---- 4) overlay auto-hide + per-page position, contracts preserved ----
ok('overlay head auto-hides in view mode only, wake re-arms', () => {
  assert.ok(ov.includes('function armHeadAutoHide()'));
  assert.ok(ov.includes("if (!S.open || S.minimized || S.mode !== 'view') return;"));
  assert.ok(ov.includes('setTimeout(function () { headTimer = 0; if (S.open && S.mode === \'view\') setHeadHidden(true); }, 3500)'));
  assert.ok(ov.includes('function wakeHead()'));
  assert.ok(ov.includes("els.sheet.addEventListener('pointerdown'"));
  assert.ok(ov.includes('clearTimeout(headTimer); setHeadHidden(false);'), 'picker shows options');
});
ok('overlay position tied to document+page with 300 cap, global fallback', () => {
  assert.ok(ov.includes("localStorage.getItem('apex.axo.posByPage')"));
  assert.ok(ov.includes('function savePosForPage(dx, dy)'));
  assert.ok(ov.includes('if (keys.length > 300)'));
  assert.ok(ov.includes('savePosForPage(start.cur.dx, start.cur.dy);'), 'drag saves per page');
  assert.ok(ov.includes('var p = (key && posByPage()[key]) || JSON.parse(localStorage.getItem(\'apex.axo.pos\')'));
});
ok('overlay contracts untouched: 100% transparent bg, drag, 300 page links', () => {
  assert.ok(ov.includes('S.renderer.setClearColor(0x000000, 0);'));
  assert.ok(ov.includes("els.gripBtn.addEventListener('pointerdown'"));
  assert.ok(ov.includes("localStorage.getItem('apex.axo.pageLinks')"));
  assert.ok(ov.includes('if (keys.length > 300) keys.sort(function (a, b) { return all[a].ts - all[b].ts; })'));
  assert.ok(ov.includes('background:transparent;pointer-events:none'));
});

console.log(`\n${pass} PASS / 0 FAIL — v5290 anatomy (textual/extracted, DEVICE UNVERIFIED)`);
