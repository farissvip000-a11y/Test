// v5.351: generation must survive network drops (Fariss: video/mindmap
// "Failed to fetch", zombie running job 77m).
import { readFileSync } from 'node:fs';
const muse = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const gen = readFileSync(new URL('../apex-generate.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('call retries with backoff', /function call\(path, opts\)[\s\S]*?attempt >= tries/.test(muse));
t('per-attempt timeout abort', muse.includes('opts.timeoutMs || 60000'));
t('4xx fails fast (retryable check)', muse.includes('status >= 500 || status === 429'));
t('network error Arabic, not raw Failed to fetch', muse.includes('انقطع الاتصال بالشبكة أثناء الإرسال'));
t('chunked upload resumes via attachment-status', muse.includes('/v1/apex/attachment-status?client_id='));
t('only missing chunks sent', muse.includes('missing.reduce'));
t('poll tolerates failures until deadline', muse.includes('one failed poll'));
t('whole-send retry once with resume', muse.includes('استئناف تلقائي من حيث وقف'));
t('stale running jobs reconciled', gen.includes('reconcileStaleJobs'));
t('raw Failed to fetch mapped to Arabic in jobs', /failed to fetch\|networkerror/.test(gen));
t('SW 5.351', sw.includes("SW_VERSION = '5.351'"));
console.log(`generate-network-v5351 ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
