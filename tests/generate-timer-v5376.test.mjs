// v5.376 Fariss: running generation sat at «0s» for >2 minutes.
// Cause: duration computed once in renderJobs, nothing re-rendered
// while waiting on the relay. Fix: 1s ticker updating only the
// duration text nodes while panel open + a job running.
import { readFileSync } from 'node:fs';
const gen = readFileSync(new URL('../apex-generate.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

t('running row has live duration node', gen.includes("el('span', 'agc-dur', dur)") && gen.includes("data-started"));
t('ticker ticks 1s', gen.includes('setInterval(tickJobs, 1000)'));
t('ticker updates text only, no rebuild', gen.includes("querySelectorAll('.agc-dur')") && gen.includes('n.textContent = t'));
t('ticker stops when panel closed/hidden/no running', gen.includes('stopJobTicker') && gen.includes('document.hidden') && gen.includes("panel.classList.contains('open')"));
t('ticker starts from renderJobs', gen.includes('ensureJobTicker();'));
t('duration never negative', gen.includes('Math.max(0, Math.round(ms / 1000))'));
t('status refresh deduped (cancel tap safe)', gen.includes('msg !== lastMsg'));
t('SW 5.376', sw.includes("SW_VERSION = '5.376'"));
console.log(`generate-timer-v5376: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
