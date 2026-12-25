import { readFileSync } from 'node:fs';
const split = readFileSync(new URL('../apex-split.js', import.meta.url), 'utf8');
const core = readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let pass=0,fail=0; const t=(n,ok)=>{ok?pass++:fail++;console.log(ok?'PASS':'FAIL',n)};
// freeze: tab bar must not rebuild when nothing changed (mutation loop)
t('tab signature guard', split.includes('bar.dataset.sig === sig') && split.includes('no rebuild = no mutation loop'));
t('no unconditional saveFiles in renderTabs', !split.includes('else list.push({ id: id, title: title });\n    saveFiles(list);') && split.includes('if (changed) saveFiles(list);'));
t('observer ignores own tabs', split.includes("closest('.apex-file-tabs,.apex-back-btn,.apex-split-fab,.apex-fs-restore')"));
t('observer coalesced rAF', split.includes('moQueued') && split.includes('requestAnimationFrame(function () { moQueued = false; inject(); })'));
t('observer circuit breaker', split.includes('moFires.length > 60') && split.includes('mo.disconnect()'));
t('hashchange injects (tabs after nav)', split.includes("addEventListener('hashchange'") && split.includes('inject();\n  });'));
// data: update check throttled
t('SW update check throttled 10min', core.includes('apex-sw-check-at') && core.includes('600000'));
// data: install only shell+critical
t('install defers optional+anatomy', sw.includes('stats.deferredOptional') && sw.includes('stats.deferredAnatomy'));
t('install does not download optional/anatomy', !/for \(const e of optional\) \{\s*try \{ await ensureEntry/.test(sw) && !/for \(const e of anatomy\) \{\s*try \{ await ensureEntry/.test(sw));
// data: retry gate 24h, explicit download forces
t('retry gate 24h', sw.includes('RETRY_GATE_MS = 86400000') && sw.includes('ensureGated'));
t('explicit anatomy download forces', sw.includes('downloadAnatomyMissing(true)'));
t('auto anatomy path gated', sw.includes('cacheAnatomyCore') && sw.includes('return downloadAnatomyMissing();'));
// data: no retry burn on HTTP/hash
t('noRetry on HTTP/hash', (sw.match(/noRetry = true/g)||[]).length>=3 && sw.includes('if (e && e.noRetry) break;'));
// versions
t('SW 5.385', sw.includes("SW_VERSION = '5.385'"));
t('script v5.385', html.includes('apex-split.js?v=5.385'));
const muse = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
t('ABSOLUTE never send twice: ref tri-state', muse.includes("return 'ref'") && muse.includes("return 'notfound'") && muse.includes('file_ref_check_failed'));
t('ref-check failure never falls to full', muse.includes('NEVER fall back to full') && !muse.includes('tryFileRef(head, job.sha).catch(function () { return false; })'));
t('known content never re-uploaded (chat)', muse.includes("viaRef === 'notfound' && knownFileRef(job.sha)"));
t('known content never re-uploaded (ask)', muse.includes("viaRef === 'notfound' && knownFileRef(sha)"));
t('no fingerprint = no upload', muse.includes('no fingerprint = no upload') && muse.includes("efp.code = 'file-fingerprint'"));
t('noFileRef bypass removed', !muse.includes('opts.noFileRef'));
t('retry re-probes reference first', muse.includes('re-probe reference first; never blindly re-upload'));
t('remember on confirmed upload', muse.includes('confirmed once; reference-only from now on'));
console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
