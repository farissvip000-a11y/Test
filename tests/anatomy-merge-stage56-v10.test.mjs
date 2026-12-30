// Stage .56 — audit fixes: regions panel visible, h3 contrast,
// Arabic systems/regions, head regex.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const studio = readFileSync(root + 'apex-anatomy-studio.js', 'utf8');
const vt = readFileSync(root + 'apex-vt.js', 'utf8');
const hbd = readFileSync(root + 'apex-hbd-motion.js', 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(studio.includes(".an-list:not([data-anatomy-regions])"), 'regions panel not buried');
ok(hbd.includes('.hbd-choose h3{margin:0;font-size:17px;color:#f2eef8}'), 'h3 contrast');
ok(studio.includes('sy.ar || sy.en') && studio.includes('pk.ar || pk.en') &&
   studio.includes('j.ar || j.en'), 'systems/packs/joints Arabic');
ok(vt.includes('R.n[0]'), 'region chips Arabic');
ok(vt.includes("bones: 'عظام'"), 'region cats Arabic');
ok(vt.includes('\\bfacial\\b') && vt.includes('prepatellar|bursa'), 'head regex fixed');
ok(studio.includes('الطبقات — إظهار/تعتيم/إخفاء'), 'layers title honest');
console.log(`stage56 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
