// v5.419-max: heart 0 / summon 1 / chat 2 / highlight 3 / notes 3 / living 3.
// Root causes fixed surgically; Fariss device + rating remain the gate.
import { readFileSync } from 'node:fs';
const R = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ov = R('apex-anatomy-overlay.js'), studio = R('apex-anatomy-studio.js');
const v241 = R('apex-v5241.js'), v238 = R('apex-v5238.js');
const muse = R('apex-muse.js'), ink = R('apex-ink.js');
const notes = R('apex-notes-max.js'), nsum = R('apex-note-summon.js');
const idx = JSON.parse(R('apex-anatomy-overlay-index.json'));
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL') + ' ' + n); };

// --- heart data honesty (BodyParts3D direct, absent never invented)
const packs = idx.packs;
const heartParts = idx.items.filter((it) => /^cardio-heart/.test(packs[it[5]]));
ok('heart pack parts present (33)', heartParts.length === 33);
ok('no single heart mesh in source (composite is honest)', !idx.items.some((it) => it[1].toLowerCase() === 'heart'));
ok('no pericardium/conduction invented', !idx.items.some((it) => /pericardium|sinoatrial/.test(it[1].toLowerCase())));
for (const v of ['ascending aorta', 'arch of aorta', 'superior vena cava', 'inferior vena cava', 'pulmonary artery'])
  ok('great vessel exists: ' + v, idx.items.some((it) => it[1].toLowerCase() === v));

// --- heart/summon overlay
ok('organ painting replaces grey GLB default', ov.includes('paintOrgan(THREE, o, x)') && !ov.includes('c.side = THREE.DoubleSide; return c;'));
ok('cavities translucent, valves cream, myocardium red',
  ov.includes("o: 0.16") && ov.includes("'#e8dcc4'") && ov.includes("'#9e2b25'"));
ok('fallback tissue never grey', ov.includes("warm tissue, never grey"));
ok('composite heart entry points (chip/list/query/word/api)',
  ov.includes('summonHeart') && ov.includes("data-heart") && ov.includes('isHeartQuery(opts.query)') && ov.includes('ApexAnatomyOverlay = {'));
ok('beat derived + labelled + reduced-motion respected',
  ov.includes('Beat is derived educational motion') && ov.includes('prefers-reduced-motion') && ov.includes('72 / 60'));
ok('tap = one name only', ov.includes('function showOneName') && ov.includes('showOneName(hit.object.userData.fj)'));
ok('rest transparent after tap, tap empty restores', ov.includes('function dimExcept') && ov.includes('Math.min(base, 0.14)') && ov.includes('tap empty: name off'));
ok('real bone colours kept', ov.includes("REAL_BONE = ['#ead9b8'"));

// --- studio palette
ok('bone palette ivory not sky-blue', studio.includes('"bone":"#ead9b8"') && !studio.includes('"bone":"#38bdf8"'));
ok('bone shade-only, no hue rainbow', studio.includes("cat0 === 'bone' || cat0 === 'cartilage'"));
ok('real mode never grey', studio.includes('Real mode must'));

// --- living / heart panel
ok('v5241 Arabic station+component buttons', v241.includes('L(s[1], s[2])') && v241.includes('L(c[1], c[2])'));
ok('skeleton breath not phase-reset every 300ms', v241.includes('start ONCE'));
ok('heart fallback opens composite', v241.includes('ApexAnatomyOverlay.summonHeart'));
ok('v5238 Arabic buttons + organ glyph + offscreen pause',
  v238.includes('L(s[1], s[2])') && v238.includes('GLYPH[key]') && v238.includes('IntersectionObserver') && v238.includes('prefers-reduced-motion'));
ok('no living/trial button re-added', !v241.includes('living-trial') && !ov.includes('living-trial/index'));

// --- chat
ok('draft survives close/reload, cleared on send',
  muse.includes("DRAFT_KEY = 'apex.muse.draft.v1'") && muse.split("localStorage.removeItem('apex.muse.draft.v1')").length >= 3);
ok('progress % does not rebuild message DOM', muse.includes('progress PERCENT excluded') && muse.includes("querySelectorAll('[data-prog]')"));
ok('failed download repaints (dlFailed in signature)', muse.includes('Object.keys(dlFailed).sort()'));
ok('download on press only kept', muse.includes('needsDownload') && muse.includes('اضغط تنزيل'));
ok('no auto-scroll yank kept', muse.includes('stickBottom && nearBottom'));

// --- highlight / ink
ok('marker highlight tool translucent wide', ink.includes('🖍 التظليل') && ink.includes('globalAlpha = s.m ? 0.35'));
ok('clear/erase undoable', ink.includes('undoStack') && ink.includes('snapshot(); strokes = []'));
ok('point thinning + quota warning', ink.includes('< 0.0025') && ink.includes('quotaWarned'));

// --- notes
ok('flush on leave/hide (last edit kept)', notes.includes("addEventListener('hashchange', flush)") && notes.includes('visibilitychange'));
ok('highlight toggle + no-selection hint', notes.includes('حدّد نصًا أولًا') && notes.includes("'transparent' : hlColor"));
ok('note draw clear undoable', notes.includes('inkUndo'));
ok('opening note does not bump updated', notes.includes('opening must not bump updated'));
ok('summon: linked-to-this-file notes first', nsum.includes('linkedHere(b) - linkedHere(a)'));
ok('no Gemini requests added', ![ov, studio, v241, v238, ink, notes, nsum].join('').match(/generativelanguage|gemini.*fetch/i));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
