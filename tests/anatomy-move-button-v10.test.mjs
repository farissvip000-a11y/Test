// Fariss: «لازم يعمل حركة» — move mode plays selected muscle at once.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const hbd = readFileSync(root + 'apex-hbd-motion.js', 'utf8');
const studio = readFileSync(root + 'apex-anatomy-studio.js', 'utf8');
const data = JSON.parse(readFileSync(root + 'anatomy/hbd/muscle-movements.json', 'utf8'));
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(hbd.includes('function playForMuscle'), 'playForMuscle exists');
ok(hbd.includes("panel.querySelector('#apex-hbd-go')") && hbd.includes('if (go) go.click()'), 'consent auto-started');
ok(hbd.includes('playMovement(panel, sheet, { entityId: muscle.id || null,'), 'plays chosen movement by contract');
ok(studio.includes('حرّك العضلة'), 'clear label');
ok(studio.includes('playForMuscle(selName)'), 'mode button drives engine');
ok(!studio.includes("!root.contains(x)"), 'old dead entry search deleted');
ok(studio.includes("pp.hidden=true"), 'one sheet at a time');
const lower = data.muscles['Lower pectoralis major'];
ok(lower && lower.length > 0, 'Lower pectoralis has movements: ' + JSON.stringify(lower));
console.log(`move-button ${pass}/${pass + fail} lower-first=${lower && lower[0].id}`);
process.exit(fail ? 1 : 0);
