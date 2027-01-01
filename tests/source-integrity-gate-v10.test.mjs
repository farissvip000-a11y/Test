import { checkSourceIntegrity } from '../scripts/check-source-integrity.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = checkSourceIntegrity(root);
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('no integrity problems', r.problems.length === 0);
t('all precache entries checked', r.checked === r.entries && r.entries > 200);
t('build identity present', /^[0-9.]+$/.test(r.build));
console.log(`source-integrity-gate: ${pass}/${pass + fail}`);
if (fail) { console.error(r.problems.join('\n')); process.exit(1); }
