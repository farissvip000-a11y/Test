import fs from 'node:fs'; import assert from 'node:assert';
const muse=fs.readFileSync('apex-muse.js','utf8'), idx=fs.readFileSync('index.html','utf8'),
 study=fs.readFileSync('apex-study.js','utf8'), sw=fs.readFileSync('service-worker.js','utf8');
assert(muse.includes('snapBase')&&muse.includes("opts.base"),'snapshot base');
assert(!muse.includes("cfg = { base: base, token: null"),'no global cfg mutation pre-success');
assert(muse.includes("base: base, token: null"),'explicit base/token register+redeem');
assert(muse.includes('tokVal')&&muse.includes('user-select:all'),'token visible selectable');
assert(muse.includes('renderLinked(j.muse_token, base)'),'linked gets base');
assert(idx.includes('wa\\.me')&&idx.includes("hasAttribute('data-external')"),'interceptor exempts whatsapp');
assert(study.includes("'data-external': 'whatsapp'")&&study.includes('https://wa.me/249967238949'),'button external wa.me');
assert(sw.includes("SW_VERSION = '5.410'"),'sw 5.410');
console.log('link-whatsapp-v5409 PASS');
