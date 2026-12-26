// mind-studio-phase1.test.mjs — Phase1 Mind Studio (Fariss 2026-12-23):
// five permanent node tools, + child / * sibling logic, simple add-topic
// dialog, full free format panel, 9 layouts x 5 directions, old «خريطة»
// button gone (single Mind Studio entry), legacy data conversion,
// ~100-node layout performance. Node only, no deps. DEVICE UNVERIFIED.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MP = createRequire(import.meta.url)(join(root, 'mind-parity-core.js'));
const studio = readFileSync(join(root, 'mind-studio.html'), 'utf8');
const core = readFileSync(join(root, 'apex-core.js'), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra); }
};

/* ---- five permanent tools: groups, labels, fixed positions, >=44px ---- */
const groups = [...studio.matchAll(/data-tool-group="(\w+)"/g)].map((m) => m[1]);
ok('five node-tool groups', JSON.stringify(groups) ===
  JSON.stringify(['more', 'text', 'child', 'sibling', 'move']), groups.join(','));
for (const label of ['...', '>T<', '>+<', '>*<', '◀', '▶'])
  ok('tool label ' + label, studio.includes(label));
ok('tools >=44px touch', /#nodeTools \.nt\{[^}]*width:44px;height:44px/.test(studio) &&
  /#nodeTools \.nt-move button\{width:44px;height:44px/.test(studio));
for (const pos of ['place("more",cx-hw-B-G,cy-hh-B-G)', 'place("text",cx+hw+G,cy-hh-B-G)',
  'place("child",cx+hw+G,cy-B/2)', 'place("sibling",cx-hw-B-G,cy+hh+G)',
  'place("move",cx-B,cy+hh+G,B*2)'])
  ok('fixed position ' + pos.slice(6, 14), studio.includes(pos));
ok('tools shown whenever a node is selected',
  studio.includes('visibleSet(m).has(sel)') && studio.includes('wrap.classList.add("on")'));

/* ---- + child / * sibling / reorder logic ---- */
const m = { id: 'm1', title: 't', roots: ['r'], relations: [],
  nodes: { r: { id: 'r', text: 'root', parent: null, children: [], x: 0, y: 0, color: '#6948CC' } } };
const c1 = MP.addChildNode(m, 'r', 'ابن ١');
const c2 = MP.addChildNode(m, 'r', 'ابن ٢');
ok('+ creates direct child of selected', c1.parent === 'r' && m.nodes.r.children.includes(c1.id));
const sib = MP.addSiblingNode(m, c1.id, 'أخ');
ok('* creates sibling right after selected', sib.parent === 'r' &&
  m.nodes.r.children.indexOf(sib.id) === m.nodes.r.children.indexOf(c1.id) + 1);
const grand = MP.addChildNode(m, c1.id, 'حفيد');
ok('child inherits branch colour', grand.color === c1.color);
const rootSib = MP.addSiblingNode(m, 'r', 'جذر أخ');
ok('* on root creates sibling root', rootSib.parent === null && m.roots.includes(rootSib.id));
ok('◀▶ reorder among siblings', MP.moveNode(m, sib.id, -1) &&
  m.nodes.r.children[0] === sib.id && MP.moveNode(m, sib.id, 1) &&
  m.nodes.r.children[1] === sib.id);
ok('reorder stops at ends', !MP.moveNode(m, m.nodes.r.children[0], -1));

/* ---- simple add-topic dialog ---- */
for (const piece of ['إضافة الموضوع', 'id="addDlgInput"', '⊞*', '⊞+', '>موافق<', '>إلغاء<',
  'data-addmode="sibling"', 'data-addmode="child"'])
  ok('add dialog has ' + piece, studio.includes(piece));
ok('dialog focuses input immediately (keyboard)',
  /inp\.focus\(\); inp\.select\(\)/.test(studio));
ok('Enter confirms dialog', studio.includes('e.key==="Enter"') &&
  studio.includes('confirmAddDialog()'));
ok('+ and * open only the simple dialog',
  studio.includes('function addChild(){openAddDialog("child");}') &&
  studio.includes('function addSibling(){openAddDialog("sibling");}'));

/* ---- full free format panel ---- */
for (const piece of ['لوحة التنسيق', 'fmtToggle', 'Pt', 'fmtAlign', 'لون النص',
  'مستدير', 'بيضاوي', 'منقط', 'خط متصل', 'متقطع', 'سماكة خط الفرع',
  'تعبئة العقدة', 'إطار العقدة', 'الحد الأدنى للحجم', 'اقتصاصها للتشكيل',
  'مربع', 'دائرة', 'input type="color"'])
  ok('format panel has ' + piece, studio.includes(piece));
ok('no PRO lock anywhere in studio', !/🔒|pro-lock|قفل PRO|PRO فقط/i.test(studio));
const fmt = MP.normalizeFmt({ bold: 1, pt: 99, shape: 'dotted', lineStyle: 'dashed',
  lineWidth: 3, fill: '#ffffff', border: 'red', minW: 200, imgCrop: 'circle' });
ok('fmt normalization clamps + validates', fmt.bold === true && fmt.pt === 40 &&
  fmt.shape === 'dotted' && fmt.lineStyle === 'dashed' && fmt.fill === '#ffffff' &&
  fmt.border === null && fmt.minW === 200 && fmt.imgCrop === 'circle');
ok('fmt defaults complete', Object.keys(MP.defaultFmt()).length === 15);

/* ---- detailed layouts: 9 modes x 5 directions, applied for real ---- */
ok('9 layout modes', MP.LAYOUT_MODES.length === 9 &&
  ['origin', 'free', 'horizontal', 'vertical', 'list', 'topdown', 'linear', 'radial', 'matrix']
    .every((x) => MP.LAYOUT_MODES.includes(x)));
ok('5 layout directions', MP.LAYOUT_DIRS.length === 5 &&
  ['auto', 'clockwise', 'right', 'left', 'manual'].every((x) => MP.LAYOUT_DIRS.includes(x)));
for (const name of ['من الأصل', 'نموذج حر', 'أفقي', 'عمودي', 'القائمة',
  'من أعلى إلى أسفل', 'خطي', 'شعاعي', 'المصفوفة', 'تلقائي في اتجاه عقارب الساعة',
  'ضع الفروع يدويًا', 'layoutPreview', 'layoutApply', 'layoutCancel'])
  ok('layout dialog has ' + name, studio.includes(name));

function bigMap(target = 100) {
  const map = { id: 'big', title: 'big', roots: ['r'], relations: [],
    nodes: { r: { id: 'r', text: 'root', parent: null, children: [], x: 0, y: 0, color: '#6948CC' } } };
  let count = 1, frontier = ['r'];
  while (count < target) {
    const next = [];
    for (const pid of frontier) {
      for (let i = 0; i < 4 && count < target; i++) {
        next.push(MP.addChildNode(map, pid, 'عقدة ' + count).id); count++;
      }
    }
    frontier = next;
  }
  return map;
}
const big = bigMap(100);
ok('~100 node map built', Object.keys(big.nodes).length === 100);
for (const mode of MP.LAYOUT_MODES) {
  for (const dir of MP.LAYOUT_DIRS) {
    Object.values(big.nodes).forEach((n, i) => { n.x = 9999 + i; n.y = -9999 - i; });
    const before = JSON.stringify(Object.values(big.nodes).map((n) => [n.x, n.y]));
    const t0 = performance.now();
    MP.layoutDetailed(big, mode, dir);
    const ms = performance.now() - t0;
    const finite = Object.values(big.nodes).every((n) => isFinite(n.x) && isFinite(n.y));
    const moved = JSON.stringify(Object.values(big.nodes).map((n) => [n.x, n.y])) !== before;
    const expectMove = mode !== 'free' && dir !== 'manual';
    ok(`layout ${mode}/${dir} finite${expectMove ? '+applied' : '+keeps positions'} (${ms.toFixed(1)}ms)`,
      finite && (expectMove ? moved : !moved) && ms < 100);
  }
}
// direction actually changes geometry
MP.layoutDetailed(big, 'horizontal', 'right');
const rightX = Math.max(...Object.values(big.nodes).map((n) => n.x));
MP.layoutDetailed(big, 'horizontal', 'left');
const leftX = Math.min(...Object.values(big.nodes).map((n) => n.x));
ok('right/left directions mirror', rightX > 200 && leftX < -200, `${rightX}/${leftX}`);

/* ---- old «خريطة» gone: single Mind Studio entry, no old UI ---- */
ok('no mindmap nav entry', !core.includes("['mindmap'") && !core.includes('nav_mindmap'));
ok('no old mindmap loader/bootstrap', !core.includes('loadMindmap') &&
  !core.includes('apex-mindmap.js') && !core.includes('＋ خريطة'));
ok('single mindstudio nav entry', (core.match(/\['mindstudio', 'map'/g) || []).length === 1);
ok('bottom nav label is Mind Studio', core.includes("mindstudio: ['Mind Studio', 'Mind Studio']"));
ok('legacy #/mindmap redirects to studio (no UI)',
  core.includes("parts[0] === 'mindmap' ? 'mindstudio'"));
ok('floaters hidden inside studio', core.includes('FLOATER_SEL') &&
  ['#apex-ai-fab', '#zb-boot-fab', '.zb-fab', '#apex233-btn', '#apex-f100-btn', '.fp-root']
    .every((x) => core.includes(x)));

/* ---- APEX identity, legacy data preserved + converted ---- */
ok('APEX identity tokens in studio', studio.includes('--accent:#6948CC') &&
  studio.includes('--navy:#172554') && studio.includes('IBM Plex Sans Arabic'));
ok('separate black theme removed', !studio.includes('#101013') && !studio.includes('#141416'));
const legacy = { id: 'old-1', title: 'خريطة تشريح قديمة', root: {
  id: 'a', text: 'Lower Limb', children: [
    { id: 'b', text: 'Femur', desc: 'أطول عظم', color: '#2e7cd6', fj: 'FMA1', children: [
      { id: 'c', text: 'Head', collapsed: true, children: [] }] },
    { id: 'd', text: 'Tibia', children: [] }] } };
const converted = MP.convertLegacyMap(legacy);
ok('legacy map converted with data', converted && converted.title === legacy.title &&
  converted.legacyId === 'old-1' && Object.keys(converted.nodes).length === 4);
const femur = Object.values(converted.nodes).find((n) => n.text === 'Femur');
ok('legacy notes/colour/3D link preserved', femur.notes.includes('أطول عظم') &&
  femur.color === '#2e7cd6' && femur.legacy.fj === 'FMA1');
ok('v5.399 made maps deleted, no legacy re-import before clear', studio.includes('clearMadeMapsDirect') &&
  studio.includes('deleteDatabase') && !studio.includes('seedMaps'));
ok('autosave IndexedDB kept', studio.includes('MP.store.save') &&
  studio.includes('autosaveMap'));

/* ---- migrate: old stored maps keep working ---- */
const oldStored = { id: 'x', title: 'old', layout: 'tree-left', styleId: 'fariss-dark',
  roots: ['r'], relations: [], nodes: { r: { id: 'r', text: 'r', parent: null,
    children: [], x: 0, y: 0, shape: 'ellipse' } } };
MP.migrate(oldStored);
ok('migrate normalizes layout/style/fmt', oldStored.layout === 'horizontal' &&
  oldStored.layoutDir === 'left' && oldStored.styleId === 'apex' &&
  oldStored.nodes.r.fmt.shape === 'ellipse');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
