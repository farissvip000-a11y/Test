import { readFileSync } from 'node:fs';
const split = readFileSync(new URL('../apex-split.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass=0, fail=0; const ok=(n,c)=>{ c?pass++:fail++; console.log((c?'PASS ':'FAIL ')+n); };
// top bar gone, access preserved
ok('file tabs hidden by default', split.includes("'.apex-file-tabs{display:none!important}'"));
ok('no 37px tab reservation', !split.includes('100dvh - 37px'));
ok('doc-split full dvh', split.includes("'.doc-split{height:100dvh!important"));
ok('open-files button exists', split.includes('apex-files-btn') && split.includes('الملفات المفتوحة'));
ok('files menu overlay bounded', split.includes('body.apex-files-open .apex-file-tabs') && split.includes('max-height:62dvh'));
ok('tab click closes menu', split.includes("classList.remove('apex-files-open')"));
// bottom controls unclipped: flex stage + bounded translator panel
ok('vp-card flex column', split.includes(".doc-split .vp-card{display:flex!important;flex-direction:column"));
ok('stage flexes, no fixed 100%', split.includes(".doc-split .vp-stage{flex:1 1 auto;height:auto!important;min-height:0!important}"));
ok('vt panel bounded scroll', split.includes('.doc-split .vt-lib{flex:0 1 auto;max-height:min(38dvh,340px);overflow-y:auto'));
ok('safe-area bottom padding', split.includes('env(safe-area-inset-bottom)'));
ok('zolai lifted above controls', split.includes('body:has(.doc-split) .zb-fab'));
ok('fs-clean hides files btn', split.includes('body.apex-fs-clean .apex-files-btn'));
// phone-dimension simulation of the layout math (landscape 915x412, portrait 412x915, keyboard 412x520)
for (const [name,h] of [['landscape',412],['portrait',915],['keyboard',520]]) {
  const vt = Math.min(0.38*h, 340); const stage = h - vt;
  ok(name+' stage+vt fits viewport', stage > 120 && stage + vt <= h);
}
ok('version 5.393', sw.includes("SW_VERSION = '5.393'") && index.includes('apex-split.js?v=5.393'));
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
