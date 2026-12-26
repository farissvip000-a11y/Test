// v5.385 Fariss: «ومرات بضغط عضو الموشر بمش لي عضو اخر»
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('id shader discards ghost states unless pickGhost pass', /pickGhost<0\.5\)discard/.test(vt) && /vst>1\.5&&vst<2\.5/.test(vt) && /vst>5\.5&&vst<8\.5/.test(vt));
t('frame takes pickGhost and sets uniform', /const frame = \(idPass, pickGhost\)/.test(vt) && /U\(PI, 'pickGhost'\)/.test(vt));
t('pickAt solid first, ghost fallback only', /const solid = scan\(false\)/.test(vt) && /return solid \|\| scan\(true\)/.test(vt)); // v5.410 pickHit returns hit object|null, same order
t('tap slop: no rotation before drag threshold', /if \(down && !down\.moved\) return; \/\/ v5\.384 tap slop/.test(vt));
t('pick at press point, not lift point', /tap\(down\.x, down\.y\)/.test(vt) && !/tap\(e\.clientX, e\.clientY\)/.test(vt));
t('bone-part second tap radius 72 not 110', /bestD = 72/.test(vt) && !/bestD = 110/.test(vt));
t('hidden parts still discarded in id pass', /if\(vst<0\.5\)discard/.test(vt));
t('SW 5.386', /SW_VERSION = '5\.386'/.test(sw));
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
