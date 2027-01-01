import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const lib = fs.readFileSync(root + 'apex-library.js', 'utf8');
const vl = fs.readFileSync(root + 'apex-video-link.js', 'utf8');
const pv = fs.readFileSync(root + 'apex-pick-video.js', 'utf8');
const ink = fs.readFileSync(root + 'apex-ink.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Fariss 2027-01-01 video screenshot: buttons + bar crowded over the
   lecture — three stacked tool rows at the bottom. One shared compact
   tools row now; no feature removed. */
ok(lib.includes('.vp-tools-row{display:flex;flex-wrap:nowrap;overflow-x:auto'), 'one nowrap tools row');
ok(lib.includes('.vp-tools-row>.apex-vl-row2,.vp-tools-row>.apv-row,.vp-tools-row>#apex-ink-bar{display:contents}'),
   'module rows flatten into the shared row');
ok(lib.includes('@media (max-width:1180px){.vp-vol{display:none}}'), 'volume slider hides on tablet, mute stays');
ok(vl.includes("tools.className = 'vp-tools-row'") && vl.includes('tools.appendChild(row)'), 'link/notes join tools row');
ok(!vl.includes('controls.appendChild(row)'), 'link/notes no own row on controls');
ok(pv.includes("tr1.className = 'vp-tools-row'") && pv.includes("tr2.className = 'vp-tools-row'"), 'silence/translate join tools row');
ok(!pv.includes('ctl.appendChild(row)') && !pv.includes('controls.appendChild(row)'), 'pick-video no own row on controls');
ok(ink.includes("toolsRow.className = 'vp-tools-row'"), 'pen/marker/eraser join tools row in video');
for (const label of ['اربط بملف', 'ملاحظات/صفحات']) ok(vl.includes(label), 'kept: ' + label);
for (const label of ['اختصر الصمت', 'ترجمة فورية']) ok(pv.includes(label), 'kept: ' + label);
for (const label of ['المسّاحة', 'التظليل', 'القلم']) ok(ink.includes(label), 'kept: ' + label);
console.log('video-bar-declutter PASS ' + n + '/' + n);
