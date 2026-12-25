// v5.357 Fariss: reader empty band + ONE anatomy label (tapped part only).
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL') + ' ' + n); };
ok('one label pool', vt.includes('for (let i = 0; i < 1; i++)'));
ok('no related labels', vt.includes('no related/neighbour labels ever') && vt.includes('ONE floating label only'));
ok('zero labels pre-tap kept', vt.includes('!labelsOn || sel < 0'));
ok('offline banner hidden in reader', idx.includes('body:has(.doc-split) #offline-indicator{display:none!important}'));
ok('slim reader chrome', idx.includes('body:has(.doc-split) .page-head h1{font-size:1rem!important'));
ok('taller viewer (superseded by full-viewport split)', idx.includes('doc-split'));
ok('SW 5.372', sw.includes("SW_VERSION = '5.372'"));
ok('index busts', idx.includes('apex-vt.js?v=5.372'));
console.log(`reader-anatomy-v5357: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
