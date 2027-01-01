// v10.16 single-primary relay door (D1 free-limit respect): ONE primary
// door (Vercel) tried alone; fallbacks sequential only after failure,
// never a parallel race. Pure helpers run for real via the module export;
// wiring is source-asserted like the other muse tests.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('../apex-muse.js');
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
const [VERCEL, PAGES, W1, W2] = api.RELAY_BASES;
const NOW = 1_000_000_000;

t('primary door is the Vercel door', VERCEL === 'https://apex-relay-door.vercel.app');
t('no failures: primary first, fallbacks in listed order',
  JSON.stringify(api.doorOrder(W1, {}, NOW)) === JSON.stringify([VERCEL, PAGES, W1, W2]));
t('saved workers.dev base never becomes primary',
  api.doorOrder(W2, {}, NOW)[0] === VERCEL && api.doorOrder(null, {}, NOW)[0] === VERCEL);
t('cooling primary: fallback first, primary last (not re-burned every poll)',
  JSON.stringify(api.doorOrder(null, { [VERCEL]: NOW - 5000 }, NOW)) ===
  JSON.stringify([PAGES, W1, W2, VERCEL]));
t('cooldown expires: primary probed first again',
  api.doorOrder(null, { [VERCEL]: NOW - api.DOOR_COOLDOWN_MS - 1 }, NOW)[0] === VERCEL);
t('all doors cooling: original order kept, primary still first',
  JSON.stringify(api.doorOrder(null,
    { [VERCEL]: NOW, [PAGES]: NOW, [W1]: NOW, [W2]: NOW }, NOW)) ===
  JSON.stringify([VERCEL, PAGES, W1, W2]));
t('custom relay respected alone',
  JSON.stringify(api.doorOrder('https://relay.example.com', { [VERCEL]: NOW }, NOW)) ===
  JSON.stringify(['https://relay.example.com']));
t('door failures move to next door (network/429/5xx/stale route)',
  [0, undefined, 429, 500, 502, 503, 404, 405, 501].every((s) => api.doorRetryable(s)));
t('request verdicts are final, never retried on another door (same D1)',
  [400, 401, 403, 409, 413, 422].every((s) => !api.doorRetryable(s)));

t('parallel race deleted entirely', !src.includes('raceCall') && !src.includes('bi * 4000'));
t('poll is single-door sequential', src.includes("doorCall('/v1/apex/messages?light=1'"));
t('small send is single-door sequential',
  src.includes("doorCall('/v1/apex/messages', { method: 'POST', body: body0, timeoutMs: 20000 })"));
t('verify is single-door sequential', src.includes("doorCall('/v1/me', { timeoutMs: 25000 })"));
t('next door only from the failure path',
  /function doorCall[\s\S]{0,2600}if \(i \+ 1 < bases\.length\) return attempt\(i \+ 1\);/.test(src));
t('failed door cools down', src.includes('doorFailedAt[b] = Date.now()'));
t('health probe sequential, stops at first answer',
  src.includes('function healthFirst(preferred)') && src.includes('healthFirst(base)') &&
  !src.includes('Promise.all(relayBases'));
t('call() fallback sequential with door order + cooldown',
  src.includes('doorOrder(opts.base || (cfg && cfg.base), doorFailedAt, Date.now())'));
t('call() does not retry a failed door 5x when fallbacks exist',
  src.includes('failFastDoor: true') && src.includes('o.failFastDoor && doorRetryable(status)'));
t('register explicit door respected alone (rotation + same intent identity)',
  src.includes('opts.noFallback && opts.base') &&
  src.includes('register_key: intent.register_key'));
t('identity never changes per door (no orphan boxes)',
  src.includes('registerBlocked(cfg)') && !/doorCall[\s\S]{0,1200}register/.test(src));
t('chat audio attachments use the persistent player',
  src.includes('function playAttAudio(att, mime)') &&
  src.includes("kind === 'audio' && window.ApexPersistentAudio") &&
  src.includes('persistentAudio'));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
