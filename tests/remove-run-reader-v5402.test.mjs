import assert from 'node:assert'; import fs from 'node:fs';
const r=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
assert(!fs.existsSync(new URL('../apex-run.js',import.meta.url)));
assert(!fs.existsSync(new URL('../build-run.js',import.meta.url)));
assert(!fs.existsSync(new URL('../game',import.meta.url)));
for(const f of ['index.html','apex-core.js','apex-study.js','apex-v5259.js']) assert(!r(f).includes('apexRunOpen'),f);
// no RUN remnants in runtime code/styles (SW cache-prune of old files is intentional, checked below)
const runtime=fs.readdirSync(new URL('../',import.meta.url)).filter(f=>/^apex-.*\.(js|css)$/.test(f)||f==='index.html'||f==='manifest.json'||f==='manifest-shortcuts.json');
for(const f of runtime){const s=r(f);
  for(const bad of ['apex-run','build-run','ApexRun','apexrun','arun','run-launch','runChallenge','APEX RUN'])
    assert(!s.includes(bad),f+' contains '+bad);}
assert(!r('scripts/gen-precache.mjs').includes('apex-run'));
const lib=r('apex-library.js');
assert(!lib.includes("t('metadata')")&&!lib.includes("t('study_progress')")&&!lib.includes('mountForLibrary'));
assert(lib.includes('doc-file-only'));
assert(r('service-worker.js').includes("SW_VERSION = '5.403'"));
assert(r('apex-study.js').includes("APP_VERSION = '5.403'"));
// old RUN files pruned from stable optional cache on activate
assert(r('service-worker.js').includes("p.endsWith('/apex-run.js')"));
const m=JSON.parse(r('precache-manifest.json'));
assert(!m.some(e=>e.u.includes('apex-run')||e.u.includes('build-run')));
assert.equal(m.filter(e=>e.g==='anatomy').length,40);
// other features remain precached
for(const u of ['./index.html','./apex-core.js','./apex-library.js','./apex-study.js','./apex-ai.js','./mind-studio.html','./apex-anatomy-studio.js'])
  assert(m.some(e=>e.u===u),'precache missing '+u);
console.log('remove-run-reader-v5402 PASS');
