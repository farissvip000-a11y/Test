// Stage .57 theatre modes + draggable sheet. Analytic stage-area
// measurement at 390x844: root=784 (100dvh-60), top=52, tray=76.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const studio = readFileSync(root + 'apex-anatomy-studio.js', 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(studio.includes("['explore','استكشاف'],['study','دراسة'],['move','حرّك العضلة']"), '3 modes');
ok(studio.includes('an-sheet-handle') && studio.includes('setPointerCapture'), 'draggable sheet');
ok(studio.includes('إغلاق اللوحة'), 'sheet close');
ok(studio.includes("prefs.stageMode"), 'mode persisted');
const vh = 844, rootH = vh - 60, fixed = 52 + 76;
const pct = dvh => (rootH - fixed - dvh * vh / 100) / rootH * 100;
ok(pct(16) >= 65 && pct(16) <= 75, 'explore drawer stage ' + pct(16).toFixed(1));
ok(pct(17) >= 65 && pct(17) <= 75, 'explore panel stage ' + pct(17).toFixed(1));
ok(pct(14) >= 65 && pct(14) <= 75, 'move stage ' + pct(14).toFixed(1));
ok(pct(24) >= 55 && pct(24) <= 65, 'study panel stage ' + pct(24).toFixed(1));
ok(studio.includes('max-height:17dvh') && studio.includes('max-height:24dvh') && studio.includes('max-height:14dvh'), 'css caps match measurement');
console.log(`stage57 ${pass}/${pass + fail} explore=${pct(16).toFixed(1)}/${pct(17).toFixed(1)} study=${pct(24).toFixed(1)} move=${pct(14).toFixed(1)} (analytic, % of root)`);
process.exit(fail ? 1 : 0);
