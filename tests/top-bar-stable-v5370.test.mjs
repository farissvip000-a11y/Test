// v5.370 Fariss: «الشريط بظهر وبحتفي الفوق» — split top bar must be stable.
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../apex-split.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); ok ? pass++ : fail++; };

t('no auto-hide timer remains', !js.includes('__apexSplitCtlT') && !/setTimeout\([^)]*apex-split-controls/.test(js));
t('showControls only adds class (no timer)', /function showControls\(\) \{\s*document\.body\.classList\.add\('apex-split-controls'\);\s*\}/.test(js));
t('explicit toggle exists', js.includes('function toggleControls()'));
t('divider drag tracked', js.includes('dragMoved = true') && js.includes('> 6'));
t('drag-end click never toggles bar', js.includes('if (dragMoved) { dragMoved = false; clearTimeout(tapTimer); return; }'));
t('tap on grip toggles explicitly', js.includes('tapTimer = setTimeout(toggleControls, 280)'));
t('bar shown on open and stays', js.includes('STAY until Fariss taps the grip'));
t('labels never squash (flex none)', js.includes('.apex-split-head button{flex:0 0 auto;'));
t('bar scrolls horizontally only', js.includes('overflow-x:auto;overflow-y:hidden') && js.includes('touch-action:pan-x'));
t('bar confined to second pane (absolute inside it)', js.includes('.apex-split-pane{position:relative;') && js.includes('.apex-split-head{display:flex!important;position:absolute;top:0;left:0;right:0;'));
t('bar never fixed across whole screen / original half', !/apex-split-head\{display:flex!important;position:fixed/.test(js));
t('close still hides controls', js.includes("document.body.classList.remove('apex-split-controls');\n    window.dispatchEvent"));
t('SW version 5.385', sw.includes("SW_VERSION = '5.386'"));
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
