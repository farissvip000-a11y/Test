import fs from 'node:fs'; import assert from 'node:assert'; import crypto from 'node:crypto';
const sw=fs.readFileSync('service-worker.js','utf8'), muse=fs.readFileSync('apex-muse.js','utf8'),
 core=fs.readFileSync('apex-core.js','utf8'), social=fs.readFileSync('social.js','utf8');
// relay polling cadence + ETag + hidden stop
assert.match(muse,/POLL_FAST_MS = 4000, POLL_IDLE_MS = 60000/);
assert.match(muse,/POLL_BG_MS = 900000/);
assert.match(muse,/'if-none-match': inboxEtag/);
assert.match(muse,/document\.hidden\) \{ clearTimeout\(pollTimer\)/);
assert.match(muse,/!document\.hidden && !panel\.classList\.contains\('open'\)\) refreshInbox/);
assert.match(muse,/function ensureAllReplyMedia\(\) \{ \/\* intentionally no-op \*\//,'no auto media download');
// large auto downloads only on confirmed wifi/ethernet, verify-only otherwise
assert.match(core,/conn\.type === 'wifi' \|\| conn\.type === 'ethernet'/);
assert.match(core,/verifyOnly: !autoLargeAllowed/);
assert.match(sw,/if \(verifyOnly\) \{ const e = new Error\('verify-only miss/);
// v5.416 leak fixes
assert.doesNotMatch(core,/updateViaCache: 'none'/,'SW check must reuse HTTP cache/304');
assert.match(sw,/Date\.now\(\) - d > 86400000/,'asset revalidation at most daily');
assert.match(social,/if \(document\.hidden\) return; \/\* v5\.416 data: no 8s poll while hidden \*\//);
assert.match(social,/C\.view === 'dm' && before !== after/,'mark-read only on new messages');
// precache integrity + anatomy unchanged count
const man=JSON.parse(fs.readFileSync('precache-manifest.json','utf8'));
assert.equal(man.length,127);
assert.equal(man.filter(e=>e.g==='anatomy').length,40);
for(const e of man){const p=e.u.replace('./','');const h=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');assert.equal(h,e.h,p);}
console.log('data-leak-v5416 PASS precache 127/127 anatomy 40');
