// v5.368 Fariss: anatomy ONE floating label only («واحد فقط»).
// Screenshot defect: femur tapped, 8 phalanx labels + femur shown, and the
// explanation card clipped its own text. Root causes: bone tap rendered
// bone name + every derived part label at once (pool of 12), and the studio
// panel capped card height at 24dvh inside a 30dvh panel.
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const studio2 = readFileSync(new URL('../apex-anatomy-studio.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const muse = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL') + ' ' + n); };

ok('label pool is exactly one element', vt.includes('for (let i = 0; i < 1; i++)') && !vt.includes('for (let i = 0; i < 12; i++)'));
ok('drawLabels builds exactly one item', vt.includes('const items = [bp') && vt.includes('exactly one item, by construction'));
ok('no bone name + all parts at once', !vt.includes('...bp.map'));
ok('related/neighbour labels hard-empty', vt.includes('no related/neighbour labels ever') && vt.includes('relSet.clear(); relFor = sel;\n      return [];'));
ok('zero labels before tap kept', vt.includes('quiz || !labelsOn || sel < 0'));
ok('bone parts picked one at a time in card', vt.includes('Coloured bone parts') && vt.includes('choose(p.i, false, label)'));
ok('second tap same bone selects nearest part only', vt.includes('second tap on the SAME bone') && vt.includes('choose(k, false, best)'));
ok('derived part still labelled derived', vt.includes('Derived region of'));
ok('tap empty clears part + label', vt.includes('sel = -1; selBonePart = null;'));
ok('labelCount exposed for device proof', vt.includes('labelCount: () => labPool.filter'));
ok('card no longer height-clipped', studio2.includes('.an-studio-root .an-card{position:static!important;inset:auto!important;max-height:none!important;overflow:visible!important'));
ok('panel scrolls as one, bar sticky', studio2.includes('max-height:min(62dvh,560px);overflow:auto') && studio2.includes('.apex238-panelbar{position:sticky'));
ok('landscape panel reserved side, full height', studio2.includes('@media (min-width:760px) and (orientation:landscape){.an-studio-root .apex238-panel{top:64px;bottom:88px'));
ok('index busts anatomy files to 5.376', idx.includes('apex-vt.js?v=5.376') && idx.includes('apex-anatomy-studio.js?v=5.376'));
ok('SW 5.376', sw.includes("SW_VERSION = '5.376'"));
ok('Zolai button forbidden from top chrome zone', muse.includes('FAB_TOP_LIMIT = 76') && muse.includes('Math.max(FAB_TOP_LIMIT'));
ok('stuck-over-search saved position reset', muse.includes('if (saved.y < FAB_TOP_LIMIT) fabReset()'));
ok('drag always ends (cancel/lost/blur/hidden)', muse.includes('lostpointercapture') && muse.includes("addEventListener('blur', endDrag)") && muse.includes('document.hidden) endDrag()'));
ok('missed pointerup cannot stick drag', muse.includes("e.pointerType === 'mouse' && !e.buttons"));
ok('long-press unsticks button to default', muse.includes("fab.addEventListener('contextmenu'"));

// v5.368b Fariss: coloured bone parts + part name on press + single bone
// max clarity/quality + button freeze after femur + move bone any
// direction inside PPT/PDF.
const ov = readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url), 'utf8');

const v5238 = readFileSync(new URL('../apex-v5238.js', import.meta.url), 'utf8');
ok('parts painted per-vertex on selected bone', vt.includes('applyBoneColors') && vt.includes('PART_COLORS') && vt.includes('bufferSubData(gl.ARRAY_BUFFER, seg.v0 * 12'));
ok('pressed part brighter, rest muted', vt.includes('bi === selIdx ? 1.25 : 0.55'));
ok('colours restore on deselect', vt.includes('b.colArr.set(orig, seg.v0 * 3)'));
ok('chips carry part colours', vt.includes("b.style.borderColor = partColor(bi)"));
ok('single bone max quality dpr 2.5 + closer frame', vt.includes('Math.min(2.5, window.devicePixelRatio') && vt.includes('boneMax ? 4.3 : 5.2'));
ok('ghost fainter, selected contrast boost', vt.includes('ghost?0.07:1.0') && vt.includes('col*1.10'));
ok('freeze: ghost pass skipped during fly', vt.includes('const needGhost=!anim&&'));
ok('freeze: no backdrop blur over canvas', !studio2.includes('box-shadow:var(--shadow);backdrop-filter'));
ok('freeze: no second camera fly in refit', !v5238.includes('A.frameSel()'));
ok('freeze: entry scan throttled + hidden guard', studio2.includes('tickN % 5 === 1') && studio2.includes('if (document.hidden) return;'));
ok('overlay: move any direction clamp 70px reachable', ov.includes('moveSheetTo') && ov.includes('window.innerWidth - 70 - baseL') && !ov.includes('Math.min(60, dx)'));
ok('overlay: grip always visible outside head', ov.includes('els.toggleBtn, els.gripBtn, head') && ov.includes("text: '✥'"));
ok('overlay: two-finger + long-press move bone', ov.includes('wireBoneMove') && ov.includes("'move2'") && ov.includes('420'));
ok('overlay: coloured parts + part name on press', ov.includes('axoPartColors') && ov.includes('bonePartNameAt') && ov.includes('showPartName'));
ok('overlay: max quality pixel ratio', ov.includes('Math.min(window.devicePixelRatio || 1, 2.5)'));
ok('overlay cache-busted 5.376', readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes('apex-anatomy-overlay.js?v=5.376'));
console.log(`anatomy-one-label-v5368: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
