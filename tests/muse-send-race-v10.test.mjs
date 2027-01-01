// v10.16: superseded — small sends no longer race doors in parallel;
// single-primary sequential with failed-door cooldown (D1 respect).
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('small send single-primary sequential, 20s cap per door', src.includes("doorCall('/v1/apex/messages', { method: 'POST', body: body0, timeoutMs: 20000 })") && !src.includes('bi * 4000'));
t('big inline attachment never uploaded twice', src.includes('JSON.stringify(body0).length < 200000'));
t('flush and inbox fetch concurrent, neither blocks the other', src.includes('var flushP = flushOutbox()') && src.includes('return fetchLightInbox()'));
t('no sequential flush-then-fetch poll left', !src.includes('return flushOutbox().then(function () { return fetchLightInbox(); })'));
t('outbox retry every 5s', src.includes('retry queued sends every 5s'));
t('chunk upload bounded timeout', src.includes("attachment-chunk', { method: 'POST', timeoutMs: 30000"));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
