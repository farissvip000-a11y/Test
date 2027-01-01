// v10.16: superseded — the parallel inbox race burned the shared D1
// through several doors whenever Zain was merely slow. Poll is now
// single-primary sequential (see muse-single-door-v10.test.mjs).
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('inbox poll single-primary sequential', src.includes("doorCall('/v1/apex/messages?light=1'"));
t('no parallel race left anywhere', !src.includes('raceCall'));
t('door attempts do not each count as failure', src.includes('noStreak: true') && src.includes('if (!opts.noStreak)'));
t('one fully-failed door sequence counts once', src.includes('one fully-failed door sequence = one failure'));
t('verify single-primary sequential', src.includes("doorCall('/v1/me', { timeoutMs: 25000 })"));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
