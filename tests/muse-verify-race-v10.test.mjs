// v10.16: superseded — verify no longer races doors in parallel;
// single-primary sequential with per-address diagnosis kept.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('verify single-primary sequential', src.includes("doorCall('/v1/me', { timeoutMs: 25000 })"));
t('no parallel race left', !src.includes('raceCall'));
t('door order from doorOrder (primary first, cooling last)', /function doorCall[\s\S]{0,300}doorOrder\(opts\.base/.test(src));
t('answering base remembered', /doorCall[\s\S]{0,900}cfg\.base = b; save\(CFG_KEY, cfg\)/.test(src));
t('http refusal surfaces with diag', src.includes('الوسيط ردّ لكن رفض الطلب'));
t('per-address diagnosis', src.includes("ne.diag = diag.join(' · ')") && src.includes("'مهلة'"));
t('health probe distinguishes dead route', src.includes('ولا عنوان من عناوين الوسيط ردّ من شبكتك'));
t('no content-type on bodyless requests', src.includes("opts.body ? { 'content-type': 'application/json' } : {}"));
t('auto verify still on', src.includes('verifyLink(true);') && src.includes('}, 8000);'));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
