import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const api = createRequire(import.meta.url)('../apex-muse.js');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

// Fariss 2026-12-29 «عايز كل 5 ثواني»
t('poll constants 5s everywhere', src.includes('POLL_FAST_MS = 5000, POLL_IDLE_MS = 5000, POLL_BACKOFF_MS = 30000, POLL_BG_MS = 5000'));
t('idle panel checks every 5s', api.pollDelay([], 0) === 5000);
t('waiting reply checks every 5s', api.pollDelay([{ state: 'pending' }], 0) === 5000);
t('claimed checks every 5s', api.pollDelay([{ state: 'claimed' }], 0) === 5000);
// data guard: failure backoff, capped
t('backoff 1st failure 5s', api.pollDelay([], 1) === 5000);
t('backoff 2nd failure 10s', api.pollDelay([], 2) === 10000);
t('backoff 3rd failure 20s', api.pollDelay([], 3) === 20000);
t('backoff capped 30s', api.pollDelay([], 9) === 30000);
// data guard: light + ETag, dedupe, hidden stops
t('light inbox with ETag (single-primary door)', src.includes("doorCall('/v1/apex/messages?light=1'") && src.includes("'if-none-match': inboxEtag"));
t('in-flight dedupe', src.includes('if (lightInFlight) return lightInFlight;'));
t('hidden stops polling', src.includes('if (document.hidden) { clearTimeout(pollTimer); pollTimer = null; }'));
t('background tick 5s visible-only', /setInterval\(function \(\) \{\s*if \(configured\(\) && !document\.hidden && !panel\.classList\.contains\('open'\)\) refreshInbox\(\);/.test(src) && src.includes('}, POLL_BG_MS);'));
t('visible return = immediate check', src.includes('else refreshInbox(); /* v10: back to visible'));
t('generation wait 5s', src.includes('return sleepAbort(POLL_FAST_MS, opts.signal).then(poll);'));
t('no 60s idle / 15min background left', !src.includes('POLL_IDLE_MS = 60000') && !src.includes('POLL_BG_MS = 900000'));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
