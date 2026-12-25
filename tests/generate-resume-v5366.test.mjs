// v5.367 Fariss: Zolai PPT generation failed «انقطعت المهمة» — closing/
// freezing APEX killed the job even though the task lives on the relay.
import { readFileSync } from 'node:fs';
const gen = readFileSync(new URL('../apex-generate.js', import.meta.url), 'utf8');
const muse = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

t('job persists clientId before send', gen.includes("clientId: provider === 'muse'") && gen.includes('clientId: job.clientId'));
t('job persists design/device/desc', gen.includes('pptDesign: spec.pptDesign') && gen.includes('pptDevice: spec.pptDevice') && gen.includes('pptDesc:'));
t('reconcile keeps muse job running for resume', gen.includes("j.provider === 'muse' && j.clientId"));
t('resumeJobs re-polls same client', gen.includes('relay.resumeFile(job.clientId') && gen.includes('resumeJobs'));
t('resume saves to library + marks done', gen.includes('saveToLibrary(job.id, name, mime, blob)') && gen.includes("job.state = 'done'"));
t('ask accepts clientId', muse.includes('opts.clientId ||'));
t('resumeOnly sends nothing', muse.includes('opts.resumeOnly') && muse.includes('send = Promise.resolve'));
t('resume api exposed', muse.includes('api.resumeFile') && muse.includes('api.resume ='));
t('no bogus local msg on resume', muse.includes('if (!opts.resumeOnly)'));
t('SW 5.372', sw.includes("SW_VERSION = '5.372'"));
console.log(`generate-resume-v5366: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
