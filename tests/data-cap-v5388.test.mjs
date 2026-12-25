import fs from 'node:fs'; import assert from 'node:assert'; import crypto from 'node:crypto';
const sw=fs.readFileSync('service-worker.js','utf8'), muse=fs.readFileSync('apex-muse.js','utf8'), core=fs.readFileSync('apex-core.js','utf8');
const worker=fs.readFileSync(process.env.HOME+'/workspace/projects/apex-muse-relay/src/worker.js','utf8');
assert.match(sw,/SW_VERSION = '5\.389'/);
assert.match(sw,/apex-optional-stable|OPTIONAL_CACHE|stable.*optional/i,'optional stable');
assert.match(sw,/inFlight|in-flight|Lock|lock/i,'locks');
assert.match(sw,/META_CACHE/,'stable meta');
assert.doesNotMatch(muse,/return refreshInbox\(true\)/,'no auto full fetch');
assert.match(muse,/POLL_IDLE_MS = (?:15000|15e3)\b/); assert.match(muse,/POLL_BG_MS = (?:300000|3e5)\b/); // esbuild chrome70 numeric form, same values
assert.match(muse,/apex-data-usage-v1/,'counter');
assert.match(core,/autoLargeAllowed/,'cellular cap'); assert.match(core,/conn\.type === ["']wifi["']/,'wifi-only large auto'); assert.match(core,/verifyOnly: !autoLargeAllowed/,'verify-only off wifi'); // 'cellular' was comment-only, stripped by esbuild
assert.match(worker,/hash\(JSON\.stringify\(r\.results\)\)/,'etag messages only');
assert.match(worker,/client_id=\?/,'single message fetch');
const man=JSON.parse(fs.readFileSync('precache-manifest.json','utf8'));
assert.equal(man.length,129); // +apex-compat.js (Y6 v5.387)
for(const e of man){const p=e.u.replace('./',''); const h=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); assert.equal(h,e.h,p);}
console.log('data-cap-v5388 PASS precache hashes 129/129');
