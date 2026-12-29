// Stage 2 deletion contract (Fariss «نفذ» 2026-12-30): the living
// stages that lived inside apex-skeleton-core.js (muscle shortening,
// movement plans, timing phases) are deleted with it — no second
// movement engine beside «الحركة المتناسقة». The core's own muscle
// roles/timing are the only ones, proven by hbd-muscle-choice and
// anatomy-skeleton-merged-phone tests.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : (fail++, console.log('FAIL', name)); };

ok('skeleton core file deleted', !existsSync(join(root, 'apex-skeleton-core.js')));
const shipped = readdirSync(root).filter((f) => /^apex-.*\.js$/.test(f));
const offenders = shipped.filter((f) => {
  const t = readFileSync(join(root, f), 'utf8');
  return /APEX_SKELETON|skel-entry|skel-panel|هيكل الحركة/.test(t);
});
ok('no shipped module carries skeleton-core code: ' + offenders.join(','),
  offenders.length === 0);
ok('muscle question still in hbd wrapper',
  readFileSync(join(root, 'apex-hbd-motion.js'), 'utf8').includes('عايز ياتو حركة؟'));
console.log(`living-stages-deleted ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
