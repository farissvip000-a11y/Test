// v5.414 Fariss: «مناطق» (every component of a region across systems,
// show/hide by system/side/component, absent declared, derived grouping
// labelled) + tap-dimming root causes after the v5.403 offscreen pick:
// ghost pass skipped during the 680ms fly-to, DPR boost resizing the
// canvas mid-tap, and the ID pass vertex-processing the whole scene
// before a synchronous readPixels.
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const names = JSON.parse(readFileSync(new URL('../anatomy/names.json', import.meta.url), 'utf8'));
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

/* ---- functional: real classifier over the real 2400-element index ---- */
const a = vt.indexOf('const REGIONS = [');
const b = vt.indexOf('// ---------------- names index', a);
const { REGIONS, regionOfMeta, regionMembers, regionCat } = new Function('NAMES', 'window',
  vt.slice(a, b) + '\nreturn { REGIONS, regionOfMeta, regionMembers, regionCat };')(names, {});
t('six regions', REGIONS.length === 6 && REGIONS[0].id === 'upper');
const counts = Object.fromEntries(REGIONS.map((r) => [r.id, regionMembers(r.id).length]));
t('region counts from actual data (upper 322, lower 475, head 509, thorax 609, abdomen 436, back 110)',
  counts.upper === 322 && counts.lower === 475 && counts.head === 509 &&
  counts.thorax === 609 && counts.abdomen === 436 && counts.back === 110);
const cats = (id) => { const o = {}; for (const x of regionMembers(id)) o[regionCat(x)] = (o[regionCat(x)] || 0) + 1; return o; };
const up = cats('upper');
t('Upper Limb actual: bones 64, muscles 102, joints/ligaments 4, vessels 152, nerves 0 (absent, not invented)',
  up.bones === 64 && up.muscles === 102 && up.joints === 4 && up.vessels === 152 && !up.nerves);
const lo = cats('lower');
t('Lower Limb actual: bones 66, muscles 121, joints/ligaments 86, nerves 60, vessels 114, lymphatic 14, skin 14',
  lo.bones === 66 && lo.muscles === 121 && lo.joints === 86 && lo.nerves === 60 &&
  lo.vessels === 114 && lo.lymphatic === 14 && lo.skin === 14);
const union = new Set(Object.keys(names).filter((fj) => regionOfMeta(names[fj]).length));
t('2342/2400 elements assigned to >=1 region, 58 honestly unassigned', union.size === 2342);
const find = (en) => Object.entries(names).filter(([, v]) => v.en === en).map(([, v]) => regionOfMeta(v).join(','));
t('humerus/brachialis/axillary artery in Upper Limb only',
  find('humerus').every((x) => x === 'upper') && find('brachialis').every((x) => x === 'upper') &&
  find('axillary artery').every((x) => x === 'upper'));
t('no segmental-artery false positive in head (seg-mental artery)',
  find('anterior segmental artery').every((x) => x === 'thorax'));
t('eye parts filed in skeleton-lower go to head, finger phalanges to upper',
  find('choroid').every((x) => x === 'head') && find('distal phalanx of index finger').every((x) => x === 'upper'));
t('sciatic/cruciate only from lower-exact (Z-Anatomy), labelled in UI',
  Object.entries(names).filter(([, v]) => v.en === 'sciatic nerve').every(([, v]) => v.pack === 'lower-exact') &&
  vt.includes("x.pack === 'lower-exact' ? ' · Z-Anatomy' : ' · BodyParts3D'"));
t('every region declares what is absent', REGIONS.every((r) => r.absent && r.absent.length > 30));
t('derived grouping labelled in panel', vt.includes('التجميع مشتق derived'));

/* ---- region UI wiring ---- */
t('«مناطق» button + panel in toolbar', vt.includes("data-anatomy-region-btn") && vt.includes("L('مناطق', 'Regions')") &&
  vt.includes('isolateBtn, regionBtn, explodeCtl'));
t('system/side/component toggles', vt.includes('data-region-sys') && vt.includes('data-region-side') &&
  vt.includes('data-region-part') && vt.includes('regionPartOff'));
t('region loads only missing packs as layers (no anatomy re-download)',
  vt.includes('await ensurePackLayer(pack)') && vt.includes('packsNeeded'));
t('exit restores pre-region visibility', vt.includes('preRegionVis') && vt.includes('function exitRegion()'));
t('region filter survives layer rebuilds', vt.includes('if (regionId) applyRegionVis(false);'));
t('one-label pool unchanged (exactly one label after tap)', vt.includes('for (let i = 0; i < 1; i++)'));
t('bones in region layers keep named derived parts', vt.includes('if (!p || !isBonePart(p) || !p.bbox) return [];'));

/* ---- dimming fixes ---- */
t('ghost pass drawn during fly-to animation (no vanishing rest-of-body)',
  /const needGhost=parts\.some\(p=>\{const st=stateOf\(p\);return st===2/.test(vt) && !vt.includes('needGhost=!anim'));
t('no DPR boost / canvas resize on tap', !/boneMax\) dprScale = Math\.max/.test(vt) &&
  vt.includes('no DPR boost on tap'));
t('pick ID pass culled to segments near the finger rect',
  vt.includes('pick culling') && vt.includes('seg.i0 * (b.t === gl.UNSIGNED_INT ? 4 : 2)'));
t('segment index ranges stored at batch build', vt.includes('i0: io, ic: it.idx.length'));
t('surface-anchor ray capped at 30k sampled triangles', vt.includes('idx.length > 90000'));
t('v5.403 offscreen pick retained', vt.includes('ensurePickTarget') && vt.includes('offscreen ? pickFbo : null'));

console.log(`\nanatomy-regions-dim-v5414: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
